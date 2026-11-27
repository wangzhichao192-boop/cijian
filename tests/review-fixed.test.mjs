import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {FIXED_REVIEW_BATCH as batch} from '../public/review-fixed.js';
import {fixedReviewSchedule,balanceReviewDays,dailyReviewPlan,reviewSchedule,reviewEvents,senseKey,makeRound} from '../public/core.js';
const today='2026-11-12';
const entry=batch.entries[0],card={id:entry.senseId,wordId:entry.wordId,revision:1},last=entry.evidenceId?{id:entry.evidenceId,at:entry.evidenceAt,correct:true}:null;
const raw={card,due:'2026-11-01',interval:3,stage:0,last,reason:'old'};
test('the authorized batch contains exactly 233 distinct senses, evenly spread over the six requested dates',()=>{
 assert.equal(batch.entries.length,233);assert.equal(new Set(batch.entries.map(e=>e.senseId)).size,233);
 assert.deepEqual(Array.from({length:6},(_,i)=>batch.entries.filter(e=>e.date==='2026-11-'+(19+i)).length),[39,39,39,39,39,38]);
});
test('initial redistribution keeps its anchors without changing original evidence or stages',()=>{
 const snapshot=JSON.stringify(raw);
 for(const day of [today,'2026-11-18','2026-11-19','2026-11-24','2026-12-10']){
  const r=fixedReviewSchedule(raw,day);assert.equal(r.due,entry.date);assert.equal(r.baseDue,raw.due);assert.equal(r.stage,raw.stage);assert.equal(r.last,raw.last);
 }
 assert.equal(JSON.stringify(raw),snapshot);assert.equal(fixedReviewSchedule(raw,'2026-11-11'),raw);
});
test('real new evidence releases only this sense; read-only actions and reading plans cannot release it',()=>{
 for(const last of [{id:'new',at:'2026-11-12T07:10:00Z',correct:true},{id:'forgot',at:'2026-11-12T07:10:00Z',type:'self-reported-forgot'}]){
  const r={...raw,last};assert.equal(fixedReviewSchedule(r,today),r);
 }
 const r={...raw,card:{...card,id:'other',senseId:'other'}};assert.equal(fixedReviewSchedule(r,today),r);
 const p={id:'plan',type:'reading-plan',wordId:card.wordId,senseId:card.id,at:'2026-11-12T07:10:00Z'};
 const s=reviewSchedule(card,{},[...(last?[last]:[]),p]);assert.equal(fixedReviewSchedule({...s,card},today).fixedDate,entry.date);
});
test('rescheduled tasks participate in normal balancing without priority or reserved slots',()=>{
 const row=(i,fixed=false)=>({card:{id:'x'+i,wordId:'x'+i},due:'2026-11-19',last:{correct:true},interval:3,...(fixed?{fixedDate:'2026-11-19'}:{})});
 const fixed=Array.from({length:79},(_,i)=>row(i,true));const regular=row(80);
 const p=balanceReviewDays([regular,...fixed],[],'2026-11-19');assert.equal(p.items.length,40);assert.equal(p.items[0],regular);
 const next=balanceReviewDays([],fixed,'2026-11-18');assert.equal(next.items.length,20);assert.equal(next.advancedCount,20);
 const cap=balanceReviewDays([...fixed,...Array.from({length:60},(_,i)=>row(100+i))],[],'2026-11-19');assert.equal(cap.items.length,100);
});
test('initial dates remain, while tomorrow borrowing and ordinary free practice apply to the real batch',()=>{
 const data=JSON.parse(fs.readFileSync(new URL('../public/data.json',import.meta.url)));const ids=new Set(batch.entries.map(e=>e.senseId));
 const cards=data.cards.filter(c=>ids.has(senseKey(c))),words=data.words.filter(w=>cards.some(c=>c.wordId===w.id));
 const history=batch.entries.filter(e=>e.evidenceId).map(e=>({id:e.evidenceId,at:e.evidenceAt,wordId:e.wordId,senseId:e.senseId,cardId:e.senseId,correct:true}));
 const options={words,events:history};
 assert.equal(dailyReviewPlan(cards,{...options,today}).items.length,0);
 const early=dailyReviewPlan(cards,{...options,today:'2026-11-18'});assert.ok(early.items.length>0&&early.items.length<=20);assert.ok(early.items.every(r=>r.advanced&&r.fixedDate==='2026-11-19'));
 assert.equal(early.fixedBatch.protected,false);
 assert.ok(makeRound(cards,{...options,seed:today,mode:'free'}).length>0);
 assert.deepEqual(makeRound(cards,{...options,seed:today,mode:'single',ids:[cards[0].id]}),[cards[0].id]);
 const start=dailyReviewPlan(cards,{...options,today:'2026-11-19'});assert.equal(start.items.length,39);assert.ok(start.items.every(r=>r.fixedDate==='2026-11-19'));
 const done=start.items.slice(0,5).map(r=>({id:'done:'+senseKey(r.card),at:'2026-11-19T02:00:00Z',wordId:r.card.wordId,senseId:senseKey(r.card),cardId:r.card.id,correct:true}));
 const after=dailyReviewPlan(cards,{...options,events:reviewEvents(history,done),today:'2026-11-19'});assert.equal(after.items.length,34);assert.equal(after.fixedBatch.remaining,228);
 const skipped=dailyReviewPlan(cards,{...options,today:'2026-11-20'});assert.equal(skipped.items.length,58);assert.ok(skipped.items.some(r=>r.fixedDate==='2026-11-19'));
});
