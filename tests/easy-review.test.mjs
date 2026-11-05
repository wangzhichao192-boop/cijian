import test from 'node:test';
import assert from 'node:assert/strict';
import {easyReviewQueue,makeRound,dailyReviewPlan,reviewSchedule} from '../public/core.js';
import {roundCounter,resumeReviewRound} from '../public/quiz-round.js';
const today='2026-11-05';
const card=(id,word=id)=>({id,wordId:word,revision:1,group:'生活日常'});
const word=(id,name,source='Leçon 9')=>({id,word:name,sources:[source],review:{suggestedDate:'2026-10-01'}});
const quiz=(c,extra={})=>({id:c.id,at:'2026-11-04T02:00:00Z',wordId:c.wordId,cardId:c.id,correct:true,...extra});
test('simple common words first, early lessons next, uncommon and difficult words later',()=>{
 const cards=['uncommon','early','basic','failed'].map(x=>card(x));
 const words=[word('uncommon','un désaccord'),word('early','un concert','Leçon 3'),word('basic','un chat'),word('failed','bonjour')];
 const events=[quiz(cards[3],{correct:false})];
 assert.deepEqual(easyReviewQueue(cards,{words,events,today}).map(r=>r.card.id),['basic','early','uncommon','failed']);
});
test('cleanup reaches waiting pool, stays optional and never alters the daily cohort or evidence',()=>{
 const cards=Array.from({length:180},(_,i)=>card('c'+String(i).padStart(3,'0')));
 const words=cards.map(c=>word(c.wordId,'un désaccord'));words.at(-1).word='bonjour';
 const options={words,today},before=dailyReviewPlan(cards,options);
 const round=makeRound(cards,{...options,seed:today,mode:'easy'});
 assert.equal(round.length,50);assert.equal(round[0],'c179');assert.equal(before.overflow.some(r=>r.card.id==='c179'),true);
 assert.deepEqual(dailyReviewPlan(cards,options),before);
});
test('exclude mastered, completed and future tasks; no duplicate senses and theme is respected',()=>{
 const cards=['done','mastered','future','active','other'].map(x=>card(x));cards[4].group='出行通知';
 const words=cards.map(c=>word(c.wordId,'un chat'));words[2].review.suggestedDate='2026-12-01';
 const events=[quiz(cards[0],{at:today+'T03:00:00Z'})];
 const options={words,events,today,topic:'生活日常',masteredOps:[{wordId:'mastered',saved:true}]};
 assert.deepEqual(easyReviewQueue([...cards,{...cards[3],id:'alias',senseId:'active'}],options).map(r=>r.card.wordId),['active']);
});
test('confirmed success helps ties, but new senses do not inherit basic headword ease',()=>{
 const a=card('a'),b=card('b'),extra=card('V001-02');
 const words=[word('a','une maison'),word('b','une maison'),word('V001-02','bonjour')];
 const events=[quiz(b,{at:'2026-10-20T02:00:00Z'})];
 const rows=easyReviewQueue([a,b,extra],{words,events,today});
 assert.deepEqual(rows.map(r=>r.card.id),['b','a','V001-02']);
 assert.equal(reviewSchedule(extra,words[2],events).last,null);
});
test('next batch drops actual completions; cleanup is finite and resumes only on its own day',()=>{
 const cards=Array.from({length:65},(_,i)=>card('c'+String(i).padStart(3,'0'))),words=cards.map(c=>word(c.wordId,'bonjour'));
 const first=makeRound(cards,{words,mode:'easy',seed:today});
 const events=cards.filter(c=>first.includes(c.id)).map(c=>quiz(c,{at:today+'T02:00:00Z'}));
 assert.equal(makeRound(cards,{words,events,mode:'easy',seed:today}).length,15);
 assert.equal(roundCounter({mode:'easy',index:0,ids:first}),'清简单词 01 / 50');
 assert.equal(resumeReviewRound({mode:'easy',date:today},'2026-11-06'),false);
});
