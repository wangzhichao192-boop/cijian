import {RELEASE_DATE,shopEpisodes,catEpisodes} from './relax-content.js';
export const RELAX_KEY='cijian.relax.v1';
export const todayKey=(date=new Date())=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).format(date);
export function dayIndex(date=todayKey()){return Math.max(0,Math.floor((Date.parse(date+'T00:00:00+08:00')-Date.parse(RELEASE_DATE+'T00:00:00+08:00'))/86400000));}
export function dailyContent(date=todayKey()){const i=dayIndex(date);return {index:i,cat:catEpisodes[Math.min(i,catEpisodes.length-1)],shop:shopEpisodes[i%shopEpisodes.length],catExhausted:i>=catEpisodes.length,shopReplay:i>=shopEpisodes.length};}
export function validateRelaxOps(ops){
 if(!Array.isArray(ops)||ops.length>3000)throw Error('休息进度格式无效。');
 return ops.map(o=>{
  if(!o||typeof o.key!=='string'||! /^(?:paper:(?:seen|saved):[a-z0-9-]+|shop:[a-z0-9-]+|cat:cat-\d{2}|decor:[a-z]+)$/.test(o.key)||o.key.length>100)throw Error('休息进度编号无效。');
  if(typeof o.changedAt!=='string'||!Number.isFinite(Date.parse(o.changedAt))||new Date(o.changedAt).toISOString()!==o.changedAt||Date.parse(o.changedAt)>Date.now()+300000)throw Error('休息进度时间无效。');
  if(typeof o.operationId!=='string'||o.operationId.length<1||o.operationId.length>100)throw Error('休息操作编号无效。');
  const value=o.value;
  if(o.key.startsWith('paper:saved:')&&typeof value!=='boolean')throw Error('收藏格式无效。');
  if(o.key.startsWith('paper:seen:')&&(typeof value!=='string'||!Number.isFinite(Date.parse(value))))throw Error('浏览记录无效。');
  if(o.key.startsWith('cat:')&&!['a','b'].includes(value))throw Error('小猫回应无效。');
  if(o.key.startsWith('shop:')){const s=shopEpisodes.find(s=>o.key==='shop:'+s.id);if(!s||!value||!Array.isArray(value.path)||value.path.length>2||value.path.some((p,i)=>typeof p!=='string'||!(i===0?s.choices:s.second.choices).some(c=>c.id===p)))throw Error('小店进度无效。');}
  if(o.key.startsWith('decor:')&&(typeof value!=='string'||value.length>40||! /^[a-z-]+$/.test(value)))throw Error('布置格式无效。');
  return {key:o.key,value,changedAt:o.changedAt,operationId:o.operationId};
 });
}
export function mergeRelaxOps(a=[],b=[]){const map=new Map();for(const o of [...a,...b]){const old=map.get(o.key);if(!old||o.changedAt>old.changedAt||o.changedAt===old.changedAt&&o.operationId>old.operationId)map.set(o.key,o);}return [...map.values()].sort((a,b)=>a.key.localeCompare(b.key));}
export const valuesOf=ops=>Object.fromEntries(ops.map(o=>[o.key,o.value]));
export function choosePaper(cards,ops,lastId=null,random=Math.random){const values=valuesOf(ops);const eligible=cards.filter(c=>c.id!==lastId);const pool=eligible.length?eligible:cards;if(!pool.length)return null;const oldest=Math.min(...pool.map(c=>Date.parse(values['paper:seen:'+c.id]||'1970-01-01')));const candidates=pool.filter(c=>Date.parse(values['paper:seen:'+c.id]||'1970-01-01')===oldest);return candidates[Math.min(candidates.length-1,Math.floor(random()*candidates.length))];}
export function storyState(story,path=[],decor={}){const effects={...decor};path.forEach((id,i)=>{const c=(i===0?story.choices:story.second.choices).find(c=>c.id===id);if(c)Object.assign(effects,c.effect);});return effects;}
