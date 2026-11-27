import {REVIEW_CLEANUP} from './review-cleanup.js?v=20261127-p1';
import {FIXED_REVIEW_BATCH} from './review-fixed.js?v=20261127-p1';
// Sentence and standalone meaning choices remain recognition, not free recall.
export const choiceType = card => card.kind==='word'?'word-meaning-choice':'contextual-meaning-choice';
export const isReading = event => event.type==='reading-review';
export const isPlan = event => event.type==='reading-plan';
export const isEnrollment = event => event.type==='study-enrollment';
export const isSnooze = event => event.type==='review-snooze';
export const isBoost = event => event.type==='review-boost';
export const isKeepFinal = event => event.type==='review-keep-final';
export const isReviewAction = event => isSnooze(event)||isBoost(event)||isKeepFinal(event);
export const isQuiz = event => !isEnrollment(event) && !isReviewAction(event) && !['self-reported-forgot','reading-review','reading-plan'].includes(event.type);
export const isForgotten = event => event.type==='self-reported-forgot'||(isReading(event)&&event.outcome!=='understood');
export const senseKey = card => card.senseId||card.id;
export function reviewEvents(...sources){const map=new Map();for(const e of sources.flat())if(!map.has(e.id))map.set(e.id,e);return [...map.values()].sort((a,b)=>a.at.localeCompare(b.at)||a.id.localeCompare(b.id));}
export const isShortReading = articleId => /^r[0-9]{2,4}$/.test(articleId);
export const isReviewArticle = article => !!article && !article.bookId && article.category!=='casual' && article.kind!=='趣味拓展' && isShortReading(article.id);
export function readingAssignments(events,today=dayKey()){
 const assignments=new Map();
 for(const event of reviewEvents(events)){
  if(!isPlan(event)&&!assignments.size)continue;
  const day=dayKey(new Date(event.at));
  if(day>today)continue;
  const key=event.senseId||event.cardId;
  const current=assignments.get(key);
  if(isPlan(event)){
   if(event.action==='release'&&current?.articleId===event.articleId)assignments.delete(key);
   if(event.action==='assign'&&(event.hold||day===today)&&(!current?.hold||current.articleId===event.articleId))assignments.set(key,event);
  }else if(current&&event.wordId===current.wordId&&!isEnrollment(event)&&!isReviewAction(event)&&
    (!current.hold||(isReading(event)&&event.readingMode!=='general'&&event.articleId===current.articleId))){
   assignments.delete(key);
  }
 }
 return assignments;
}
export function completedSenses(events,today=dayKey(),cards=[]) {
 const aliases=new Map(cards.map(c=>[c.id,senseKey(c)]));
 return new Set(events.filter(e=>!isPlan(e)&&!isEnrollment(e)&&!isReviewAction(e)&&e.type!=='self-reported-forgot'&&e.readingMode!=='general'&&dayKey(new Date(e.at))===today).map(e=>e.senseId||aliases.get(e.cardId)||e.cardId).filter(Boolean));
}

