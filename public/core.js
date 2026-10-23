// Results are contextual meaning choices, not free recall or a mastery score.
export const STORAGE_KEY = 'cijian.progress.v1';
export const normalize = text => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g,'oe').replace(/[’‘]/g,"'");
export const dayKey = (date = new Date()) => new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).format(date);
export const escapeHtml = text => String(text).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function randomSeed(seed) { let value=2166136261; for(const c of seed) value=Math.imul(value^c.charCodeAt(0),16777619); return () => {value += 0x6D2B79F5; let t=value; t=Math.imul(t^t>>>15,t|1); t^=t+Math.imul(t^t>>>7,t|61); return ((t^t>>>14)>>>0)/4294967296;}; }
export function shuffle(array, random=Math.random) { const out=[...array]; for(let i=out.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[out[i],out[j]]=[out[j],out[i]];} return out; }
export const emptyState = () => ({version:1, events:[], favorites:[], masteredOps:[], delayed:false, active:null});
export function latestResults(events) { const map=new Map(); for(const event of [...events].sort((a,b)=>a.at.localeCompare(b.at)||a.id.localeCompare(b.id))) map.set(event.cardId,event); return map; }
export function mistakeIds(events) {return new Set([...latestResults(events)].filter(([,event])=>!event.correct).map(([id])=>id));}
export function firstToday(events, today=dayKey()) {const map=new Map(); for(const event of [...events].sort((a,b)=>a.at.localeCompare(b.at)||a.id.localeCompare(b.id))) if(dayKey(new Date(event.at))===today&&!map.has(event.wordId))map.set(event.wordId,event);return [...map.values()];}
export const masteredIds = state => new Set((state.masteredOps||[]).filter(o=>o.saved).map(o=>o.wordId));
const addDays=(day,n)=>dayKey(new Date(Date.parse(day+'T12:00:00+08:00')+n*86400000));
const intervals=[1,3,7,14,30,60];
// This is a transparent recognition schedule, not a fitted memory model.
export function reviewSchedule(card,word={},events=[]) {
  let due=word.review?.suggestedDate||null,interval=1,lastDay=null,last=null;
  const attempts=events.filter(e=>e.cardId===card.id&&(e.revision||1)===(card.revision||1)).sort((a,b)=>a.at.localeCompare(b.at)||a.id.localeCompare(b.id));
  for(const e of attempts){
    const day=dayKey(new Date(e.at));
    if(!e.correct){interval=1;due=addDays(day,1);}
    else if(e.lookupUsed){interval=1;due=addDays(day,1);}
    else if(day!==lastDay&&(!last||!due||day>=due)){
      interval=last?intervals[Math.min(intervals.indexOf(interval)+1,intervals.length-1)]:3;
      due=addDays(day,interval);
    }
    lastDay=day;last=e;
  }
  // A newer explicit reading plan may bring an item forward; stale plans cannot undo practice.
  if(last&&word.review?.lastSeen>lastDay&&word.review?.suggestedDate&&word.review.suggestedDate<due)due=word.review.suggestedDate;
  return {due,interval,last,reason:last?(!last.correct?'上次还不熟':last.lookupUsed?'上次看过提示':'间隔复习'):due?'词库复现计划':'待建复习基线'};
}
export function reviewQueue(cards,{words=[],events=[],masteredOps=[],topic='all',today=dayKey()}={}){
  const byId=new Map(words.map(w=>[w.id,w])),learned=masteredIds({masteredOps});
  const done=new Set(firstToday(events,today).map(e=>e.wordId));
  const items=cards.filter(c=>(topic==='all'||c.group===topic)&&!learned.has(c.wordId)&&!done.has(c.wordId)).map(card=>({card,...reviewSchedule(card,byId.get(card.wordId),events)})).filter(r=>!r.due||r.due<=today);
  items.sort((a,b)=>Number(!a.due)-Number(!b.due)||(a.due||'').localeCompare(b.due||'')||Number(!!a.last?.correct)-Number(!!b.last?.correct)||a.card.id.localeCompare(b.card.id));
  const seen=new Set();return items.filter(r=>{if(seen.has(r.card.wordId))return false;seen.add(r.card.wordId);return true;});
}
export function makeRound(cards, {mode='daily', topic='all', favorites=[], events=[], seed=dayKey(), ids=null,words=[],masteredOps=[]}={}) {
  if(mode==='daily'&&!ids)return reviewQueue(cards,{words,events,masteredOps,topic,today:seed}).map(r=>r.card.id);
  let pool=cards.filter(c=>topic==='all'||c.group===topic); const wrong=mistakeIds(events);
  if(ids) pool=pool.filter(c=>ids.includes(c.id));
  else if(mode==='mistakes') pool=pool.filter(c=>wrong.has(c.id));
  else if(mode==='favorites') pool=pool.filter(c=>favorites.includes(c.wordId));
  if(!ids){const learned=masteredIds({masteredOps});pool=pool.filter(c=>!learned.has(c.wordId));}
  // Explicit practice is finite and never silently starts the same pool again.
  const seen=new Set(),queue=pool.filter(c=>{if(seen.has(c.wordId))return false;seen.add(c.wordId);return true;}).map(c=>c.id);return mode==='free'?shuffle(queue):queue;
}
export function validateBackup(value, cards, words, history=[]) {
  if(!value||value.version!==1||!Array.isArray(value.events)||!Array.isArray(value.favorites))throw Error('这不是词间的有效备份文件。');
  if(value.events.length>50000||value.favorites.length>words.length)throw Error('备份记录过多，无法导入。');
  const cardMap=new Map([...cards,...history].map(c=>[c.id+':'+(c.revision||1),c])),wordIds=new Set(words.map(w=>w.id));
  const events=value.events.map(event=>{
    const card=cardMap.get(event?.cardId+':'+(event?.revision||1));
    if(!card||event.wordId!==card.wordId||typeof event.id!=='string'||event.id.length>120||!event.id||typeof event.sessionId!=='string'||event.sessionId.length>120||!event.sessionId||typeof event.at!=='string'||!Number.isFinite(Date.parse(event.at))||event.at.length>40||typeof event.choice!=='string'||![card.answer,...card.distractors,'__unknown__'].includes(event.choice)||typeof event.correct!=='boolean'||event.correct!==(event.choice===card.answer))throw Error('备份中有无效的作答记录，未导入。');
    if(event.lookupUsed!==undefined&&typeof event.lookupUsed!=='boolean')throw Error('无效查词标记');
    return {lookupUsed:!!event.lookupUsed,id:event.id,sessionId:event.sessionId,cardId:card.id,revision:card.revision||1,wordId:card.wordId,answer:card.answer,example:card.example,at:new Date(event.at).toISOString(),choice:event.choice,correct:event.correct,type:'contextual-meaning-choice'};
  });
  if(value.favorites.some(id=>typeof id!=='string'||!wordIds.has(id)))throw Error('备份里有无法识别的词条，未导入。');
  return {version:1,events,favorites:[...new Set(value.favorites)],masteredOps:validateMasteredOps(value.masteredOps||[],words)};
}
export function mergeBackup(state, incoming) {
  const events=new Map(state.events.map(e=>[e.id,e]));
  for(const event of incoming.events){
    const previous=events.get(event.id);
    if(previous&&['sessionId','cardId','wordId','at','choice','correct'].some(k=>previous[k]!==event[k])||(previous&&((previous.revision||1)!==(event.revision||1)||!!previous.lookupUsed!==!!event.lookupUsed)))throw Error('备份中有编号相同但内容不同的记录，未导入。');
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
