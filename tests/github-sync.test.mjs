import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
 encodeBase64Utf8,
 decodeBase64Utf8,
 parseRepoSlug,
 createGithubRepoClient,
} from '../public/github-sync.js';
import {mergeBackup,emptyState} from '../public/core.js';
import {mergeRelaxOps} from '../public/relax-state.js';

test('UTF-8 base64 round-trip preserves Chinese, French accents, ligatures and smart apostrophes', () => {
 const sample = JSON.stringify({
  title: '词间 · Mon carnet français',
  fr: 'Œuvre d’été : « Ça sent le beurre chaud et l’éléphant ! »',
  zh: '五楼的邻居 · 深夜甜点派 🥐',
 });
 const encoded = encodeBase64Utf8(sample);
 assert.equal(decodeBase64Utf8(encoded), sample);
 // GitHub API splits base64 with newlines every 60 chars
 const wrapped = encoded.replace(/(.{60})/g, '$1\n');
 assert.equal(decodeBase64Utf8(wrapped), sample);
});

test('parseRepoSlug accepts owner/repo and full GitHub URLs and rejects invalid values', () => {
 assert.deepEqual(parseRepoSlug('alice/cijian-sync'), {owner: 'alice', repo: 'cijian-sync', slug: 'alice/cijian-sync'});
 assert.deepEqual(parseRepoSlug('https://github.com/alice/cijian-sync.git'), {owner: 'alice', repo: 'cijian-sync', slug: 'alice/cijian-sync'});
 assert.equal(parseRepoSlug('only-one-part'), null);
 assert.equal(parseRepoSlug('bad/repo/extra'), null);
 assert.equal(parseRepoSlug('../evil'), null);
});

function createMockGithubFetch({isPrivate = true, push = true, userStatus = 403, forceFirstConflict = false, largeFile = false} = {}) {
 const files = new Map();
 const blobs = new Map();
 let seq = 0;
 let conflictOnce = forceFirstConflict;
 let puts = 0;
 let gets = 0;

 const fetchImpl = async (url, options = {}) => {
  const method = (options.method || 'GET').toUpperCase();
  const auth = options.headers?.Authorization || '';
  if (auth !== 'Bearer good_pat') {
   return new Response(JSON.stringify({message: 'Bad credentials'}), {status: 401, headers: {'content-type': 'application/json'}});
  }
  const u = new URL(url);
  if (u.pathname === '/user') {
   if (userStatus !== 200) return new Response(JSON.stringify({message: 'Resource not accessible'}), {status: userStatus});
   return new Response(JSON.stringify({login: 'alice'}), {status: 200});
  }
  if (u.pathname === '/repos/alice/cijian-sync') {
   return new Response(JSON.stringify({
    name: 'cijian-sync',
    owner: {login: 'alice'},
    default_branch: 'main',
    private: isPrivate,
    permissions: {pull: true, push},
   }), {status: 200});
  }
  if (u.pathname.startsWith('/repos/alice/cijian-sync/git/blobs/')) {
   const sha = u.pathname.split('/').pop();
   const b = blobs.get(sha);
   if (!b) return new Response(JSON.stringify({message: 'Not Found'}), {status: 404});
   return new Response(JSON.stringify({sha, content: b, encoding: 'base64'}), {status: 200});
  }
  if (u.pathname.startsWith('/repos/alice/cijian-sync/contents/')) {
   const filePath = decodeURIComponent(u.pathname.slice('/repos/alice/cijian-sync/contents/'.length));
   if (method === 'GET') {
    gets++;
    const rec = files.get(filePath);
    if (!rec) return new Response(JSON.stringify({message: 'Not Found'}), {status: 404});
    const inm = options.headers?.['If-None-Match'];
    if (inm && inm === rec.etag) return new Response(null, {status: 304, headers: {etag: rec.etag}});
    return new Response(JSON.stringify({
     path: filePath,
     sha: rec.sha,
     content: largeFile ? '' : rec.b64,
    }), {status: 200, headers: {etag: rec.etag}});
   }
   if (method === 'PUT') {
    puts++;
    const body = JSON.parse(options.body);
    const cur = files.get(filePath);
    if (conflictOnce) {
     conflictOnce = false;
     // Simulate Device B committing a concurrent update just before Device A's PUT!
     const devB = {
      version: 1,
      events: [{id: 'devB:1', sessionId: 'sB', cardId: 'V0001-01', wordId: 'V0001', at: '2026-11-27T08:00:00.000Z', choice: 'a', correct: true, type: 'contextual-meaning-choice'}],
      favoriteOps: [],
      masteredOps: [],
     };
     const b64 = encodeBase64Utf8(JSON.stringify(devB));
     const sha = 'sha-' + (++seq);
     files.set(filePath, {sha, etag: `"${sha}"`, b64});
     blobs.set(sha, b64);
     return new Response(JSON.stringify({message: 'Conflict'}), {status: 409});
    }
    if ((cur && body.sha !== cur.sha) || (!cur && body.sha)) {
     return new Response(JSON.stringify({message: 'Conflict'}), {status: 409});
    }
    const sha = 'sha-' + (++seq);
    files.set(filePath, {sha, etag: `"${sha}"`, b64: body.content});
    blobs.set(sha, body.content);
    return new Response(JSON.stringify({content: {sha}}), {status: 200, headers: {etag: `"${sha}"`}});
   }
  }
  return new Response('not found', {status: 404});
 };

 return {fetchImpl, files, stats: () => ({gets, puts})};
}