function legacyForgottenWordIds(events) {
 const latest=new Map();
 for(const event of reviewEvents(events))if(!isPlan(event)&&!isEnrollment(event)&&!isReviewAction(event))latest.set(event.wordId,event);
 return new Set([...latest.values()].filter(event=>isForgotten(event)&&!event.senseId).map(event=>event.wordId));
}
export function studiedWordIds(words=[],events=[]){
 const ids=new Set(words.map(w=>w.id));
 return new Set([...words.filter(w=>!w.referenceOnly).map(w=>w.id),...events.filter(e=>!isPlan(e)&&ids.has(e.wordId)).map(e=>e.wordId)]);
}
export function withStudyCatalog(data,catalog){
 return {...data,words:[...data.words,...catalog.words],cards:[...data.cards,...catalog.cards],articles:data.articles.map(a=>({
  ...a,
  reviewUnits:[...(a.reviewUnits||[]),...(catalog.readingUnits?.[a.id]||[])],
  studyEnrollments:catalog.enrollments?.[a.id]||[]
 }))};
}
export function studyEnrollment({wordId,lemma,context='',meaning},{id,sessionId,at}){
 return {id,sessionId,wordId,lemma,at,type:'study-enrollment',context:context.slice(0,2500),meaning:meaning.slice(0,1000)};
}
export function readingEnrollments(article,studied,{sessionId,at,uid}){
 if(!isShortReading(article.id))return [];
 const remaining=new Map((article.studyEnrollments||[]).map(entry=>[entry.wordId,entry]));
 return [...remaining.values()].filter(entry=>!studied.has(entry.wordId))
  .map(entry=>studyEnrollment(entry,{id:uid(),sessionId,at}));
}
export const studyKey=lemma=>'gloss:'+lemma.normalize('NFC').toLocaleLowerCase('fr').replaceAll('’',"'").trim();
export const isGlossaryWordId=id=>typeof id==='string'&&id.startsWith('gloss:');
const validGlossaryIdentity=event=>typeof event.lemma==='string'&&!!event.lemma.trim()&&event.lemma.length<=160&&event.wordId===studyKey(event.lemma);
export const STORAGE_KEY = 'cijian.progress.v1';
export const normalize = text => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g,'oe').replace(/[’‘]/g,"'");
const shanghaiDate = new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'});
export const dayKey = (date = new Date()) => shanghaiDate.format(date);
export const escapeHtml = text => String(text).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function randomSeed(seed) { let value=2166136261; for(const c of seed) value=Math.imul(value^c.charCodeAt(0),16777619); return () => {value += 0x6D2B79F5; let t=value; t=Math.imul(t^t>>>15,t|1); t^=t+Math.imul(t^t>>>7,t|61); return ((t^t>>>14)>>>0)/4294967296;}; }
export function shuffle(array, random=Math.random) { const out=[...array]; for(let i=out.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[out[i],out[j]]=[out[j],out[i]];} return out; }
export const emptyState = () => ({version:1, events:[], favorites:[], masteredOps:[], delayed:true, delayedPrefV2:true, active:null});
export function latestResults(events) { const map=new Map(); for(const event of [...events].filter(isQuiz).sort((a,b)=>a.at.localeCompare(b.at)||a.id.localeCompare(b.id))) map.set(event.cardId,event); return map; }
export function mistakeIds(events,cards=[]) {
 const aliases=new Map(cards.map(card=>[card.id,senseKey(card)])),latest=new Map();
 for(const event of reviewEvents(events)) {
  const key=event.senseId||aliases.get(event.cardId)||event.cardId;
  if(key&&!isPlan(event)&&!isEnrollment(event)&&!isReviewAction(event))latest.set(key,event);
 }
 return new Set([...latest].filter(([,event])=>isForgotten(event)||(isQuiz(event)&&!event.correct)).map(([key])=>key));
}
export function firstToday(events, today=dayKey()) {const map=new Map(); for(const event of [...events].filter(isQuiz).sort((a,b)=>a.at.localeCompare(b.at)||a.id.localeCompare(b.id))) if(dayKey(new Date(event.at))===today&&!map.has(event.wordId))map.set(event.wordId,event);return [...map.values()];}
export function dayActivity(events, today=dayKey()) {
 const quizWords=new Set(),readingWords=new Set(),articles=new Set();
 for(const event of events){
  if(dayKey(new Date(event.at))!==today)continue;
  if(isQuiz(event))quizWords.add(event.wordId);
  else if(isReading(event)){readingWords.add(event.wordId);if(event.articleId)articles.add(event.articleId);}
 }
 const totalWords=new Set([...quizWords,...readingWords]);
 return {total:totalWords.size,quizCount:quizWords.size,readingCount:readingWords.size,readingArticles:articles.size};
}
export function activeStudyDays(events) {
 const days=new Set();
 for(const event of events){
  if(isQuiz(event)||isReading(event))days.add(dayKey(new Date(event.at)));
 }
 return days;
}
export const masteredIds = state => new Set((state.masteredOps||[]).filter(o=>o.saved).map(o=>o.wordId));

