/**
 * Pull `progress.json` from your private GitHub sync repository so local maintenance
 * (`python3 scripts/import-reviews.py <file>`) works completely without GPT MCP.
 *
 * Usage:
 *   GITHUB_TOKEN=github_pat_... CIJIAN_SYNC_REPO=username/cijian-sync \
 *     node scripts/pull-github-progress.mjs [output.json]
 */
import fs from 'node:fs';
import path from 'node:path';
import {createGithubRepoClient, parseRepoSlug} from '../public/github-sync.js';

const token = process.env.GITHUB_TOKEN || '';
const repoArg = process.env.CIJIAN_SYNC_REPO || process.argv[2] || '';
const outFile = process.env.CIJIAN_SYNC_REPO ? (process.argv[2] || 'work/github-progress-snapshot.json') : (process.argv[3] || 'work/github-progress-snapshot.json');

const parsed = parseRepoSlug(repoArg);
if (!token || !parsed) {
 console.error('Usage: GITHUB_TOKEN=<pat> CIJIAN_SYNC_REPO=<owner/repo> node scripts/pull-github-progress.mjs [out.json]');
 process.exit(1);
}

const client = createGithubRepoClient({owner: parsed.owner, repo: parsed.repo, token});
const info = await client.verify();
const clientWithBranch = createGithubRepoClient({owner: info.owner, repo: info.repo, branch: info.branch, token});
const res = await clientWithBranch.readJson('progress.json');
if (!res.exists || !res.data) {
 console.error(`progress.json not found in ${info.owner}/${info.repo} (${info.branch})`);
 process.exit(1);
}

fs.mkdirSync(path.dirname(outFile), {recursive: true});
fs.writeFileSync(outFile, JSON.stringify(res.data, null, 2) + '\n');
console.log(JSON.stringify({
 saved: outFile,
 repo: `${info.owner}/${info.repo}`,
 branch: info.branch,
 events: (res.data.events || []).length,
 favoriteOps: (res.data.favoriteOps || []).length,
 masteredOps: (res.data.masteredOps || []).length,
}));
