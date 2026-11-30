import {createSleepTimer} from './sleep-timer.js?v=20261127-p1';
let recordings={},active=null,sequence=0,stopTimer,frame,reader=null,helpOpen=false,resumeAfterHelp=false,pausedExtraAudios=[],player;
export async function loadRecordings(version=''){try{const url=version?`audio-index.json?v=${encodeURIComponent(version)}`:'audio-index.json';const r=await fetch(url,version?undefined:{cache:'no-store'});if(r.ok)recordings=(await r.json()).recordings||{};}catch{}}
export const recordingFor=text=>recordings[text];
function stopInline(){sequence++;clearTimeout(stopTimer);cancelAnimationFrame(frame);if(active){active.pause();active.remove();active=null;}if('speechSynthesis'in window)speechSynthesis.cancel();}
let playIntent=0;
function playingExtraAudios(){return typeof document==='undefined'?[]:[...document.querySelectorAll('[data-reader-audio]')].filter(a=>!a.paused);}
export function stopAudio(){playIntent++;stopInline();resumeAfterHelp=false;pausedExtraAudios=[];reader?.pause();if(typeof document!=='undefined')document.querySelectorAll('[data-reader-audio]').forEach(a=>a.pause());}
export function pauseForHelp(){if(helpOpen)return;helpOpen=true;resumeAfterHelp=!!reader&&!reader.paused;pausedExtraAudios=playingExtraAudios();playIntent++;reader?.pause();pausedExtraAudios.forEach(a=>a.pause());player?.closePanel();}
export function leaveHelp(){if(!helpOpen)return;helpOpen=false;if(resumeAfterHelp){resumeAfterHelp=false;player?.play({automatic:true});}if(pausedExtraAudios.length){const list=pausedExtraAudios;pausedExtraAudios=[];list.forEach(a=>{if(a.isConnected)a.play().catch(()=>{});});}}
export async function playRecording(text,onError,onEnded){
 const record=recordingFor(text);if(!record)return false;
 const resume=!!reader&&!reader.paused;const resumeExtra=playingExtraAudios();playIntent++;reader?.pause();resumeExtra.forEach(a=>a.pause());stopInline();const ticket=sequence;
 const audio=new Audio(record.src);audio.id='inline-recording';audio.hidden=true;audio.setAttribute('aria-hidden','true');document.body.append(audio);active=audio;audio.preservesPitch=true;if(record.clipKind==='book-sentence')audio.playbackRate=[.8,.9].includes(reader?.playbackRate)?reader.playbackRate:.9;
 let finished=false;
 const finish=(success=false)=>{if(sequence!==ticket||finished)return;finished=true;audio.pause();clearTimeout(stopTimer);cancelAnimationFrame(frame);if(success&&onEnded)onEnded();else if(!helpOpen){if(resume)player?.play({automatic:true});resumeExtra.forEach(a=>{if(a.isConnected)a.play().catch(()=>{});});}};
 try{
  if(record.start)audio.addEventListener('loadedmetadata',()=>{if(sequence===ticket)audio.currentTime=record.start;},{once:true});
  audio.addEventListener('ended',()=>finish(true),{once:true});
  audio.addEventListener('error',()=>{if(sequence===ticket){finish();onError?.();}},{once:true});
  await audio.play();if(sequence!==ticket){audio.pause();return true;}
  if(record.end){const check=()=>{if(sequence!==ticket)return;if(audio.currentTime>=record.end){finish(true);return;}frame=requestAnimationFrame(check);};
   const arm=()=>{clearTimeout(stopTimer);stopTimer=setTimeout(()=>{if(sequence===ticket&&audio.currentTime>=record.end-.02)finish(true);},Math.max(10,(record.end-audio.currentTime)/audio.playbackRate*1000));};
   audio.addEventListener('timeupdate',arm);audio.addEventListener('playing',arm);arm();check();}
 }catch{if(sequence===ticket){finish();onError?.();}}return true;
}
export function playRecordings(texts,onError){
 const lines=texts.filter(Boolean);if(!lines.length)return;
 if(lines.some(text=>!recordingFor(text))){onError?.();return;}
 const next=index=>playRecording(lines[index],onError,index+1<lines.length?()=>next(index+1):undefined);
 return next(0);
}
const clock=t=>Number.isFinite(t)?`${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`:'0:00';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ARTICLE_RATES=[
 {value:.9,label:'正常 · 0.9×',shortLabel:'正常'},
 {value:.8,label:'慢速 · 0.8×',shortLabel:'慢速'},
];
export function paragraphStart(article,index){
 const record=recordingFor(article?.paragraphs?.join('\n\n'));
 if(!record||!Number.isInteger(index)||index<0||index>=article.paragraphs.length)return null;
 const at=record.paragraphStarts?.[index];
 return Number.isFinite(at)&&at>=0?at:index===0?0:null;
}
export function createReaderPlayer(announce){
 if(player)return player;
 const container=document.createElement('div');container.id='reader-player';container.hidden=true;
 container.innerHTML=`<audio id="reader-track" preload="metadata"></audio><div class="player-dock"><button class="player-toggle" data-player-toggle aria-label="播放短文">▶</button><button class="player-open" data-player-open aria-label="展开短文播放器"><span class="player-title"></span><span class="player-caption">0:00 · 正常 0.9×</span></button><button class="player-expand" data-player-open aria-label="展开音频控制">⌃</button><span class="player-line"><i></i></span></div><dialog id="player-panel" aria-labelledby="player-panel-title"><div class="sheet-grip" aria-hidden="true"></div><div class="player-panel-head"><span class="section-kicker player-kicker">听一会儿</span><button class="icon-btn" data-player-close aria-label="收起播放器">×</button></div><h2 id="player-panel-title"></h2><p class="player-status" role="status">ElevenLabs 配音</p><div class="player-tracks" role="group" aria-label="切换音轨" hidden></div><div class="player-timeline"><label for="reader-seek">播放进度</label><input id="reader-seek" type="range" min="0" max="1000" step="1" value="0"><div><span class="player-elapsed">0:00</span><span class="player-duration">0:00</span></div></div><div class="player-transport"><button class="secondary" data-player-jump="-10" aria-label="后退十秒">↶ 10 秒</button><button class="player-big-play" data-player-toggle aria-label="播放短文">▶</button><button class="secondary" data-player-jump="10" aria-label="前进十秒">10 秒 ↷</button></div><div class="player-rates"><button data-player-rate="0.9" aria-pressed="true">正常 · 0.9×</button><button data-player-rate="0.8" aria-pressed="false">慢速 · 0.8×</button></div><div class="player-options"><button data-player-loop aria-pressed="false"><span aria-hidden="true">↻</span> 循环播放</button><label for="reader-sleep"><span>定时停止</span><select id="reader-sleep" aria-label="定时停止"><option value="0">关闭</option><option value="5">5 分钟</option><option value="15">15 分钟</option><option value="30">30 分钟</option><option value="60">60 分钟</option></select></label></div><p class="player-sleep-status" role="timer" aria-live="off">未设置定时</p><p class="player-fine">收起后继续听。定时从现在起计算，到点暂停声音。</p></dialog>`;
 document.body.append(container);reader=container.querySelector('audio');reader.preservesPitch=true;
 const panel=container.querySelector('dialog'),seek=container.querySelector('#reader-seek'),sleepSelect=container.querySelector('#reader-sleep');
 const qa=['127.0.0.1','localhost'].includes(location.hostname)&&new URLSearchParams(location.search).has('qa');
 const settingsKey='cijian.reader.settings.v1'+(qa?'.qa':'');
 let current=null,rate=.9,activeRates=ARTICLE_RATES,renderedRatesKey='0.9:正常 · 0.9×|0.8:慢速 · 0.8×',positions={},lastSave=0,pendingSeek=null,pendingSeekExplicit=false,loop=false,sleepExpired=false;
 try{positions=JSON.parse(localStorage.getItem('cijian.reader.positions.v1')||'{}');}catch{}
 try{loop=JSON.parse(localStorage.getItem(settingsKey)||'{}').loop===true;}catch{}
 const sleep=createSleepTimer({onExpire(){
  sleepExpired=true;stopAudio();sleepSelect.value='0';save();update();
  container.querySelector('.player-status').textContent='定时已结束，播放已暂停。';
  announce('定时已结束，播放已暂停。');
 },onTick(){update();}});
 function save(){if(!current||!Number.isFinite(reader.currentTime))return;positions[current.id]={at:reader.currentTime,rate};try{localStorage.setItem('cijian.reader.positions.v1',JSON.stringify(positions));}catch{}}
 function renderRates(rates){
  activeRates=rates;
  const key=rates.map(r=>`${r.value}:${r.label}`).join('|');
  const host=container.querySelector('.player-rates');
  if(host&&key!==renderedRatesKey){
   host.innerHTML=rates.map(r=>`<button type="button" data-player-rate="${r.value}" aria-pressed="${r.value===rate}">${esc(r.label)}</button>`).join('');
   renderedRatesKey=key;
  }
 }
 function renderTracks(tracks){
  const host=container.querySelector('.player-tracks');
  if(!host)return;
  if(!tracks?.length||tracks.length<2){
   host.hidden=true;host.innerHTML='';return;
  }
  host.hidden=false;
  host.innerHTML=tracks.map(t=>`<button type="button" data-player-track="${esc(t.id)}" aria-pressed="${t.active?'true':'false'}">${esc(t.label)}</button>`).join('');
 }
 function update(){
  const duration=reader.duration,at=reader.currentTime||0,remaining=sleep.remaining();
  const subject=current?.subject||'短文';
  const rateInfo=activeRates.find(r=>r.value===rate)||activeRates[0];
  const rateText=Number.isInteger(rate)?rate.toFixed(1):String(rate);
  container.querySelectorAll('[data-player-toggle]').forEach(b=>{b.textContent=reader.paused?'▶':'Ⅱ';b.setAttribute('aria-label',reader.paused?`播放${subject}`:`暂停${subject}`);});
  container.querySelector('.player-open')?.setAttribute('aria-label',`展开${subject}播放器`);
  container.querySelector('.player-caption').textContent=`${clock(at)}${Number.isFinite(duration)?' / '+clock(duration):''} · ${rateInfo.shortLabel} ${rateText}×${loop?' · 循环':''}${remaining?' · '+clock(Math.ceil(remaining/1000))+' 后停止':''}`;
  container.querySelector('.player-elapsed').textContent=clock(at);container.querySelector('.player-duration').textContent=clock(duration);
  const progress=Number.isFinite(duration)&&duration?at/duration:0;seek.disabled=!Number.isFinite(duration);seek.value=String(Math.round(progress*1000));container.querySelector('.player-line i').style.width=progress*100+'%';
  for(const b of container.querySelectorAll('[data-player-rate]'))b.setAttribute('aria-pressed',String(Number(b.dataset.playerRate)===rate));
  container.querySelector('[data-player-loop]').setAttribute('aria-pressed',String(loop));
  container.querySelector('.player-sleep-status').textContent=remaining?`还剩 ${clock(Math.ceil(remaining/1000))}，到点暂停声音`:sleepExpired?'定时已结束':'未设置定时';
 }
 async function play({automatic=false}={}){
  if(!current||container.hidden||sleep.check()||automatic&&sleepExpired)return;
  if(!automatic)sleepExpired=false;
  stopInline();const intent=++playIntent;
  try{
   await reader.play();
   if(intent!==playIntent||sleep.check()||sleepExpired){reader.pause();return;}
   container.querySelector('.player-status').textContent=current?.status||'ElevenLabs 配音';
  }catch{if(intent===playIntent){container.querySelector('.player-status').textContent='暂时无法播放，点播放可重试。';announce('配音暂时无法播放，请检查网络后重试。',true);}}
  update();
 }
 function openPanel(){if(!container.hidden&&!panel.open)panel.showModal();}
 function closePanel(){if(panel.open)panel.close();}
 function clearSleep(){sleep.clear();sleepSelect.value='0';sleepExpired=false;update();}
 container.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-player-toggle')){if(reader.paused)play();else{playIntent++;resumeAfterHelp=false;reader.pause();}}
  if(b.hasAttribute('data-player-open')&&!panel.open)panel.showModal();if(b.hasAttribute('data-player-close'))closePanel();
  if(b.dataset.playerJump&&Number.isFinite(reader.duration)){reader.currentTime=Math.max(0,Math.min(reader.duration,reader.currentTime+Number(b.dataset.playerJump)));update();current?.onTimeUpdate?.(reader.currentTime,reader.duration);}
  if(b.dataset.playerRate){rate=Number(b.dataset.playerRate);reader.defaultPlaybackRate=rate;reader.playbackRate=rate;reader.preservesPitch=true;save();update();current?.onRateChange?.(rate);}
  if(b.dataset.playerTrack){current?.onSelectTrack?.(b.dataset.playerTrack);}
  if(b.hasAttribute('data-player-loop')){loop=!loop;try{localStorage.setItem(settingsKey,JSON.stringify({loop}));}catch{}update();}
 });
 sleepSelect.addEventListener('change',()=>{
  const minutes=Number(sleepSelect.value);sleepExpired=false;
  if(minutes){sleep.start(minutes);announce(`${minutes} 分钟后停止播放。`);}else{clearSleep();announce('已取消定时停止。');}
 });
 panel.addEventListener('click',e=>{if(e.target===panel){const r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closePanel();}});
 seek.addEventListener('input',()=>{if(Number.isFinite(reader.duration)){reader.currentTime=reader.duration*Number(seek.value)/1000;update();current?.onTimeUpdate?.(reader.currentTime,reader.duration);}});
 reader.addEventListener('loadedmetadata',()=>{const position=pendingSeek,explicit=pendingSeekExplicit;pendingSeek=null;pendingSeekExplicit=false;if(Number.isFinite(position)){const limit=explicit?reader.duration-.1:reader.duration-1;if(position<=Math.max(0,limit))reader.currentTime=Math.max(0,position);}update();current?.onTimeUpdate?.(reader.currentTime||0,reader.duration);});
 reader.addEventListener('timeupdate',()=>{if(sleep.check())return;update();if(pendingSeek===null)current?.onTimeUpdate?.(reader.currentTime||0,reader.duration);if(Date.now()-lastSave>2000){save();lastSave=Date.now();}});
 reader.addEventListener('seeked',()=>{update();if(pendingSeek===null)current?.onTimeUpdate?.(reader.currentTime||0,reader.duration);});
 reader.addEventListener('playing',()=>{if(sleep.check()||sleepExpired)reader.pause();});
 reader.addEventListener('ended',()=>{
  if(sleep.check())return;
  if(loop&&!sleepExpired&&!container.hidden){reader.currentTime=0;play({automatic:true});}
  else{update();save();current?.onEnded?.();}
 });
 for(const name of ['play','pause','ratechange'])reader.addEventListener(name,()=>{update();save();});
 reader.addEventListener('error',()=>{container.querySelector('.player-status').textContent='音频加载失败，点播放重试。';update();});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){sleep.check();update();}});
 window.addEventListener('pageshow',()=>{sleep.check();update();});
 window.addEventListener('pagehide',()=>{save();stopAudio();clearSleep();});
 function applyHeader(spec){
  const kickerEl=container.querySelector('.player-kicker');
  if(kickerEl)kickerEl.textContent=spec.kicker||'听一会儿';
  container.querySelector('.player-title').textContent=spec.title||'';
  container.querySelector('#player-panel-title').textContent=spec.panelTitle||spec.title||'';
  container.querySelector('.player-status').textContent=sleepExpired?'定时已结束，播放已暂停。':(spec.status||'ElevenLabs 配音');
  renderRates(spec.rates);
  renderTracks(spec.tracks);
 }
 function showTrack(spec,{seek:seekAt=null,autoplay=false}={}){
  if(!spec?.src){player.hide(spec?.owner);return;}
  const rates=spec.rates?.length?spec.rates:ARTICLE_RATES;
  const rateValues=rates.map(r=>r.value);
  const next={owner:'reading',kicker:'听一会儿',status:'ElevenLabs 配音',subject:'短文',...spec,rates};
  container.hidden=false;document.body.classList.add('has-reader-player');
  const hasExplicitSeek=seekAt!==null&&seekAt!==undefined&&Number.isFinite(Number(seekAt));
  if(current?.id===next.id&&current?.src===next.src){
   current=next;
   applyHeader(current);
   if(hasExplicitSeek){
    const at=Math.max(0,Number(seekAt));
    playIntent++;stopInline();resumeAfterHelp=false;
    if(reader.readyState>=1){pendingSeek=null;pendingSeekExplicit=false;reader.currentTime=Number.isFinite(reader.duration)?Math.min(at,Math.max(0,reader.duration-.1)):at;}
    else{pendingSeek=at;pendingSeekExplicit=true;}
    save();current.onTimeUpdate?.(at,reader.duration);
   }
   update();
   if(autoplay)play();
   return;
  }
  save();stopAudio();
  if(hasExplicitSeek){pendingSeek=Math.max(0,Number(seekAt));pendingSeekExplicit=true;}
  else{const savedAt=positions[next.id]?.at;pendingSeek=Number.isFinite(savedAt)&&savedAt>0?savedAt:null;pendingSeekExplicit=false;}
  current=next;
  const savedRate=positions[next.id]?.rate;
  rate=rateValues.includes(savedRate)?savedRate:rateValues.includes(next.defaultRate)?next.defaultRate:rates[0].value;
  reader.src=next.src;reader.defaultPlaybackRate=rate;reader.playbackRate=rate;reader.preservesPitch=true;
  applyHeader(current);
  update();
  if(hasExplicitSeek)current.onTimeUpdate?.(pendingSeek,reader.duration);
  if(autoplay)play();
 }
 player={play,openPanel,closePanel,showTrack,seekParagraph(article,index){
  const at=paragraphStart(article,index);if(at===null){announce('本段时间还未整理。',true);return;}
  const recording=recordingFor(article.paragraphs.join('\n\n'));if(!recording){this.hide('reading');return;}
  showTrack({id:article.id,owner:'reading',src:recording.src,title:article.title,kicker:'听一会儿',status:'ElevenLabs 配音',subject:'短文',rates:ARTICLE_RATES},{seek:at,autoplay:true});
 },show(article){
  const recording=recordingFor(article.paragraphs.join('\n\n'));if(!recording){this.hide('reading');return;}
  showTrack({id:article.id,owner:'reading',src:recording.src,title:article.title,kicker:'听一会儿',status:'ElevenLabs 配音',subject:'短文',rates:ARTICLE_RATES});
 },hide(owner){if(owner&&current?.owner&&current.owner!==owner)return;save();stopAudio();clearSleep();closePanel();container.hidden=true;document.body.classList.remove('has-reader-player');}};
 return player;
}
export function bindReaderAudio(host){const audio=host.querySelector('[data-reader-audio]');if(!audio)return;audio.defaultPlaybackRate=.9;audio.playbackRate=.9;audio.preservesPitch=true;}