test('verify succeeds for repo-scoped fine-grained PAT even when /user returns 403, and rejects read-only PATs', async () => {
 const mock = createMockGithubFetch({isPrivate: true, push: true, userStatus: 403});
 const client = createGithubRepoClient({owner: 'alice', repo: 'cijian-sync', token: 'good_pat', fetchImpl: mock.fetchImpl});
 const info = await client.verify();
 assert.equal(info.owner, 'alice');
 assert.equal(info.repo, 'cijian-sync');
 assert.equal(info.isPrivate, true);
 assert.equal(info.userLogin, '');

 const roMock = createMockGithubFetch({push: false});
 const roClient = createGithubRepoClient({owner: 'alice', repo: 'cijian-sync', token: 'good_pat', fetchImpl: roMock.fetchImpl});
 await assert.rejects(() => roClient.verify(), /只读权限/);
});

test('two-device concurrent 409 conflict automatically re-fetches, merges immutably and preserves both devices', async () => {
 const mock = createMockGithubFetch({forceFirstConflict: true});
 const client = createGithubRepoClient({owner: 'alice', repo: 'cijian-sync', token: 'good_pat', fetchImpl: mock.fetchImpl});
 let local = {
  ...emptyState(),
  events: [{id: 'devA:1', sessionId: 'sA', cardId: 'V0002-01', wordId: 'V0002', at: '2026-11-27T08:01:00.000Z', choice: 'b', correct: true, type: 'contextual-meaning-choice'}],
 };

 const res = await client.syncJsonWithMerge({
  path: 'progress.json',
  commitMessage: 'sync test',
  mergeRemote: remote => {
   if (!remote) return local;
   local = mergeBackup(local, {events: remote.events || [], favorites: [], masteredOps: remote.masteredOps || []});
   return local;
  },
  remoteNeedsWrite: () => true,
  buildPayload: merged => ({version: 1, events: merged.events, favoriteOps: [], masteredOps: []}),
 });

 assert.equal(res.wrote, true);
 assert.deepEqual(local.events.map(e => e.id).sort(), ['devA:1', 'devB:1']);
 const stored = JSON.parse(decodeBase64Utf8(mock.files.get('progress.json').b64));
 assert.deepEqual(stored.events.map(e => e.id).sort(), ['devA:1', 'devB:1']);
});

test('ETag 304 and unchanged digest skip redundant GitHub commits, and >1MB blob fallback works', async () => {
 const mock = createMockGithubFetch({largeFile: true});
 const client = createGithubRepoClient({owner: 'alice', repo: 'cijian-sync', token: 'good_pat', fetchImpl: mock.fetchImpl});
 let localOps = [{key: 'paper:saved:original-01', value: true, changedAt: '2026-11-27T08:00:00.000Z', operationId: 'op-1'}];

 // First write creates relax.json
 const r1 = await client.syncJsonWithMerge({
  path: 'relax.json',
  mergeRemote: remote => { localOps = mergeRelaxOps(localOps, remote?.ops || []); return localOps; },
  remoteNeedsWrite: (remote) => !remote,
  buildPayload: merged => ({version: 1, ops: merged}),
 });
 assert.equal(r1.wrote, true);
 assert.equal(mock.stats().puts, 1);

 // Second read uses Git Blobs fallback (>1MB simulation) and fetches ETag
 const readRes = await client.readJson('relax.json');
 assert.equal(readRes.exists, true);
 assert.equal(readRes.data.ops[0].key, 'paper:saved:original-01');

 // Third sync with ETag gets 304 and writes 0 commits!
 const r3 = await client.syncJsonWithMerge({
  path: 'relax.json',
  etag: readRes.etag,
  mergeRemote: () => localOps,
  remoteNeedsWrite: (_remote, isNotModified) => !isNotModified,
  buildPayload: merged => ({version: 1, ops: merged}),
 });
 assert.equal(r3.skipped, true);
 assert.equal(r3.wrote, false);
 assert.equal(mock.stats().puts, 1);
});

test('public/index.html contains zero ChatGPT sign-in links and no root-relative asset paths', () => {
 const html = fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
 assert.ok(!html.includes('/signin-with-chatgpt'), 'index.html should not hardcode ChatGPT sign-in');
 assert.ok(html.includes('id="github-auth-dialog"'), 'index.html must include GitHub auth dialog');
 assert.ok(!/(?:href|src)=["']\/[^/]/.test(html), 'index.html must use relative asset paths for GitHub Pages subpath hosting');
});
