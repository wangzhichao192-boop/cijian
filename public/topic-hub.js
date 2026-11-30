import {createTopics} from './topics.js?v=20261129-drama2';
import {createKitchen} from './kitchen.js?v=20261129-drama2';
import {stopAudio} from './audio.js?v=20261129-drama2';
export function createTopicHub({translation,wordPages,prepareTopic=()=>Promise.resolve(true),assetVersion=''}){
 const body=createTopics({wordPages,assetVersion}),kitchen=createKitchen({translation,wordPages,assetVersion});let active=new URLSearchParams(location.search).get('topic')==='kitchen'?'kitchen':'body',host,ticket=0;
 async function paint(){
  const current=++ticket;
  host.classList.remove('detail-open','reading-open');
  host.dataset.activeTopic=active;
  host.innerHTML=`<nav class="topic-switcher" aria-label="选择专题"><button data-topic-select="body" aria-pressed="${active==='body'}">01 身体部位</button><button data-topic-select="kitchen" aria-pressed="${active==='kitchen'}">02 烹饪与厨房</button></nav><div data-topic-pane><p class="fine">正在打开专题…</p></div>`;
  const pane=host.querySelector('[data-topic-pane]');
  const ready=await prepareTopic(active);
  if(current!==ticket||!pane?.isConnected)return;
  if(!ready){pane.innerHTML=`<button class="secondary" data-topic-select="${active}">重新打开专题</button>`;return;}
  (active==='body'?body:kitchen).render(pane);
 }
 document.addEventListener('click',e=>{const b=e.target.closest('[data-topic-select]');if(!b||!host?.contains(b))return;stopAudio();active=b.dataset.topicSelect;const url=new URL(location.href);url.searchParams.delete('body');url.searchParams.delete('term');url.searchParams.delete('story');url.searchParams.set('topic',active);history.replaceState(null,'',url);paint();});
 return {render(target){host=target;paint();}};
}
