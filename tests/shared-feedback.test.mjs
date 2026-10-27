import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {reviewSchedule,reviewEvents,firstToday,completedSenses,validateBackup} from '../public/core.js';
const read=name=>JSON.parse(fs.readFileSync(new URL('../public/'+name,import.meta.url)));
const data=read('data.json'),history=read('card-history.json');
test('a reported weakness reaches the shared queue without fabricating a quiz or completed reading',()=>{
 const reports=data.reviewEvents.filter(e=>e.sessionId==='D006-20261027');
 assert.equal(reports.length,12);
 const checked=validateBackup({version:1,events:reports,favorites:[]},data.cards,data.words,history).events;
 assert.equal(reviewEvents(checked,reports).length,12);
 assert.equal(firstToday(checked,'2026-10-27').length,0);
 assert.equal(completedSenses(checked,'2026-10-27').size,0);
 for(const e of checked){
  assert.equal(e.type,'self-reported-forgot');assert.equal(e.correct,undefined);assert.equal(e.cardId,undefined);
  const card=data.cards.find(c=>c.wordId===e.wordId&&(c.senseId||c.id)===e.senseId);
  assert.equal(reviewSchedule(card,data.words.find(w=>w.id===e.wordId),checked).due,'2026-10-28');
 }
 const spatial=checked.find(e=>e.wordId==='V0225'),open=checked.find(e=>e.wordId==='V0566');
 assert.equal(spatial.senseId,'V0225-spatial-01');assert.equal(open.senseId,'V0566-open-01');
 for(const [wid,untested] of [['V0225','V0225-meaning-01'],['V0566','V0566-meaning-01']]){
  const c=data.cards.find(c=>c.id===untested),w=data.words.find(w=>w.id===wid);
  assert.deepEqual(reviewSchedule(c,w,checked),reviewSchedule(c,w,[]));
 }
});
