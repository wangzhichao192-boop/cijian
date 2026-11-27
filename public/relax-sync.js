import {validateRelaxOps,mergeRelaxOps} from './relax-state.js?v=20261127-p1';
import {
 GITHUB_AUTH_EVENT,
 loadGithubAuth,
 isStaticHosting,
 resolveGithubApiBase,
 createGithubRepoClient,
} from './github-sync.js?v=20261127-p1';

function relaxDigest(list){
 return [...(list||[])].sort((a,b)=>a.key.localeCompare(b.key)).map(o=>`${o.key}:${o.changedAt}:${o.operationId}:${JSON.stringify(o.value)}`).join('|');
}

export function createRelaxStore({key,enabled=true,onChange=()=>{}}){
 let mode=(loadGithubAuth()||isStaticHosting())?'github':'api';
 let ops=[],dirty=false,busy=false,timer,account=null,ready=false,storageBroken=false,status='正在连接…',ghDigest='',ghEtag=null;
 try{const saved=JSON.parse(localStorage.getItem(key)||'null');if(saved){ops=validateRelaxOps(saved.ops||[]);account=saved.account||null;}}catch{storageBroken=true;status='本机记录暂不可读，原数据已保留';}
 const notify=()=>onChange({ops,status,ready});
 function keep(){if(storageBroken)return;try{localStorage.setItem(key,JSON.stringify({version:1,account,ops}));}catch{status='本机空间不足，请保持页面打开并联网同步';}}

 async function requestApi(options){
  const r=await fetch('/api/relax',{...options,cache:'no-store',signal:AbortSignal.timeout(15000)});
  const ctype=r.headers.get('content-type')||'';
  if((r.status===404||r.status===405||!ctype.includes('application/json'))&&r.status!==401){
   const err=Error('STATIC_HOST_FALLBACK');
   err.staticFallback=true;
   throw err;
  }
  const b=await r.json();
  if(!r.ok)throw Error(b.error||'暂时无法连接');
  return b;
 }

 async function runGithubRelax(){
  const auth=loadGithubAuth();
  if(!auth){
   ready=true;
   status='未登录 · 休息记录保存在本机';
   notify();
   return;
  }
  const client=createGithubRepoClient({...auth,apiBase:resolveGithubApiBase()});
  let remoteOps=[];
  const result=await client.syncJsonWithMerge({
   path:'relax.json',
   etag:ghEtag,
   commitMessage:`sync relax (${new Date().toISOString().slice(0,16)}Z)`,
   mergeRemote:remote=>{
    remoteOps=remote?.ops?validateRelaxOps(remote.ops):[];
    ops=mergeRelaxOps(ops,remoteOps);
    account=client.accountId;
    keep();
    ready=true;
    notify();
    return ops;
   },
   remoteNeedsWrite:(remote,isNotModified,merged)=>{
    if(isNotModified)return relaxDigest(ops)!==ghDigest;
    if(!remote)return merged.length>0;
    return relaxDigest(remoteOps)!==relaxDigest(merged);
   },
   buildPayload:merged=>({version:1,updatedAt:new Date().toISOString(),ops:merged}),
  });
  ghDigest=relaxDigest(ops);
  if(result.etag)ghEtag=result.etag;
  else if(result.wrote)ghEtag=null;
  status='GitHub 休息进度已同步';
 }

 async function runApiRelax(){
  const page=await requestApi();
  if(account&&!account.startsWith('github:')&&account!==page.account)throw Error('账号已变化，请切回原账号后同步');
  account=page.account;ops=mergeRelaxOps(ops,validateRelaxOps(page.ops));keep();ready=true;notify();
  const snapshot=ops;const result=await requestApi({method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ops:snapshot})});
  ops=mergeRelaxOps(ops,validateRelaxOps(result.ops));keep();status='休息进度已同步';
 }

 async function run(){
  if(busy)return;
  if(!enabled){ready=true;status='本机试玩';notify();return;}
  if(!navigator.onLine){ready=true;status='离线保存，联网后同步';notify();return;}
  if(storageBroken){ready=true;notify();return;}
  busy=true;dirty=false;status='正在同步…';notify();
  try{
   if(mode==='github'){
    await runGithubRelax();
   }else{
    try{
     await runApiRelax();
    }catch(err){
     if(err.staticFallback){
      mode='github';
      await runGithubRelax();
     }else throw err;
    }
   }
  }catch(e){status=(e.message||'连接失败')+' · 已留在本机';}
  finally{busy=false;ready=true;notify();if(dirty)schedule();}
 }

 function schedule(){clearTimeout(timer);if(busy){dirty=true;return;}timer=setTimeout(run,900);}
 function set(keyName,value){const previous=ops.find(o=>o.key===keyName);const at=Math.max(Date.now(),previous?Date.parse(previous.changedAt)+1:0);const op={key:keyName,value,changedAt:new Date(at).toISOString(),operationId:crypto.randomUUID()};validateRelaxOps([op]);ops=mergeRelaxOps(ops,[op]);keep();notify();schedule();}

 window.addEventListener(GITHUB_AUTH_EVENT,e=>{
  if(e.detail){mode='github';ghEtag=null;run();}
  else if(mode==='github'){ghEtag=null;ghDigest='';status='未登录 · 休息记录保存在本机';notify();}
 });
 window.addEventListener('online',run);
 window.addEventListener('storage',e=>{if(e.key!==key||!e.newValue)return;try{const other=JSON.parse(e.newValue);if(account&&other.account&&account!==other.account)return;ops=mergeRelaxOps(ops,validateRelaxOps(other.ops));keep();notify();schedule();}catch{}});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)run();});
 queueMicrotask(run);
 return {get:()=>ops,set,run};
}
