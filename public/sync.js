import {showSyncStatus} from './ui.js?v=20261127-p1';
import {validateBackup,validateFavoriteOps,mergeBackup,mergeFavoriteOps} from './core.js?v=20261127-p1';
import {
 GITHUB_AUTH_EVENT,
 loadGithubAuth,
 isStaticHosting,
 resolveGithubApiBase,
 createGithubRepoClient,
} from './github-sync.js?v=20261202-s1';
import {initGithubAuthDialog,openGithubAuthDialog,refreshGithubAuthDialog} from './github-auth-ui.js?v=20261127-p1';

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
export function progressPayloadDigest(state){
 const ev=[...(state.events||[])].map(e=>`${e.id}:${e.reviewAhead?1:0}`).sort().join(',');
 return ev+'||'+opsDigest(state);
}

export function connectSync({key,data,history,getState,apply,enabled=true,onReady=()=>{},beforeValidate=null}) {
 let notified=false;const readyOnce=()=>{if(!notified){notified=true;onReady();}};
 let mode=(loadGithubAuth()||isStaticHosting())?'github':'api';
 let busy=false,dirty=false,timer,meta={account:null,cursor:0,accepted:[],opsDigest:'',ghDigest:'',ghEtag:null},message='正在连接云端…';
 try{
  const m=JSON.parse(localStorage.getItem(key+'.cloud')||'null');
  if(m&&Array.isArray(m.accepted)&&Number.isSafeInteger(m.cursor)){
   meta={
    account:m.account||null,
    cursor:Math.max(0,m.cursor),
    accepted:m.accepted,
    opsDigest:typeof m.opsDigest==='string'?m.opsDigest:'',
    ghDigest:typeof m.ghDigest==='string'?m.ghDigest:'',
    ghEtag:typeof m.ghEtag==='string'?m.ghEtag:null,
   };
  }
 }catch{}
 const accepted=new Set(meta.accepted);
 const button=document.querySelector('#sync-status');
 const loginBtn=document.querySelector('#sync-login');
 const manageBtn=document.querySelector('#github-sync-manage');
 const notice=document.querySelector('#sync-warning');

 const status=(text,bad=false)=>{
  message=text;
  showSyncStatus(button,text,bad);
  if(notice){
   notice.hidden=!bad;
   notice.textContent=bad?text:'';
  }
  if(document.querySelector('#github-auth-dialog')?.open)refreshGithubAuthDialog();
 };
 const setLoginVisible=show=>{if(loginBtn)loginBtn.hidden=!show;};
 const keepMeta=()=>{meta.accepted=[...accepted];try{localStorage.setItem(key+'.cloud',JSON.stringify(meta));}catch{}};
 const clockNow=()=>new Intl.DateTimeFormat('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date());

 async function requestApi(path,options){
  const r=await fetch(path,{...options,cache:'no-store',signal:AbortSignal.timeout(20000)});
  const ctype=r.headers.get('content-type')||'';
  if((r.status===404||r.status===405||!ctype.includes('application/json'))&&r.status!==401){
   const err=Error('STATIC_HOST_FALLBACK');
   err.staticFallback=true;
   throw err;
  }
  const body=await r.json().catch(()=>({error:r.status===401?'请登录后同步。':'云端暂时无法连接。'}));
  if(r.status===401)setLoginVisible(true);
  if(!r.ok)throw Error(body.error||'同步暂不可用。');
  setLoginVisible(false);
  return body;
 }

 async function runGithubSync({full=false}={}){
  const auth=loadGithubAuth();
  if(!auth){
   setLoginVisible(true);
   status('未登录 · 仅本机保存（点此登录 GitHub 同步）',false);
   return;
  }
  setLoginVisible(false);
  status('正在同步 GitHub…');
  const client=createGithubRepoClient({...auth,apiBase:resolveGithubApiBase()});
  if(meta.account&&meta.account.startsWith('github:')&&meta.account!==client.accountId&&getState().events.length>0){
   meta.ghDigest='';meta.ghEtag=null;
  }
  let remoteNormalized=null;
  const result=await client.syncJsonWithMerge({
   path:'progress.json',
   etag:full?null:meta.ghEtag,
   commitMessage:`sync progress (${new Date().toISOString().slice(0,16)}Z)`,
   mergeRemote:async remote=>{
    if(!remote){remoteNormalized=null;return getState();}
    if(beforeValidate)await beforeValidate(remote);
    const incoming=validateBackup({...remote,favorites:[]},data.cards,data.words,history);
    const ops=validateFavoriteOps(remote.favoriteOps||[],data.words);
    remoteNormalized={events:incoming.events,favoriteOps:ops,masteredOps:incoming.masteredOps};
    const merged=mergeBackup(getState(),incoming);
    merged.favoriteOps=mergeFavoriteOps(getState().favoriteOps,ops);
    merged.favorites=merged.favoriteOps.filter(o=>o.saved).map(o=>o.wordId);
    if(progressChanged(getState(),merged))apply(merged);
    return merged;
   },
   remoteNeedsWrite:(remote,isNotModified,merged)=>{
    if(isNotModified)return progressPayloadDigest(getState())!==meta.ghDigest;
    if(!remote)return true;
    return progressPayloadDigest(remoteNormalized||{events:[],favoriteOps:[],masteredOps:[]})!==progressPayloadDigest(merged);
   },
   buildPayload:merged=>({
    version:1,
    updatedAt:new Date().toISOString(),
    events:merged.events,
    favoriteOps:merged.favoriteOps||[],
    masteredOps:merged.masteredOps||[],
   }),
  });
  meta.account=client.accountId;
  meta.ghDigest=progressPayloadDigest(getState());
  if(result.etag)meta.ghEtag=result.etag;
  else if(result.wrote)meta.ghEtag=null;
  keepMeta();
  status('GitHub 已同步 · '+clockNow());
 }

 async function runApiSync({full=false}={}){
  const localEvents=getState().events||[];
  let cursor=(full||meta.cursor<=0||(meta.cursor>0&&localEvents.length===0&&accepted.size>0))?0:meta.cursor;
  do{
   const page=await requestApi('/api/progress?cursor='+cursor);
   if(meta.account&&!meta.account.startsWith('github:')&&meta.account!==page.account)throw Error('当前账号与本机记录不同，请先导出备份并切回原账号。');
   meta.account=page.account;
   if(beforeValidate)await beforeValidate(page);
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
    const body=await requestApi('/api/progress',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({events:pending.slice(i,i+250),favoriteOps:current.favoriteOps||[],masteredOps:current.masteredOps||[]})});
    for(const id of body.accepted)accepted.add(id);keepMeta();
   }
   meta.opsDigest=digest;
   keepMeta();
  }
  status('云端已同步 · '+clockNow());
 }

 async function run({full=false}={}){
  if(!enabled){status('本地测试 · 不上传学习记录');readyOnce();return;}
  if(busy)return;
  if(!navigator.onLine){status('离线 · 新记录保存在本机，联网后补传',true);readyOnce();return;}
  busy=true;dirty=false;
  try{
   if(mode==='github'){
    await runGithubSync({full});
   }else{
    status('正在同步…');
    try{
     await runApiSync({full});
    }catch(err){
     if(err.staticFallback){
      mode='github';
      await runGithubSync({full});
     }else throw err;
    }
   }
  }catch(e){status((e.message||'连接失败')+' · 本机记录保留，可点此重试',true);}
  finally{busy=false;readyOnce();if(dirty)schedule();}
 }

 function schedule(){if(busy){dirty=true;return;}clearTimeout(timer);timer=setTimeout(()=>run(),1200);}

 initGithubAuthDialog({
  onSyncNow:()=>run({full:true}),
  getStatus:()=>message,
 });

 if(button)button.onclick=()=>{
  if(mode==='github'&&!loadGithubAuth())openGithubAuthDialog();
  else run({full:true});
 };
 if(loginBtn)loginBtn.onclick=()=>{
  if(mode==='github'||isStaticHosting())openGithubAuthDialog();
  else location.href='/signin-with-chatgpt?return_to=/';
 };
 if(manageBtn)manageBtn.onclick=()=>openGithubAuthDialog();

 window.addEventListener(GITHUB_AUTH_EVENT,e=>{
  if(e.detail){
   mode='github';
   meta.ghEtag=null;
   run({full:true});
  }else if(mode==='github'){
   meta.ghEtag=null;
   meta.ghDigest='';
   keepMeta();
   setLoginVisible(true);
   status('已退出 · 仅本机保存',false);
  }
 });
 window.addEventListener('online',()=>run());
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)run();});
 setInterval(()=>{if(!document.hidden)run();},60000);
 run();
 return {schedule,run,status:()=>message,mode:()=>mode};
}
