import test from 'node:test';import assert from 'node:assert/strict';
import {reviewSchedule,reviewQueue,validateBackup,mergeBackup,emptyState,firstToday,latestResults,readingAssignments,completedSenses} from '../public/core.js';
const c={id:'V0001-01',wordId:'V0001',revision:1,answer:'意思',example:'Un mot.',distractors:['a','b','c']},other={...c,id:'V0001-02'},words=[{id:c.wordId,review:{suggestedDate:'2026-10-20'}}];
const base=(id,day)=>({id,sessionId:'reading:one',wordId:c.wordId,senseId:c.id,articleId:'r01',at:day+'T02:00:00.000Z',context:'Un mot.',meaning:'意思'});
const reading=(id,day,outcome='understood')=>({...base(id,day),type:'reading-review',outcome});
const plan=(id,day,action='assign')=>({...base(id,day),type:'reading-plan',action});
const quiz=(id,day)=>({id,sessionId:'quiz',wordId:c.wordId,cardId:c.id,revision:1,at:day+'T03:00:00.000Z',correct:true,choice:c.answer});
test('one shared date advances after two spaced due successes across reading and choices',()=>{
 const events=[reading('r','2026-10-20'),quiz('q','2026-10-23')];
 assert.equal(reviewSchedule(c,words[0],events).due,'2026-10-26');
 assert.equal(reviewSchedule(c,words[0],[...events,reading('r2','2026-10-26')]).due,'2026-11-02');
 assert.equal(reviewSchedule(c,words[0],[...events,reading('early','2026-10-24')]).due,'2026-10-26');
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