export function pausedReviewSense(masteredOps=[],events=[]) {
 const mastery=new Map(masteredOps.filter(op=>op.saved).map(op=>[op.wordId,op]));
 const reopened=new Map();
 for(const event of events) {
  const op=mastery.get(event.wordId);
  if(!op||event.type!=='self-reported-forgot'||!event.senseId||event.readingMode==='general'||event.at<=op.changedAt)continue;
  if(!reopened.has(event.wordId))reopened.set(event.wordId,new Set());
  reopened.get(event.wordId).add(event.senseId);
 }
 return card=>mastery.has(card.wordId)&&!reopened.get(card.wordId)?.has(senseKey(card));
}
export const addDays=(day,n)=>dayKey(new Date(Date.parse(day+'T12:00:00+08:00')+n*86400000));
export const REVIEW_INTERVALS=Object.freeze([3,7,14,30,60,60]);
export const SCHEDULE_VERSION=17;
export const V2_SCHEDULE_SINCE='2026-11-27';
const PROFICIENCY_WAITS=[0,3,7,14];
const EARLY_READING_SUCCESS_SINCE='2026-11-19';
export const ADAPTIVE_REVIEW={since:'2026-11-05',moderateBacklog:200,highBacklog:500,fillTarget:0,advanceDays:0,maxInterval:120};
const needsHelp=r=>!!r.last&&(isForgotten(r.last)||r.last.correct===false||r.last.lookupUsed);
const successful=r=>!!r.last&&!r.completed&&!needsHelp(r)&&r.interval>1;
// One due date per learned sense; evidence types remain distinct. Success is
// one step per eligible success. High-stage lapses soft-land 2 stages back after
// consolidation; lookup-assisted correct answers drop 1 stage instead of resetting.
export function reviewSchedule(card,word={},events=[]) {
 return scheduleFromOrderedEvents(card,word,reviewEvents(events));
}
function scheduleFromOrderedEvents(card,word={},events=[]) {
 const firstReviewDate=card.firstReviewDate||null;
 let due=firstReviewDate||word.review?.suggestedDate||null,interval=1,last=null,lastDay=null,lastStageChangeDay=null,stage=-1,completed=false;
 let recoveryStage=null,snoozedUntil=null,lastBoostDay=null,keepFinalDay=null;
 let proficiency=0,proficiencyDate=null,difficultyDay=null,needsPractice=false;
 const key=senseKey(card);
 const attempts=events.filter(e=>!isPlan(e)&&!isEnrollment(e)&&e.wordId===card.wordId&&(e.senseId?e.senseId===key:e.type==='self-reported-forgot'||(e.cardId===card.id&&((e.revision||1)===(card.revision||1)||card.scheduleRevisions?.includes(e.revision||1)))));
 for(const e of attempts){
  const day=dayKey(new Date(e.at));
  if(isSnooze(e)){
   if(!completed){
    const days=Number.isInteger(e.days)&&e.days>=1&&e.days<=30?e.days:7;
    due=addDays(day,days);
    snoozedUntil=due;
   }
   continue;
  }
  if(isBoost(e)){
   if(!completed&&stage>=0&&lastBoostDay!==day&&!needsHelp({last})){
    lastBoostDay=day;
    lastStageChangeDay=day;
    recoveryStage=null;
    snoozedUntil=null;
    stage=Math.min(REVIEW_INTERVALS.length,stage+1);
    completed=stage===REVIEW_INTERVALS.length;
    interval=REVIEW_INTERVALS[Math.min(stage,REVIEW_INTERVALS.length-1)];
    due=completed?null:addDays(day,interval);
   }
   continue;
  }
  if(isKeepFinal(e)){
   keepFinalDay=day;
   if(completed&&lastStageChangeDay===day){
    completed=false;
    stage=REVIEW_INTERVALS.length-1;
    interval=REVIEW_INTERVALS[stage];
    due=addDays(day,interval);
    snoozedUntil=null;
   }
   continue;
  }
  const lookupAssisted=isQuiz(e)&&e.correct&&!!e.lookupUsed;
  const hardFail=isForgotten(e)||(isQuiz(e)&&!e.correct);
  const failed=hardFail||lookupAssisted;
  if(failed){
   if(difficultyDay!==day)proficiency=Math.max(0,proficiency-1);
   difficultyDay=day;
   needsPractice=true;
  }else if(day!==difficultyDay){
   if(needsPractice){
    proficiency=Math.max(1,proficiency);
    proficiencyDate=day;
    needsPractice=false;
   }else if(!proficiency||(proficiency<4&&day>=addDays(proficiencyDate,PROFICIENCY_WAITS[proficiency]))){
    proficiency++;
    proficiencyDate=day;
   }
  }
  if(e.readingMode==='general')continue;
  snoozedUntil=null;
  const readingSuccess=isReading(e)&&e.outcome==='understood'&&day>=EARLY_READING_SUCCESS_SINCE;
  const canAdvance=readingSuccess?day!==lastStageChangeDay:day!==lastDay&&(!due||day>=due||(!last&&firstReviewDate!==null));
  if(failed){
   const v2=day>=V2_SCHEDULE_SINCE;
   if(v2&&lookupAssisted){
    const baseStage=recoveryStage!==null?recoveryStage:stage;
    recoveryStage=baseStage>=1?Math.max(0,baseStage-1):null;
   }else if(v2&&hardFail){
    if(recoveryStage!==null){
     recoveryStage=recoveryStage>=1?recoveryStage-1:null;
    }else if(stage>=2){
     recoveryStage=Math.max(0,stage-2);
    }else{
     recoveryStage=null;
    }
   }else{
    recoveryStage=null;
   }
   interval=1;stage=-1;completed=false;due=addDays(day,1);lastStageChangeDay=day;
  }
  else if(!completed&&canAdvance){
   lastStageChangeDay=day;
   if(recoveryStage!==null){
    stage=recoveryStage;
    recoveryStage=null;
   }else{
    stage++;
   }
   if(stage===REVIEW_INTERVALS.length&&keepFinalDay===day){
    stage=REVIEW_INTERVALS.length-1;
   }
   completed=stage===REVIEW_INTERVALS.length;
   interval=REVIEW_INTERVALS[Math.min(stage,REVIEW_INTERVALS.length-1)];
   due=completed?null:addDays(day,interval);
  }
  else if(!completed&&day!==lastDay&&e.reviewAhead&&day>='2026-11-12'&&due&&day<due){
   // A scheduled early review starts a fresh wait without advancing its stage.
   due=addDays(day,interval);
  }
  // Other incidental early successes only record evidence.
  lastDay=day;last=e;
 }
 const snoozed=!!snoozedUntil&&due===snoozedUntil;
 const reason=completed?'本用法已完成定期复习':snoozed?'已暂放，稍后再见':last?(isForgotten(last)?'上次还没记住':last.lookupUsed?'上次看过提示':isReading(last)?'阅读复习':'词义识别复习'):due?'统一复习计划':'待建复习基线';
 return {due,firstReviewDate:last?null:firstReviewDate,interval,stage,recoveryStage,snoozed,boostedToday:lastBoostDay,successes:stage+1,proficiency,needsPractice,completed,finalRound:!completed&&stage===REVIEW_INTERVALS.length-1,last,lastStageChangeDay,reason};
}
export function reviewStageLabel(schedule,today=dayKey()){
 if(schedule.completed)return '本用法已完成定期复习，不再自动安排。';
 if(schedule.finalRound&&(!schedule.due||schedule.due<=today))return '最后一轮 · 本用法答对且未看提示后，结束自动复习。';
 return '';
}
export const DAILY_REVIEW_LIMIT=100;
// Legacy Nov 12 fixed batch helper (retired from active scheduling since V2_SCHEDULE_SINCE).
const fixedEntries=new Map(FIXED_REVIEW_BATCH.entries.map(e=>[e.senseId,e]));
export function fixedReviewSchedule(row,today,batch=FIXED_REVIEW_BATCH){
 if(today<batch.createdDay||row.completed)return row;
 const entry=batch===FIXED_REVIEW_BATCH?fixedEntries.get(senseKey(row.card)):batch.entries.find(e=>e.senseId===senseKey(row.card));
 if(!entry||entry.wordId!==row.card.wordId)return row;
 const last=row.last;
 if(last&&last.id!==entry.evidenceId&&(!entry.evidenceAt||last.at>=entry.evidenceAt))return row;
 return {...row,baseDue:row.baseDue??row.due,due:entry.date,fixedDate:entry.date,fixedBatchId:batch.id,reason:'积压重排起始日 · '+entry.date};
}
// Complete waiting pool, used to admit a bounded daily cohort and voluntary practice.
function reviewPool(cards,{words=[],events=[],masteredOps=[],today=dayKey(),forGeneralReading=false,activeHolds=null}={}){
 const byId=new Map(words.map(w=>[w.id,w])),paused=pausedReviewSense(masteredOps,events),done=completedSenses(events,today,cards);
 const held=activeHolds||readingAssignments(events,today);
 const byWord=new Map();for(const event of reviewEvents(events)){if(!byWord.has(event.wordId))byWord.set(event.wordId,[]);byWord.get(event.wordId).push(event);}
 const studied=studiedWordIds(words,events),enrolled=new Set(events.filter(isEnrollment).map(e=>e.wordId));
 const items=cards.filter(c=>(!byId.get(c.wordId)?.referenceOnly||studied.has(c.wordId)||enrolled.has(c.wordId))&&!paused(c)&&(forGeneralReading||!done.has(senseKey(c))&&!held.get(senseKey(c))?.hold)).map(card=>({card,...scheduleFromOrderedEvents(card,byId.get(card.wordId),byWord.get(card.wordId))})).filter(row=>forGeneralReading||!row.completed);
 const difficulty=needsHelp;
 items.sort((a,b)=>Number(!a.due)-Number(!b.due)||Number(difficulty(b))-Number(difficulty(a))||(a.due||'').localeCompare(b.due||'')||a.card.id.localeCompare(b.card.id));
 const seen=new Set(),unique=items.filter(r=>{const k=senseKey(r.card);if(seen.has(k))return false;seen.add(k);return true;});
 return unique;
}
export function generalReadingCandidates(cards,options={}){
 return reviewPool(cards,{...options,forGeneralReading:true}).sort((a,b)=>a.proficiency-b.proficiency||Number(b.needsPractice)-Number(a.needsPractice));
}
export function compareReadingPriority(a,b){
 return Number(b.needsPractice)-Number(a.needsPractice)||a.proficiency-b.proficiency||a.interval-b.interval||(a.due||'9999').localeCompare(b.due||'9999');
}
function dueReviewQueue(pool,today){
 const unique=pool.filter(r=>!r.due||r.due<=today);
 const dated=unique.filter(r=>r.due),baseline=unique.filter(r=>!r.due),rank=r=>randomSeed(today+':'+senseKey(r.card))();baseline.sort((a,b)=>rank(a)-rank(b)||a.card.id.localeCompare(b.card.id));
 const queue=[];let i=0,j=0;while(i<dated.length||j<baseline.length){for(let k=0;k<3&&i<dated.length;k++)queue.push(dated[i++]);if(j<baseline.length)queue.push(baseline[j++]);}return queue;
}
// Legacy Nov 12 adjacent-day balancer (retired from active scheduling since V2_SCHEDULE_SINCE).
export function balanceReviewDays(dueRows,nextRows,today,minimumToday=0){
 const count=dueRows.length,nextCount=nextRows.length;
 let target=Math.min(count,DAILY_REVIEW_LIMIT),mode='unchanged';
 if(today>='2026-11-12'&&today<V2_SCHEDULE_SINCE&&count<=DAILY_REVIEW_LIMIT){
  if(count<20){target=Math.min(20,count+nextCount);mode='fill';}
  else if(count<30&&nextCount>=count){target=Math.min(60,Math.floor((count+nextCount)/2));mode='average-low';}
  else if(count>60&&nextCount<count){target=Math.floor((count+nextCount)/2);mode='average-high';}
 }
 target=Math.max(target,Math.min(DAILY_REVIEW_LIMIT,minimumToday));
 const early=today<V2_SCHEDULE_SINCE?nextRows.filter(successful).slice(0,Math.max(0,target-count)).map(r=>({...r,advanced:true,reason:r.reason+' · 从明天提前'})):[];
 const items=[...dueRows.slice(0,target),...early];
 return {items,enabled:today>='2026-11-12'&&today<V2_SCHEDULE_SINCE,mode,todayCount:count,nextCount,target,
  advancedCount:early.length,deferredCount:Math.max(0,count-items.length),plannedCount:items.length};
}
export function dailyReviewPlan(cards,{words=[],events=[],masteredOps=[],today=dayKey(),includeFuture=false}={}){
 const options={words,masteredOps,today},done=completedSenses(events,today,cards);
 const v2=today>=V2_SCHEDULE_SINCE;
 const before=events.filter(e=>dayKey(new Date(e.at))<today);
 const holds=readingAssignments(events,today);
 const openingHolds=readingAssignments(before,today);
 for(const [key,plan] of openingHolds){
  if(plan.hold&&!holds.has(key)&&events.some(e=>isPlan(e)&&e.action==='release'&&e.senseId===key&&e.articleId===plan.articleId&&dayKey(new Date(e.at))===today))openingHolds.delete(key);
 }
 const opening=reviewPool(cards,{...options,events:before,activeHolds:openingHolds});
 const enabled=today>=ADAPTIVE_REVIEW.since;
 const backlog=opening.filter(r=>!r.due||r.due<=today).length;
 const factor=!enabled?1:backlog>ADAPTIVE_REVIEW.highBacklog?2:backlog>ADAPTIVE_REVIEW.moderateBacklog?1.5:1;
 const adjust=row=>{
  if(factor===1||!row.due||row.snoozed)return row;
  const revised=today>='2026-11-09';
  const consolidation=v2
   ? (row.last&&(isForgotten(row.last)||(isQuiz(row.last)&&(!row.last.correct||row.last.lookupUsed))))
   : (revised&&row.last&&isQuiz(row.last)&&row.last.correct===false&&!row.last.lookupUsed);
  if(!consolidation&&!successful(row))return row;
  const target=consolidation?(factor===2?6:3):revised&&row.stage===0?(factor===2?8:5):Math.min(ADAPTIVE_REVIEW.maxInterval,Math.ceil(row.interval*factor));
  const extra=Math.max(0,target-row.interval);
  return extra?{...row,baseDue:row.due,due:addDays(row.due,extra),loadAdjusted:true,reason:row.reason+' · 积压期间放宽间隔'}:row;
 };
 const applyFixed=row=>v2?row:fixedReviewSchedule(row,today);
 const openingPool=opening.map(adjust).map(applyFixed);
 const cleanup=v2?new Set():cleanupBatchSenses(cards,{words,events,masteredOps,today});
 const originalDue=dueReviewQueue(openingPool,today);
 const firstReviews=originalDue.filter(row=>row.firstReviewDate===today);
 const regularDue=originalDue.filter(row=>row.firstReviewDate!==today);
 const cleanupRows=cleanup.size?orderReviewsByEase(regularDue.filter(r=>cleanup.has(senseKey(r.card))),words):[];
 const openingDue=[...firstReviews,...cleanupRows,...regularDue.filter(r=>!cleanup.has(senseKey(r.card)))];
 const tomorrow=addDays(today,1);
 const balanced=balanceReviewDays(openingDue,openingPool.filter(r=>r.due===tomorrow),today,firstReviews.length);
 const cohort=balanced.items;
 const remainingLimit=Math.max(0,DAILY_REVIEW_LIMIT-done.size);
 const pool=reviewPool(cards,{...options,events,activeHolds:holds}).map(adjust).map(applyFixed);
 const candidates=dueReviewQueue(pool,today);
 const current=new Map(pool.map(r=>[senseKey(r.card),r]));
 const items=cohort.flatMap(r=>{
  const row=current.get(senseKey(r.card));
  if(!row)return [];
  if(r.advanced){
   if(row.due!==r.due||row.last?.id!==r.last?.id)return [];
   return [{...row,advanced:true,reason:r.reason}];
  }
  if(row.due&&row.due>today)return [];
  return [row];
 }).slice(0,Math.min(remainingLimit,Math.max(0,cohort.length-done.size)));
 const active=new Set(items.map(r=>senseKey(r.card))),overflow=candidates.filter(r=>!active.has(senseKey(r.card)));
 const future=includeFuture?pool.filter(r=>r.due>today&&!active.has(senseKey(r.card))).sort((a,b)=>a.due.localeCompare(b.due)):[];
 return {limit:DAILY_REVIEW_LIMIT,completedCount:done.size,remainingLimit,items,overflow,future,readingHolds:[...holds.values()].filter(p=>p.hold),
  fixedBatch:{id:FIXED_REVIEW_BATCH.id,protected:false,remaining:v2?0:pool.filter(r=>r.fixedDate).length,dates:v2?[]:[...new Set(FIXED_REVIEW_BATCH.entries.map(e=>e.date))].map(date=>({date,remaining:pool.filter(r=>r.fixedDate===date).length})),todayCount:v2?0:items.filter(r=>r.fixedDate).length},
  balance:{...balanced,items:undefined},
  cleanup:{remainingAtDayStart:cleanup.size,startedAt:REVIEW_CLEANUP.startedAt},
  adaptive:{enabled,factor,backlog,postponedCount:opening.filter(r=>r.due&&r.due<=today&&adjust(r).due>today).length,advancedCount:balanced.advancedCount,fillTarget:balanced.mode==='fill'?20:0,advanceDays:balanced.advancedCount?1:0,maxInterval:ADAPTIVE_REVIEW.maxInterval}};
}
export function reviewQueue(cards,{topic='all',includeAssigned=false,...options}={}){
 const assigned=readingAssignments(options.events||[],options.today||dayKey());
 return dailyReviewPlan(cards,options).items.filter(r=>(topic==='all'||r.card.group===topic)&&(includeAssigned||!assigned.has(senseKey(r.card))));
}
export function scheduledReadingCandidates(cards,options={}){
 const plan=dailyReviewPlan(cards,{...options,includeFuture:true});
 const source=plan.items.length?'today':'future';
 const items=source==='today'?[...plan.items].sort(compareReadingPriority):
  plan.future.sort((a,b)=>a.due.localeCompare(b.due)||compareReadingPriority(a,b));
 return {source,items};
}
export function cleanupBatchSenses(cards,{words=[],events=[],masteredOps=[],today=dayKey(),batch=REVIEW_CLEANUP}={}){
 const startDay=dayKey(new Date(batch.startedAt));
 if(today<startDay)return new Set();
 const enrolled=new Set(batch.senseIds),initial=reviewPool(cards,{words,events:events.filter(e=>e.at<batch.startedAt),masteredOps:masteredOps.filter(o=>!o.changedAt||o.changedAt<batch.startedAt),today:startDay});
 const aliases=new Map(cards.map(c=>[c.id,senseKey(c)]));
 const processed=new Set(events.filter(e=>e.at>=batch.startedAt&&dayKey(new Date(e.at))<today&&!isPlan(e)&&!isEnrollment(e)&&!isReviewAction(e)&&e.type!=='self-reported-forgot').map(e=>e.senseId||aliases.get(e.cardId)||e.cardId));
 const learned=masteredIds({masteredOps});
 return new Set(initial.filter(r=>enrolled.has(senseKey(r.card))&&(!r.due||r.due<=startDay)&&!processed.has(senseKey(r.card))&&!learned.has(r.card.wordId)).map(r=>senseKey(r.card)));
}
const basicCleanupWords=new Set(normalize("bonjour|bonsoir|salut|merci|oui|non|au revoir|pardon|s'il vous plaît|un|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|onze|douze|treize|quatorze|quinze|seize|vingt|trente|zéro|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre|père|mère|frère|sœur|famille|ami|amie|enfant|fils|fille|homme|femme|maison|chambre|table|chaise|livre|stylo|école|université|étudiant|professeur|français|anglais|chinois|chat|chien|eau|pain|lait|café|thé|riz|pomme|orange|banane|repas|matin|midi|soir|nuit|jour|semaine|mois|année|an|heure|minute|aujourd'hui|demain|hier|maintenant|ici|là|avec|sans|dans|sur|sous|et|mais|ou|je|tu|il|elle|nous|vous|ils|elles|moi|toi|mon|ma|mes|ton|ta|tes|son|sa|ses|grand|petit|bon|mauvais|beau|joli|chaud|froid|rouge|bleu|blanc|noir|vert|jaune|être|avoir|aller|venir|manger|boire|dormir|habiter|aimer|parler|écouter|regarder|lire|écrire|travailler|étudier|marcher|jouer|acheter|voiture|vélo|bus|train|rue|ville|pays|photo|cinéma|musique|football|sport|vacances|heureux|content|triste|fatigué").split('|'));
export function orderReviewsByEase(rows,words=[]){
 const byWord=new Map(words.map(w=>[w.id,w]));
 const lexicalTier=row=>{
  const w=byWord.get(row.card.wordId)||{},head=normalize(w.word||'').replace(/^(?:un \/ une|le \/ la|un|une|les|le|la) /,'');
  if(/-(?:meaning-)?0[2-9]$/.test(row.card.id)&&!successful(row))return 2;
  if(basicCleanupWords.has(head))return 0;
  if((w.sources||[]).some(source=>/^Leçon [1-5]$/.test(source)))return 1;
  return 2;
 };
 const difficulty=row=>needsHelp(row)||(!successful(row)&&byWord.get(row.card.wordId)?.needsPractice)?1:0;
 return [...rows].sort((a,b)=>difficulty(a)-difficulty(b)||lexicalTier(a)-lexicalTier(b)||Number(successful(b))-Number(successful(a))||(a.due||'9999').localeCompare(b.due||'9999')||a.card.id.localeCompare(b.card.id));
}
export function makeRound(cards, {mode='daily', topic='all', favorites=[], events=[], seed=dayKey(), ids=null,words=[],masteredOps=[]}={}) {
  if(mode==='daily'&&!ids)return reviewQueue(cards,{words,events,masteredOps,topic,today:seed}).map(r=>r.card.id);
  let pool=cards.filter(c=>topic==='all'||c.group===topic),mistakeKeys;
  if(ids) pool=pool.filter(c=>ids.includes(c.id));
  else if(mode==='mistakes'){
   mistakeKeys=mistakeIds(events,cards);
   const legacy=legacyForgottenWordIds(events);
   for(const card of cards)if(mistakeKeys.has(senseKey(card)))legacy.delete(card.wordId);
   pool=pool.filter(card=>mistakeKeys.has(senseKey(card))||legacy.has(card.wordId));
  }
  else if(mode==='favorites') pool=pool.filter(c=>favorites.includes(c.wordId));
  if(mode==='free'&&!ids){
    const plan=dailyReviewPlan(cards,{words,events,masteredOps,today:seed,includeFuture:true});
    const rows=[...plan.items,...plan.overflow,...plan.future];
    pool=rows.map(r=>r.card).filter(c=>topic==='all'||c.group===topic);
  }
  else if(!ids){const paused=pausedReviewSense(masteredOps,events),studied=studiedWordIds(words,events),enrolled=new Set(events.filter(isEnrollment).map(e=>e.wordId)),pending=new Set(words.filter(w=>w.referenceOnly&&!studied.has(w.id)&&!enrolled.has(w.id)).map(w=>w.id));pool=pool.filter(c=>!paused(c)&&!pending.has(c.wordId));}
  const held=mode==='free'&&!ids?new Map():readingAssignments(events,seed);
  const seen=new Set();return pool.filter(c=>{
   const key=mistakeKeys?.has(senseKey(c))?senseKey(c):c.wordId;
   if(held.get(senseKey(c))?.hold||seen.has(key))return false;
   seen.add(key);
   return true;
  }).map(c=>c.id);
}
export function validateBackup(value, cards, words, history=[]) {
  if(!value||value.version!==1||!Array.isArray(value.events)||!Array.isArray(value.favorites))throw Error('这不是词间的有效备份文件。');
  if(value.events.length>50000||value.favorites.length>words.length)throw Error('备份记录过多，无法导入。');
  const cardMap=new Map([...history,...cards].map(c=>[c.id+':'+(c.revision||1),c])),wordIds=new Set(words.map(w=>w.id));
  const senseIndex=new Set(cards.map(c=>c.wordId+'\0'+senseKey(c)));
  const events=value.events.map(event=>{
    if(isEnrollment(event)){
      const validWord=wordIds.has(event.wordId)||validGlossaryIdentity(event);
      if(!validWord||typeof event.lemma!=='string'||!event.lemma.trim()||event.lemma.length>160||
        typeof event.id!=='string'||!event.id||event.id.length>120||typeof event.sessionId!=='string'||!event.sessionId||event.sessionId.length>120||
        typeof event.at!=='string'||event.at.length>40||!Number.isFinite(Date.parse(event.at))||
        typeof event.context!=='string'||event.context.length>2500||typeof event.meaning!=='string'||!event.meaning.trim()||event.meaning.length>1000||
        ['cardId','choice','correct','senseId','reviewAhead'].some(key=>event[key]!==undefined))throw Error('无效的加入学习记录。');
      return {id:event.id,sessionId:event.sessionId,wordId:event.wordId,lemma:event.lemma,at:new Date(event.at).toISOString(),type:event.type,context:event.context,meaning:event.meaning};
    }
    if(isReviewAction(event)){
      if(!senseIndex.has(event.wordId+'\0'+event.senseId)||typeof event.id!=='string'||!event.id||event.id.length>120||typeof event.sessionId!=='string'||!event.sessionId||event.sessionId.length>120||typeof event.at!=='string'||event.at.length>40||!Number.isFinite(Date.parse(event.at))||['cardId','choice','correct','reviewAhead'].some(k=>event[k]!==undefined))throw Error('无效的复习操作记录。');
      const base={id:event.id,sessionId:event.sessionId,wordId:event.wordId,senseId:event.senseId,at:new Date(event.at).toISOString(),type:event.type};
      if(isSnooze(event)){
        const days=event.days===undefined?7:event.days;
        if(!Number.isInteger(days)||days<1||days>30)throw Error('无效的暂放天数。');
        return {...base,days};
      }
      return base;
    }
    if(event.reviewAhead!==undefined&&(event.reviewAhead!==true||isPlan(event)||event.type==='self-reported-forgot'))throw Error('无效提前复习标记');
    const ahead=event.reviewAhead?{reviewAhead:true}:{};
    if(isReading(event)||isPlan(event)){
      if(!senseIndex.has(event.wordId+'\0'+event.senseId)||typeof event.id!=='string'||!event.id||event.id.length>120||typeof event.sessionId!=='string'||!event.sessionId||event.sessionId.length>120||typeof event.at!=='string'||event.at.length>40||!Number.isFinite(Date.parse(event.at))||!/^(?:r[0-9]{2,4}|b[0-9]{2,4}-c[0-9]{2,4})$/.test(event.articleId)||typeof event.context!=='string'||event.context.length>2500||typeof event.meaning!=='string'||event.meaning.length>1000||event.correct!==undefined||event.choice!==undefined||event.cardId!==undefined)throw Error('无效的阅读复习记录。');
      const base={id:event.id,sessionId:event.sessionId,wordId:event.wordId,senseId:event.senseId,articleId:event.articleId,at:new Date(event.at).toISOString(),type:event.type,context:event.context,meaning:event.meaning};
      if(isPlan(event)){
        if(!['assign','release'].includes(event.action)||(event.hold!==undefined&&(event.hold!==true||!isShortReading(event.articleId)||event.action!=='assign'))||event.readingMode!==undefined)throw Error('无效的阅读安排。');
        return {...base,action:event.action,...(event.hold?{hold:true}:{})};
      }
      if(!['understood','forgot','assisted'].includes(event.outcome)||event.hold!==undefined||
         (event.readingMode!==undefined&&(!['general','scheduled'].includes(event.readingMode)||(event.readingMode==='scheduled'&&!isShortReading(event.articleId)))))throw Error('无效的阅读反馈。');
      return {...base,...ahead,outcome:event.outcome,...(event.readingMode?{readingMode:event.readingMode}:{})};
    }
    if(event.type==='self-reported-forgot'){
      const glossary=isGlossaryWordId(event.wordId);
      if(!(glossary?validGlossaryIdentity(event):wordIds.has(event.wordId))||typeof event.id!=='string'||!event.id||event.id.length>120||typeof event.sessionId!=='string'||!event.sessionId||event.sessionId.length>120||typeof event.at!=='string'||event.at.length>40||!Number.isFinite(Date.parse(event.at))||typeof event.context!=='string'||event.context.length>2500||typeof event.meaning!=='string'||event.meaning.length>1000||event.correct!==undefined||event.choice!==undefined||event.cardId!==undefined)throw Error('无效的没记住报告。');
      if(event.readingMode!==undefined&&event.readingMode!=='general')throw Error('无效阅读范围');
      if(event.senseId!==undefined&&!senseIndex.has(event.wordId+'\0'+event.senseId))throw Error('未知遗忘义项。');
      return {id:event.id,sessionId:event.sessionId,wordId:event.wordId,at:new Date(event.at).toISOString(),type:'self-reported-forgot',context:event.context,meaning:event.meaning,...(glossary?{lemma:event.lemma}:{}),...(event.senseId?{senseId:event.senseId}:{}),...(event.readingMode?{readingMode:event.readingMode}:{})};
    }
    const card=cardMap.get(event?.cardId+':'+(event?.revision||1));
    if(!card||event.wordId!==card.wordId||typeof event.id!=='string'||event.id.length>120||!event.id||typeof event.sessionId!=='string'||event.sessionId.length>120||!event.sessionId||typeof event.at!=='string'||!Number.isFinite(Date.parse(event.at))||event.at.length>40||typeof event.choice!=='string'||![card.answer,...card.distractors,'__unknown__'].includes(event.choice)||typeof event.correct!=='boolean'||event.correct!==(event.choice===card.answer))throw Error('备份中有无效的作答记录，未导入。');
    if(event.lookupUsed!==undefined&&typeof event.lookupUsed!=='boolean')throw Error('无效查词标记');
    if(event.type!==undefined&&event.type!==choiceType(card))throw Error('作答题型与题目不符。');
    if(event.senseId!==undefined&&event.senseId!==senseKey(card))throw Error('作答义项与题目不符。');
    return {...ahead,...(event.senseId?{senseId:event.senseId}:{}),lookupUsed:!!event.lookupUsed,id:event.id,sessionId:event.sessionId,cardId:card.id,revision:card.revision||1,wordId:card.wordId,answer:card.answer,example:card.example,at:new Date(event.at).toISOString(),choice:event.choice,correct:event.correct,type:choiceType(card)};
  });
  if(value.favorites.some(id=>typeof id!=='string'||!wordIds.has(id)))throw Error('备份里有无法识别的词条，未导入。');
  return {version:1,events,favorites:[...new Set(value.favorites)],masteredOps:validateMasteredOps(value.masteredOps||[],words)};
}
export function mergeBackup(state, incoming) {
  const events=new Map(state.events.map(e=>[e.id,e]));
  for(const event of incoming.events){
    const previous=events.get(event.id);
    if(previous&&['sessionId','cardId','wordId','at','choice','correct','type','context','meaning','senseId','articleId','outcome','action','lemma','hold','readingMode','days'].some(k=>previous[k]!==event[k])||(previous&&((previous.revision||1)!==(event.revision||1)||!!previous.lookupUsed!==!!event.lookupUsed)))throw Error('备份中有编号相同但内容不同的记录，未导入。');
    // Old browser copies may lack the optional early-review flag.
    const reviewAhead=previous?.reviewAhead===true||event.reviewAhead===true;
    events.set(event.id,reviewAhead&&!event.reviewAhead?{...event,reviewAhead:true}:event);
  }
  return {...state,events:[...events.values()].sort((a,b)=>a.at.localeCompare(b.at)||a.id.localeCompare(b.id)),favorites:[...new Set([...state.favorites,...incoming.favorites])],masteredOps:mergeFavoriteOps(state.masteredOps,incoming.masteredOps)};
}

