import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewSchedule,reviewQueue,makeRound,validateBackup,mergeBackup,emptyState,masteredIds,firstToday,mistakeIds} from '../public/core.js';
const a={id:'V0001-01',wordId:'V0001',revision:1,group:'生活日常',answer:'有',distractors:['无','去','来'],example:'Il a un livre.'};
const b={...a,id:'V0002-01',wordId:'V0002'};
const c={...a,id:'V0003-01',wordId:'V0003'};
const words=[{id:a.wordId,review:{suggestedDate:'2026-10-18'}},{id:b.wordId,review:{suggestedDate:'2026-10-20'}},{id:c.wordId,review:{suggestedDate:'2026-10-25'}}];
const attempt=(day,correct=true,lookupUsed=false,card=a)=>({id:day+card.id,sessionId:'test',at:day+'T02:00:00Z',cardId:card.id,revision:1,wordId:card.wordId,choice:correct?card.answer:'__unknown__',correct,lookupUsed});
const op=(saved,date='2026-10-19',wordId=a.wordId)=>({wordId,saved,changedAt:date+'T01:00:00.000Z',operationId:date+String(saved)});
test('overdue words roll forward, future words wait, today never repeats the same learned sense',()=>{
 const options={words,today:'2026-10-20'};
 assert.deepEqual(reviewQueue([b,c,a],options).map(r=>r.card.id),[a.id,b.id]);
 const secondSense={...a,id:'V0001-02'};
 assert.deepEqual(reviewQueue([a,b,c,secondSense],{...options,events:[attempt('2026-10-20',false)]}).map(r=>r.card.id),[secondSense.id,b.id]);
 assert.equal(reviewSchedule(a,words[0],[attempt('2026-10-20',false)]).due,'2026-10-21');
});
test('recognition spacing advances only after a real due interval; hints reset to tomorrow',()=>{
 const first=attempt('2026-10-18');
 assert.equal(reviewSchedule(a,words[0],[first]).due,'2026-10-21');
 assert.equal(reviewSchedule(a,words[0],[first,attempt('2026-10-19')]).due,'2026-10-21');
 assert.equal(reviewSchedule(a,words[0],[first,attempt('2026-10-21')]).due,'2026-10-24');
 assert.equal(reviewSchedule(a,words[0],[first,attempt('2026-10-21',true,true)]).due,'2026-10-22');
 const failed=attempt('2026-10-18',false),later={...first,id:'retry',at:'2026-10-18T03:00:00Z'};
 assert.equal(reviewSchedule(a,words[0],[failed,later]).due,'2026-10-19');
});
test('unknown dates establish a baseline without being falsely called overdue',()=>{
 const queue=reviewQueue([b,a],{words:[words[1],{id:a.wordId}],today:'2026-10-20'});
 assert.equal(queue[1].due,null);assert.equal(queue[1].reason,'待建复习基线');
});
test('manual mastery excludes all automatic modes but allows an explicit single practice',()=>{
 for(const mode of ['daily','favorites','mistakes']){
  const ids=makeRound([a,b],{mode,words,events:[attempt('2026-10-18',false)],favorites:[a.wordId,b.wordId],masteredOps:[op(true)],seed:'2026-10-20'});
  assert.ok(!ids.includes(a.id));
 }
 assert.deepEqual(makeRound([a],{mode:'single',ids:[a.id],masteredOps:[op(true)]}),[a.id]);
 assert.deepEqual(reviewQueue([a],{words,masteredOps:[op(false)],today:'2026-10-20'}).map(r=>r.card.id),[a.id]);
});
test('mastery cancellation wins over an offline device and old backup cannot resurrect it',()=>{
 const checked=x=>validateBackup({version:1,events:[],favorites:[],...x},[a,b],words);
 const original=mergeBackup(emptyState(),checked({masteredOps:[op(true)]}));
 const cancelled=mergeBackup(original,checked({masteredOps:[op(false,'2026-10-20')]}));
 assert.equal(masteredIds(cancelled).size,0);
 assert.equal(masteredIds(mergeBackup(cancelled,checked({masteredOps:[op(true)]}))).size,0);
 assert.equal(masteredIds(mergeBackup(original,checked({}))).size,1);
 assert.equal(cancelled.events.length,0);
 assert.throws(()=>checked({masteredOps:[op(true,'2026-10-19','V9999')]}));
 assert.throws(()=>checked({masteredOps:[op(true,'2999-01-01')]}));
});


