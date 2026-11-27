import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
 REVIEW_INTERVALS,reviewSchedule,dailyReviewPlan,validateBackup,mergeBackup,
 dayKey,addDays,dayActivity,activeStudyDays,emptyState
} from '../public/core.js';
import {renderSenseHistory} from '../public/sense-history.js';
import {computeArticleFocusUnits} from '../public/reading.js';
import {
 parseChoiceIndex,parseTrueFalseAnswer,parseOrderExercise,parseMatchingExercise,
 findEvidenceParagraph,formatExercisesForCopy
} from '../public/reading-exercises.js';

const card={id:'V0001-01',wordId:'V0001',revision:1,answer:'解决',distractors:['等待','继续','离开'],example:'Il règle le problème.'};
const word={id:'V0001',word:'régler'};
const quiz=(id,day,extra={})=>({
 id,sessionId:'s',wordId:word.id,cardId:card.id,senseId:card.id,revision:1,
 at:day+'T04:00:00Z',choice:extra.correct===false?'等待':card.answer,correct:extra.correct!==false,
 lookupUsed:false,type:'contextual-meaning-choice',...extra
});

function buildStageEvents(targetStage,startDay='2026-10-01'){
 const events=[];let day=startDay;
 for(let i=0;i<=targetStage;i++){
  events.push(quiz('s'+i,day));
  day=addDays(day,REVIEW_INTERVALS[i]);
 }
 return {events,nextDue:day};
}

test('emptyState defaults to delayed: true (先想再选)',()=>{
 assert.equal(emptyState().delayed,true);
});

test('high-stage fail and self-reported-forgot soft-land 2 stages back and recover after consolidation',()=>{
 // Reach stage 3 (30d): intervals 3, 7, 14, 30
 const {events,nextDue}=buildStageEvents(3,'2026-11-01');
 assert.equal(reviewSchedule(card,word,events).stage,3);
 // Fail after V2_SCHEDULE_SINCE (2026-11-27)
 const failDay=nextDue>='2026-11-27'?nextDue:'2026-12-25';
 for(const lapse of [
  quiz('fail',failDay,{correct:false}),
  {id:'forgot',sessionId:'fb',wordId:word.id,senseId:card.id,type:'self-reported-forgot',at:failDay+'T04:00:00Z',context:card.example,meaning:card.answer}
 ]){
  const afterFail=reviewSchedule(card,word,[...events,lapse]);
  assert.equal(afterFail.stage,-1);
  assert.equal(afterFail.recoveryStage,1,'stage 3 soft-lands to recoveryStage 1 (7d)');
  assert.equal(afterFail.due,addDays(failDay,1));
  // Succeed on consolidation day -> resumes directly at stage 1 (7d), NOT stage 0 (3d)!
  const afterRecover=reviewSchedule(card,word,[...events,lapse,quiz('rec',addDays(failDay,1))]);
  assert.equal(afterRecover.stage,1);
  assert.equal(afterRecover.recoveryStage,null);
  assert.equal(afterRecover.interval,7);
  assert.equal(afterRecover.due,addDays(addDays(failDay,1),7));
 }
});

test('lookupUsed + correct drops only 1 stage (mild penalty, never full reset)',()=>{
 const {events}=buildStageEvents(4,'2026-10-01');
 assert.equal(reviewSchedule(card,word,events).stage,4);
 const hintDay='2026-12-20';
 const afterHint=reviewSchedule(card,word,[...events,quiz('hint',hintDay,{correct:true,lookupUsed:true})]);
 assert.equal(afterHint.stage,-1);
 assert.equal(afterHint.recoveryStage,3,'stage 4 with hint drops only 1 stage to recoveryStage 3 (30d)');
 assert.equal(afterHint.due,addDays(hintDay,1));
 const recovered=reviewSchedule(card,word,[...events,quiz('hint',hintDay,{correct:true,lookupUsed:true}),quiz('ok',addDays(hintDay,1))]);
 assert.equal(recovered.stage,3);
 assert.equal(recovered.interval,30);
});

