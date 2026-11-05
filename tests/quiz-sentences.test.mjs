import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {targetStart,makeContextEngine,tokens,sentences} from '../public/context.js';
import {validateBackup,reviewSchedule} from '../public/core.js';
import {migrateQuestionOrders} from '../public/quiz-round.js';
const read=name=>JSON.parse(fs.readFileSync(new URL('../public/'+name,import.meta.url)));
const data=read('data.json'),reader=read('reader-data.json'),history=read('card-history.json');
test('all live questions have sentences and new contexts differ from reading texts',()=>{
 const readings=new Set(Object.values(reader.articles).flatMap(ps=>ps.flatMap(p=>p.sentences.map(s=>s.fr))));
 const engine=makeContextEngine(data,reader.glossary,reader.lexicon,reader.curated);
 for(const c of data.cards){
  assert.notEqual(c.kind,'word',c.id);assert.match(c.example,/[.!?…]$/u,c.id);
  const at=targetStart(c.example,c.target);assert.ok(at>=0,c.id);
  assert.ok(c.translation&&new Set([c.answer,...c.distractors]).size===4,c.id);
  if(!c.quizOnly)continue;
  assert.ok(!readings.has(c.example),c.id);assert.ok(c.revision>=(c.id.includes('-reference-')?1:2),c.id);
  const unit=sentences(c.example).find(s=>at>=s.start&&at<s.end);
  const t=tokens(unit.text).find(t=>t.start<at-unit.start+c.target.length&&t.end>at-unit.start);
  const r=engine.resolve(unit.text,t.text,t.start);
  assert.equal(r.wordId,c.wordId,c.id);assert.equal(r.meaning,c.answer,c.id);
  assert.equal(reader.translations[c.example],c.translation,c.id);
 }
});
test('short targets match whole forms instead of letters inside other words',()=>{
 assert.equal(targetStart('Ma voisine a deux chats.','a'),11);
 assert.equal(targetStart("J'en ai encore.",'en'),2);
 assert.equal(targetStart('Le village est calme.','Il'),-1);
});
test('historical word-only events keep their original version, answer and event type',()=>{
 for(const c of history.filter(c=>c.kind==='word')){
  const event={id:'old-'+c.id,sessionId:'old',cardId:c.id,revision:c.revision,wordId:c.wordId,
   at:'2026-10-24T01:00:00.000Z',choice:c.answer,correct:true,type:'word-meaning-choice'};
  const checked=validateBackup({version:1,events:[event],favorites:[]},data.cards,data.words,history);
  assert.equal(checked.events[0].type,'word-meaning-choice');assert.equal(checked.events[0].example,c.example);
  assert.equal(checked.events[0].answer,c.answer);assert.equal(checked.events[0].correct,true);
 }
});
test('an in-progress round keeps completed history and upgrades only pending choices',()=>{
 const old=history.find(c=>c.kind==='word'),current=data.cards.find(c=>c.id===old.id);
 const order=[old.distractors[1],old.answer,old.distractors[0],old.distractors[2]];
 const done=migrateQuestionOrders([old.id],[order],[{revision:old.revision}],data.cards,history);
 assert.deepEqual(done,[order]);
 const pending=migrateQuestionOrders([old.id],[order],[],data.cards,history);
 assert.equal(pending[0][1],current.answer);
 assert.deepEqual(new Set(pending[0]),new Set([current.answer,...current.distractors]));
 assert.equal(migrateQuestionOrders([old.id],[['fake',...old.distractors]],[],data.cards,history),null);
});
test('explicit compatible revisions retain due progress without regrading old answers',()=>{
 const old=history.find(c=>c.kind==='word'),current=data.cards.find(c=>c.id===old.id);
 const event={id:'prior',cardId:old.id,wordId:old.wordId,revision:1,type:'word-meaning-choice',
  at:'2026-10-24T01:00:00.000Z',choice:old.answer,correct:true};
 assert.equal(reviewSchedule(current,{},[event]).due,'2026-10-27');
 assert.equal(event.choice,old.answer);
 assert.equal(reviewSchedule({...current,id:'another-sense'}, {},[event]).last,null);
});
