import {playRecording} from './audio.js?v=20261129-drama2';
import {bodyArt} from './body-art.js?v=20261127-p1';
import {bindWordPages} from './word-pages.js?v=20261208-sg1';
import {escapeHtml as esc} from './core.js?v=20261127-p1';

// A read-only knowledge atlas: viewing a topic never writes learning evidence.
export function createTopics({wordPages,assetVersion=''}){
 let atlas,loading,active=(typeof location!=='undefined'?new URLSearchParams(location.search).get('body'):null)||'main',mode='front',wordView={},request=0,currentHost;
 const modes={front:'全身',face:'头面',back:'背面'};
 const topicUrl=assetVersion?`topics/body-parts.json?v=${encodeURIComponent(assetVersion)}`:'topics/body-parts.json?v=20261127-p1';
 async function load(){return atlas||(loading||=fetch(topicUrl).then(r=>{if(!r.ok)throw Error('topic');return r.json();}).then(d=>{atlas=d;const first=d.words.find(w=>w.id===active)||d.words[0];active=first.id;mode=first.view;return d;}).catch(e=>{loading=null;throw e;}));}
 function silhouette(){return bodyArt(mode);}
 function label(w){const left=w.side==='left',selected=w.id===active;return `<g class="body-marker ${selected?'selected':''}" role="button" tabindex="0" data-body-word="${w.id}" aria-label="${esc(w.fr+' '+w.zh)}" aria-pressed="${selected}"><path d="M${w.x} ${w.y} L${left?175:365} ${w.labelY} H${left?150:390}" class="body-leader"/><circle cx="${w.x}" cy="${w.y}" r="18" class="body-hit"/><circle cx="${w.x}" cy="${w.y}" r="5" class="body-point"/></g>`;}
 function wordLabel(w){return `<button class="body-word-label ${w.side} ${w.id===active?'selected':''}" style="top:${w.labelY/625*100}%" data-body-word="${w.id}" aria-pressed="${w.id===active}"><span lang="fr">${esc(w.fr)}</span><span>${esc(w.zh)}</span></button>`;}
 function detail(w){return topicWordDetail(w,{pages:wordPages(),state:wordView});}
 function mount(host){bindWordPages(host.querySelector('#body-memory-card'),wordView);}
 function paint(host){const raw=atlas.words.filter(w=>w.view===mode);const words=raw.map(w=>{const same=raw.filter(x=>x.side===w.side).sort((a,b)=>a.labelY-b.labelY);return {...w,labelY:same.length===1?w.labelY:45+same.findIndex(x=>x.id===w.id)*535/(same.length-1)};});const familyCount=new Set(atlas.words.flatMap(w=>(w.family||[]).map(f=>f.fr||f.word)).filter(Boolean)).size;host.innerHTML=`<header class="topic-heading"><div><p class="eyebrow">THÈME 01 · LE CORPS HUMAIN</p><h2>身体部位，<em>一处一处记。</em></h2><p>${esc(atlas.subtitle)}</p></div><span class="topic-count">${atlas.words.length} 个部位${familyCount?` · ${familyCount} 个同族词`:''}</span></header><div class="body-layout"><section class="body-map-panel" aria-label="人体词汇地图"><div class="body-mode-tabs" aria-label="人体视图">${Object.entries(modes).map(([id,name])=>`<button data-body-mode="${id}" aria-pressed="${mode===id}">${name}</button>`).join('')}</div><p class="body-map-hint">点部位或词语，看它的记忆线索。</p><div class="body-atlas"><svg class="body-map" viewBox="0 0 540 625" role="group" aria-label="${modes[mode]}人体示意图"><title>${modes[mode]}身体部位词汇图</title><ellipse cx="270" cy="604" rx="96" ry="7" fill="#e6e7dc"/>${silhouette()}${words.map(label).join('')}</svg><div class="body-labels">${words.map(wordLabel).join('')}</div></div><p class="body-map-note">位置示意 · 连着冠词一起读</p><details class="body-all-words"><summary>按词选择 · 全部 ${atlas.words.length} 个部位</summary><div>${atlas.words.map(w=>`<button data-body-word="${w.id}" aria-pressed="${active===w.id}"><span lang="fr">${esc(w.fr)}</span><small>${esc(w.zh)}</small></button>`).join('')}</div></details></section><aside class="body-card" id="body-memory-card" aria-labelledby="body-word-title">${detail(atlas.words.find(w=>w.id===active))}</aside></div><section class="body-method"><h3>先连成几条小路线</h3><div><p><strong lang="fr">bras → main → doigt</strong>胳膊 → 手 → 手指</p><p><strong lang="fr">jambe → genou → pied → orteil</strong>腿 → 膝盖 → 脚 → 脚趾</p><p><strong lang="fr">tête ≠ visage · ventre ≠ dos</strong>头和脸分开；肚子在前，背在后</p></div><p>先指位置，读“冠词＋词”；再接一条熟悉的英语或法语同族词。一次挑几项就好。</p></section>`;mount(host);}
 async function render(host){currentHost=host;const n=++request;host.innerHTML='<p class="fine" role="status">正在打开身体部位专题…</p>';try{await load();if(n===request&&host.isConnected){
  paint(host);
  const target=typeof location!=='undefined'?new URLSearchParams(location.search).get('body'):null;
  if(target===active&&matchMedia('(max-width:760px)').matches)host.closest('#topics-content')?.classList.add('detail-open');
 }}catch{if(n===request)host.innerHTML='<p>专题暂时没打开。</p><button class="secondary" data-topic-retry>重试</button>';}}
 document.addEventListener('click',e=>{const outer=e.target.closest('#topics-content');if(!outer||outer.dataset?.activeTopic==='kitchen')return;const root=currentHost||outer;const audio=e.target.closest('[data-topic-audio]');if(audio){playRecording(audio.dataset.topicAudio,()=>{audio.title='播放失败，点此重试';audio.setAttribute('aria-label','播放失败，点此重试');});return;}if(e.target.closest('[data-body-map-return]')){outer.classList.remove('detail-open');return;}const word=e.target.closest('[data-body-word]'),tab=e.target.closest('[data-body-mode]');if(word){const w=atlas.words.find(w=>w.id===word.dataset.bodyWord);if(!w)return;active=w.id;wordView={};if(mode!==w.view){mode=w.view;paint(root);}else{root.querySelector('#body-memory-card').innerHTML=detail(w);root.querySelectorAll('[data-body-word]').forEach(el=>{const selected=el.dataset.bodyWord===active;el.classList.toggle('selected',selected);el.setAttribute('aria-pressed',selected);});mount(root);}if(matchMedia('(max-width: 760px)').matches)outer.classList.add('detail-open');}if(tab){mode=tab.dataset.bodyMode;if(!atlas.words.some(w=>w.id===active&&w.view===mode)){active=atlas.words.find(w=>w.view===mode).id;wordView={};}paint(root);}if(e.target.closest('[data-topic-retry]'))render(root);});
 document.addEventListener('keydown',e=>{const el=e.target.closest('g[data-body-word]');if(el&&['Enter',' '].includes(e.key)){e.preventDefault();el.dispatchEvent(new MouseEvent('click',{bubbles:true}));}});
 return{render};
}

 const speaker=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4zM16 8q4 4 0 8m3-11q7 7 0 14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

export function topicWordDetail(w,{kitchen=false,pages,state={}}){
 state.lemma=w.fr;
 const html=pages.render(state,kitchen?'kitchen-topic':'body-topic').html;
 const direct=kitchen?'?topic=kitchen&term=':'?body=';
 return `<header class="topic-word-heading ${kitchen&&w.fr.length>18?'long-title':''}">
  <button type="button" class="body-back-map" data-body-map-return>← ${kitchen?'选词':'选部位'}</button>
  <div><h3 id="body-word-title" lang="fr" data-no-lookup>${esc(w.fr)}</h3><button type="button" class="topic-listen" data-topic-audio="${esc(w.audioText)}" aria-label="播放${esc(w.fr)}的法语读音" title="听法语读音">${speaker}</button>
   <span class="body-word-meaning">${esc(w.zh)}</span><span class="topic-ipa">${esc(w.ipa)}</span></div>
 </header>
 ${html}
 <footer class="topic-word-footer">
  <button type="button" class="text-btn" data-lexicon="${esc(w.fr)}">打开完整词条</button>
  <a href="${direct}${encodeURIComponent(w.id)}#reading" aria-label="打开${esc(w.fr)}的专题链接" title="专题链接">↗</a>
 </footer>`;
}
