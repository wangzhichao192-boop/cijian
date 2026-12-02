/**
 * Build the pure-static GitHub Pages deploy bundle into `_site/`.
 * - Regenerates all per-article / per-topic / word / sentence shards via build-reader.mjs
 * - Copies `public/` into `_site/` while excluding unreferenced legacy monolithic JSONs
 *   (`reader-data.json` 23 MB & `reader-help.json` 8 MB) so Pages deploys stay fast & lean.
 * - Adds `.nojekyll` so GitHub Pages serves all static files verbatim.
 */
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';

const ROOT = path.resolve(new URL('..', import.meta.url).pathname);
const PUBLIC_DIR = path.join(ROOT, 'public');
const OUT_DIR = path.join(ROOT, '_site');
const EXCLUDE_TOP = new Set(['reader-data.json', 'reader-help.json', 'word-knowledge.json', 'study-data.json', '.DS_Store']);

if (!process.argv.includes('--skip-reader-build')) {
 execFileSync(process.execPath, [path.join(ROOT, 'scripts/build-reader.mjs')], {
  cwd: ROOT,
  stdio: 'inherit',
 });
}

fs.rmSync(OUT_DIR, {recursive: true, force: true});
fs.mkdirSync(OUT_DIR, {recursive: true});

let fileCount = 0;
let totalBytes = 0;

function copyTree(srcDir, dstDir, isTop = false) {
 fs.mkdirSync(dstDir, {recursive: true});
 for (const entry of fs.readdirSync(srcDir, {withFileTypes: true})) {
  if (entry.name === '.DS_Store') continue;
  if (isTop && EXCLUDE_TOP.has(entry.name)) continue;
  const srcPath = path.join(srcDir, entry.name);
  const dstPath = path.join(dstDir, entry.name);
  if (entry.isDirectory()) {
   copyTree(srcPath, dstPath, false);
  } else if (entry.isFile()) {
   fs.copyFileSync(srcPath, dstPath);
   fileCount++;
   totalBytes += fs.statSync(dstPath).size;
  }
 }
}

copyTree(PUBLIC_DIR, OUT_DIR, true);
fs.writeFileSync(path.join(OUT_DIR, '.nojekyll'), '');

// Sanity assertions for required static assets
const required = [
 'index.html',
 'app.js',
 'sync.js',
 'github-sync.js',
 'github-auth-ui.js',
 'data.json',
 'study-core.json',
 'study-shards/0.json',
 'lookup-index.json',
 'word-help/0.json',
 'glossary.json',
 'audio-index.json',
 'build-meta.json',
 'article-help/topic-body.json',
 'audio/drama-ep01-part1.mp3',
];
for (const rel of required) {
 const full = path.join(OUT_DIR, rel);
 if (!fs.existsSync(full)) throw new Error(`Missing required Pages artifact: ${rel}`);
}

console.log(JSON.stringify({
 status: 'PAGES_BUILD_OK',
 outDir: '_site',
 files: fileCount,
 sizeMB: Number((totalBytes / (1024 * 1024)).toFixed(2)),
 excludedLegacyBundles: ['reader-data.json', 'reader-help.json', 'word-knowledge.json', 'study-data.json'],
}));
