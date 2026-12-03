import {escapeHtml as esc} from './core.js?v=20261127-p1';
import {notes,cats,shop} from './relax-legacy.js?v=20261127-p1';
import {catArt,art} from './relax-art.js?v=20261127-p1';
import {shopEpisodes,catEpisodes,originalLines} from './relax-content.js?v=20261127-p1';
import {catContext,catAdventure,catDialogueLines} from './relax-dialogue.js?v=20261127-p1';
import {literaryCards} from './relax-literature.js?v=20261127-p1';
import {RELAX_KEY,todayKey,dailyContent,chooseEpisode,catPath,valuesOf,choosePaper,storyState} from './relax-state.js?v=20261127-p1';
import {createRelaxStore} from './relax-sync.js?v=20261127-p1';
import {createReaderPlayer,recordingFor,playRecordings,stopAudio} from './audio.js?v=20261129-drama2';
import {translateIcon,audioIcon,showSyncStatus} from './ui.js?v=20261127-p1';
import {DRAMA_EPISODES,resolveDramaLineId} from './relax-drama.js?v=20261203-holmes';
import {SUBTEXT_CARDS,PARIS_TRIVIA,CINEMA_CHANSON} from './relax-flanerie.js?v=20261127-p1';

export {notes,cats,shop};
export const paperCards=[...notes.map((n,i)=>({id:'original-'+String(i+1).padStart(2,'0'),kind:n[0],fr:n[1],zh:n[2],provenance:'original',author:'词间',work:'原创小纸条'})),...literaryCards];
export const relaxLines=()=>[...originalLines(),...catDialogueLines(),...literaryCards.flatMap(c=>[{fr:c.fr,zh:c.zh},...(c.easyFr?[{fr:c.easyFr,zh:c.easyZh}]:[])])];
const labels={joke:'一点小幽默',dialogue:'迷你对话',gentle:'温柔一句',poem:'诗的一角',book:'书里的一句话',maxim:'格言与思考'};

