import {RELEASE_DATE,shopEpisodes,catEpisodes} from './relax-content.js?v=20261127-p1';
export const RELAX_KEY='cijian.relax.v1';
export const todayKey=(date=new Date())=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).format(date);
export function dayIndex(date=todayKey()){return Math.max(0,Math.floor((Date.parse(date+'T00:00:00+08:00')-Date.parse(RELEASE_DATE+'T00:00:00+08:00'))/86400000));}
export function catPath(episode,ops=[]){const v=valuesOf(ops);return v['catpath:'+episode.id]?.path||(["a","b"].includes(v['cat:'+episode.id])?[v['cat:'+episode.id]]:[]);}
export function episodeProgress(kind,episode,ops=[]){return kind==='cat'?catPath(episode,ops):valuesOf(ops)['shop:'+episode.id]?.path||[];}
export function chooseEpisode(kind,ops=[],lastId=null){
 const episodes=kind==='cat'?catEpisodes:shopEpisodes,v=valuesOf(ops),pool=episodes.filter(e=>e.id!==lastId),eligible=pool.length?pool:episodes;
 const seen=e=>v['seen:'+kind+':'+e.id]||ops.find(o=>o.key===(kind==='cat'?'cat:':'shop:')+e.id)?.changedAt||'';
 const done=e=>!!v['done:'+kind+':'+e.id]||episodeProgress(kind,e,ops).length===(kind==='cat'?3:2);
 // Resume a real unfinished visit, then use untouched stock; calendar days consume nothing.
 const unfinished=eligible.filter(e=>!done(e)&&episodeProgress(kind,e,ops).length>0).sort((a,b)=>seen(b).localeCompare(seen(a)));
 const unused=eligible.filter(e=>!seen(e)&&!done(e));
 if(kind==='cat')return unused[0]||[...eligible].sort((a,b)=>seen(a).localeCompare(seen(b)))[0];
 return unfinished[0]||unused[0]||eligible.filter(e=>!done(e)).sort((a,b)=>seen(a).localeCompare(seen(b)))[0]||[...eligible].sort((a,b)=>seen(a).localeCompare(seen(b)))[0];
}
export function dailyContent(date=todayKey(),ops=[]){
 const v=valuesOf(ops),pick=kind=>{const episodes=kind==='cat'?catEpisodes:shopEpisodes,current=v['current:'+kind];const held=episodes.find(e=>e.id===current?.id);if(held&&(current.date===date||(kind==='cat'&&!v['seen:cat:'+held.id]&&!episodeProgress(kind,held,ops).length&&!v['done:cat:'+held.id])))return held;return chooseEpisode(kind,ops,kind==='cat'?held?.id:null);};
 const cat=pick('cat'),shop=pick('shop');return {cat,shop,catExhausted:catEpisodes.every(e=>!!v['done:cat:'+e.id]||catPath(e,ops).length===3),shopReplay:!!v['done:shop:'+shop.id]||episodeProgress('shop',shop,ops).length===2};
}
export function validateRelaxOps(ops){
 if(!Array.isArray(ops)||ops.length>3000)throw Error('休息进度格式无效。');
 return ops.map(o=>{
  if(!o||typeof o.key!=='string'||! /^(?:paper:(?:seen|saved):[a-z0-9-]+|shop:[a-z0-9-]+|cat:cat-\d{2}|catpath:cat-\d{2}|(?:seen|done):(?:shop|cat):[a-z0-9-]+|current:(?:shop|cat)|decor:[a-z]+)$/.test(o.key)||o.key.length>100)throw Error('休息进度编号无效。');
  if(typeof o.changedAt!=='string'||!Number.isFinite(Date.parse(o.changedAt))||new Date(o.changedAt).toISOString()!==o.changedAt||Date.parse(o.changedAt)>Date.now()+300000)throw Error('休息进度时间无效。');
  if(typeof o.operationId!=='string'||o.operationId.length<1||o.operationId.length>100)throw Error('休息操作编号无效。');
  const value=o.value;
  if(/^(?:seen|done):/.test(o.key)){const [,kind,id]=o.key.split(':');if(!(kind==='cat'?catEpisodes:shopEpisodes).some(e=>e.id===id)||typeof value!=='string'||!Number.isFinite(Date.parse(value)))throw Error('内容浏览记录无效。');}
  if(o.key.startsWith('current:')){const episodes=o.key==='current:cat'?catEpisodes:shopEpisodes;if(!value||!episodes.some(e=>e.id===value.id)||!/^\d{4}-\d{2}-\d{2}$/.test(value.date)||!Number.isFinite(Date.parse(value.date+'T00:00:00+08:00')))throw Error('当前内容无效。');}
  if(o.key.startsWith('catpath:')&&(!catEpisodes.some(e=>o.key==='catpath:'+e.id)||!value||!Array.isArray(value.path)||value.path.length>3||value.path.some(p=>!['a','b'].includes(p))))throw Error('小猫对话进度无效。');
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
