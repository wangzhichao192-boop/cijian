import test from 'node:test';
import assert from 'node:assert/strict';
import {REVIEW_INTERVALS,reviewSchedule,reviewStageLabel,dailyReviewPlan,makeRound,reviewEvents,dayKey} from '../public/core.js';

const card={id:'sense-a',wordId:'word-a',revision:1},word={id:'word-a'};
const add=(day,n)=>dayKey(new Date(Date.parse(day+'T12:00:00+08:00')+n*86400000));
const answer=(day,extra={})=>({id:'quiz:'+day,wordId:card.wordId,cardId:card.id,senseId:card.id,revision:1,at:day+'T04:00:00Z',correct:true,lookupUsed:false,...extra});
function history(count=9){
 const events=[];let day='2026-01-01';
 for(let i=0;i<count;i++){events.push(answer(day));if(i<REVIEW_INTERVALS.length)day=add(day,REVIEW_INTERVALS[i]);}
 return events;
}
test('eight distinct waits require nine qualifying successes; the second 60-day review is final',()=>{
 const events=history(),snapshot=JSON.stringify(events);
 for(let i=0;i<8;i++){
  const r=reviewSchedule(card,word,events.slice(0,i+1));
  assert.equal(r.stage,i);assert.equal(r.interval,[3,7,14,14,30,30,60,60][i]);
  assert.equal(r.due,dayKey(new Date(events[i+1].at)));assert.equal(r.completed,false);
  assert.equal(r.finalRound,i===7);
 }
 const before=reviewSchedule(card,word,events.slice(0,8)),finalDay=dayKey(new Date(events[8].at));
 assert.equal(reviewStageLabel(before,add(finalDay,-1)),'');
 assert.match(reviewStageLabel(before,finalDay),/最后一轮/);
 const complete=reviewSchedule(card,word,events);
 assert.equal(complete.stage,8);assert.equal(complete.due,null);assert.equal(complete.completed,true);
 assert.match(reviewStageLabel(complete,finalDay),/不再自动安排/);
 assert.equal(JSON.stringify(events),snapshot);
});
test('early and same-day successes do not skip repeated waits or complete the last round',()=>{
 const events=history(8),r=reviewSchedule(card,word,events),early=answer(add(r.due,-1));
 assert.equal(reviewSchedule(card,word,[...events,early]).completed,false);
 assert.equal(reviewSchedule(card,word,[...events,early]).due,r.due);
 const duplicate={...events.at(-1),id:'same-day',at:events.at(-1).at.replace('04:','06:')};
 assert.equal(reviewSchedule(card,word,[...events,duplicate]).stage,7);
 assert.equal(reviewSchedule(card,word,[...events,events.at(-1)]).stage,7);
});
test('completed senses leave daily and free queues, remain explicitly selectable, and do not retire other senses',()=>{
 const events=history(),other={...card,id:'sense-b'},today=add(dayKey(new Date(events.at(-1).at)),1),options={words:[word],events,today};
 const plan=dailyReviewPlan([card,other],options);
 assert.deepEqual(plan.items.map(r=>r.card.id),[other.id]);
 assert.deepEqual(makeRound([card,other],{...options,seed:today,mode:'free'}),[other.id]);
 assert.deepEqual(makeRound([card],{...options,seed:today,mode:'single',ids:[card.id]}),[card.id]);
 assert.equal(reviewSchedule(card,word,[...events,answer(today)]).completed,true);
});
test('wrong answers, help and forgetting reopen only the affected completed sense; same-day correction cannot graduate',()=>{
 const original=history(),today=add(dayKey(new Date(original.at(-1).at)),1);
 for(const event of [answer(today,{correct:false}),answer(today,{lookupUsed:true}),{id:'forgot',wordId:word.id,senseId:card.id,type:'self-reported-forgot',at:today+'T04:00:00Z'}]){
  const events=[...original,event],r=reviewSchedule(card,word,events);
  assert.equal(r.completed,false);assert.equal(r.stage,-1);assert.equal(r.due,add(today,1));
  assert.equal(reviewSchedule(card,word,[...events,answer(today,{id:'retry',at:today+'T06:00:00Z'})]).stage,-1);
  assert.equal(reviewSchedule(card,word,[...events,answer(add(today,1))]).stage,0);
 }
 const state=reviewSchedule(card,word,reviewEvents(original,original));assert.equal(state.completed,true);
});
test('reading can finish the last round, assignments cannot, and assisted reading resets',()=>{
 const events=history(8),due=reviewSchedule(card,word,events).due;
 const reading={id:'reading',type:'reading-review',wordId:word.id,senseId:card.id,at:due+'T04:00:00Z',outcome:'understood'};
 assert.equal(reviewSchedule(card,word,[...events,reading]).completed,true);
 assert.equal(reviewSchedule(card,word,[...events,{...reading,type:'reading-plan',action:'assign'}]).stage,7);
 assert.equal(reviewSchedule(card,word,[...events,{...reading,outcome:'assisted'}]).stage,-1);
});
test('pressure extends every distinct success stage including both 60-day waits, capped at 120',()=>{
 for(const [n,factor,first] of [[200,1,3],[201,1.5,5],[500,1.5,5],[501,2,8]]){
  const fillers=Array.from({length:n-1},(_,i)=>({id:'f'+i,wordId:'f'+i}));
  const cards=[card,...fillers],words=[word,...fillers.map(c=>({id:c.wordId}))];
  for(let count=1;count<=8;count++){
   const events=history(count),base=reviewSchedule(card,word,events),today='2027-12-01';
   const plan=dailyReviewPlan(cards,{words,events,today}),row=[...plan.items,...plan.overflow].find(r=>r.card.id===card.id);
   const days=count===1?first:Math.ceil(base.interval*factor);
   assert.equal(plan.adaptive.factor,factor);assert.equal(row.due,add(dayKey(new Date(events.at(-1).at)),days));
   assert.equal(row.stage,count-1);assert.equal(row.finalRound,count===8);
   const next=dailyReviewPlan(cards,{words,events,today:'2027-12-02'});
   assert.equal([...next.items,...next.overflow].find(r=>r.card.id===card.id).due,row.due,'date never drifts with today');
  }
 }
});
test('after retirement, another sense still fills one slot and completed work never refills the cohort',()=>{
 const before=history(8),today=reviewSchedule(card,word,before).due;
 const fillers=Array.from({length:105},(_,i)=>({id:'f'+i,wordId:'f'+i})),cards=[card,...fillers],words=[word,...fillers.map(c=>({id:c.wordId}))];
 const opening=dailyReviewPlan(cards,{words,events:before,today});assert.equal(opening.items.length,100);
 const after=dailyReviewPlan(cards,{words,events:history(),today});
 assert.equal(after.completedCount,1);assert.equal(after.items.length,99);
 assert.deepEqual(after.items.map(r=>r.card.id),opening.items.filter(r=>r.card.id!==card.id).map(r=>r.card.id));
});

test('early reading success starts the next wait on the Shanghai completion day',()=>{
 const prior=answer('2026-11-18'),read={id:'early-read',type:'reading-review',wordId:word.id,senseId:card.id,at:'2026-11-18T16:00:00Z',outcome:'understood'};
 assert.equal(reviewSchedule(card,word,[prior]).due,'2026-11-21');
 for(const early of [read,{...read,reviewAhead:true}]){
  const result=reviewSchedule(card,word,[prior,early]);
  assert.equal(result.stage,1);assert.equal(result.due,'2026-11-26');
 }
 const quiz=answer('2026-11-19'),laterRead={...read,at:'2026-11-19T05:00:00Z'};
 assert.equal(reviewSchedule(card,word,[prior,quiz,laterRead]).stage,1);
 assert.equal(reviewSchedule(card,word,[prior,read,quiz,laterRead]).stage,1);
 assert.equal(reviewSchedule(card,word,[prior,{...quiz,correct:false},laterRead]).due,'2026-11-20');
 const legacy=reviewSchedule(card,word,[answer('2026-11-17'),{...read,at:'2026-11-18T04:00:00Z'}]);
 assert.equal(legacy.stage,0);assert.equal(legacy.due,'2026-11-20');
});
