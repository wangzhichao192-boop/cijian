import test from 'node:test';import assert from 'node:assert/strict';
import {reviewSchedule,reviewQueue,validateBackup,mergeBackup,emptyState,firstToday,latestResults,readingAssignments,completedSenses,dailyReviewPlan,makeRound,generalReadingCandidates,compareReadingPriority,scheduledReadingCandidates} from '../public/core.js';
const c={id:'V0001-01',wordId:'V0001',revision:1,answer:'意思',example:'Un mot.',distractors:['a','b','c']},other={...c,id:'V0001-02'},words=[{id:c.wordId,review:{suggestedDate:'2026-10-20'}}];
const base=(id,day)=>({id,sessionId:'reading:one',wordId:c.wordId,senseId:c.id,articleId:'r01',at:day+'T02:00:00.000Z',context:'Un mot.',meaning:'意思'});
const reading=(id,day,outcome='understood')=>({...base(id,day),type:'reading-review',outcome});
const plan=(id,day,action='assign')=>({...base(id,day),type:'reading-plan',action});
const quiz=(id,day)=>({id,sessionId:'quiz',wordId:c.wordId,cardId:c.id,revision:1,at:day+'T03:00:00.000Z',correct:true,choice:c.answer});
test('one shared date advances after each spaced due success across reading and choices',()=>{
 const events=[reading('r','2026-10-20'),quiz('q','2026-10-23')];
 assert.equal(reviewSchedule(c,words[0],events).due,'2026-10-30');
 assert.equal(reviewSchedule(c,words[0],[...events,reading('r2','2026-10-30')]).due,'2026-11-13');
 assert.equal(reviewSchedule(c,words[0],[...events,reading('early','2026-10-24')]).due,'2026-10-30');
 assert.equal(reviewSchedule(c,words[0],[...events,reading('forgot','2026-10-24','forgot')]).due,'2026-10-25');
});
test('an assignment is reversible, creates no learning and expires next day',()=>{
 const events=[plan('plan','2026-10-20')];
 assert.equal(reviewSchedule(c,words[0],events).due,'2026-10-20');assert.equal(firstToday(events,'2026-10-20').length,0);assert.equal(completedSenses(events,'2026-10-20').size,0);
 assert.equal(reviewQueue([c],{words,events,today:'2026-10-20'}).length,0);
 assert.equal(reviewQueue([c],{words,events,today:'2026-10-21'}).length,1);
 assert.equal(reviewQueue([c],{words,events:[...events,{...plan('release','2026-10-20','release'),at:'2026-10-20T04:00:00.000Z'}],today:'2026-10-20'}).length,1);
});
test('completed reading satisfies only its sense, not other meanings or quiz scores',()=>{
 const events=[plan('p','2026-10-20'),{...reading('r','2026-10-20'),at:'2026-10-20T04:00:00.000Z'}];
 assert.equal(readingAssignments(events,'2026-10-20').size,0);
 assert.deepEqual(reviewQueue([c,other],{words,events,today:'2026-10-20'}).map(r=>r.card.id),[other.id]);
 assert.equal(firstToday(events,'2026-10-20').length,0);assert.equal(latestResults(events).size,0);
});
test('reading and plan survive cloud-compatible validation and immutable merges without fake scores',()=>{
 const payload=validateBackup({version:1,events:[plan('p','2026-10-20'),reading('r','2026-10-20','forgot')],favorites:[]},[c],words);
 const merged=mergeBackup(mergeBackup(emptyState(),payload),payload);assert.equal(merged.events.length,2);assert.equal(merged.events[1].outcome,'forgot');
 assert.throws(()=>validateBackup({version:1,events:[{...reading('r','2026-10-20'),correct:true}],favorites:[]},[c],words));
 assert.throws(()=>mergeBackup(merged,{events:[reading('r','2026-10-20')],favorites:[]}));
 assert.equal(reviewSchedule(c,words[0],merged.events).due,'2026-10-21');
});
test('same-day correction never lengthens a failed reading and unscoped forgetting remains conservative',()=>{
 const events=[reading('f','2026-10-20','forgot'),{...quiz('q','2026-10-20'),at:'2026-10-20T04:00:00.000Z'}];
 assert.equal(reviewSchedule(c,words[0],events).due,'2026-10-21');
 const report={id:'f2',wordId:c.wordId,at:'2026-10-23T02:00:00.000Z',type:'self-reported-forgot'};
 assert.equal(reviewSchedule(other,words[0],[report]).due,'2026-10-24');
 assert.equal(reviewSchedule(other,words[0],[{...report,senseId:c.id}]).due,'2026-10-20');
});

test('incidental reading before a known initial due date preserves the date',()=>{assert.equal(reviewSchedule(c,{id:c.wordId,review:{suggestedDate:'2026-11-10'}},[reading('early','2026-10-20')]).due,'2026-11-10');});