test('under V2 backlog (>200 / >500), both wrong quiz AND self-reported-forgot delay to 3 / 6 days',()=>{
 for(const [n,days] of [[200,1],[201,3],[501,6]]){
  const fillers=Array.from({length:n-1},(_,i)=>({id:'f'+i,wordId:'w'+i}));
  const cards=[card,...fillers],words=[word,...fillers.map(f=>({id:f.wordId,review:{suggestedDate:'2026-11-01'}}))];
  for(const ev of [
   quiz('wrong','2026-11-28',{correct:false}),
   {id:'forgot',sessionId:'fb',wordId:word.id,senseId:card.id,type:'self-reported-forgot',at:'2026-11-28T04:00:00Z',context:card.example,meaning:card.answer}
  ]){
   const plan=dailyReviewPlan(cards,{words,events:[ev],today:'2026-11-29',includeFuture:true});
   const row=[...plan.items,...plan.overflow,...plan.future].find(r=>r.card.id===card.id);
   assert.equal(row.due,addDays('2026-11-28',days),`n=${n} type=${ev.type}`);
  }
 }
});

test('review-snooze, review-boost, and review-keep-final work end-to-end with validation & merge',()=>{
 const {events}=buildStageEvents(1,'2026-11-20'); // stage 1 (7d)
 // 1. Snooze 7 days without losing stage or marking mistake
 const snooze={id:'snz:1',sessionId:'snz',wordId:word.id,senseId:card.id,at:'2026-12-05T04:00:00Z',type:'review-snooze',days:7};
 const snoozed=reviewSchedule(card,word,[...events,snooze]);
 assert.equal(snoozed.stage,1);
 assert.equal(snoozed.due,'2026-12-12');
 assert.equal(snoozed.snoozed,true);

 // 2. Boost skips one extra stage on unassisted correct
 const boost={id:'bst:1',sessionId:'bst',wordId:word.id,senseId:card.id,at:'2026-12-12T05:00:00Z',type:'review-boost'};
 const boosted=reviewSchedule(card,word,[...events,snooze,quiz('qok','2026-12-12'),boost]);
 assert.equal(boosted.stage,3,'normal advance 1->2, boost 2->3');
 assert.equal(boosted.interval,30);
 assert.equal(boosted.due,addDays('2026-12-12',30));

 // 3. Keep-final holds a graduating sense on the final 60-day round
 const finalEvents=buildStageEvents(5,'2026-06-01').events; // stage 5 (finalRound)
 const finalDue=reviewSchedule(card,word,finalEvents).due;
 const gradQuiz=quiz('grad',finalDue);
 assert.equal(reviewSchedule(card,word,[...finalEvents,gradQuiz]).completed,true);
 const keepFinal={id:'kf:1',sessionId:'kf',wordId:word.id,senseId:card.id,at:finalDue+'T05:00:00Z',type:'review-keep-final'};
 const kept=reviewSchedule(card,word,[...finalEvents,gradQuiz,keepFinal]);
 assert.equal(kept.completed,false);
 assert.equal(kept.stage,5);
 assert.equal(kept.finalRound,true);
 assert.equal(kept.due,addDays(finalDue,60));

 // 4. validateBackup + mergeBackup accept all 3 new immutable action events & catch mutation conflicts
 const validated=validateBackup({version:1,events:[snooze,boost,keepFinal],favorites:[]},[card],[word]);
 assert.equal(validated.events.length,3);
 const merged=mergeBackup(emptyState(),validated);
 assert.equal(merged.events.length,3);
 assert.throws(()=>mergeBackup(merged,{events:[{...snooze,days:14}],favorites:[],masteredOps:[]}));
});