// Favorite removals remain as tombstones, so an old offline device cannot resurrect them.
export function mergeFavoriteOps(left=[],right=[]) {
 const map=new Map();
 for(const op of [...left,...right]) {const old=map.get(op.wordId);if(!old||op.changedAt>old.changedAt||(op.changedAt===old.changedAt&&op.operationId>old.operationId))map.set(op.wordId,op);}
 return [...map.values()];
}
export function validateFavoriteOps(ops,words) {
 const ids=new Set(words.map(w=>w.id));
 if(!Array.isArray(ops)||ops.length>words.length)throw Error('收藏数据无效。');
 return ops.map(o=>{if(!o||!ids.has(o.wordId)||typeof o.saved!=='boolean'||typeof o.operationId!=='string'||!o.operationId||o.operationId.length>120||typeof o.changedAt!=='string'||!Number.isFinite(Date.parse(o.changedAt))||Date.parse(o.changedAt)>Date.now()+300000)throw Error('收藏数据无效。');return {wordId:o.wordId,saved:o.saved,operationId:o.operationId,changedAt:new Date(o.changedAt).toISOString()};});
}
export function validateMasteredOps(ops,words){
 try{return validateFavoriteOps(ops,words);}catch{throw Error('已学会标记无效，原记录未改动。');}
}
