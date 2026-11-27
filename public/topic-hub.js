import {createTopics} from './topics.js?v=20261119-topic-pages';
import {createKitchen} from './kitchen.js?v=20261119-topic-pages';
import {stopAudio} from './audio.js?v=20261109-cat-daily-1';
export function createTopicHub({translation,wordPages}){
 const body=createTopics({wordPages}),kitchen=createKitchen({translation,wordPages});let active=new URLSearchParams(location.search).get('topic')==='kitchen'?'kitchen':'body',host;
 function paint(){host.classList.remove('detail-open','reading-open');host.dataset.activeTopic=active;host.innerHTML=`<nav class="topic-switcher" aria-label="选择专题"><button data-topic-select="body" aria-pressed="${active==='body'}">01 身体部位</button><button data-topic-select="kitchen" aria-pressed="${active==='kitchen'}">02 烹饪与厨房</button></nav><div data-topic-pane></div>`;(active==='body'?body:kitchen).render(host.querySelector('[data-topic-pane]'));}
 document.addEventListener('click',e=>{const b=e.target.closest('[data-topic-select]');if(!b||!host?.contains(b))return;stopAudio();active=b.dataset.topicSelect;const url=new URL(location.href);url.searchParams.delete('body');url.searchParams.delete('term');url.searchParams.delete('story');url.searchParams.set('topic',active);history.replaceState(null,'',url);paint();});
 return {render(target){host=target;paint();}};
}