test('spoiler-free renderSenseHistory hides card.answer before answering',()=>{
 const records=[{date:'2026-11-26',attempt:1,status:'success',source:'选择题'}];
 const hiddenHtml=renderSenseHistory({card,records,hideMeaning:true});
 assert.ok(!hiddenHtml.includes(card.answer),'Chinese answer must be hidden before answering!');
 assert.match(hiddenHtml,/11月26日.*第 1 次.*成功/);
 const shownHtml=renderSenseHistory({card,records,hideMeaning:false});
 assert.ok(shownHtml.includes(card.answer));
});

test('dayActivity and activeStudyDays include both reading and quiz activity',()=>{
 const events=[
  quiz('q1','2026-11-27'),
  {id:'r1',sessionId:'r',wordId:'V0002',senseId:'V0002-01',articleId:'r01',at:'2026-11-27T06:00:00Z',type:'reading-review',outcome:'understood',context:'x',meaning:'y'},
  {id:'r2',sessionId:'r2',wordId:'V0003',senseId:'V0003-01',articleId:'r02',at:'2026-11-26T06:00:00Z',type:'reading-review',outcome:'understood',context:'x',meaning:'y'}
 ];
 const act=dayActivity(events,'2026-11-27');
 assert.equal(act.total,2);
 assert.equal(act.quizCount,1);
 assert.equal(act.readingCount,1);
 assert.equal(act.readingArticles,1);
 assert.deepEqual([...activeStudyDays(events)].sort(),['2026-11-26','2026-11-27']);
});

test('computeArticleFocusUnits pulls incidental due senses for review articles but NOT casual articles',()=>{
 const reviewArt={id:'r08',category:'standard',kind:'我的阅读',title:'T',paragraphs:['Il règle le problème.'],reviewUnits:[{wordId:'V0001',senseId:'V0001-01',context:'Il règle le problème.',meaning:'解决'}]};
 const casualArt={...reviewArt,id:'r06',category:'casual',kind:'趣味拓展'};
 const dueSenses=new Set(['V0001-01']);
 const byId=new Map([['V0001',word]]);
 const rev=computeArticleFocusUnits(reviewArt,{events:[],cards:[card],byId,dueSenses,startedAt:'2026-11-27T00:00:00Z'});
 assert.equal(rev.focusUnits.length,1);
 assert.equal(rev.focusUnits[0].source,'incidental');
 const cas=computeArticleFocusUnits(casualArt,{events:[],cards:[card],byId,dueSenses,startedAt:'2026-11-27T00:00:00Z'});
 assert.equal(cas.focusUnits.length,0);
});

test('B1 interactive exercise parsers cover 100% of existing reading exercises',()=>{
 const data=JSON.parse(fs.readFileSync(new URL('../public/data.json',import.meta.url),'utf8'));
 let choiceCount=0,tfCount=0,orderCount=0,matchCount=0;
 for(const a of data.articles){
  for(const q of a.exerciseItems||[]){
   assert.ok(findEvidenceParagraph(a,q.answer.evidence)>=0,`evidence paragraph missing for ${q.id}`);
   if(q.type==='choice'){assert.ok(parseChoiceIndex(q)>=0,q.id);choiceCount++;}
   if(q.type==='true-false'){assert.ok(['vrai','faux'].includes(parseTrueFalseAnswer(q)),q.id);tfCount++;}
   if(q.type==='order'){const p=parseOrderExercise(q);assert.ok(p&&p.steps.length>=3,q.id);orderCount++;}
   if(q.type==='matching'){const p=parseMatchingExercise(q);assert.ok(p&&p.left.length>=3&&p.right.length>=3,q.id);matchCount++;}
  }
 }
 assert.ok(choiceCount>=17&&tfCount>=17&&orderCount>=5&&matchCount>=10);
 const copied=formatExercisesForCopy(data.articles[0],{'r01-v2-m1':{selected:0}});
 assert.match(copied,/A\. Une journée pleine de découvertes/);
});