export function initRelax({qa=false,announce=()=>{}}={}){
 const host=document.querySelector('#relax-content');if(!host)return;
 const player=createReaderPlayer(announce);
 let pane='drama',cornerTab='paper',flanerieTab='subtext',dramaEnding=null,dramaTrack='part1',dramaZhMode='follow',dramaRate=1.0,dramaActiveLineId=null;
 let ep=DRAMA_EPISODES.at(-1);
 dramaRate=ep.chapters?.length ? 0.9 : 1;
 const revealedSubtext=new Set();
 let category='all',paper=null,savedOnly=false,catId=null,storyId=null,store,ready=false,currentDate=todayKey(),rendering=false,paintAgain=false,context=catContext(),meta={status:'正在连接…',ready:false,ops:[]};
 const V=()=>valuesOf(store?.get()||meta.ops);
 const set=(key,value)=>store.set(key,value);
 const saved=id=>V()['paper:saved:'+id]===true;
 const speech=fr=>recordingFor(fr)?`<button class="text-btn relax-audio" data-speak="${esc(fr)}">${audioIcon}<span>听法语</span></button>`:'<span class="audio-pending">配音待补充</span>';
 function bilingual(fr,zh){return `<div class="relax-passage"><p class="relax-french" lang="fr">${esc(fr)}</p><div class="relax-tools">${speech(fr)}<button class="translation-toggle" data-relax-translate aria-label="查看译文" title="查看译文" aria-expanded="false">${translateIcon}</button></div><p class="relax-zh" hidden>${esc(zh)}</p></div>`;}

 host.innerHTML=`
  <div class="pause-navigation">
   <div class="pause-tabs" aria-label="轻松玩法">
    ${[['drama','广播剧'],['flanerie','法国文化漫游'],['corner','纸条与 Moka']].map(([id,t])=>`<button data-pause="${id}" aria-pressed="${id==='drama'}" class="${id==='drama'?'selected':''}">${t}</button>`).join('')}
   </div>
   <button id="relax-sync-status" class="sync-status" aria-label="休息区同步状态"></button>
  </div>
  <section id="pause-drama" class="pause-pane">
   <div class="relax-day-heading"><label class="archive-label">选集<select data-drama-episode aria-label="选择广播剧">${[...DRAMA_EPISODES].reverse().map(episode=>`<option value="${esc(episode.id)}">${esc(episode.number)} · ${esc(episode.titleZh)}</option>`).join('')}</select></label></div>
   <div data-drama-body></div>
  </section>
  <section id="pause-flanerie" class="pause-pane" hidden></section>
  <section id="pause-corner" class="pause-pane" hidden>
   <div class="corner-subtabs" role="tablist" aria-label="收藏角分区">
    <button type="button" data-corner-tab="paper" aria-pressed="true">随手抽纸条</button>
    <button type="button" data-corner-tab="cat" aria-pressed="false">小猫 Moka</button>
    <button type="button" data-corner-tab="shop" aria-pressed="false">逛一家小店</button>
   </div>
   <div id="corner-paper" class="corner-panel">
    <div class="paper-controls"><label class="paper-kind-label">挑一种<select id="paper-kind"><option value="all">随缘，都可以</option>${Object.entries(labels).map(([id,t])=>`<option value="${id}">${t}</option>`).join('')}</select></label><button class="text-btn" id="paper-shelf" aria-pressed="false">♡ 我的纸条</button></div>
    <div id="paper-saved-list" hidden></div>
    <article class="little-paper" id="little-paper" aria-live="polite"></article>
    <button class="primary draw-paper" id="draw-paper">再拆一张 ↗</button>
    <p class="pause-caption">喜欢就留一张，想走就走。</p>
   </div>
   <div id="corner-cat" class="corner-panel" hidden>
    <div class="relax-day-heading"><span id="cat-day-label" class="section-kicker"></span><label class="archive-label">换个话题<select id="cat-archive" aria-label="选择小猫话题"></select></label></div>
    <div class="relax-stock-tools"><span>慢慢聊，没聊过的都留着。</span><button class="text-btn" data-next-cat>换个话题 ↗</button></div>
    <div class="cat-corner"><div class="cat-companion"><button id="chatty-cat" class="chatty-cat" aria-label="轻轻摸摸 Moka">${catArt}</button><span class="cat-name">Moka · 本店休息主管</span><p id="cat-touch" class="cat-touch" aria-live="polite">摸摸 Moka</p></div><article id="cat-speech" class="cat-speech" aria-live="polite"></article></div>
   </div>
   <div id="corner-shop" class="corner-panel" hidden>
    <div class="relax-day-heading"><div><span class="section-kicker" id="shop-day-label"></span><h2 id="shop-title"></h2></div><label class="archive-label">换个故事<select id="shop-archive" aria-label="选择小店故事">${shopEpisodes.map(s=>`<option value="${s.id}">${s.title}</option>`).join('')}</select></label></div>
    <div class="relax-stock-tools"><span>没来过的日子，故事也会等你。</span><button class="text-btn" data-next-story>接着逛下一则 ↗</button></div>
    <div id="shop-scene" class="shop-scene" role="group"></div>
    <article id="shop-story" class="shop-story" aria-live="polite"></article>
   </div>
  </section>`;

 function canSee(){return !document.querySelector('#relax-view')?.hidden&&!document.hidden;}

 /* ---------------- Tab 1: Mini Radio Drama ---------------- */
 const DRAMA_RATES=[
  {value:1,label:'原速 · 1.0×',shortLabel:'原速'},
  {value:.85,label:'慢速 · 0.85×',shortLabel:'慢速'},
 ];
 const speakerMeta=id=>ep.cast.find(c=>c.id===id)||{name:'音效',role:'',color:'#7C8A81'};
 function isDramaVisible(){return !document.querySelector('#relax-view')?.hidden&&pane==='drama';}
 function dramaSrcFor(track){
  if(track==='A'&&ep.audio.endingASrc)return ep.audio.endingASrc;
  if(track==='B'&&ep.audio.endingBSrc)return ep.audio.endingBSrc;
  return ep.audio.part1Src||ep.audio.sampleSrc||null;
 }
 function activeDramaTrackSrc(){return dramaSrcFor(dramaTrack);}
 function activeDramaLines(){
  if(dramaTrack==='A'||dramaTrack==='B'){
   const ending=ep.endings.find(e=>e.id===dramaTrack);
   if(ending)return ending.lines;
  }
  return ep.part1;
 }
 function dramaTrackLabel(){
  if(ep.chapters)return ep.titleZh;
  return ep.endings.find(ending=>ending.id===dramaTrack)?.badge || `第一幕 · ${ep.part1Title}`;
 }
 function dramaTracks(){
  if(ep.chapters)return [];
  return [
   {id:'part1',label:'第一幕',active:dramaTrack==='part1'},
   ...(ep.audio.endingASrc?[{id:'A',label:'结局 A',active:dramaTrack==='A'}]:[]),
   ...(ep.audio.endingBSrc?[{id:'B',label:'结局 B',active:dramaTrack==='B'}]:[]),
  ];
 }
 function shouldShowDramaZh(lineId){
  if(dramaZhMode==='all')return true;
  if(dramaZhMode==='follow')return !!dramaActiveLineId&&lineId===dramaActiveLineId;
  return false;
 }
 function dramaZhButtonLabel(){
  if(dramaZhMode==='follow')return '译文：跟随';
  if(dramaZhMode==='all')return '译文：全部';
  return '译文：隐藏';
 }
 function dramaZhButtonTitle(){
  if(dramaZhMode==='follow')return '当前：读到哪句翻哪句（点此显示全部译文）';
  if(dramaZhMode==='all')return '当前：显示全部译文（点此隐藏译文）';
  return '当前：隐藏译文（点此恢复读到哪句翻哪句）';
 }
 function applyDramaZhVisibility(root=host.querySelector('#pause-drama')){
  if(!root)return;
  root.querySelectorAll('[data-drama-line]').forEach(el=>{
   const zh=el.querySelector('.drama-zh');
   if(zh)zh.hidden=!shouldShowDramaZh(el.dataset.dramaLine);
  });
  const btn=root.querySelector('[data-drama-toggle-zh]');
  if(btn){
   btn.textContent=dramaZhButtonLabel();
   btn.title=dramaZhButtonTitle();
   btn.dataset.zhMode=dramaZhMode;
   btn.classList.toggle('is-active',dramaZhMode!=='off');
   btn.setAttribute('aria-pressed',String(dramaZhMode!=='off'));
  }
 }
 function updateDramaSpeakingLine(t){
  const root=host.querySelector('#pause-drama');
  if(!root)return;
  const nextId=resolveDramaLineId(activeDramaLines(),t);
  if(nextId===dramaActiveLineId)return;
  dramaActiveLineId=nextId;
  const dialogOpen=!!document.querySelector('dialog[open]');
  root.querySelectorAll('[data-drama-line]').forEach(el=>{
   const isNow=!!nextId&&el.dataset.dramaLine===nextId;
   el.classList.toggle('is-speaking',isNow);
   const zh=el.querySelector('.drama-zh');
   if(zh)zh.hidden=!shouldShowDramaZh(el.dataset.dramaLine);
   if(isNow&&!dialogOpen)el.scrollIntoView({block:'nearest',behavior:'smooth'});
  });
 }
 function dramaTrackSpec(){
  const src=activeDramaTrackSrc();
  if(!src)return null;
  return {
   id:`drama:${ep.id}:${dramaTrack}`,
   owner:'drama',
   src,
   title:dramaTrackLabel(),
   panelTitle:dramaTrackLabel(),
   kicker:`广播剧 · ${ep.number}`,
   status:`${ep.title} · 多角色情境配音`,
   subject:'广播剧',
   rates:ep.chapters?[
    {value:0.9,label:'正常 · 0.9×',shortLabel:'正常'},
    {value:0.8,label:'慢速 · 0.8×',shortLabel:'慢速'},
    DRAMA_RATES[0],
   ]:DRAMA_RATES,
   defaultRate:dramaRate,
   tracks:dramaTracks(),
   onSelectTrack:track=>switchDramaTrack(track),
   onRateChange:nextRate=>{dramaRate=nextRate;},
   onTimeUpdate:t=>updateDramaSpeakingLine(t),
   onEnded:()=>{
    if(dramaTrack==='part1'&&!document.querySelector('dialog[open]')){
     host.querySelector('.drama-choice-box')?.scrollIntoView({block:'center',behavior:'smooth'});
    }
   },
  };
 }
 function syncDramaPlayer(options){
  if(!isDramaVisible())return;
  const spec=dramaTrackSpec();
  if(spec)player.showTrack(spec,options);
  else player.hide('drama');
 }
 function switchDramaTrack(track,{scrollEnding=false}={}){
  const prevTrack=dramaTrack,prevEnding=dramaEnding;
  dramaTrack=track;
  if(track==='A'||track==='B')dramaEnding=track;
  if(prevTrack!==dramaTrack)dramaActiveLineId=null;
  if(prevTrack!==dramaTrack||prevEnding!==dramaEnding)renderDrama();
  else syncDramaPlayer();
  if(scrollEnding&&!document.querySelector('dialog[open]')){
   host.querySelector('.drama-ending-script')?.scrollIntoView({block:'nearest',behavior:'smooth'});
  }
 }
 function playDramaAt(track,seekSec){
  const changed=dramaTrack!==track||((track==='A'||track==='B')&&dramaEnding!==track);
  if(changed){
   dramaTrack=track;
   if(track==='A'||track==='B')dramaEnding=track;
   dramaActiveLineId=null;
   renderDrama(false);
  }
  const spec=dramaTrackSpec();
  if(!spec)return;
  player.showTrack(spec,{seek:Math.max(0,Number(seekSec)||0),autoplay:true});
 }
 function renderDrama(syncPlayer=true){
  const root=host.querySelector('[data-drama-body]');if(!root)return;
  const ending=ep.endings.find(e=>e.id===dramaEnding);
  const src=activeDramaTrackSrc();
  const renderScriptLines=(lines,partTag)=>lines.map(l=>{
   if(l.speaker==='sfx'){
    return `<div class="drama-sfx ${dramaActiveLineId===l.id?'is-speaking':''}" data-drama-line="${esc(l.id)}" data-drama-seek="${l.start}" data-drama-part="${partTag}"><span>♪ 音效 · ${esc(l.text)}</span></div>`;
   }
   const sp=speakerMeta(l.speaker);
   return `<div class="drama-line ${dramaActiveLineId===l.id?'is-speaking':''}" data-drama-line="${esc(l.id)}" data-drama-part="${partTag}">
    <button type="button" class="drama-speaker-pill" style="--spk:${sp.color}" data-drama-seek="${l.start}" data-drama-part="${partTag}" title="点此从这一句播放">▶ ${esc(sp.name)}</button>
    <div class="drama-line-body">
     <p class="drama-fr" lang="fr">${esc(l.fr)}</p>
     <p class="drama-zh" ${shouldShowDramaZh(l.id)?'':'hidden'}>${esc(l.zh)}</p>
    </div>
   </div>`;
  }).join('');

  const chaptersHtml=ep.chapters?.map((chapter,index,chapters)=>{
   const lines=ep.part1.slice(chapter.fromLine,chapters[index+1]?.fromLine);
   return `<section class="drama-script" aria-label="第 ${index+1} 场">
    <h3>第 ${index+1} 场 · ${esc(chapter.title)}</h3>
    ${renderScriptLines(lines,'part1')}
   </section>`;
  }).join('');
  const chapterButtons=ep.chapters?.map((chapter,index)=>
   `<button type="button" class="pill-opt" data-drama-part="part1" data-drama-seek="${chapter.start}" title="${esc(chapter.title)}">第 ${index+1} 场</button>`
  ).join('');
  const warmupsHtml=ep.warmups?.length?`
   <details class="drama-warmups">
    <summary>${ep.chapters?'听力词句':`30 秒热身 · 本集 ${ep.warmups.length} 个地道口语（先扫一眼更好听懂）`}</summary>
    <div class="drama-warmup-grid">${ep.warmups.map(w=>`<div class="drama-warmup-chip"><strong lang="fr">${esc(w.fr)}</strong><span>${esc(w.zh)}</span>${w.tip?`<small>${esc(w.tip)}</small>`:''}</div>`).join('')}</div>
   </details>`:'';

  root.innerHTML=`
   <article class="drama-card">
    <header class="drama-hero">
     <div class="drama-hero-meta">
      <span class="drama-ep-badge">${esc(ep.number)} · ${esc(ep.level)}</span>
      <span class="drama-duration">${esc(ep.durationLabel)}</span>
     </div>
     <h2 lang="fr">${esc(ep.title)}</h2>
     <p class="drama-title-zh">${esc(ep.titleZh)}</p>
     <p class="drama-premise">${esc(ep.premise)}</p>
     <div class="drama-cast">${ep.cast.map(c=>`<span class="cast-chip" style="--spk:${c.color}"><i></i><strong>${esc(c.name)}</strong><small>${esc(c.role)}</small></span>`).join('')}</div>
    </header>
    <div class="drama-toolbar ${src?'':'drama-toolbar-pending'}">
     ${chapterButtons?`<div class="drama-track-pills" role="group" aria-label="从本场播放">${chapterButtons}</div>`:src?`<div class="drama-track-pills" role="group" aria-label="切换音轨"><button type="button" class="pill-opt ${dramaTrack==='part1'?'is-active':''}" data-drama-track="part1">第一幕</button>${ep.audio.endingASrc?`<button type="button" class="pill-opt ${dramaTrack==='A'?'is-active':''}" data-drama-track="A">结局 A</button>`:''}${ep.audio.endingBSrc?`<button type="button" class="pill-opt ${dramaTrack==='B'?'is-active':''}" data-drama-track="B">结局 B</button>`:''}</div>`:`<div class="drama-audio-pending"><strong>🎙️ 广播剧多角色配音＋音效混音待确认</strong><span>已就绪试听脚本；现在可以先读脚本、点词查义并体验双结局！</span></div>`}
     <button type="button" class="secondary drama-zh-btn ${dramaZhMode!=='off'?'is-active':''}" data-drama-toggle-zh data-zh-mode="${dramaZhMode}" aria-pressed="${dramaZhMode!=='off'}" title="${esc(dramaZhButtonTitle())}">${dramaZhButtonLabel()}</button>
    </div>
    ${warmupsHtml}
    ${chaptersHtml||`<section class="drama-script" aria-label="第一幕脚本">
     <p class="section-kicker">ACTE I · ${esc(ep.part1Title)}（播放时读到哪句翻哪句，点角色名可单句重播，点词直接查义）</p>
     ${renderScriptLines(ep.part1,'part1')}
    </section>
    <section class="drama-choice-box" aria-label="选择你的结局">
     <p class="section-kicker">CHOISIS LA SUITE · 双结局互动</p>
     <h3>${esc(ep.choicePrompt)}</h3>
     <div class="drama-ending-btns">
      ${ep.endings.map(e=>`<button type="button" class="drama-ending-btn ${dramaEnding===e.id?'is-chosen':''}" data-drama-ending="${e.id}"><strong>${esc(e.label)}</strong><span lang="fr">${esc(e.labelFr)}</span></button>`).join('')}
     </div>
    </section>`}
    ${ending?`<section class="drama-script drama-ending-script" aria-label="${esc(ending.badge)}">
     <div class="drama-ending-head"><span class="drama-ep-badge">${esc(ending.badge)}</span><div class="drama-ending-tools">${dramaSrcFor(ending.id)?`<button type="button" class="secondary drama-play-ending" data-drama-seek="0" data-drama-part="${ending.id}">▶ 播放这个结局</button>`:''}<button type="button" class="text-btn" data-drama-ending="${ending.id==='A'?'B':'A'}">换看另一个结局 ↺</button></div></div>
     ${renderScriptLines(ending.lines,ending.id)}
    </section>`:''}
   </article>`;
  if(syncPlayer)syncDramaPlayer();
 }

 /* ---------------- Tab 2: French Culture Flânerie ---------------- */
 function renderFlanerie(){
  const root=host.querySelector('#pause-flanerie');if(!root)return;
  const subtabs=`<div class="corner-subtabs" role="tablist" aria-label="法国文化漫游主题">
   <button type="button" data-flanerie-tab="subtext" aria-pressed="${flanerieTab==='subtext'}">法式潜台词翻译机</button>
   <button type="button" data-flanerie-tab="city" aria-pressed="${flanerieTab==='city'}">巴黎地铁与城市奇趣</button>
   <button type="button" data-flanerie-tab="cinema" aria-pressed="${flanerieTab==='cinema'}">电影台词与香颂</button>
  </div>`;
  let body='';
  if(flanerieTab==='subtext'){
   body=`<p class="flanerie-lead">法国人嘴上说的和心里想的，往往隔着一层温柔又幽默的滤镜。先猜猜字面意思，再点卡片揭晓潜台词！</p>
    <div class="flanerie-grid">${SUBTEXT_CARDS.map(c=>{
     const open=revealedSubtext.has(c.id);
     return `<article class="flanerie-card ${open?'is-revealed':''}">
      <p class="flanerie-fr" lang="fr">${esc(c.fr)}</p>
      <p class="flanerie-literal">${esc(c.literal)}</p>
      ${open?`<div class="flanerie-reveal">
       <strong class="flanerie-real">${esc(c.realMeaning)}</strong>
       <p>${esc(c.note)}</p>
       <div class="flanerie-reply"><span>自然接话：</span><p lang="fr">${esc(c.replyFr)}</p><small>${esc(c.replyZh)}</small></div>
      </div>`:''}
      <button type="button" class="text-btn flanerie-flip-btn" data-subtext-toggle="${esc(c.id)}">${open?'收起潜台词 ▴':'揭晓真实意思 ▾'}</button>
     </article>`;
    }).join('')}</div>`;
  }else if(flanerieTab==='city'){
   body=`<p class="flanerie-lead">不用背词、不做题，像在塞纳河边漫无目的地散步一样看点巴黎小知识（正文法语随时点词可查）。</p>
    <div class="flanerie-grid flanerie-grid-wide">${PARIS_TRIVIA.map(c=>`<article class="flanerie-card">
     <span class="section-kicker">${esc(c.kicker)}</span>
     <h3>${esc(c.title)}</h3>
     <p class="flanerie-fr" lang="fr">${esc(c.fr)}</p>
     <details class="flanerie-zh-toggle"><summary>查看译文与幕后小故事</summary><p class="flanerie-zh">${esc(c.zh)}</p><p class="flanerie-detail">${esc(c.detail)}</p></details>
    </article>`).join('')}</div>`;
  }else{
   body=`<p class="flanerie-lead">六句被法国人反复引用的银幕台词与香颂切片，用最轻的方式感受法语的韵律。</p>
    <div class="flanerie-grid flanerie-grid-wide">${CINEMA_CHANSON.map(c=>`<article class="flanerie-card">
     <span class="cat-badge cat-casual">${esc(c.kind)}</span>
     <blockquote class="flanerie-quote" lang="fr">« ${esc(c.fr)} »</blockquote>
     <p class="flanerie-work">${esc(c.work)}</p>
     <details class="flanerie-zh-toggle"><summary>看中文与妙处</summary><p class="flanerie-zh">${esc(c.zh)}</p><p class="flanerie-detail">${esc(c.note)}</p></details>
    </article>`).join('')}</div>`;
  }
  root.innerHTML=subtabs+body;
 }

 /* ---------------- Tab 3: Preserved Paper, Moka & Shop Corner ---------------- */
 function rememberPaper(){if(ready&&pane==='corner'&&cornerTab==='paper'&&paper&&canSee())set('paper:seen:'+paper.id,new Date().toISOString());}
 function draw(){if(!ready)return;const all=paperCards.filter(c=>(category==='all'||c.kind===category)&&(!savedOnly||saved(c.id)));paper=choosePaper(all,store?.get()||meta.ops,paper?.id);renderPaper();rememberPaper();}
 function renderPaper(){const el=host.querySelector('#little-paper');const shelfNode=host.querySelector('#paper-saved-list');shelfNode.hidden=!savedOnly;shelfNode.innerHTML=savedOnly?`<p class="shelf-label">${paperCards.filter(c=>saved(c.id)).length} 张留给以后的纸条</p><div class="saved-paper-list">${paperCards.filter(c=>saved(c.id)).map(c=>`<button data-open-paper="${c.id}">${esc(c.fr.slice(0,58))}${c.fr.length>58?'…':''}</button>`).join('')}</div>`:'';if(!paper){el.innerHTML=`<p class="eyebrow">POUR PLUS TARD</p><p class="relax-empty">${!ready?'正在取出小纸条…':savedOnly?'还没有收藏这种纸条。喜欢的句子，可以点一下「留住」。':'这里暂时没有纸条。'}</p>`;return;}const n=paper;el.innerHTML=`<span class="paper-tape" aria-hidden="true"></span><div class="paper-topline"><p class="eyebrow">${labels[n.kind]}</p><button class="paper-save" data-paper-save="${n.id}" aria-pressed="${saved(n.id)}">${saved(n.id)?'♥ 已留下':'♡ 留住'}</button></div>${bilingual(n.fr,n.zh)}<div class="paper-credit"><p class="paper-author">${esc(n.authorZh||n.author)}${n.authorZh?`<small>${esc(n.author)}</small>`:''}</p><p class="paper-work">${esc(n.workZh||n.work)}${n.provenance==='quote'?' · 原文节选':''}</p>${n.workZh?`<p class="paper-original">${esc(n.work)}</p>`:''}</div>${n.note?`<details class="paper-context"><summary>读懂这一句</summary><p>${esc(n.note)}</p>${n.easyFr?`<p class="section-kicker">换成简单法语 · 本站改写</p>${bilingual(n.easyFr,n.easyZh)}`:''}<p class="paper-source">中文为本站译文；部分诗题采用本站译名 · <a href="${esc(n.source)}" target="_blank" rel="noopener noreferrer">核对原文 ↗</a></p></details>`:''}`;
 }
 function currentStory(){return shopEpisodes.find(s=>s.id===storyId)||dailyContent(currentDate,store?.get()||meta.ops).shop;}
 function renderShop(){const s=currentStory(),v=V(),path=v['shop:'+s.id]?.path||[],decor=Object.fromEntries(Object.entries(v).filter(([k])=>k.startsWith('decor:')).map(([k,val])=>[k.slice(6),val])),state=storyState(s,path,{...decor,window:'open',book:'default',letter:'hidden',cup:'here',sign:'open',night:'no',cat:s.id==='chair'?'chair':decor.cat||'chair',message:'',drawing:'',seat:''}),step=path.length,choice=step?(step===1?s.choices:s.second.choices).find(c=>c.id===path[step-1]):null;
  host.querySelector('#shop-title').textContent=s.title;host.querySelector('#shop-day-label').textContent=step===2?'再逛一次，也欢迎':step?'接着上次的小事':'还没走过的小故事';host.querySelector('#shop-archive').value=s.id;
  const scene=host.querySelector('#shop-scene');scene.className='shop-scene'+(s.theme==='rain'?' scene-rain':'')+(state.night==='yes'?' scene-night':'')+(state.cloth==='green'?' scene-green':'');scene.dataset.cat=state.cat||'chair';scene.dataset.window=state.window||'open';scene.setAttribute('aria-label',`${s.title}。${state.window==='closed'?'窗户已关闭。':''}${state.cat==='box'?'小猫在纸箱里。':''}${state.lamp==='on'?'小灯亮着。':''}${state.night==='yes'?'夜幕降临。':''}`);
  scene.innerHTML=`<div class="shop-sign">LE PETIT REPOS<small>${state.sign==='closed'?'FERMÉ · 明天见':'随便坐，今天不赶时间'}</small></div><div class="shop-window ${state.window==='closed'?'is-closed':''}"><i class="window-sun"></i><i class="window-hill"></i>${s.theme==='rain'?'<i class="window-rain"></i>':''}</div><div class="shop-shelf"></div><div class="shop-counter"></div><div class="scene-lamp ${state.lamp==='on'?'is-on':''}" aria-hidden="true">◒</div>${state.box==='visible'?'<div class="scene-box" aria-hidden="true"></div>':''}${Object.entries(art).map(([id,svg])=>`<button class="shop-object shop-${id} ${id==='book'?'book-'+(state.book||'default'):''} ${id==='plant'?'plant-'+(state.plant||'default'):''} ${id==='coffee'&&state.cup==='away'?'cup-away':''}" data-inspect="${id}" aria-label="看看${shop.find(o=>o.id===id)?.zh}">${id==='coffee'&&state.drink==='tea'?svg.replace('#956b4b','#b79b55').replace('#e9d5ac','#b79b55'):svg}<span>${id==='coffee'&&state.drink==='tea'?'一杯茶':shop.find(o=>o.id===id)?.zh}</span></button>`).join('')}${state.letter&&state.letter!=='hidden'?'<div class="scene-letter" aria-hidden="true">♡</div>':''}${state.message?`<div class="scene-message"><span>${state.message==='welcome'?'欢迎，邻居':state.message==='window'?'推荐窗边':state.message==='tomorrow'?'也许明天见':''}</span>${state.drawing==='flower'?'✿':state.drawing==='cat'?'=^.^=':''}</div>`:''}<span class="scene-seat ${state.seat||''}"></span>`;
  let body=step===0?bilingual(s.intro.fr,s.intro.zh):bilingual(choice.fr,choice.zh);if(step===1)body+=`<div class="story-next">${bilingual(s.second.intro.fr,s.second.intro.zh)}</div>`;
  const choices=step===0?s.choices:step===1?s.second.choices:[];
  host.querySelector('#shop-story').innerHTML=`<p class="section-kicker">${step===2?'这则小事就到这里':'随你的心情选'}</p>${body}${choices.length?`<div class="relax-choices">${choices.map(c=>`<button class="secondary" data-shop-choice="${c.id}">${esc(c.label)} <span>↗</span></button>`).join('')}</div>`:`<div class="relax-ending"><span>留在这里，也很好。</span><button class="text-btn" data-shop-reset>试试另一种选择 ↺</button></div>`}<div id="shop-inspection" hidden></div>`;
 }
 function currentCat(){return catEpisodes.find(c=>c.id===catId)||dailyContent(currentDate,store?.get()||meta.ops).cat;}
 function renderCat(){const c=currentCat(),path=catPath(c,store?.get()||meta.ops),adventure=catAdventure(c);
  host.querySelector('#cat-archive').innerHTML=catEpisodes.map((item,i)=>`<option value="${item.id}">第 ${i+1} 则 · ${item.zh.slice(0,14)}…</option>`).join('');host.querySelector('#cat-archive').value=c.id;
  host.querySelector('#cat-day-label').textContent=context.label+' · Moka 在这里';
  const continuity=V()['decor:cat']==='box'?'<p class="cat-continuity">Moka 正待在你放好的纸箱里。</p>':'';
  let body=`<details class="cat-arrival" ${path.length===0?'open':''}><summary>刚见面时 · 按上海时间打招呼</summary>${bilingual(context.fr,context.zh)}</details>${bilingual(c.fr,c.zh)}`;
  const turns=[c.replies,adventure.replies,adventure.endings];
  for(let i=0;i<path.length;i++){const r=turns[i].find(r=>r.id===path[i]);if(!r)break;body+=`<p class="your-reply">你：${esc(r.label)}</p><div class="cat-answer">${bilingual(r.fr,r.zh)}</div>`;if(i===0)body+=bilingual(adventure.intro.fr,adventure.intro.zh);if(i===1)body+=bilingual(adventure.question.fr,adventure.question.zh);}
  const choices=turns[path.length]||[];
  host.querySelector('#cat-speech').innerHTML=`${continuity}<p class="section-kicker">${path.length<3?`聊到第 ${path.length+1} 回合`:'这次的小插曲，就聊到这里'}</p>${body}${choices.length?`<div class="relax-choices" id="cat-latest">${choices.map(r=>`<button class="secondary" data-cat-reply="${r.id}">${esc(r.label)} ↗</button>`).join('')}</div>`:`<div class="relax-ending" id="cat-latest"><button class="text-btn" data-cat-reset>换条路再聊 ↺</button><button class="text-btn" data-next-cat>接着聊下一则 ↗</button></div>`}`;
 }
 function markVisit(kind){if(!ready||!canSee())return;const id=kind==='cat'?catId:storyId;if(!id)return;const v=V();if(v['current:'+kind]?.id!==id||v['current:'+kind]?.date!==currentDate)set('current:'+kind,{id,date:currentDate});if(!v['seen:'+kind+':'+id]||todayKey(new Date(v['seen:'+kind+':'+id]))!==currentDate)set('seen:'+kind+':'+id,new Date().toISOString());}
 function activateCorner(kind,next=false){if(!ready||!canSee()||!['cat','shop'].includes(kind))return;const ops=store.get(),daily=dailyContent(currentDate,ops);if(kind==='cat'){if(next||!catId)catId=(next?chooseEpisode('cat',ops,catId):daily.cat).id;context=catContext();renderCat();}else if(kind==='shop'){if(next||!storyId)storyId=(next?chooseEpisode('shop',ops,storyId):daily.shop).id;renderShop();}markVisit(kind);}
 function say(fr){if(!canSee())return;playRecordings(Array.isArray(fr)?fr:[fr],()=>announce('点「听法语」可以重播这段录音。'));}
 function sayCat(){if(pane!=='corner'||cornerTab!=='cat'||!ready||!canSee())return;const c=currentCat(),path=catPath(c,store.get()),a=catAdventure(c);say(path.length===0?[context.fr,c.fr]:path.length===1?[a.intro.fr]:path.length===2?[a.question.fr]:[a.endings.find(r=>r.id===path[2]).fr]);}
 function revealCat(){host.querySelector('#cat-latest')?.scrollIntoView({block:'nearest',behavior:'smooth'});}
 function repaint(){if(rendering){paintAgain=true;return;}rendering=true;renderDrama();renderFlanerie();renderPaper();renderShop();renderCat();rendering=false;if(paintAgain){paintAgain=false;repaint();}}
 function selectCornerTab(name){
  stopAudio();cornerTab=name;
  for(const c of ['paper','cat','shop'])host.querySelector('#corner-'+c).hidden=c!==name;
  host.querySelectorAll('[data-corner-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cornerTab===name)));
  activateCorner(name);
  if(name==='cat')sayCat();
  if(name==='paper'){if(!paper&&ready)draw();else rememberPaper();}
 }
 function select(name){
  if(name!=='drama')player.hide('drama');
  stopAudio();pane=name;
  for(const p of ['drama','flanerie','corner'])host.querySelector('#pause-'+p).hidden=p!==name;
  host.querySelectorAll('[data-pause]').forEach(b=>{b.classList.toggle('selected',b.dataset.pause===name);b.setAttribute('aria-pressed',String(b.dataset.pause===name));});
  if(name==='drama')renderDrama();
  else if(name==='flanerie')renderFlanerie();
  else if(name==='corner'){activateCorner(cornerTab);if(cornerTab==='paper'){if(!paper&&ready)draw();else rememberPaper();}}
 }

 host.querySelector('[data-drama-episode]').addEventListener('change',event=>{
  const next=DRAMA_EPISODES.find(episode=>episode.id===event.target.value);
  if(!next||next===ep)return;
  player.hide('drama');
  ep=next;
  dramaRate=ep.chapters?0.9:1;
  dramaTrack='part1';
  dramaEnding=null;
  dramaActiveLineId=null;
  renderDrama();
 });
 host.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.matches('[data-lookup]'))return;
  if(b.dataset.pause)select(b.dataset.pause);
  else if(b.dataset.cornerTab)selectCornerTab(b.dataset.cornerTab);
  else if(b.dataset.flanerieTab){flanerieTab=b.dataset.flanerieTab;renderFlanerie();}
  else if(b.dataset.subtextToggle){const id=b.dataset.subtextToggle;if(revealedSubtext.has(id))revealedSubtext.delete(id);else revealedSubtext.add(id);renderFlanerie();}
  else if(b.dataset.dramaToggleZh!==undefined){dramaZhMode=dramaZhMode==='follow'?'all':dramaZhMode==='all'?'off':'follow';applyDramaZhVisibility();}
  else if(b.dataset.dramaTrack){switchDramaTrack(b.dataset.dramaTrack);}
  else if(b.dataset.dramaEnding){switchDramaTrack(b.dataset.dramaEnding,{scrollEnding:true});}
  else if(b.dataset.dramaSeek!==undefined){playDramaAt(b.dataset.dramaPart||dramaTrack,b.dataset.dramaSeek);}
  else if(b.hasAttribute('data-next-story')){stopAudio();activateCorner('shop',true);say(currentStory().intro.fr);}
  else if(b.hasAttribute('data-next-cat')){stopAudio();activateCorner('cat',true);sayCat();}
  else if(b.id==='relax-sync-status')store.run();
  else if(b.id==='draw-paper'){stopAudio();draw();}
  else if(b.hasAttribute('data-relax-translate')){const p=b.closest('.relax-passage').querySelector('.relax-zh');p.hidden=!p.hidden;b.setAttribute('aria-expanded',String(!p.hidden));b.setAttribute('aria-label',p.hidden?'查看译文':'收起译文');b.title=p.hidden?'查看译文':'收起译文';}
  else if(b.dataset.paperSave){set('paper:saved:'+b.dataset.paperSave,!saved(b.dataset.paperSave));if(savedOnly&&!saved(b.dataset.paperSave))draw();}
  else if(b.id==='paper-shelf'){savedOnly=!savedOnly;b.setAttribute('aria-pressed',String(savedOnly));b.textContent=savedOnly?'← 所有纸条':'♡ 我的纸条';draw();}
  else if(b.dataset.openPaper){stopAudio();paper=paperCards.find(c=>c.id===b.dataset.openPaper);renderPaper();rememberPaper();}
  else if(b.dataset.shopChoice){if(!ready)return;stopAudio();const s=currentStory(),path=V()['shop:'+s.id]?.path||[];if(path.length>=2)return;const c=(path.length===0?s.choices:s.second.choices).find(c=>c.id===b.dataset.shopChoice);if(!c)return;const next=[...path,c.id];set('shop:'+s.id,{path:next});if(next.length===2)set('done:shop:'+s.id,new Date().toISOString());for(const [k,v]of Object.entries(c.effect))set('decor:'+k,v);say(next.length===1?[c.fr,s.second.intro.fr]:[c.fr]);}
  else if(b.hasAttribute('data-shop-reset')){if(!ready)return;stopAudio();const s=currentStory();set('shop:'+s.id,{path:[]});say(s.intro.fr);}
  else if(b.dataset.inspect){const s=shop.find(s=>s.id===b.dataset.inspect),panel=host.querySelector('#shop-inspection');panel.hidden=false;panel.innerHTML=`<div class="inspection-head"><h3 lang="fr">${esc(s.name)}</h3><button class="text-btn" data-inspect-close>收起</button></div>${bilingual(s.fr,s.story)}`;}
  else if(b.hasAttribute('data-inspect-close'))host.querySelector('#shop-inspection').hidden=true;
  else if(b.dataset.catReply){if(!ready)return;stopAudio();const c=currentCat(),path=catPath(c,store.get()),a=catAdventure(c),turns=[c.replies,a.replies,a.endings],reply=turns[path.length]?.find(r=>r.id===b.dataset.catReply);if(!reply)return;const next=[...path,reply.id];set('catpath:'+c.id,{path:next});if(path.length===0)set('cat:'+c.id,reply.id);if(next.length===3)set('done:cat:'+c.id,new Date().toISOString());renderCat();revealCat();say(next.length===1?[reply.fr,a.intro.fr]:next.length===2?[reply.fr,a.question.fr]:[reply.fr]);}
  else if(b.hasAttribute('data-cat-reset')){if(!ready)return;stopAudio();set('catpath:'+currentCat().id,{path:[]});renderCat();sayCat();}
  else if(b.id==='chatty-cat'){b.classList.remove('cat-bounce');void b.offsetWidth;b.classList.add('cat-bounce');host.querySelector('#cat-touch').textContent=['Moka 眯了眯眼睛。','尾巴轻轻摇了一下。','主管允许你再坐一会儿。'][Math.floor(Math.random()*3)];}
 });
 host.querySelector('#paper-kind').onchange=e=>{category=e.target.value;stopAudio();draw();};
 host.querySelector('#shop-archive').onchange=e=>{if(!ready)return;storyId=e.target.value;stopAudio();renderShop();markVisit('shop');say(currentStory().intro.fr);};host.querySelector('#cat-archive').onchange=e=>{if(!ready)return;catId=e.target.value;stopAudio();context=catContext();renderCat();markVisit('cat');sayCat();};
 store=createRelaxStore({key:RELAX_KEY+(qa?'.qa':''),enabled:!qa,onChange:s=>{const before=valuesOf(meta.ops),after=valuesOf(s.ops),changed=s.ops.filter(o=>JSON.stringify(before[o.key])!==JSON.stringify(after[o.key])).map(o=>o.key);meta=s;showSyncStatus(host.querySelector('#relax-sync-status'),s.status,/失败|离线|保留|无法/.test(s.status));const first=!ready&&s.ready;ready=s.ready;if(first){if(canSee()&&pane==='corner')activateCorner(cornerTab);repaint();}else{if(changed.some(k=>k.startsWith('paper:saved:')))renderPaper();if(changed.some(k=>k.startsWith('shop:')||k.startsWith('decor:')))renderShop();if(changed.some(k=>k.startsWith('cat:')||k.startsWith('catpath:')||k==='decor:cat'))renderCat();}if(first&&canSee()&&pane==='corner'&&cornerTab==='paper'&&!paper)draw();}});
 repaint();
 function enter(){if(currentDate!==todayKey()){currentDate=todayKey();catId=null;storyId=null;renderCat();renderShop();}if(pane==='drama')syncDramaPlayer();else if(pane==='corner'){if(cornerTab==='paper'){if(ready&&!paper)draw();else if(ready)rememberPaper();}else activateCorner(cornerTab);}}
 function leave(){player.hide('drama');}
 window.addEventListener('hashchange',()=>{if(location.hash==='#relax')enter();});document.addEventListener('visibilitychange',()=>{if(canSee())enter();});
 let wasVisible=false;const viewObserver=new MutationObserver(()=>{const visible=!document.querySelector('#relax-view')?.hidden;if(visible&&!wasVisible){enter();}if(!visible&&wasVisible)leave();wasVisible=visible;});viewObserver.observe(document.querySelector('#relax-view'),{attributes:true,attributeFilter:['hidden']});
 setInterval(()=>{if(canSee()&&todayKey()!==currentDate)enter();},30000);
 return {enter,leave};
}
