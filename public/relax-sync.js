import {validateRelaxOps,mergeRelaxOps} from './relax-state.js?v=20261105-books-reference-4';
export function createRelaxStore({key,enabled=true,onChange=()=>{}}){
 let ops=[],dirty=false,busy=false,timer,account=null,ready=false,storageBroken=false,status='正在连接…';
 try{const saved=JSON.parse(localStorage.getItem(key)||'null');if(saved){ops=validateRelaxOps(saved.ops||[]);account=saved.account||null;}}catch{storageBroken=true;status='本机记录暂不可读，原数据已保留';}
 const notify=()=>onChange({ops,status,ready});
 function keep(){if(storageBroken)return;try{localStorage.setItem(key,JSON.stringify({version:1,account,ops}));}catch{status='本机空间不足，请保持页面打开并联网同步';}}
 async function request(options){const r=await fetch('/api/relax',{...options,cache:'no-store',signal:AbortSignal.timeout(15000)});const b=await r.json();if(!r.ok)throw Error(b.error||'暂时无法连接');return b;}
 async function run(){if(busy)return;if(!enabled){ready=true;status='本机试玩';notify();return;}if(!navigator.onLine){ready=true;status='离线保存，联网后同步';notify();return;}if(storageBroken){ready=true;notify();return;}busy=true;dirty=false;status='正在同步…';notify();
  try{const page=await request();if(account&&account!==page.account)throw Error('账号已变化，请切回原账号后同步');account=page.account;ops=mergeRelaxOps(ops,validateRelaxOps(page.ops));keep();ready=true;notify();
   const snapshot=ops;const result=await request({method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ops:snapshot})});
   ops=mergeRelaxOps(ops,validateRelaxOps(result.ops));keep();status='休息进度已同步';
  }catch(e){status=(e.message||'连接失败')+' · 已留在本机';}finally{busy=false;ready=true;notify();if(dirty)schedule();}}
 function schedule(){clearTimeout(timer);if(busy){dirty=true;return;}timer=setTimeout(run,700);}
 function set(keyName,value){const previous=ops.find(o=>o.key===keyName);const at=Math.max(Date.now(),previous?Date.parse(previous.changedAt)+1:0);const op={key:keyName,value,changedAt:new Date(at).toISOString(),operationId:crypto.randomUUID()};validateRelaxOps([op]);ops=mergeRelaxOps(ops,[op]);keep();notify();schedule();}
 window.addEventListener('online',run);window.addEventListener('storage',e=>{if(e.key!==key||!e.newValue)return;try{const other=JSON.parse(e.newValue);if(account&&other.account&&account!==other.account)return;ops=mergeRelaxOps(ops,validateRelaxOps(other.ops));keep();notify();schedule();}catch{}});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)run();});queueMicrotask(run);return {get:()=>ops,set,run};
}
