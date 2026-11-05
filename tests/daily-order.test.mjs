import test from 'node:test';
import assert from 'node:assert/strict';
import {dailyReviewPlan,reviewQueue,makeRound,orderReviewsByEase} from '../public/core.js';
import {REVIEW_CLEANUP} from '../public/review-cleanup.js';
const today='2026-11-05';
const cards=Array.from({length:150},(_,i)=>({id:'c'+String(i).padStart(3,'0'),wordId:'w'+i,senseId:REVIEW_CLEANUP.senseIds[i],revision:1,group:'生活日常'}));
const words=cards.map((c,i)=>({id:c.wordId,word:i===149?'bonjour':'un désaccord',sources:['Leçon 9'],review:{suggestedDate:'2026-10-01'}}));
const event=(c,extra={})=>({id:c.id,wordId:c.wordId,cardId:c.id,revision:1,sessionId:'q',correct:true,at:today+'T08:00:00Z',...extra});
test('daily admission chooses simple waiting words first and keeps the shared hundred',()=>{
 const plan=dailyReviewPlan(cards,{words,today});
 assert.equal(plan.items.length,100);assert.equal(plan.items[0].card.id,cards[149].id);assert.equal(plan.overflow.length,50);
 assert.deepEqual(makeRound(cards,{words,seed:today,mode:'daily'}),plan.items.map(r=>r.card.id));
 assert.deepEqual(reviewQueue(cards,{words,today}).map(r=>r.card.id),plan.items.map(r=>r.card.id));
});
test('completion preserves daily order without refilling and wrong answers still count as work',()=>{
 const start=dailyReviewPlan(cards,{words,today});
 const events=start.items.slice(0,10).map(r=>event(r.card,{correct:false}));
 const after=dailyReviewPlan(cards,{words,today,events});
 assert.deepEqual(after.items.map(r=>r.card.id),start.items.slice(10).map(r=>r.card.id));
 assert.equal(after.completedCount,10);assert.equal(after.overflow.length,50);
});
test('mastery and topic filters cannot add a new hundred and future items stay out',()=>{
 const options={words,today,masteredOps:[{wordId:cards[149].wordId,saved:true}]};
 assert.ok(!reviewQueue(cards,options).some(r=>r.card.id===cards[149].id));
 const start=dailyReviewPlan(cards,{words,today}),active=new Set(start.items.map(r=>r.card.id));
 const grouped=cards.map(c=>({...c,group:active.has(c.id)?'生活日常':'出行通知'}));
 assert.equal(reviewQueue(grouped,{words,today,topic:'出行通知'}).length,0);
});
test('ease estimate uses per-sense evidence and puts recent difficulties behind other candidates',()=>{
 const rows=[{card:{id:'a',wordId:'a'},interval:1,due:'2026-01-01',last:{correct:false}}, {card:{id:'b',wordId:'b'},interval:1,due:'2026-01-01'}, {card:{id:'c',wordId:'c'},interval:1,due:'2026-01-01'}, {card:{id:'d-02',wordId:'d'},interval:1,due:'2026-01-01'}];
 const ws=[{id:'a',word:'bonjour'},{id:'b',word:'un concert',sources:['Leçon 3']},{id:'c',word:'une maison'},{id:'d',word:'bonjour'}];
 assert.deepEqual(orderReviewsByEase(rows,ws).map(r=>r.card.id),['c','b','d-02','a']);
});
