import {showSyncStatus} from './ui.js?v=20261127-p1';
import {validateBackup,validateFavoriteOps,mergeBackup,mergeFavoriteOps} from './core.js?v=20261127-p1';
// A merge can add a missing early-review flag without adding an event.
export function progressChanged(previous,merged){
 if(previous.events.length!==merged.events.length)return true;
 const earlyCount=events=>events.filter(e=>e.reviewAhead===true).length;
 if(earlyCount(previous.events)!==earlyCount(merged.events))return true;
 for(const key of ['favoriteOps','masteredOps']){
  const left=previous[key]||[],right=merged[key]||[];
  if(left.length!==right.length)return true;
  const byWord=new Map(left.map(o=>[o.wordId,o]));
  if(right.some(o=>{const old=byWord.get(o.wordId);return !old||['saved','changedAt','operationId'].some(k=>old[k]!==o[k]);}))return true;
 }
 return false;
}
export function opsDigest(state){
 const encode=list=>[...(list||[])].sort((a,b)=>a.wordId.localeCompare(b.wordId)).map(o=>`${o.wordId}:${o.saved?1:0}:${o.changedAt}:${o.operationId}`).join('|');
 return encode(state.favoriteOps)+'#'+encode(state.masteredOps);
}
export function connectSync({key,data,history,getState,apply,enabled=true,onReady=()=>{}}) {
 let notified=false;const readyOnce=()=>{if(!notified){notified=true;onReady();}};
 let busy=false,dirty=false,timer,meta={account:null,cursor:0,accepted:[],opsDigest:''},message='正在连接云端…';
 try{const m=JSON.parse(localStorage.getItem(key+'.cloud')||'null');if(m&&Array.isArray(m.accepted)&&Number.isSafeInteger(m.cursor))meta={account:m.account||null,cursor:Math.max(0,m.cursor),accepted:m.accepted,opsDigest:typeof m.opsDigest==='string'?m.opsDigest:''};}catch{}
 const accepted=new Set(meta.accepted);
 const button=document.querySelector('#sync-status');
 const notice=document.querySelector('#sync-warning');
 const status=(text,bad=false)=>{
  message=text;
  showSyncStatus(button,text,bad);
  notice.hidden=!bad;
  notice.textContent=bad?text:'';
 };
 const keepMeta=()=>{meta.accepted=[...accepted];try{localStorage.setItem(key+'.cloud',JSON.stringify(meta));}catch{}};
 async function request(path,options){const r=await fetch(path,{...options,cache:'no-store',signal:AbortSignal.timeout(20000)});const body=await r.json().catch(()=>({error:r.status===401?'请登录后同步。':'云端暂时无法连接。'}));if(r.status===401)document.querySelector('#sync-login').hidden=false;if(!r.ok)throw Error(body.error||'同步暂不可用。');document.querySelector('#sync-login').hidden=true;return body;}
 async function run({full=false}={}){
  if(!enabled){status('本地测试 · 不上传学习记录');readyOnce();return;}
  if(busy)return;
  if(!navigator.onLine){status('离线 · 新记录保存在本机，联网后补传',true);readyOnce();return;}
  busy=true;dirty=false;status('正在同步…');
  try{
   const localEvents=getState().events||[];
   let cursor=(full||meta.cursor<=0||(meta.cursor>0&&localEvents.length===0&&accepted.size>0))?0:meta.cursor;
   do{
    const page=await request('/api/progress?cursor='+cursor);
    if(meta.account&&meta.account!==page.account)throw Error('当前账号与本机记录不同，请先导出备份并切回原账号。');
    meta.account=page.account;
    const incoming=validateBackup({...page,favorites:[]},data.cards,data.words,history);
    const ops=validateFavoriteOps(page.favoriteOps,data.words);
    const merged=mergeBackup(getState(),incoming);merged.favoriteOps=mergeFavoriteOps(getState().favoriteOps,ops);merged.favorites=merged.favoriteOps.filter(o=>o.saved).map(o=>o.wordId);
    if(progressChanged(getState(),merged))apply(merged);for(const e of incoming.events)accepted.add(e.id);
    cursor=Math.max(cursor,page.cursor||0);meta.cursor=cursor;keepMeta();
    if(!page.hasMore)break;
   }while(true);
   const current=getState();
   const pending=current.events.filter(e=>!accepted.has(e.id));
   const digest=opsDigest(current);
   const opsChanged=digest!==meta.opsDigest;
   if(pending.length>0||opsChanged){
    for(let i=0;i<pending.length||(i===0&&opsChanged);i+=250){
     const body=await request('/api/progress',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({events:pending.slice(i,i+250),favoriteOps:current.favoriteOps||[],masteredOps:current.masteredOps||[]})});
     for(const id of body.accepted)accepted.add(id);keepMeta();
    }
    meta.opsDigest=digest;
    keepMeta();
   }
   status('云端已同步 · '+new Intl.DateTimeFormat('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date()));
  }catch(e){status((e.message||'连接失败')+' · 本机记录保留，可点此重试',true);}
  finally{busy=false;readyOnce();if(dirty)schedule();}
 }
 function schedule(){if(busy){dirty=true;return;}clearTimeout(timer);timer=setTimeout(()=>run(),1000);}
 button.onclick=()=>run();
 window.addEventListener('online',()=>run());
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)run();});
 setInterval(()=>{if(!document.hidden)run();},60000);
 run();return {schedule,run,status:()=>message};
}
