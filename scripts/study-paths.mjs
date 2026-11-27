import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(__dirname, '..');

export function resolveStudyRoot(repoRoot = REPO_ROOT) {
  const candidates = [];
  const envRoot = (process.env.CIJIAN_STUDY_ROOT || '').trim();
  if (envRoot) {
    candidates.push(envRoot.startsWith('~') ? path.join(os.homedir(), envRoot.slice(1)) : envRoot);
  }
  candidates.push(path.resolve(repoRoot, '..', '..'));
  candidates.push(path.join(os.homedir(), 'Documents', 'University', '2thSemester', '法语'));

  const seen = new Set();
  for (const cand of candidates) {
    const resolved = path.resolve(cand);
    if (seen.has(resolved)) continue;
    seen.add(resolved);
    if (fs.existsSync(path.join(resolved, '单词库.md'))) {
      return resolved;
    }
  }
  throw new Error(
    "Could not locate study root containing '单词库.md'. Set CIJIAN_STUDY_ROOT to your French study directory."
  );
}
