import test from 'node:test';
import assert from 'node:assert/strict';
import {cleanupBatchSenses,dailyReviewPlan} from '../public/core.js';
const cards=[{id:'a',wordId:'wa'},{id:'b',wordId:'wb'},{id:'new',wordId:'wn'},{id:'future',wordId:'wf'}];
const words=cards.map(c=>({id:c.wordId,word:'bonjour',review:{suggestedDate:c.id==='future'?'2026-11-10':'2026-10-01'}}));
const batch={startedAt:'2026-11-05T06:11:56.000Z',senseIds:['a','b','future']};
const event=(id,extra={})=>({id,sessionId:'q',cardId:'a',wordId:'wa',at:'2026-11-05T08:00:00.000Z',correct:true,...extra});
const options={words,batch,today:'2026-11-06'};
test('only the original backlog joins, not new senses or original future tasks',()=>{
 assert.deepEqual([...cleanupBatchSenses(cards,options)],['a','b']);
 assert.equal(cleanupBatchSenses(cards,{...options,today:'2026-11-04'}).size,0);
});
test('real wrong or assisted review ends the temporary priority, but plans do not',()=>{
 for(const extra of [{correct:false},{lookupUsed:true},{type:'reading-review',cardId:undefined,senseId:'a',outcome:'understood'}])assert.deepEqual([...cleanupBatchSenses(cards,{...options,events:[event('done',extra)]})],['b']);
 assert.deepEqual([...cleanupBatchSenses(cards,{...options,events:[event('plan',{type:'reading-plan',senseId:'a'})]})],['a','b']);
});
test('finishing the original batch does not enroll the next review cycle or restart tomorrow',()=>{
 const events=[event('done-a'),event('done-b',{cardId:'b',wordId:'wb'})];
 for(const today of ['2026-11-06','2026-11-10','2026-12-01'])assert.equal(cleanupBatchSenses(cards,{...options,events,today}).size,0);
});
test('midnight reconstruction keeps daily cohort fixed while current tasks disappear on completion',()=>{
 const events=[event('done')];
 assert.deepEqual([...cleanupBatchSenses(cards,{...options,events,today:'2026-11-05'})],['a','b']);
 assert.deepEqual([...cleanupBatchSenses(cards,{...options,events,today:'2026-11-06'})],['b']);
});
test('already done before launch and current mastered words are excluded without invented results',()=>{
 const events=[event('earlier',{at:'2026-11-05T04:00:00Z'})],masteredOps=[{wordId:'wb',saved:true,changedAt:'2026-11-05T07:00:00Z'}];
 assert.equal(cleanupBatchSenses(cards,{...options,events,masteredOps}).size,0);
 assert.equal(events.length,1);
});
test('once batch is spent, the original difficulty-first order returns, even when basic words exist',()=>{
 const a={id:'not-enrolled-a',wordId:'wa'},b={id:'not-enrolled-b',wordId:'wb'};
 const events=[event('old',{cardId:a.id,at:'2026-11-04T03:00:00Z',correct:false})];
 const plan=dailyReviewPlan([b,a],{words,events,today:'2026-11-06'});
 assert.deepEqual(plan.items.map(r=>r.card.id),[a.id,b.id]);
});

test('the actual fixed batch restores normal difficulty priority after both senses have been reviewed',async()=>{
 const {REVIEW_CLEANUP}=await import('../public/review-cleanup.js');
 const [first,second]=REVIEW_CLEANUP.senseIds;
 const cs=[{id:first,wordId:'x'},{id:second,wordId:'y'}];
 const ws=[{id:'x',word:'un désaccord',review:{suggestedDate:'2026-10-01'}},{id:'y',word:'bonjour',review:{suggestedDate:'2026-10-01'}}];
 const es=[event('difficult',{cardId:first,wordId:'x',correct:false}),event('simple',{cardId:second,wordId:'y',correct:true})];
 const plan=dailyReviewPlan(cs,{words:ws,events:es,today:'2026-11-10'});
 assert.equal(plan.cleanup.remainingAtDayStart,0);
 assert.equal(plan.items[0].card.id,first);
});
