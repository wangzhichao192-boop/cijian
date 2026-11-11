import test from 'node:test';
import assert from 'node:assert/strict';
import {dailyReviewPlan,reviewSchedule,senseKey} from '../public/core.js';
const today='2026-11-05';
function fixture(n){
 const cards=Array.from({length:n},(_,i)=>({id:'c'+i,wordId:'w'+i,revision:1,answer:'oui'}));
 return {cards,words:cards.map(c=>({id:c.wordId,review:{suggestedDate:'2026-11-01'}}))};
}
const quiz=(c,day='2026-11-02',extra={})=>({id:c.id+day,wordId:c.wordId,cardId:c.id,senseId:senseKey(c),revision:1,sessionId:'q',at:day+'T02:00:00Z',correct:true,...extra});
const ids=p=>p.items.map(r=>r.card.id);
test('pressure thresholds extend successful dates with a finite bound, without mutating history',()=>{
 for(const [n,factor] of [[200,1],[201,1.5],[500,1.5],[501,2]]){
  const {cards,words}=fixture(n),events=[quiz(cards[0])],snapshot=JSON.stringify(events);
  const plan=dailyReviewPlan(cards,{words,events,today});
  assert.equal(plan.adaptive.factor,factor);
  assert.equal([...plan.items,...plan.overflow].some(r=>r.card.id===cards[0].id),factor===1);
  assert.equal(JSON.stringify(events),snapshot);
  assert.equal(reviewSchedule(cards[0],words[0],events).due,today);
  const later=dailyReviewPlan(cards,{words,events,today:'2026-11-12'});
  assert.ok([...later.items,...later.overflow].some(r=>r.card.id===cards[0].id),'extension cannot drift forever');
 }
});
test('wrong, assisted, reported forgetting and new baselines are never deferred',()=>{
 const {cards,words}=fixture(510);
 const events=[quiz(cards[0],'2026-11-04',{correct:false}),quiz(cards[1],'2026-11-04',{lookupUsed:true}),{id:'forgot',wordId:cards[2].wordId,senseId:cards[2].id,type:'self-reported-forgot',at:'2026-11-04T03:00:00Z'}];
 const plan=dailyReviewPlan(cards,{words,events,today});
 for(const c of cards.slice(0,3)){const row=[...plan.items,...plan.overflow].find(r=>r.card.id===c.id);assert.ok(row);assert.equal(row.due,today);assert.ok(!row.loadAdjusted);}
 assert.equal(plan.items.length+plan.overflow.length,510);
});
test('light days never pull future tasks forward to fill a quota',()=>{
 const {cards,words}=fixture(80),events=cards.map(c=>quiz(c,'2026-11-10'));
 for(const count of [0,1,12,49]){
  const dueCards=Array.from({length:count},(_,i)=>({id:'due'+i,wordId:'due'+i}));
  const plan=dailyReviewPlan([...cards,...dueCards],{words:[...words,...dueCards.map(c=>({id:c.wordId}))],events,today:'2026-11-11'});
  assert.equal(plan.items.length,count);assert.equal(plan.adaptive.advancedCount,0);
  assert.equal(plan.adaptive.fillTarget,0);assert.equal(plan.adaptive.advanceDays,0);
  assert.ok(plan.items.every(r=>!r.advanced));
 }
});
test('future window excludes far dates, never-successful and not-yet-due difficulties; mastery is respected',()=>{
 const {cards,words}=fixture(5);
 const events=[quiz(cards[0],'2026-11-04'),quiz(cards[1],'2026-11-05',{correct:false})];
 words[2].review.suggestedDate='2026-11-06';words[3].review.suggestedDate='2026-11-20';
 const masteredOps=[{wordId:cards[0].wordId,saved:true}];
 const plan=dailyReviewPlan(cards,{words,events,masteredOps,today});
 assert.deepEqual(ids(plan),[cards[4].id]);
});
test('early success leaves the original due date and stage unchanged',()=>{
 const {cards,words}=fixture(1),c=cards[0];
 const events=[quiz(c,'2026-11-04'),quiz(c,today)];
 const schedule=reviewSchedule(c,words[0],events);
 assert.equal(schedule.interval,3);assert.equal(schedule.successes,1);assert.equal(schedule.due,'2026-11-07');
 assert.equal(reviewSchedule(c,words[0],[...events,quiz(c,today,{id:'retry',at:'2026-11-05T04:00:00Z'})]).due,'2026-11-07');
 assert.equal(reviewSchedule(c,words[0],[...events,quiz(c,'2026-11-06',{correct:false})]).due,'2026-11-07');
});
test('pressure stays fixed within a Shanghai day, completions shrink rather than refill the cohort',()=>{
 const {cards,words}=fixture(510),events=[quiz(cards[0])];
 const start=dailyReviewPlan(cards,{words,events,today});
 const done=start.items.slice(0,30).map(r=>quiz(r.card,today));
 const after=dailyReviewPlan(cards,{words,events:[...events,...done],today});
 assert.equal(after.adaptive.factor,2);assert.deepEqual(ids(after),ids(start).slice(30));
 assert.equal(after.completedCount,30);assert.equal(after.overflow.length,start.overflow.length);
});
test('due reading occupies the same cohort and completion consumes a single slot',()=>{
 const {cards,words}=fixture(70),events=cards.map(c=>quiz(c,'2026-11-02'));
 const start=dailyReviewPlan(cards,{words,events,today}),c=start.items[0].card;
 const reading={id:'reading',type:'reading-review',wordId:c.wordId,senseId:c.id,articleId:'r01',sessionId:'r',at:today+'T04:00:00Z',outcome:'understood'};
 const after=dailyReviewPlan(cards,{words,events:[...events,reading],today});
 assert.equal(after.completedCount,1);assert.deepEqual(ids(after),ids(start).slice(1));
});
test('November 9 pressure rules use 1/3/6 days for wrong and 3/5/8 for first success',()=>{
 for(const [n,wrongDays,successDays] of [[200,1,3],[201,3,5],[500,3,5],[501,6,8]]){
  for(const [correct,days] of [[false,wrongDays],[true,successDays]]){
   const {cards,words}=fixture(n),events=[quiz(cards[0],'2026-11-01',{correct})];
   const plan=dailyReviewPlan(cards,{words,events,today:'2026-11-09'});
   const row=[...plan.items,...plan.overflow].find(r=>r.card.id===cards[0].id);
   assert.equal(row.due,'2026-11-'+String(1+days).padStart(2,'0'));
  }
 }
});

test('looked-up wrong answers remain help, not delayed errors, under current pressure rules',()=>{
 const {cards,words}=fixture(510),events=[quiz(cards[0],'2026-11-10',{correct:false,lookupUsed:true})];
 const plan=dailyReviewPlan(cards,{words,events,today:'2026-11-11'});
 const row=[...plan.items,...plan.overflow].find(r=>r.card.id===cards[0].id);
 assert.equal(row.due,'2026-11-11');assert.ok(!row.loadAdjusted);
});
