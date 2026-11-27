import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url)));
const data=read('../public/data.json'),source=read('../scripts/reading-exercises.json'),history=read('../scripts/reading-question-history.json');
test('all existing readings offer 3–5 mixed tasks followed by exactly three recall expressions',()=>{
 assert.deepEqual(data.articles.map(a=>a.id).sort(),Object.keys(source).filter(id=>/^(?:r\d+|b\d+-c\d+)$/.test(id)).sort());
 const ids=new Set();
 for(const a of data.articles){
  const items=a.exerciseItems,mixed=items.filter(q=>q.group==='mixed'),expression=items.filter(q=>q.group==='expression');
  assert.ok(mixed.length>=3&&mixed.length<=5,a.id);assert.equal(expression.length,3,a.id);
  assert.deepEqual(items.map(q=>q.group),[...mixed.map(()=> 'mixed'),...expression.map(()=> 'expression')]);
  assert.ok(new Set(mixed.map(q=>q.type)).size>=3,a.id);
  assert.deepEqual(a.paragraphs,source[a.id].paragraphs);assert.deepEqual(a.questions,items.map(q=>q.fr));
  if(history.references[a.id])assert.deepEqual(a.paragraphs,history.references[a.id].paragraphs,'Exercise edits must preserve the recorded body');
  for(const q of items){assert.ok(!ids.has(q.id));ids.add(q.id);assert.ok(q.fr&&q.zh&&q.answer.fr&&q.answer.zh);assert.ok(a.paragraphs.join('\n\n').includes(q.answer.evidence),q.id);if(q.type==='choice'){assert.equal(new Set(q.options).size,3);const index=q.answer.fr.charCodeAt(0)-65;assert.equal(q.answer.fr.slice(3),q.options[index]);}}
 }
});
