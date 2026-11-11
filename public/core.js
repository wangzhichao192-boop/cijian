import {REVIEW_CLEANUP} from './review-cleanup.js';
// Sentence and standalone meaning choices remain recognition, not free recall.
export const choiceType = card => card.kind==='word'?'word-meaning-choice':'contextual-meaning-choice';
export const isReading = event => event.type==='reading-review';
export const isPlan = event => event.type==='reading-plan';
export const isQuiz = event => !['self-reported-forgot','reading-review','reading-plan'].includes(event.type);
export const isForgotten = event => event.type==='self-reported-forgot'||(isReading(event)&&event.outcome!=='understood');
export const senseKey = card => card.senseId||card.id;
export function reviewEvents(...sources){const map=new Map();for(const e of sources.flat())if(!map.has(e.id))map.set(e.id,e);return [...map.values()].sort((a,b)=>a.at.localeCompare(b.at)||a.id.localeCompare(b.id));}
export function readingAssignments(events,today=dayKey()){
 const map=new Map();for(const e of reviewEvents(events))if(isPlan(e)&&dayKey(new Date(e.at))===today)map.set(e.senseId,e);
 return new Map([...map].filter(([,p])=>p.action==='assign'&&!events.some(e=>!isPlan(e)&&e.wordId===p.wordId&&(e.senseId===p.senseId||(!e.senseId&&e.cardId===p.senseId))&&e.at>=p.at)));
}
export function completedSenses(events,today=dayKey(),cards=[]) {
 const aliases=new Map(cards.map(c=>[c.id,senseKey(c)]));
 return new Set(events.filter(e=>!isPlan(e)&&e.type!=='self-reported-forgot'&&dayKey(new Date(e.at))===today).map(e=>e.senseId||aliases.get(e.cardId)||e.cardId).filter(Boolean));
}

