import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const data=JSON.parse(fs.readFileSync(new URL('../public/data.json',import.meta.url)));
const reader=JSON.parse(fs.readFileSync(new URL('../public/reader-data.json',import.meta.url)));
const vocabulary=fs.readFileSync(new URL('../../../单词库.md',import.meta.url),'utf8');

test('every personal word has an authored construction and a translated fixed example',()=>{
 const ids=[...vocabulary.matchAll(/^### .+ · (V\d+)/gm)].map(m=>m[1]);
 assert.deepEqual(Object.keys(reader.wordLexicon).filter(id=>!data.words.find(w=>w.id===id)?.referenceOnly).sort(),ids.sort());
 assert.equal(reader.coverage.personalEntries,ids.length);
 for(const w of data.words) {
  const k=reader.wordLexicon[w.id];
  assert.deepEqual(k.wordIds,[w.id]);
  assert.ok(k.uses.length,w.id);
  for(const u of k.uses)assert.ok(u.title&&u.pattern&&u.explain,w.id);
  assert.ok(k.examples.length,w.id);
  for(const e of k.examples)assert.ok(e.fr&&e.zh&&!e.zh.startsWith('阅读语境'),w.id);
  assert.ok(!('correct' in k)&&!('learned' in k)&&!('due' in k),w.id);
 }
 assert.equal((vocabulary.match(/<!-- cijian-usage:start -->/g)||[]).length,ids.length);
});

test('homographs keep their own meanings and disagreement explains its complements',()=>{
 const entry=id=>reader.wordLexicon[id];
 assert.match(entry('V0365').summary,/费/);
 assert.match(entry('V0366').summary,/新鲜|凉/);
 assert.match(entry('V1078').summary,/职位|岗位/);
 assert.match(entry('V1230').summary,/邮/);
 const patterns=entry('V0964').uses.map(u=>u.pattern).join(' ');
 assert.match(patterns,/avec/);assert.match(patterns,/sur/);
 assert.ok(entry('V0964').examples.some(e=>/désaccord/.test(e.fr)&&e.zh));
});