test('a reserved short-reading sense stays out of quizzes across days until the same short is completed',()=>{
 const card={id:'s1',wordId:'w1',answer:'a'},word={id:card.wordId,review:{suggestedDate:'2026-11-19'}};
 const plan={id:'hold',sessionId:'p1',type:'reading-plan',wordId:card.wordId,senseId:card.id,articleId:'r08',
  at:'2026-11-19T03:00:00Z',context:'Il répare son vélo.',meaning:'a',action:'assign',hold:true};
 const reading={...plan,id:'general',sessionId:'r1',type:'reading-review',at:'2026-11-21T03:00:00Z',outcome:'understood',articleId:'b01-c01',readingMode:'general'};
 delete reading.action;delete reading.hold;
 const options={words:[word],events:[plan,reading],today:'2026-11-21'};
 assert.equal(readingAssignments(options.events,options.today).get(card.id),plan);
 assert.deepEqual(dailyReviewPlan([card],options).readingHolds,[plan]);
 assert.equal(dailyReviewPlan([card],options).completedCount,0);
 assert.equal(reviewSchedule(card,word,options.events).due,'2026-11-19');
 assert.equal(reviewSchedule(card,word,options.events).proficiency,1);
 for(const mode of ['daily','free','mistakes','favorites','single']){
  assert.deepEqual(makeRound([card],{...options,seed:options.today,mode,favorites:[word.id],...(mode==='single'?{ids:[card.id]}:{})}),[]);
 }
 const done={...reading,id:'done',articleId:plan.articleId,at:'2026-11-21T04:00:00Z',readingMode:'scheduled'};
 const completed=[...options.events,done];
 assert.equal(readingAssignments(completed,options.today).size,0);
 assert.equal(reviewSchedule(card,word,completed).due,'2026-11-24');
 assert.equal(dailyReviewPlan([card],{...options,events:completed}).completedCount,1);
 assert.deepEqual(validateBackup({version:1,events:[plan,reading,done],favorites:[]},[card],[word]).events.map(e=>e.hold||e.readingMode),[true,'general','scheduled']);
 const released={...plan,id:'release',at:done.at,action:'release'};delete released.hold;
 assert.equal(readingAssignments([plan,released],options.today).size,0);
 assert.deepEqual(makeRound([card],{...options,seed:options.today,events:[plan,released]}),[card.id]);
});
test('ordinary reading preserves choice dates and uses understanding as proficiency evidence',()=>{
 const card={id:'s1',wordId:'w1'},word={id:'w1',review:{suggestedDate:'2026-12-01'}};
 const read=(date,outcome='understood')=>({id:date+outcome,type:'reading-review',articleId:'r08',
  at:date+'T03:00:00Z',wordId:card.wordId,senseId:card.id,readingMode:'general',outcome});
 const events=[read('2026-11-19'),read('2026-11-20'),read('2026-11-22'),read('2026-11-29')];
 const options={words:[word],events,today:'2026-11-29'};
 const result=reviewSchedule(card,word,events);
 assert.equal(result.proficiency,3);
 assert.equal(result.due,'2026-12-01');
 assert.deepEqual(dailyReviewPlan([card],{...options,includeFuture:true}).future.map(r=>r.card.id),[card.id]);
 const difficulties=[...events,read('2026-11-30','forgot'),read('2026-11-30','assisted')];
 const reset=reviewSchedule(card,word,difficulties);
 assert.equal(reset.proficiency,2);assert.equal(reset.needsPractice,true);assert.equal(reset.due,result.due);
 const cards=[card,{id:'s2',wordId:'w2'}];
 const general=generalReadingCandidates(cards,options);
 assert.deepEqual(general.map(r=>r.card.id),['s2',card.id]);
 assert.deepEqual([...general].sort(compareReadingPriority).map(r=>r.card.id),['s2',card.id]);
});

test('review shorts use the available daily cohort and otherwise follow future dates',()=>{
 const today='2026-11-19';
 const cards=['today','later','near','held','mastered','done'].map(id=>({id,wordId:id,answer:'意思'}));
 const dates=['2026-11-19','2026-11-23','2026-11-20','2026-11-20','2026-11-20','2026-11-20'];
 const words=cards.map(({wordId},i)=>({id:wordId,review:{suggestedDate:dates[i]}}));
 const held={...plan('held-plan',today),wordId:'held',senseId:'held',hold:true};
 const done={...quiz('done-today',today),wordId:'done',cardId:'done'};
 const options={today,words,events:[held,done],masteredOps:[{wordId:'mastered',saved:true}]};
 const current=scheduledReadingCandidates(cards,{...options,events:[held]});
 assert.equal(current.source,'today');
 assert.deepEqual(current.items.map(r=>r.card.id),['today']);
 const heldToday={...held,id:'today-plan',wordId:'today',senseId:'today'};
 const future=scheduledReadingCandidates(cards,{...options,events:[...options.events,heldToday]});
 assert.equal(future.source,'future');
 assert.deepEqual(future.items.map(r=>[r.due,r.card.id]),[
  ['2026-11-20','near'],['2026-11-23','later']
 ]);
});
