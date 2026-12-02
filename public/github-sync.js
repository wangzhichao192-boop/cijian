// GitHub Private Repository Sync Engine (zero dependencies, browser-native).
// Token stays strictly in the owner's browser localStorage and talks directly to api.github.com.

export const GITHUB_AUTH_KEY = 'cijian.github.auth.v1';
export const GITHUB_AUTH_EVENT = 'cijian:github-auth-changed';
const DEFAULT_API_BASE = 'https://api.github.com';

export function encodeBase64Utf8(str) {
 const bytes = new TextEncoder().encode(String(str));
 let binary = '';
 const chunk = 0x8000;
 for (let i = 0; i < bytes.length; i += chunk) {
  binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
 }
 return btoa(binary);
}

export function decodeBase64Utf8(b64) {
 const clean = String(b64 || '').replace(/\s+/g, '');
 const binary = atob(clean);
 const bytes = new Uint8Array(binary.length);
 for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
 return new TextDecoder('utf-8').decode(bytes);
}

export function parseRepoSlug(input) {
 const raw = String(input || '').trim()
  .replace(/^https?:\/\/github\.com\//i, '')
  .replace(/\.git$/i, '')
  .replace(/^\/+|\/+$/g, '');
 const parts = raw.split('/');
 if (parts.length !== 2) return null;
 const [owner, repo] = parts;
 const validOwner = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/;
 const validRepo = /^[A-Za-z0-9._-]+$/;
 if (!validOwner.test(owner) || !validRepo.test(repo) || repo === '.' || repo === '..') return null;
 return {owner, repo, slug: `${owner}/${repo}`};
}

export function loadGithubAuth() {
 if (typeof localStorage === 'undefined') return null;
 try {
  const raw = JSON.parse(localStorage.getItem(GITHUB_AUTH_KEY) || 'null');
  if (!raw || typeof raw !== 'object') return null;
  const parsed = parseRepoSlug(`${raw.owner || ''}/${raw.repo || ''}`);
  if (!parsed || typeof raw.token !== 'string' || !raw.token.trim()) return null;
  return {
   owner: parsed.owner,
   repo: parsed.repo,
   slug: parsed.slug,
   branch: typeof raw.branch === 'string' && raw.branch.trim() ? raw.branch.trim() : 'main',
   token: raw.token.trim(),
   isPrivate: raw.isPrivate !== false,
   userLogin: typeof raw.userLogin === 'string' ? raw.userLogin : '',
  };
 } catch {
  return null;
 }
}

export function saveGithubAuth(cfg) {
 const parsed = parseRepoSlug(cfg.slug || `${cfg.owner || ''}/${cfg.repo || ''}`);
 if (!parsed) throw Error('仓库格式请填 用户名/仓库名（例如 alice/cijian-sync）。');
 const token = String(cfg.token || '').trim();
 if (!token) throw Error('请填入 GitHub Fine-grained Token。');
 const record = {
  owner: parsed.owner,
  repo: parsed.repo,
  branch: String(cfg.branch || 'main').trim() || 'main',
  token,
  isPrivate: cfg.isPrivate !== false,
  userLogin: String(cfg.userLogin || '').trim(),
 };
 localStorage.setItem(GITHUB_AUTH_KEY, JSON.stringify(record));
 if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(GITHUB_AUTH_EVENT, {detail: loadGithubAuth()}));
 return loadGithubAuth();
}

export function clearGithubAuth() {
 if (typeof localStorage !== 'undefined') {
  try { localStorage.removeItem(GITHUB_AUTH_KEY); } catch {}
 }
 if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(GITHUB_AUTH_EVENT, {detail: null}));
}

export function isStaticHosting() {
 if (typeof location === 'undefined') return false;
 if (typeof window !== 'undefined' && window.__CIJIAN_SYNC_MODE__ === 'github') return true;
 if (typeof window !== 'undefined' && window.__CIJIAN_SYNC_MODE__ === 'api') return false;
 const host = location.hostname.toLowerCase();
 if (location.protocol === 'file:') return true;
 if (host.endsWith('.github.io')) return true;
 if (new URLSearchParams(location.search).get('sync') === 'github') return true;
 return false;
}

export function resolveGithubApiBase() {
 if (typeof window !== 'undefined' && ['127.0.0.1', 'localhost'].includes(location.hostname) && window.__CIJIAN_GH_API_BASE__) {
  return String(window.__CIJIAN_GH_API_BASE__).replace(/\/+$/, '');
 }
 return DEFAULT_API_BASE;
}

function encodePathSegments(path) {
 return String(path).split('/').filter(Boolean).map(encodeURIComponent).join('/');
}

