import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {renderEncounters} from '../public/encounters.js';
const data=JSON.parse(readFileSync(new URL('../public/data.json',import.meta.url)));
const word=id=>data.words.find(w=>w.id===id);
test('source locations resolve to real paragraphs and do not duplicate',()=>{
 for(const w of data.words){const keys=new Set();for(const loc of w.encounters){const a=data.articles.find(a=>a.id===loc.articleId);assert.ok(a?.paragraphs[loc.paragraph]);const key=loc.articleId+':'+loc.paragraph;assert.ok(!keys.has(key));keys.add(key);}}
});
test('documented noun and verb homographs retain different original passages',()=>{
 const locations=id=>word(id).encounters.filter(x=>x.articleId==='r01').map(x=>x.paragraph);
 assert.deepEqual(locations('V0488'),[1,2,4]);
 assert.deepEqual(locations('V0489'),[3]);
 assert.deepEqual(locations('V0738'),[0]);
 assert.deepEqual(locations('V0699'),[]);
});
test('material locations do not become personal learning or quiz attempts',()=>{
 const html=renderEncounters(word('V0866'),data,[]);
 assert.ok(html.includes('待学习材料'));
 assert.ok(!html.includes('最近网站作答'));
 const snapshot=JSON.stringify(data.learningEvents);renderEncounters(word('V0866'),data,[]);assert.equal(JSON.stringify(data.learningEvents),snapshot);
});
