let recordings={},active=null,sequence=0,stopTimer,frame;
export async function loadRecordings(){
 try{const r=await fetch('audio-index.json');if(r.ok)recordings=(await r.json()).recordings||{};}catch{}
}
export const recordingFor=text=>recordings[text];
export function stopAudio(){
 sequence++;clearTimeout(stopTimer);cancelAnimationFrame(frame);
 if(active){active.pause();active.remove();active=null;}
 document.querySelectorAll('[data-reader-audio]').forEach(a=>a.pause());
 if('speechSynthesis' in window)speechSynthesis.cancel();
}
export async function playRecording(text,onError){
 const record=recordingFor(text);if(!record)return false;
 stopAudio();const ticket=sequence;
 const audio=new Audio(record.src);audio.id='inline-recording';audio.hidden=true;audio.setAttribute('aria-hidden','true');document.body.append(audio);active=audio;
 audio.preservesPitch=true;
 try{
  if(record.start)audio.addEventListener('loadedmetadata',()=>{if(sequence===ticket)audio.currentTime=record.start;},{once:true});
  audio.addEventListener('error',()=>{if(sequence===ticket){stopAudio();onError?.();}},{once:true});
  await audio.play();
  if(sequence!==ticket){audio.pause();return true;}
  if(record.end){
   const check=()=>{if(sequence!==ticket)return;if(audio.currentTime>=record.end){audio.pause();clearTimeout(stopTimer);cancelAnimationFrame(frame);return;}frame=requestAnimationFrame(check);};
   const arm=()=>{clearTimeout(stopTimer);stopTimer=setTimeout(()=>{if(sequence===ticket&&audio.currentTime>=record.end-.02)audio.pause();},Math.max(10,(record.end-audio.currentTime)*1000));};
   audio.addEventListener('timeupdate',arm);audio.addEventListener('playing',arm);arm();check();
  }
 }catch{if(sequence===ticket){stopAudio();onError?.();}}
 return true;
}
export function bindReaderAudio(host){
 const audio=host.querySelector('[data-reader-audio]');if(!audio)return;
 audio.defaultPlaybackRate=Number(host.querySelector('[data-reader-speed][aria-pressed="true"]')?.dataset.readerSpeed||0.9);
 audio.playbackRate=audio.defaultPlaybackRate;
 audio.preservesPitch=true;
 audio.addEventListener('play',()=>{
  if(active)active.pause();sequence++;clearTimeout(stopTimer);cancelAnimationFrame(frame);
  if('speechSynthesis' in window)speechSynthesis.cancel();
 });
 host.querySelectorAll('[data-reader-speed]').forEach(button=>button.addEventListener('click',()=>{
  audio.defaultPlaybackRate=Number(button.dataset.readerSpeed);audio.playbackRate=audio.defaultPlaybackRate;audio.preservesPitch=true;
  host.querySelectorAll('[data-reader-speed]').forEach(b=>{const selected=b===button;b.classList.toggle('selected',selected);b.setAttribute('aria-pressed',String(selected));});
 }));
}