export function createGithubRepoClient({owner, repo, branch = 'main', token, apiBase = DEFAULT_API_BASE, fetchImpl = (...args) => globalThis.fetch(...args)}) {
 const base = String(apiBase || DEFAULT_API_BASE).replace(/\/+$/, '');
 const cleanToken = String(token || '').trim();
 const repoUrl = `${base}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
 const headers = (extra = {}) => ({
  Accept: 'application/vnd.github+json',
  Authorization: `Bearer ${cleanToken}`,
  'X-GitHub-Api-Version': '2022-11-28',
  ...extra,
 });

 async function ghFetch(url, options = {}) {
  if (/[^\x21-\x7E]/.test(cleanToken)) {
   throw Error('Token 只能包含英文、数字和下划线，请确认没有混入空格、换行或中文字符。');
  }
  try {
   const res = await fetchImpl(url, {
    ...options,
    cache: 'no-store',
    headers: headers(options.headers || {}),
    signal: options.signal || (typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(20000) : undefined),
   });
   return res;
  } catch (err) {
   if (err?.name === 'TimeoutError' || err?.name === 'AbortError') {
    throw Error('连接 GitHub 超时，请检查网络或代理后重试。');
   }
   throw Error(`连接 GitHub 失败（${err?.message || '网络异常'}），请确认当前网络能访问 api.github.com 后重试。`);
  }
 }

 async function verify() {
  const res = await ghFetch(repoUrl);
  const body = await res.json().catch(() => ({}));
  if (res.status === 401) throw Error('Token 无效或已过期，请检查后重新粘贴。');
  if (res.status === 403) throw Error('Token 权限不足，请确认已勾选该仓库的 Contents 读写权限。');
  if (res.status === 404) throw Error(`找不到仓库 ${owner}/${repo}，或 Token 未授权访问该私有仓库。`);
  if (!res.ok) throw Error(body.message || `GitHub 验证失败（HTTP ${res.status}）。`);
  if (body.permissions && body.permissions.push === false) {
   throw Error('当前 Token 只有只读权限，请将 Contents 权限改为 Read and write。');
  }
  let userLogin = '';
  try {
   const uRes = await ghFetch(`${base}/user`);
   if (uRes.ok) {
    const u = await uRes.json().catch(() => null);
    if (u?.login) userLogin = u.login;
   }
  } catch {
   // Repo-scoped fine-grained PATs often do not have /user read access; this is expected.
  }
  return {
   owner: body.owner?.login || owner,
   repo: body.name || repo,
   branch: body.default_branch || branch || 'main',
   isPrivate: !!body.private,
   userLogin,
  };
 }

 async function readJson(path, {etag = null} = {}) {
  const url = `${repoUrl}/contents/${encodePathSegments(path)}?ref=${encodeURIComponent(branch)}`;
  const extra = etag ? {'If-None-Match': etag} : {};
  const res = await ghFetch(url, {headers: extra});
  if (res.status === 304) return {notModified: true, exists: true, sha: null, etag, data: null};
  if (res.status === 404) return {notModified: false, exists: false, sha: null, etag: null, data: null};
  if (res.status === 401) throw Error('GitHub Token 已失效，请重新登录。');
  if (res.status === 403) throw Error('GitHub 拒绝访问，请检查 Token 权限或请求频率。');
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw Error(body.message || `读取 ${path} 失败（HTTP ${res.status}）。`);

  let text = '';
  if (typeof body.content === 'string' && body.content.trim()) {
   text = decodeBase64Utf8(body.content);
  } else if (body.sha) {
   // GitHub Contents API omits inline content for files > 1 MB; fallback to Git Blobs API (up to 100 MB).
   const blobRes = await ghFetch(`${repoUrl}/git/blobs/${encodeURIComponent(body.sha)}`);
   const blob = await blobRes.json().catch(() => ({}));
   if (!blobRes.ok || typeof blob.content !== 'string') {
    throw Error(blob.message || `读取大文件 ${path} 失败。`);
   }
   text = decodeBase64Utf8(blob.content);
  }
  let data = null;
  if (text.trim()) {
   try {
    data = JSON.parse(text);
   } catch {
    throw Error(`云端 ${path} 不是有效的 JSON，已停止覆盖以保护数据。`);
   }
  }
  return {
   notModified: false,
   exists: true,
   sha: body.sha || null,
   etag: res.headers?.get?.('etag') || null,
   data,
  };
 }

 async function writeJson(path, dataObj, {sha = null, message = `sync ${path}`} = {}) {
  const url = `${repoUrl}/contents/${encodePathSegments(path)}`;
  const payload = {
   message,
   content: encodeBase64Utf8(JSON.stringify(dataObj, null, 2) + '\n'),
   branch,
   ...(sha ? {sha} : {}),
  };
  const res = await ghFetch(url, {
   method: 'PUT',
   headers: {'Content-Type': 'application/json'},
   body: JSON.stringify(payload),
  });
  if (res.status === 409 || res.status === 422) {
   return {conflict: true, sha: null, etag: null};
  }
  if (res.status === 401) throw Error('GitHub Token 已失效，请重新登录。');
  if (res.status === 403) throw Error('Token 缺少写入权限，请确认 Contents 权限为 Read and write。');
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw Error(body.message || `保存 ${path} 失败（HTTP ${res.status}）。`);
  return {
   conflict: false,
   sha: body.content?.sha || null,
   etag: res.headers?.get?.('etag') || null,
  };
 }

 async function syncJsonWithMerge({path, mergeRemote, buildPayload, remoteNeedsWrite, commitMessage, etag = null, maxRetries = 3}) {
  let currentEtag = etag;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
   const fetched = await readJson(path, {etag: attempt === 0 ? currentEtag : null});
   if (fetched.notModified) {
    const stillDirty = remoteNeedsWrite(null, true);
    if (!stillDirty) return {skipped: true, wrote: false, sha: null, etag: currentEtag};
    // Local changes exist; re-fetch without ETag to obtain the latest sha before writing.
    currentEtag = null;
    continue;
   }
   const merged = await mergeRemote(fetched.data);
   if (!remoteNeedsWrite(fetched.data, false, merged)) {
    return {skipped: false, wrote: false, sha: fetched.sha, etag: fetched.etag, merged};
   }
   const payload = buildPayload(merged);
   const written = await writeJson(path, payload, {sha: fetched.sha, message: commitMessage});
   if (!written.conflict) {
    return {skipped: false, wrote: true, sha: written.sha, etag: null, merged};
   }
   currentEtag = null;
  }
  throw Error('多设备同时写入冲突，请稍后点云朵重试（本机数据安全）。');
 }

 return {
  accountId: `github:${owner}/${repo}`,
  verify,
  readJson,
  writeJson,
  syncJsonWithMerge,
 };
}