test('optional free review includes today and future-due words while respecting topic and learned preferences',()=>{
 const cards=[{id:'a',wordId:'V0001',group:'生活日常',revision:1},{id:'b',wordId:'V0002',group:'生活日常',revision:1},{id:'c',wordId:'V0003',group:'生活日常',revision:1},{id:'d',wordId:'V0004',group:'出行通知',revision:1}];
 const words=cards.map(c=>({id:c.wordId,review:{suggestedDate:'2099-01-01'}}));
 const events=[{id:'today',cardId:'a',wordId:'V0001',at:new Date().toISOString(),correct:true,revision:1}];
 const masteredOps=[{wordId:'V0003',saved:true}];
 assert.deepEqual(makeRound(cards,{words,events,masteredOps,topic:'生活日常'}),[]);
 const free=makeRound(cards,{mode:'free',words,events,masteredOps,topic:'生活日常'});
 assert.deepEqual(new Set(free),new Set(['a','b']));assert.equal(free.length,2);
});

test('a renewing due pile cannot starve undated baseline words',()=>{
 const cards=Array.from({length:9},(_,i)=>({...a,id:'card'+i,wordId:'word'+i}));
 const words=cards.map((c,i)=>({id:c.wordId,review:{suggestedDate:i<8?'2026-10-01':null}}));
 const queue=reviewQueue(cards,{words,today:'2026-10-24'});
 assert.equal(queue[3].card.id,'card8');assert.equal(queue.length,9);
 assert.deepEqual(queue,reviewQueue(cards,{words,today:'2026-10-24'}));
});
test('free review starts with unseen words and leaves the most recently practised last',()=>{
 const cards=[a,b,c],events=[attempt('2026-10-21',true,false,a),attempt('2026-10-23',true,false,b)];
 assert.deepEqual(makeRound(cards,{mode:'free',events}),[c.id,a.id,b.id]);
});
test('standalone choice evidence survives backup and cannot masquerade as sentence evidence',()=>{
 const card={...a,kind:'word',example:'avoir'},e={...attempt('2026-10-20'),type:'word-meaning-choice'};
 const result=validateBackup({version:1,events:[e],favorites:[]},[card],words);
 assert.equal(result.events[0].type,'word-meaning-choice');
 assert.throws(()=>validateBackup({version:1,events:[{...e,type:'contextual-meaning-choice'}],favorites:[]},[card],words));
});
test('reported forgetting survives devices, schedules tomorrow and never changes a quiz result',()=>{
 const original=attempt('2026-10-18'),report={id:'forgot:1',sessionId:'feedback:1',wordId:a.wordId,at:'2026-10-23T03:00:00.000Z',type:'self-reported-forgot',context:'Un mot.',meaning:'所见词义'};
 const checked=validateBackup({version:1,events:[original,report],favorites:[]},[a],words);
 const merged=mergeBackup(mergeBackup(emptyState(),checked),checked);
 assert.equal(merged.events.length,2);assert.equal(merged.events[0].correct,true);
 assert.equal(firstToday(merged.events,'2026-10-23').length,0);
 assert.equal(mistakeIds(merged.events).size,0);
 assert.equal(reviewSchedule(a,words[0],merged.events).due,'2026-10-24');
 assert.deepEqual(makeRound([a],{mode:'mistakes',events:merged.events}),[a.id]);
 assert.throws(()=>validateBackup({version:1,events:[{...report,correct:false}],favorites:[]},[a],words));
 assert.throws(()=>mergeBackup(merged,{events:[{...report,meaning:'不同含义'}],favorites:[]}));
 assert.throws(()=>validateBackup({version:1,events:[{...report,wordId:'V9999'}],favorites:[]},[a],words));
});
