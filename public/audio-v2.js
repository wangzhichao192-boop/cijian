import {escapeHtml as esc} from './core.js';
let recordings={},active=null,sequence=0,stopTimer,frame,reader=null,helpOpen=false,resumeAfterHelp=false,player;
export async function loadRecordings(){try{const r=await fetch('audio-index.json');if(r.ok)recordings=(await r.json()).recordings||{};}catch{}}
export const recordingFor=text=>recordings[text];
function stopInline(){sequence++;clearTimeout(stopTimer);cancelAnimationFrame(frame);if(active){active.pause();active.remove();active=null;}if('speechSynthesis'in window)speechSynthesis.cancel();}
export function stopAudio(){stopInline();resumeAfterHelp=false;reader?.pause();document.querySelectorAll('[data-reader-audio]').forEach(a=>a.pause());}
export function pauseForHelp(){if(helpOpen)return;helpOpen=true;resumeAfterHelp=!!reader&&!reader.paused;reader?.pause();player?.closePanel();}
export function leaveHelp(){if(!helpOpen)return;helpOpen=false;if(resumeAfterHelp){resumeAfterHelp=false;player?.play();}}
export async function playRecording(text,onError){
 const record=recordingFor(text);if(!record)return false;
 const resume=!!reader&&!reader.paused;reader?.pause();stopInline();const ticket=sequence;
 const audio=new Audio(record.src);audio.id='inline-recording';audio.hidden=true;audio.setAttribute('aria-hidden','true');document.body.append(audio);active=audio;audio.preservesPitch=true;
 const finish=()=>{if(sequence!==ticket)return;audio.pause();clearTimeout(stopTimer);cancelAnimationFrame(frame);if(resume&&!helpOpen)player?.play();};
 try{
  if(record.start)audio.addEventListener('loadedmetadata',()=>{if(sequence===ticket)audio.currentTime=record.start;},{once:true});
  audio.addEventListener('ended',finish,{once:true});
  audio.addEventListener('error',()=>{if(sequence===ticket){finish();onError?.();}},{once:true});
  await audio.play();if(sequence!==ticket){audio.pause();return true;}
  if(record.end){const check=()=>{if(sequence!==ticket)return;if(audio.currentTime>=record.end){finish();return;}frame=requestAnimationFrame(check);};
   const arm=()=>{clearTimeout(stopTimer);stopTimer=setTimeout(()=>{if(sequence===ticket&&audio.currentTime>=record.end-.02)finish();},Math.max(10,(record.end-audio.currentTime)*1000));};
   audio.addEventListener('timeupdate',arm);audio.addEventListener('playing',arm);arm();check();}
 }catch{if(sequence===ticket){finish();onError?.();}}return true;
}
const clock=t=>Number.isFinite(t)?`${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`:'0:00';
export function createReaderPlayer(announce){
 if(player)return player;
 const container=document.createElement('div');container.id='reader-player';container.hidden=true;
 container.innerHTML=`<audio id="reader-track" preload="metadata"></audio><div class="player-dock"><button class="player-toggle" data-player-toggle aria-label="播放短文">▶</button><button class="player-open" data-player-open aria-label="展开短文播放器"><span class="player-title"></span><span class="player-caption">0:00 · 正常 0.9×</span></button><button class="player-expand" data-player-open aria-label="展开音频控制">⌃</button><span class="player-line"><i></i></span></div><dialog id="player-panel" aria-labelledby="player-panel-title"><div class="sheet-grip" aria-hidden="true"></div><div class="player-panel-head"><span class="section-kicker">听一会儿</span><button class="icon-btn" data-player-close aria-label="收起播放器">×</button></div><h2 id="player-panel-title"></h2><p class="player-status" role="status">ElevenLabs 配音</p><div class="player-timeline"><label for="reader-seek">播放进度</label><input id="reader-seek" type="range" min="0" max="1000" step="1" value="0"><div><span class="player-elapsed">0:00</span><span class="player-duration">0:00</span></div></div><div class="player-transport"><button class="secondary" data-player-jump="-10" aria-label="后退十秒">↶ 10 秒</button><button class="player-big-play" data-player-toggle aria-label="播放短文">▶</button><button class="secondary" data-player-jump="10" aria-label="前进十秒">10 秒 ↷</button></div><div class="player-rates"><button data-player-rate="0.9" aria-pressed="true">正常 · 0.9×</button><button data-player-rate="0.8" aria-pressed="false">慢速 · 0.8×</button></div><p class="player-fine">收起后可以继续阅读。语速切换保留音高。</p></dialog>`;
 document.body.append(container);reader=container.querySelector('audio');reader.preservesPitch=true;
 const panel=container.querySelector('dialog'),seek=container.querySelector('#reader-seek');let current=null,rate=.9,positions={},lastSave=0,pendingSeek=0;
 try{positions=JSON.parse(localStorage.getItem('cijian.reader.positions.v1')||'{}');}catch{}
 function save(){if(!current||!Number.isFinite(reader.currentTime))return;positions[current.id]={at:reader.currentTime,rate};try{localStorage.setItem('cijian.reader.positions.v1',JSON.stringify(positions));}catch{}}
 function update(){const duration=reader.duration,at=reader.currentTime||0;container.querySelectorAll('[data-player-toggle]').forEach(b=>{b.textContent=reader.paused?'▶':'Ⅱ';b.setAttribute('aria-label',reader.paused?'播放短文':'暂停短文');});
  container.querySelector('.player-caption').textContent=`${clock(at)}${Number.isFinite(duration)?' / '+clock(duration):''} · ${rate===.8?'慢速':'正常'} ${rate}×`;
  container.querySelector('.player-elapsed').textContent=clock(at);container.querySelector('.player-duration').textContent=clock(duration);
  const progress=Number.isFinite(duration)&&duration?at/duration:0;seek.disabled=!Number.isFinite(duration);seek.value=String(Math.round(progress*1000));container.querySelector('.player-line i').style.width=progress*100+'%';
  for(const b of container.querySelectorAll('[data-player-rate]'))b.setAttribute('aria-pressed',String(Number(b.dataset.playerRate)===rate));
 }
 async function play(){if(!current)return;stopInline();try{await reader.play();container.querySelector('.player-status').textContent='ElevenLabs 配音';}catch{container.querySelector('.player-status').textContent='暂时无法播放，点播放可重试。';announce('配音暂时无法播放，请检查网络后重试。',true);}update();}
 function closePanel(){if(panel.open)panel.close();}
 container.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-player-toggle')){if(reader.paused)play();else{resumeAfterHelp=false;reader.pause();}}
  if(b.hasAttribute('data-player-open')&&!panel.open)panel.showModal();if(b.hasAttribute('data-player-close'))closePanel();
  if(b.dataset.playerJump&&Number.isFinite(reader.duration))reader.currentTime=Math.max(0,Math.min(reader.duration,reader.currentTime+Number(b.dataset.playerJump)));
  if(b.dataset.playerRate){rate=Number(b.dataset.playerRate);reader.defaultPlaybackRate=rate;reader.playbackRate=rate;reader.preservesPitch=true;save();update();}
 });
 panel.addEventListener('click',e=>{if(e.target===panel){const r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closePanel();}});
 seek.addEventListener('input',()=>{if(Number.isFinite(reader.duration))reader.currentTime=reader.duration*Number(seek.value)/1000;});
 reader.addEventListener('loadedmetadata',()=>{const position=pendingSeek;pendingSeek=0;if(Number.isFinite(position)&&position<reader.duration-1)reader.currentTime=Math.max(0,position);update();});
 reader.addEventListener('timeupdate',()=>{update();if(Date.now()-lastSave>2000){save();lastSave=Date.now();}});
 for(const name of ['play','pause','ended','ratechange'])reader.addEventListener(name,()=>{update();save();});
 reader.addEventListener('error',()=>{container.querySelector('.player-status').textContent='音频加载失败，点播放重试。';update();});
 window.addEventListener('pagehide',save);
 player={play,closePanel,show(article){const recording=recordingFor(article.paragraphs.join('\n\n'));if(!recording){this.hide();return;}
  container.hidden=false;document.body.classList.add('has-reader-player');if(current?.id===article.id){update();return;}
  save();stopAudio();pendingSeek=positions[article.id]?.at||0;current=article;reader.src=recording.src;rate=[.8,.9].includes(positions[article.id]?.rate)?positions[article.id].rate:.9;reader.defaultPlaybackRate=rate;reader.playbackRate=rate;reader.preservesPitch=true;
  container.querySelector('.player-title').textContent=article.title;container.querySelector('#player-panel-title').textContent=article.title;container.querySelector('.player-status').textContent='ElevenLabs 配音';update();
 },hide(){save();stopAudio();closePanel();container.hidden=true;document.body.classList.remove('has-reader-player');}};
 return player;
}
export function bindReaderAudio(host){const audio=host.querySelector('[data-reader-audio]');if(!audio)return;audio.defaultPlaybackRate=.9;audio.playbackRate=.9;audio.preservesPitch=true;}