export function forgottenWordIds(events){const latest=new Map();for(const e of [...events].filter(e=>!isPlan(e)).sort((a,b)=>a.at.localeCompare(b.at)||a.id.localeCompare(b.id)))latest.set(e.wordId,e);return new Set([...latest.values()].filter(isForgotten).map(e=>e.wordId));}
export function studiedWordIds(words=[],events=[]){return new Set([...words.filter(w=>!w.referenceOnly).map(w=>w.id),...events.filter(e=>!isPlan(e)).map(e=>e.wordId)]);}
export const STORAGE_KEY = 'cijian.progress.v1';
export const normalize = text => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g,'oe').replace(/[’‘]/g,"'");
const shanghaiDate = new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'});
export const dayKey = (date = new Date()) => shanghaiDate.format(date);
export const escapeHtml = text => String(text).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function randomSeed(seed) { let value=2166136261; for(const c of seed) value=Math.imul(value^c.charCodeAt(0),16777619); return () => {value += 0x6D2B79F5; let t=value; t=Math.imul(t^t>>>15,t|1); t^=t+Math.imul(t^t>>>7,t|61); return ((t^t>>>14)>>>0)/4294967296;}; }
export function shuffle(array, random=Math.random) { const out=[...array]; for(let i=out.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[out[i],out[j]]=[out[j],out[i]];} return out; }
export const emptyState = () => ({version:1, events:[], favorites:[], masteredOps:[], delayed:false, active:null});
export function latestResults(events) { const map=new Map(); for(const event of [...events].filter(isQuiz).sort((a,b)=>a.at.localeCompare(b.at)||a.id.localeCompare(b.id))) map.set(event.cardId,event); return map; }
export function mistakeIds(events) {const latest=new Map();for(const e of reviewEvents(events))if(!isPlan(e)&&(e.senseId||e.cardId))latest.set(e.senseId||e.cardId,e);return new Set([...latest].filter(([,e])=>isForgotten(e)||(isQuiz(e)&&!e.correct)).map(([id])=>id));}
export function firstToday(events, today=dayKey()) {const map=new Map(); for(const event of [...events].filter(isQuiz).sort((a,b)=>a.at.localeCompare(b.at)||a.id.localeCompare(b.id))) if(dayKey(new Date(event.at))===today&&!map.has(event.wordId))map.set(event.wordId,event);return [...map.values()];}
export const masteredIds = state => new Set((state.masteredOps||[]).filter(o=>o.saved).map(o=>o.wordId));
const addDays=(day,n)=>dayKey(new Date(Date.parse(day+'T12:00:00+08:00')+n*86400000));
export const REVIEW_INTERVALS=Object.freeze([3,7,14,14,30,30,60,60]);
export const SCHEDULE_VERSION=8;
export const ADAPTIVE_REVIEW={since:'2026-11-05',moderateBacklog:200,highBacklog:500,fillTarget:0,advanceDays:0,maxInterval:120};
const needsHelp=r=>!!r.last&&(isForgotten(r.last)||r.last.correct===false||r.last.lookupUsed);
const successful=r=>!!r.last&&!r.completed&&!needsHelp(r)&&r.interval>1;
// One due date per learned sense; evidence types remain distinct. Success is
// one step per due success. Repeated intervals are separate stages, not values.
// The success after the final wait completes scheduling; history stays immutable.
export function reviewSchedule(card,word={},events=[]) {
 return scheduleFromOrderedEvents(card,word,reviewEvents(events));
}
function scheduleFromOrderedEvents(card,word={},events=[]) {
 let due=word.review?.suggestedDate||null,interval=1,last=null,lastDay=null,stage=-1,completed=false;
 const key=senseKey(card);
 const attempts=events.filter(e=>!isPlan(e)&&e.wordId===card.wordId&&(e.senseId?e.senseId===key:e.type==='self-reported-forgot'||(e.cardId===card.id&&((e.revision||1)===(card.revision||1)||card.scheduleRevisions?.includes(e.revision||1)))));
 for(const e of attempts){
  const day=dayKey(new Date(e.at)),failed=isForgotten(e)||(isQuiz(e)&&(!e.correct||e.lookupUsed));
  if(failed){interval=1;stage=-1;completed=false;due=addDays(day,1);}
  else if(!completed&&day!==lastDay&&(!due||day>=due)){
   stage++;
   completed=stage===REVIEW_INTERVALS.length;
   interval=REVIEW_INTERVALS[Math.min(stage,REVIEW_INTERVALS.length-1)];
   due=completed?null:addDays(day,interval);
  }
  // Incidental early success records evidence without moving dates or stages.
  lastDay=day;last=e;
 }
 return {due,interval,stage,successes:stage+1,completed,finalRound:!completed&&stage===REVIEW_INTERVALS.length-1,last,reason:completed?'本用法已完成定期复习':last?(isForgotten(last)?'上次还没记住':last.lookupUsed?'上次需要帮助':isReading(last)?'阅读复习':'词义识别复习'):due?'统一复习计划':'待建复习基线'};
}
export function reviewStageLabel(schedule,today=dayKey()){
 if(schedule.completed)return '本用法已完成定期复习，不再自动安排。';
 if(schedule.finalRound&&schedule.due<=today)return '最后一轮 · 本用法答对且未查词后，结束自动复习。';
 return '';
}
export const DAILY_REVIEW_LIMIT=100;
// Complete waiting pool, used to admit a bounded daily cohort and voluntary practice.
function reviewPool(cards,{words=[],events=[],masteredOps=[],today=dayKey()}={}){
 const byId=new Map(words.map(w=>[w.id,w])),learned=masteredIds({masteredOps}),done=completedSenses(events,today,cards);
 // Deduplicate and order history once, then inspect only this word's events.
 // The same sense/revision rules are used by the single-card schedule above.
 const byWord=new Map();for(const event of reviewEvents(events)){if(!byWord.has(event.wordId))byWord.set(event.wordId,[]);byWord.get(event.wordId).push(event);}
 const studied=studiedWordIds(words,events);
 const items=cards.filter(c=>(!byId.get(c.wordId)?.referenceOnly||studied.has(c.wordId))&&!learned.has(c.wordId)&&!done.has(senseKey(c))).map(card=>({card,...scheduleFromOrderedEvents(card,byId.get(card.wordId),byWord.get(card.wordId))})).filter(row=>!row.completed);
 const difficulty=needsHelp;
 items.sort((a,b)=>Number(!a.due)-Number(!b.due)||Number(difficulty(b))-Number(difficulty(a))||(a.due||'').localeCompare(b.due||'')||a.card.id.localeCompare(b.card.id));
 const seen=new Set(),unique=items.filter(r=>{const k=senseKey(r.card);if(seen.has(k))return false;seen.add(k);return true;});
 return unique;
}
function dueReviewQueue(pool,today){
 const unique=pool.filter(r=>!r.due||r.due<=today);
 const dated=unique.filter(r=>r.due),baseline=unique.filter(r=>!r.due),rank=r=>randomSeed(today+':'+senseKey(r.card))();baseline.sort((a,b)=>rank(a)-rank(b)||a.card.id.localeCompare(b.card.id));
 const queue=[];let i=0,j=0;while(i<dated.length||j<baseline.length){for(let k=0;k<3&&i<dated.length;k++)queue.push(dated[i++]);if(j<baseline.length)queue.push(baseline[j++]);}return queue;
}
export function dailyReviewPlan(cards,{words=[],events=[],masteredOps=[],today=dayKey()}={}){
 const options={words,masteredOps,today},done=completedSenses(events,today,cards);
 // Reconstruct the day's admission order from evidence before Shanghai midnight.
 // Completed/assigned slots never pull replacement tasks in from the waiting pool.
 const before=events.filter(e=>dayKey(new Date(e.at))<today);
 const opening=reviewPool(cards,{...options,events:before});
 const enabled=today>=ADAPTIVE_REVIEW.since;
 const backlog=opening.filter(r=>!r.due||r.due<=today).length;
 const factor=!enabled?1:backlog>ADAPTIVE_REVIEW.highBacklog?2:backlog>ADAPTIVE_REVIEW.moderateBacklog?1.5:1;
 // A bounded offset from the evidence-derived date, never today + N: overdue
 // items cannot be postponed indefinitely. Difficulty and unknown baselines stay.
 const adjust=row=>{
  if(factor===1||!row.due)return row;
  const revised=today>='2026-11-09';
  const wrong=revised&&row.last&&isQuiz(row.last)&&row.last.correct===false&&!row.last.lookupUsed;
  if(!wrong&&!successful(row))return row;
  const target=wrong?(factor===2?6:3):revised&&row.stage===0?(factor===2?8:5):Math.min(ADAPTIVE_REVIEW.maxInterval,Math.ceil(row.interval*factor));
  const extra=Math.max(0,target-row.interval);
  return extra?{...row,baseDue:row.due,due:addDays(row.due,extra),loadAdjusted:true,reason:row.reason+' · 积压期间放宽间隔'}:row;
 };
 const openingPool=opening.map(adjust);
 const cleanup=cleanupBatchSenses(cards,{words,events,masteredOps,today});
 const originalDue=dueReviewQueue(openingPool,today);
 const cleanupRows=orderReviewsByEase(originalDue.filter(r=>cleanup.has(senseKey(r.card))),words);
 const openingDue=[...cleanupRows,...originalDue.filter(r=>!cleanup.has(senseKey(r.card)))];
 const cohort=openingDue.slice(0,DAILY_REVIEW_LIMIT);
 const remainingLimit=Math.max(0,DAILY_REVIEW_LIMIT-done.size);
 const pool=reviewPool(cards,{...options,events}).map(adjust);
 const candidates=dueReviewQueue(pool,today);
 const current=new Map(pool.map(r=>[senseKey(r.card),r]));
 const items=cohort.flatMap(r=>{
  const row=current.get(senseKey(r.card));
  if(!row||(row.due&&row.due>today))return [];
  return [row];
 }).slice(0,remainingLimit);
 const active=new Set(items.map(r=>senseKey(r.card))),overflow=candidates.filter(r=>!active.has(senseKey(r.card)));
 return {limit:DAILY_REVIEW_LIMIT,completedCount:done.size,remainingLimit,items,overflow,
  cleanup:{remainingAtDayStart:cleanup.size,startedAt:REVIEW_CLEANUP.startedAt},
  adaptive:{enabled,factor,backlog,postponedCount:opening.filter(r=>r.due&&r.due<=today&&adjust(r).due>today).length,advancedCount:0,fillTarget:0,advanceDays:0,maxInterval:ADAPTIVE_REVIEW.maxInterval}};
}
export function reviewQueue(cards,{topic='all',includeAssigned=false,...options}={}){
 const assigned=readingAssignments(options.events||[],options.today||dayKey());
 return dailyReviewPlan(cards,options).items.filter(r=>(topic==='all'||r.card.group===topic)&&(includeAssigned||!assigned.has(senseKey(r.card))));
}
// Snapshot membership is reconstructed from immutable evidence at a fixed instant.
// No new meanings or later arrivals join; a real attempt (even wrong/assisted)
// ends that sense's one-time priority. Midnight reconstruction prevents refills.
export function cleanupBatchSenses(cards,{words=[],events=[],masteredOps=[],today=dayKey(),batch=REVIEW_CLEANUP}={}){
 const startDay=dayKey(new Date(batch.startedAt));
 if(today<startDay)return new Set();
 const enrolled=new Set(batch.senseIds),initial=reviewPool(cards,{words,events:events.filter(e=>e.at<batch.startedAt),masteredOps:masteredOps.filter(o=>!o.changedAt||o.changedAt<batch.startedAt),today:startDay});
 const aliases=new Map(cards.map(c=>[c.id,senseKey(c)]));
 const processed=new Set(events.filter(e=>e.at>=batch.startedAt&&dayKey(new Date(e.at))<today&&!isPlan(e)&&e.type!=='self-reported-forgot').map(e=>e.senseId||aliases.get(e.cardId)||e.cardId));
 const learned=masteredIds({masteredOps});
 return new Set(initial.filter(r=>enrolled.has(senseKey(r.card))&&(!r.due||r.due<=startDay)&&!processed.has(senseKey(r.card))&&!learned.has(r.card.wordId)).map(r=>senseKey(r.card)));
}
// A practical ease estimate, not a tested CEFR level or a mastery judgement.
const basicCleanupWords=new Set(normalize("bonjour|bonsoir|salut|merci|oui|non|au revoir|pardon|s'il vous plaît|un|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|onze|douze|treize|quatorze|quinze|seize|vingt|trente|zéro|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre|père|mère|frère|sœur|famille|ami|amie|enfant|fils|fille|homme|femme|maison|chambre|table|chaise|livre|stylo|école|université|étudiant|professeur|français|anglais|chinois|chat|chien|eau|pain|lait|café|thé|riz|pomme|orange|banane|repas|matin|midi|soir|nuit|jour|semaine|mois|année|an|heure|minute|aujourd'hui|demain|hier|maintenant|ici|là|avec|sans|dans|sur|sous|et|mais|ou|je|tu|il|elle|nous|vous|ils|elles|moi|toi|mon|ma|mes|ton|ta|tes|son|sa|ses|grand|petit|bon|mauvais|beau|joli|chaud|froid|rouge|bleu|blanc|noir|vert|jaune|être|avoir|aller|venir|manger|boire|dormir|habiter|aimer|parler|écouter|regarder|lire|écrire|travailler|étudier|marcher|jouer|acheter|voiture|vélo|bus|train|rue|ville|pays|photo|cinéma|musique|football|sport|vacances|heureux|content|triste|fatigué").split('|'));
export function orderReviewsByEase(rows,words=[]){
 const byWord=new Map(words.map(w=>[w.id,w]));
 const lexicalTier=row=>{
  const w=byWord.get(row.card.wordId)||{},head=normalize(w.word||'').replace(/^(?:un \/ une|le \/ la|un|une|les|le|la) /,'');
  // Additional senses get their own evidence; they don't inherit a basic headword's ease.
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
  let pool=cards.filter(c=>topic==='all'||c.group===topic); const wrong=mistakeIds(events);
  if(ids) pool=pool.filter(c=>ids.includes(c.id));
  else if(mode==='mistakes'){const forgotten=forgottenWordIds(events);pool=pool.filter(c=>wrong.has(c.id)||forgotten.has(c.wordId));}
  else if(mode==='favorites') pool=pool.filter(c=>favorites.includes(c.wordId));
  if(!ids){const learned=masteredIds({masteredOps}),studied=studiedWordIds(words,events),pending=new Set(words.filter(w=>w.referenceOnly&&!studied.has(w.id)).map(w=>w.id));pool=pool.filter(c=>!learned.has(c.wordId)&&!pending.has(c.wordId));}
  // Explicit practice is finite and never silently starts the same pool again.
  if(mode==='free'){
    const schedulable=new Set(reviewPool(cards,{words,events,masteredOps,today:seed}).map(r=>senseKey(r.card)));
    // Keep today's voluntary practice, but retired senses require explicit selection.
    const byWord=new Map(words.map(w=>[w.id,w]));
    pool=pool.filter(c=>schedulable.has(senseKey(c))||!reviewSchedule(c,byWord.get(c.wordId),events).completed);
    const latestWord=new Map(),latestCard=new Map();
    for(const e of events.filter(isQuiz)){if(!latestWord.has(e.wordId)||e.at>latestWord.get(e.wordId))latestWord.set(e.wordId,e.at);if(!latestCard.has(e.cardId)||e.at>latestCard.get(e.cardId))latestCard.set(e.cardId,e.at);}
    const plan=dailyReviewPlan(cards,{words,events,masteredOps,today:seed});
    const active=new Set(plan.items.map(r=>senseKey(r.card))),waiting=new Set(plan.overflow.filter(r=>r.due).map(r=>senseKey(r.card)));
    const priority=c=>active.has(senseKey(c))?0:waiting.has(senseKey(c))?1:2;
    // Finish the current shared queue first, then optional due overflow, then LRU.
    pool=shuffle(pool).sort((a,b)=>priority(a)-priority(b)||(latestWord.get(a.wordId)||'').localeCompare(latestWord.get(b.wordId)||'')||(latestCard.get(a.id)||'').localeCompare(latestCard.get(b.id)||''));
  }
  const seen=new Set();return pool.filter(c=>{if(seen.has(c.wordId))return false;seen.add(c.wordId);return true;}).map(c=>c.id);
}
export function validateBackup(value, cards, words, history=[]) {
  if(!value||value.version!==1||!Array.isArray(value.events)||!Array.isArray(value.favorites))throw Error('这不是词间的有效备份文件。');
  if(value.events.length>50000||value.favorites.length>words.length)throw Error('备份记录过多，无法导入。');
  const cardMap=new Map([...history,...cards].map(c=>[c.id+':'+(c.revision||1),c])),wordIds=new Set(words.map(w=>w.id));
  const events=value.events.map(event=>{
    if(isReading(event)||isPlan(event)){
      const card=cards.find(c=>c.wordId===event.wordId&&senseKey(c)===event.senseId);
      if(!card||typeof event.id!=='string'||!event.id||event.id.length>120||typeof event.sessionId!=='string'||!event.sessionId||event.sessionId.length>120||typeof event.at!=='string'||event.at.length>40||!Number.isFinite(Date.parse(event.at))||!/^(?:r[0-9]{2,4}|b[0-9]{2,4}-c[0-9]{2,4})$/.test(event.articleId)||typeof event.context!=='string'||event.context.length>2500||typeof event.meaning!=='string'||event.meaning.length>1000||event.correct!==undefined||event.choice!==undefined||event.cardId!==undefined)throw Error('无效的阅读复习记录。');
      const base={id:event.id,sessionId:event.sessionId,wordId:event.wordId,senseId:event.senseId,articleId:event.articleId,at:new Date(event.at).toISOString(),type:event.type,context:event.context,meaning:event.meaning};
      if(isPlan(event)){if(!['assign','release'].includes(event.action))throw Error('无效的阅读安排。');return {...base,action:event.action};}
      if(!['understood','forgot','assisted'].includes(event.outcome))throw Error('无效的阅读反馈。');return {...base,outcome:event.outcome};
    }
    if(event.type==='self-reported-forgot'){
      if(!wordIds.has(event.wordId)||typeof event.id!=='string'||!event.id||event.id.length>120||typeof event.sessionId!=='string'||!event.sessionId||event.sessionId.length>120||typeof event.at!=='string'||event.at.length>40||!Number.isFinite(Date.parse(event.at))||typeof event.context!=='string'||event.context.length>2500||typeof event.meaning!=='string'||event.meaning.length>1000||event.correct!==undefined||event.choice!==undefined||event.cardId!==undefined)throw Error('无效的没记住报告。');
      if(event.senseId!==undefined&&!cards.some(c=>c.wordId===event.wordId&&senseKey(c)===event.senseId))throw Error('未知遗忘义项。');
      return {id:event.id,sessionId:event.sessionId,wordId:event.wordId,at:new Date(event.at).toISOString(),type:'self-reported-forgot',context:event.context,meaning:event.meaning,...(event.senseId?{senseId:event.senseId}:{})};
    }
    const card=cardMap.get(event?.cardId+':'+(event?.revision||1));
    if(!card||event.wordId!==card.wordId||typeof event.id!=='string'||event.id.length>120||!event.id||typeof event.sessionId!=='string'||event.sessionId.length>120||!event.sessionId||typeof event.at!=='string'||!Number.isFinite(Date.parse(event.at))||event.at.length>40||typeof event.choice!=='string'||![card.answer,...card.distractors,'__unknown__'].includes(event.choice)||typeof event.correct!=='boolean'||event.correct!==(event.choice===card.answer))throw Error('备份中有无效的作答记录，未导入。');
    if(event.lookupUsed!==undefined&&typeof event.lookupUsed!=='boolean')throw Error('无效查词标记');
    if(event.type!==undefined&&event.type!==choiceType(card))throw Error('作答题型与题目不符。');
    if(event.senseId!==undefined&&event.senseId!==senseKey(card))throw Error('作答义项与题目不符。');
    return {...(event.senseId?{senseId:event.senseId}:{}),lookupUsed:!!event.lookupUsed,id:event.id,sessionId:event.sessionId,cardId:card.id,revision:card.revision||1,wordId:card.wordId,answer:card.answer,example:card.example,at:new Date(event.at).toISOString(),choice:event.choice,correct:event.correct,type:choiceType(card)};
  });
  if(value.favorites.some(id=>typeof id!=='string'||!wordIds.has(id)))throw Error('备份里有无法识别的词条，未导入。');
  return {version:1,events,favorites:[...new Set(value.favorites)],masteredOps:validateMasteredOps(value.masteredOps||[],words)};
}
export function mergeBackup(state, incoming) {
  const events=new Map(state.events.map(e=>[e.id,e]));
  for(const event of incoming.events){
    const previous=events.get(event.id);
    if(previous&&['sessionId','cardId','wordId','at','choice','correct','type','context','meaning','senseId','articleId','outcome','action'].some(k=>previous[k]!==event[k])||(previous&&((previous.revision||1)!==(event.revision||1)||!!previous.lookupUsed!==!!event.lookupUsed)))throw Error('备份中有编号相同但内容不同的记录，未导入。');
    events.set(event.id,event);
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
