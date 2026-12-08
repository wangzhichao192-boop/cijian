import {migrateQuestionOrders,roundCounter,resumeReviewRound} from './quiz-round.js?v=20261127-p1';
import {loadRecordings,playRecording,stopAudio,recordingFor as recordingForText} from './audio.js?v=20261129-drama2';
import {STORAGE_KEY,normalize,dayKey,escapeHtml as esc,shuffle,emptyState,firstToday,dayActivity,activeStudyDays,makeRound,validateBackup,mergeBackup,mergeFavoriteOps,validateFavoriteOps,masteredIds,reviewQueue,reviewSchedule,choiceType,isForgotten,isGlossaryWordId,isQuiz,isReading,isPlan,isEnrollment,isSnooze,isBoost,isKeepFinal,isReviewAction,isReviewArticle,withStudyCatalog,pausedReviewSense,completedSenses,reviewEvents,readingAssignments,isShortReading,scheduledReadingCandidates,dailyReviewPlan,senseKey,studiedWordIds,reviewStageLabel,SCHEDULE_VERSION,REVIEW_INTERVALS,studyEnrollment,readingEnrollments,studyKey} from './core.js?v=20261127-p1';
import {installInlineLookup} from './inline-lookup.js?v=20261127-p1';
import {initRelax} from './relax.js?v=20261203-holmes';
import {showSyncStatus} from './ui.js?v=20261127-p1';
import {createReading} from './reading.js?v=20261208-sg1';
import {connectSync} from './sync.js?v=20261202-s1';
import {libraryQuery, searchLibrary} from './library-search.js?v=20261208-s2';
import {createReviewOutlook} from './review-outlook.js?v=20261208-sg1';
import {senseReviewHistory} from './sense-history.js?v=20261127-p1';
import {studyShardId} from './word-help-data.js?v=20261208-sg1';
let sync,reading,relax,cardHistory=[],historyKeys=new Set(),assetVersion='';
let studyMeta={sharded:false,totalCatalogWords:0};
const loadedStudyShards=new Set(),studyShardRequests=new Map();
let catalog=null,catalogRequest,libraryFrame=0,quizWords,lastWrittenJson=null;
const $=s=>document.querySelector(s);
const qaMode=['127.0.0.1','localhost'].includes(location.hostname)&&new URLSearchParams(location.search).has('qa');
const storageKey=qaMode?STORAGE_KEY+'.qa':STORAGE_KEY;
let data, wordMap, cardMap, state=emptyState(), view='review', visibleWords=40, recentFilter='all', recentLimit=25, toastTimer, memoryOnly=false, lastDay=dayKey();
let loadError=false,syncReady=qaMode;
const updateReviewOutlook=createReviewOutlook($('#review-outlook'));
const uid=()=>crypto.randomUUID();
let eventsCache={key:null,value:[]};
let planCache=new Map();
function stateSignature(){
 const rev=data?.reviewEvents||[],ev=state.events||[],m=state.masteredOps||[];
 const lastEv=ev.at(-1),lastM=m.at(-1);
 return `${rev.length}:${ev.length}:${lastEv?.id||''}:${lastEv?.at||''}:${ev.filter(e=>e.reviewAhead===true).length}|${m.length}:${lastM?.operationId||''}:${lastM?.saved||''}`;
}
const allEvents=()=>{
 const sig=stateSignature();
 if(eventsCache.key!==sig){
  eventsCache={key:sig,value:reviewEvents(data?.reviewEvents||[],state.events)};
  planCache.clear();
 }
 return eventsCache.value;
};
function cachedDailyPlan(today=dayKey(),includeFuture=false){
 const events=allEvents();
 const key=`${today}|${includeFuture?1:0}|${eventsCache.key}`;
 if(!planCache.has(key)){
  if(planCache.size>8)planCache.clear();
  planCache.set(key,dailyReviewPlan(data.cards,{words:data.words,events,masteredOps:state.masteredOps,today,includeFuture}));
 }
 return planCache.get(key);
}
function displayedQuizCard(round,current){
 const answer=round.answers[round.index];
 return answer?cardHistory.find(c=>c.id===current.id&&(c.revision||1)===(answer.revision||1))||current:current;
}
function currentQuizCard(){
 const round=state.active,current=cardMap.get(round?.ids[round.index]);
 if(!current)return null;
 return displayedQuizCard(round,current);
}
const announce=(message,error=false)=>{clearTimeout(toastTimer);const el=$('#toast');el.textContent=message;el.classList.toggle('error',error);el.hidden=false;toastTimer=setTimeout(()=>el.hidden=true,4500);};
const persist=(skipSync=false)=>{
 try{
  if(loadError)throw Error('Preserve unreadable original');
  const stored=localStorage.getItem(storageKey);
  if(stored&&stored!==lastWrittenJson){
   const saved=JSON.parse(stored);
   const previous=validateBackup(saved,data.cards,data.words,cardHistory);
   state=mergeBackup(state,{events:previous.events,favorites:[],masteredOps:previous.masteredOps});
   state.favoriteOps=mergeFavoriteOps(state.favoriteOps,validateFavoriteOps(saved.favoriteOps||[],data.words));
   state.favorites=state.favoriteOps.filter(o=>o.saved).map(o=>o.wordId);
  }
  const serialized=JSON.stringify(state);
  localStorage.setItem(storageKey,serialized);
  lastWrittenJson=serialized;
 }catch{
  memoryOnly=true;$('#storage-warning').hidden=false;
 }
 if(!skipSync)sync?.schedule();
};
const favorite=id=>state.favorites.includes(id);
const learned=id=>masteredIds(state).has(id);
const masteryButton=(id,saved=learned(id))=>`<button class="mastery-btn ${saved?'is-learned':''}" data-mastered="${esc(id)}" aria-label="${saved?'取消已学会':'标记已学会'}" aria-pressed="${saved}" title="${saved?'取消后重新参加复习':'不再主动安排这个词'}">${saved?'✓ 已学会':'○ 已学会'}</button>`;
function extractGlossIds(payload){
 if(!payload||typeof payload!=='object')return [];
 const ids=new Set();
 const add=id=>{if(isGlossaryWordId(id))ids.add(id);};
 const addCard=cid=>{if(typeof cid==='string'&&cid.startsWith('gloss:'))ids.add(cid.replace(/-meaning-\d+$/,''));};
 for(const e of payload.events||[]){add(e?.wordId);addCard(e?.cardId);}
 for(const id of payload.favorites||[])add(id);
 for(const op of payload.favoriteOps||[])add(op?.wordId);
 for(const op of payload.masteredOps||[])add(op?.wordId);
 for(const cid of payload.active?.ids||[])addCard(cid);
 return [...ids];
}
async function ensureStudyWords(wordIds=[]){
 if(!studyMeta.sharded||!wordIds?.length)return;
 const needed=new Set();
 for(const id of wordIds){
  if(!isGlossaryWordId(id)||wordMap?.has(id))continue;
  const sid=studyShardId(id);
  if(!loadedStudyShards.has(sid))needed.add(sid);
 }
 if(!needed.size)return;
 const ver=assetVersion?`?v=${encodeURIComponent(assetVersion)}`:'';
 const shards=await Promise.all([...needed].map(sid=>{
  if(!studyShardRequests.has(sid)){
   studyShardRequests.set(sid,fetch(`study-shards/${sid}.json${ver}`,ver?undefined:{cache:'no-store'}).then(r=>{
    if(!r.ok)throw Error('study-shard');
    return r.json();
   }).then(shard=>{
    loadedStudyShards.add(sid);
    studyShardRequests.delete(sid);
    return shard;
   }).catch(err=>{
    studyShardRequests.delete(sid);
    throw err;
   }));
  }
  return studyShardRequests.get(sid);
 }));
 const newWords=[],newCards=[];
 for(const shard of shards){
  for(const w of shard.words||[]){
   if(!wordMap.has(w.id)){data.words.push(w);wordMap.set(w.id,w);newWords.push(w);}
  }
  for(const c of shard.cards||[]){
   if(!cardMap.has(c.id)){data.cards.push(c);cardMap.set(c.id,c);quizWords.add(c.wordId);newCards.push(c);}
  }
  for(const h of shard.history||[]){
   const hk=h.id+':'+(h.revision||1);
   if(!historyKeys.has(hk)){cardHistory.push(h);historyKeys.add(hk);}
  }
 }
 if(newWords.length||newCards.length){
  eventsCache={key:null,value:[]};
  planCache.clear();
  reading?.syncStudyCatalog?.(newWords,newCards);
 }
}
async function enrollStudy({wordId,lemma,context='',meaning}){
 await ensureStudyWords([wordId]);
 const word=wordMap.get(wordId);
 if(!word || !quizWords.has(wordId) || studiedWordIds(data.words,allEvents()).has(wordId))return;
 const id=uid();
 state.events.push(studyEnrollment({wordId:word.id,lemma,context,meaning},{id,sessionId:'study:'+id,at:new Date().toISOString()}));
 persist();
 if(view==='library')renderLibrary();
 if(view==='review'){reconcileRound();renderStats();renderCard();}
 if(view==='reading')reading.refreshMarks();
 announce('已加入个人词库，可以立即练习。');
}
function reportForgotten(wordId,{senseId,context='',articleId}={}){
 const fromReading=view==='reading'&&!!articleId;
 const article=articleId?data.articles.find(a=>a.id===articleId):null;
 const casualReading=fromReading&&!isReviewArticle(article);
 const glossary=isGlossaryWordId(wordId);
 const word=wordMap.get(wordId);
 const card=senseId&&data.cards.find(card=>card.wordId===wordId&&senseKey(card)===senseId);
 if(!word||!card||!studiedWordIds(data.words,allEvents()).has(wordId))return null;
 const enrollment=glossary?allEvents().find(e=>isEnrollment(e)&&e.wordId===wordId):null;
 const at=new Date().toISOString(),id=uid();
 const event={id,sessionId:'feedback:'+id,wordId,senseId,at,type:'self-reported-forgot',
  context:(context||enrollment?.context||'').slice(0,2500),meaning:card.answer.slice(0,1000),
  ...(glossary?{lemma:enrollment?.lemma||wordId.slice(6)}:{}),...(casualReading?{readingMode:'general'}:{})};
 state.events.push(event);
 persist();reading?.refreshMarks();
 if(view==='journal')renderJournal();if(view==='library')renderLibrary();if(view==='review'){renderStats();renderCard();}
 announce(fromReading?(casualReading?'已记下本次阅读中没记住的义项。':'已记下待巩固，并同步进底部确认条。'):'已记下这个义项，已安排巩固复习。');
 return id;
}
function snoozeCurrent(days=7){
 const round=state.active;if(!round||round.index>=round.ids.length||round.answers[round.index])return;
 const card=cardMap.get(round.ids[round.index]);if(!card)return;
 const id=uid(),at=new Date().toISOString();
 state.events.push({id,sessionId:'snooze:'+id,wordId:card.wordId,senseId:senseKey(card),at,type:'review-snooze',days});
 round.ids.splice(round.index,1);round.orders.splice(round.index,1);round.answers.splice(round.index,1);
 round.revealed=false;round.lookupUsed=false;
 persist();renderStats();renderCard();
 announce(`已暂放 ${days} 天，${days} 天后再见（不计错、不掉档）。`);
}
function boostCurrent(){
 const round=state.active;if(!round||round.index>=round.ids.length)return;
 const answer=round.answers[round.index];if(!answer||!answer.correct||answer.lookupUsed)return;
 const card=cardMap.get(round.ids[round.index]),word=wordMap.get(card.wordId);
 const before=reviewSchedule(card,word,allEvents());
 if(before.completed||before.boostedToday===dayKey())return;
 const id=uid(),at=new Date().toISOString();
 state.events.push({id,sessionId:'boost:'+id,wordId:card.wordId,senseId:senseKey(card),at,type:'review-boost'});
 persist();renderStats();renderCard();
 const after=reviewSchedule(card,word,allEvents());
 announce(after.completed?'已跳档毕业，本义项结束自动复习！':`已跳一档，下次复习改为 ${after.interval} 天后（${after.due}）。`);
}
function keepFinalCurrent(){
 const round=state.active;if(!round||round.index>=round.ids.length)return;
 const card=cardMap.get(round.ids[round.index]),word=wordMap.get(card.wordId);
 const before=reviewSchedule(card,word,allEvents());
 if(!before.completed&&!before.finalRound)return;
 const id=uid(),at=new Date().toISOString();
 state.events.push({id,sessionId:'keep-final:'+id,wordId:card.wordId,senseId:senseKey(card),at,type:'review-keep-final'});
 persist();renderStats();renderCard();
 announce('已为你保留最后一轮，60 天后再复检一次。');
}
function saveMastered(id){
 if(!wordMap.has(id))return;
 const saved=!learned(id);state.masteredOps=mergeFavoriteOps(state.masteredOps,[{wordId:id,saved,changedAt:new Date().toISOString(),operationId:uid()}]);
 persist();reconcileRound();renderStats();reading?.refreshMarks();if(view==='library')renderLibrary();if(view==='review')renderCard();if($('#word-dialog').open)reading?.refreshHelp();
 announce(saved?'已标记学会，将停止主动安排这个词。':'已取消标记，这个词可重新参加复习。');
}
function reconcileRound(){
 const r=state.active;if(!r||['single','retry'].includes(r.mode))return;
 if(!resumeReviewRound(r,dayKey()))return;
 if(r.mode==='daily'){
  const boundary=r.index+(r.answers[r.index]?1:0),prefix=r.ids.slice(0,boundary),prior=new Set(prefix.map(id=>senseKey(cardMap.get(id))));
  const plan=cachedDailyPlan(dayKey(),false);
  const available=plan.items.filter(row=>r.topic==='all'||row.card.group===r.topic).map(row=>row.card.id).filter(id=>!prior.has(senseKey(cardMap.get(id))));
  const pending=available,orders=new Map(r.ids.map((id,i)=>[id,r.orders[i]])),current=r.ids[r.index];
  r.ids=[...prefix,...pending];r.orders=r.ids.map(id=>orders.get(id)||shuffle([cardMap.get(id).answer,...cardMap.get(id).distractors]));r.answers=[...r.answers.slice(0,boundary),...pending.map(()=>undefined)];r.scheduleVersion=SCHEDULE_VERSION;r.bankSize=data.cards.length;
  if(r.ids[r.index]!==current){r.revealed=false;r.lookupUsed=false;}return;
 }

 if(r.mode==='free'&&(r.bankSize!==data.cards.length||r.scheduleVersion!==SCHEDULE_VERSION||r.date!==dayKey())){
  // Extend the unattempted part when the bank grows; immutable attempts and the
  // current card keep their positions, session IDs and original choice order.
  const boundary=r.index+(r.answers[r.index]?1:0),prefix=r.ids.slice(0,boundary);
  const priorWords=new Set(prefix.map(id=>cardMap.get(id).wordId));
  let pending=makeRound(data.cards,{mode:r.mode,topic:r.topic,words:data.words,events:allEvents(),masteredOps:state.masteredOps}).filter(id=>!priorWords.has(cardMap.get(id).wordId));
  const current=r.ids[r.index];if(!r.answers[r.index]&&pending.includes(current))pending=[current,...pending.filter(id=>id!==current)];
  const oldOrders=new Map(r.ids.map((id,i)=>[id,r.orders[i]]));
  r.ids=[...prefix,...pending];r.orders=r.ids.map(id=>oldOrders.get(id)||shuffle([cardMap.get(id).answer,...cardMap.get(id).distractors]));r.answers=[...r.answers.slice(0,boundary),...pending.map(()=>undefined)];r.bankSize=data.cards.length;r.scheduleVersion=SCHEDULE_VERSION;r.date=dayKey();
 }
 const done=r.mode==='free'?completedSenses(allEvents(),dayKey(),data.cards):new Set();
 const events=allEvents(),held=readingAssignments(events),paused=pausedReviewSense(state.masteredOps,events);
 const mistakes=r.mode==='mistakes'?new Set(makeRound(data.cards,{mode:'mistakes',topic:r.topic,words:data.words,events,masteredOps:state.masteredOps})):null;
 const currentId=r.ids[r.index],kept=[];r.ids.forEach((id,i)=>{
  const card=cardMap.get(id);
  if(i<r.index||r.answers[i]||(!paused(card)&&!done.has(senseKey(card))&&!held.get(senseKey(card))?.hold&&(!mistakes||mistakes.has(id))))kept.push(i);
 });
 const countBefore=kept.filter(i=>i<r.index).length;
 r.ids=kept.map(i=>r.ids[i]);r.orders=kept.map(i=>r.orders[i]);r.answers=kept.map(i=>r.answers[i]);r.index=countBefore;
 if(r.ids[r.index]!==currentId){r.lookupUsed=false;r.revealed=false;}
}

function saveFavorite(id){const saved=!favorite(id);state.favoriteOps=mergeFavoriteOps(state.favoriteOps,[{wordId:id,saved,changedAt:new Date().toISOString(),operationId:uid()}]);state.favorites=state.favoriteOps.filter(o=>o.saved).map(o=>o.wordId);persist();if(view==='library')renderLibrary();if(view==='review'){renderStats();renderCard();}if($('#word-dialog').open)reading?.refreshHelp();}
const starButton=id=>`<button class="icon-btn ${favorite(id)?'saved':''}" data-star="${esc(id)}" aria-label="${favorite(id)?'取消收藏':'收藏词条'}" aria-pressed="${favorite(id)}">${favorite(id)?'★':'☆'}</button>`;
const audioButton=(text,label='朗读法语')=>`<button class="icon-btn" data-speak="${esc(text)}" aria-label="${label}" title="${label}"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4zM15 8c2 2 2 6 0 8m3-11c4 4 4 10 0 14"/></svg></button>`;
function speak(text){
  if(playSaved(text))return;
  speakDevice(text);
}
function playSaved(text){
  if(!recordingForText(text))return false;
  playRecording(text,()=>announce('配音暂时无法播放，请检查网络后重试。',true));return true;
}
function speakDevice(text){
  stopAudio();
  if(!('speechSynthesis' in window)||!('SpeechSynthesisUtterance' in window)){announce('这个浏览器暂不支持朗读，可以换用 Safari 或 Chrome。',true);return;}
  speechSynthesis.cancel();const utterance=new SpeechSynthesisUtterance(text);utterance.lang='fr-FR';utterance.rate=.85;const voice=speechSynthesis.getVoices().find(v=>v.lang.startsWith('fr'));if(voice)utterance.voice=voice;utterance.onerror=e=>{if(!['interrupted','canceled'].includes(e.error))announce('设备的法语语音暂时不可用。',true);};speechSynthesis.speak(utterance);
}
function readingTargets(article,existingQueue=null){
 if(!isShortReading(article.id))return [];
 const queue=existingQueue||scheduledReadingCandidates(data.cards,{words:data.words,events:allEvents(),masteredOps:state.masteredOps}).items;
 const candidates=new Map((article.reviewUnits||[]).map(u=>[u.senseId,u]));
 if(article.completedDate===dayKey()||allEvents().some(e=>isReading(e)&&e.articleId===article.id&&dayKey(new Date(e.at))===dayKey()))return [];
 return queue.filter(r=>candidates.has(senseKey(r.card))).slice(0,10).map(r=>candidates.get(senseKey(r.card)));
}
function planReading(article,units,action='assign'){
 if(!syncReady||loadError){announce('先等待进度同步；原记录会保留。',true);return;}
 if(action==='assign'){
  if(!isShortReading(article.id))return;
  const active=new Set(cachedDailyPlan(dayKey(),false).items.map(r=>senseKey(r.card)));
  units=units.filter(u=>active.has(u.senseId));if(!units.length){announce('这些词已完成或仍在排队，请从今日队列选择。');return;}
 }
 const at=new Date().toISOString(),sessionId='plan:'+uid();
 for(const u of units)state.events.push({id:uid(),sessionId,wordId:u.wordId,senseId:u.senseId,articleId:article.id,at,type:'reading-plan',context:u.context,meaning:u.meaning,action,...(action==='assign'?{hold:true}:{})});
 persist();reconcileRound();renderStats();if(view==='review')renderCard();if(view==='reading')reading.render();
 announce(action==='assign'?`已将 ${units.length} 个义项加入短文阅读，读完后安排下次复习。`:'已转回选择题，复习日期保持不变。');
}
async function completeReading(article,startedAt,unitPlan=null){
 if(!syncReady||loadError){announce('请等待进度同步后再保存阅读。',true);return;}
 const enrollIds=(article.studyEnrollments||[]).map(e=>e.wordId);
 if(enrollIds.length){try{await ensureStudyWords(enrollIds);}catch{}}
 const events=allEvents(),assigned=[...readingAssignments(events).values()].filter(p=>p.articleId===article.id&&isShortReading(p.articleId)),start=[startedAt,...assigned.map(p=>p.at)].sort()[0];
 const reviewable=isReviewArticle(article);
 const focusUnits=unitPlan?.focusUnits||assigned;
 const focusSet=new Set(focusUnits.map(u=>u.senseId));
 const actionMap=unitPlan?.actions||new Map();
 const keepFinalSet=unitPlan?.keepFinal||new Set();
 const nowMs=Date.now(),at=new Date(nowMs).toISOString(),laterAt=new Date(nowMs+1000).toISOString(),sessionId='reading:'+uid();
 const reports=events.filter(e=>isForgotten(e)&&e.context&&(e.at>=start||dayKey(new Date(e.at))===dayKey())&&(article.title===e.context||article.paragraphs.some(p=>p.includes(e.context))));
 const studied=studiedWordIds(data.words,events);
 const units=new Map([...(article.reviewUnits||[]),...assigned,...focusUnits].map(u=>[u.senseId,u]));
 let deductedCount=0,snoozedCount=0,forgotCount=0;
 for(const u of units.values()){
  if(wordMap.get(u.wordId)?.studyCatalog&&!studied.has(u.wordId))continue;
  const isFocus=reviewable&&focusSet.has(u.senseId);
  const chosen=actionMap.get(u.senseId);
  if(isFocus&&chosen==='snooze'){
   state.events.push({id:uid(),sessionId,wordId:u.wordId,senseId:u.senseId,at,type:'review-snooze',days:7});
   snoozedCount++;
   continue;
  }
  const forgotten=chosen==='forgot'||(!chosen&&reports.some(e=>e.wordId===u.wordId&&(!e.senseId||e.senseId===u.senseId)));
  const outcome=forgotten?'forgot':'understood';
  const readingMode=isFocus?'scheduled':'general';
  state.events.push({id:uid(),sessionId,wordId:u.wordId,senseId:u.senseId,articleId:article.id,at,type:'reading-review',context:u.context,meaning:u.meaning,outcome,readingMode});
  if(isFocus){
   if(outcome==='understood'){
    deductedCount++;
    if(keepFinalSet.has(u.senseId)){
     state.events.push({id:uid(),sessionId,wordId:u.wordId,senseId:u.senseId,at:laterAt,type:'review-keep-final'});
    }
   }else forgotCount++;
  }
 }
 const enrollments=readingEnrollments(article,studied,{sessionId,at,uid});
 state.events.push(...enrollments);
 persist();reconcileRound();renderStats();reading.refreshMarks();reading.render();
 const parts=[];
 if(deductedCount)parts.push(`已推进 ${deductedCount} 个重点/顺带义项并抵扣今日任务`);
 if(forgotCount)parts.push(`${forgotCount} 个待巩固`);
 if(snoozedCount)parts.push(`${snoozedCount} 个已放 7 天`);
 const message=parts.length?`阅读已记录：${parts.join('，')}。`:'已记本次阅读。';
 announce(enrollments.length?message+`已将 ${enrollments.length} 个拓展词加入学习。`:message);
}
function renderReadingSuggestions(){
 let assignedHost=$('#reading-assigned-banner');if(!assignedHost){assignedHost=document.createElement('div');assignedHost.id='reading-assigned-banner';$('#quiz-card').before(assignedHost);}
 let host=$('#reading-suggestions');if(!host){host=document.createElement('div');host.id='reading-suggestions';$('.practice-bottom').after(host);}
 if(!syncReady){assignedHost.innerHTML='';host.innerHTML='';return;}
 const candidateQueue=scheduledReadingCandidates(data.cards,{words:data.words,events:allEvents(),masteredOps:state.masteredOps}).items;
 const assigned=readingAssignments(allEvents()),byArticle=new Map();for(const p of assigned.values()){if(!isShortReading(p.articleId)||!data.articles.some(a=>a.id===p.articleId))continue;if(!byArticle.has(p.articleId))byArticle.set(p.articleId,[]);byArticle.get(p.articleId).push(p);}
 assignedHost.innerHTML=[...byArticle].map(([id,units])=>{const a=data.articles.find(a=>a.id===id);return `<div class="review-reading-banner"><span class="banner-copy"><strong>待阅读</strong> · <span lang="fr">${esc(a.title)}</span><em>${units.length} 项</em></span><span class="banner-actions"><button type="button" class="secondary banner-btn" data-review-article="${id}">继续阅读 →</button><button type="button" class="text-btn" data-release-reading="${id}">改选择题</button></span></div>`;}).join('');
 const suggestions=data.articles.map(a=>({a,units:readingTargets(a,candidateQueue)})).filter(r=>r.units.length&&!byArticle.has(r.a.id)).sort((a,b)=>b.units.length-a.units.length).slice(0,3);
 host.innerHTML=`<details class="reader-extra reading-suggest-drawer"><summary>用阅读完成一部分复习</summary><p class="fine">优先挑选今日待做、适合主题的薄弱义项。今日待做为空时，按未来计划日期挑选。</p>${suggestions.map(({a,units})=>`<p><button class="text-btn" data-assign-reading="${a.id}">${esc(a.title)} · ${units.length} 个复习义项 →</button></p>`).join('')||'<p class="fine">暂没有适合现有文章的候选义项；可以在 GPT 请求新的主题阅读。</p>'}</details>`;
}
function renderStats(){
  const date=dayKey(),today=firstToday(state.events,date),events=allEvents();
  const plan=cachedDailyPlan(date,syncReady);
  if(syncReady)updateReviewOutlook(plan,wordMap,date);
  const completed=plan.completedCount,active=new Set(plan.items.map(r=>senseKey(r.card))),assignments=new Map([...readingAssignments(events,date)].filter(([id,p])=>p.hold||active.has(id))),correct=today.filter(e=>e.correct).length,days=activeStudyDays(events);
  const left=plan.items.filter(r=>!assignments.has(senseKey(r.card))).length,total=completed+left+assignments.size;
  $('#today-count').textContent=completed;$('#today-total').textContent=`已复习 · ${left} 个待选择 · ${assignments.size} 个待阅读`;$('#today-meter').style.width=(total?completed/total*100:0)+'%';
  $('#today-correct').textContent=today.length?`${correct} / ${today.length}`:'—';$('#days-count').textContent=days.size;
  $('#mistake-badge').textContent=makeRound(data.cards,{mode:'mistakes',words:data.words,events,masteredOps:state.masteredOps}).length;
  $('#today-message').textContent=assignments.size?`${assignments.size} 个义项待阅读，今日还有 ${left} 个待选择。`:left?`今日还剩 ${left} 个，共用100个上限。读一篇复习文章也能直接抵扣。`:completed?'今天的复习已完成，可以安心休息；想继续时再随心练。':'今天暂没有待完成的任务，可以读一篇短文。';
  $('#waiting-note').textContent=(plan.adaptive.factor>1?`当前处于积压舒缓期（巩固延后至 ${plan.adaptive.factor===2?6:3} 天，成功间隔放宽至最长 120 天）。${plan.adaptive.postponedCount?`今天有 ${plan.adaptive.postponedCount} 项适当后移。`:''} `:'')+(plan.overflow.length?`另有 ${plan.overflow.length} 个义项在候补池，后续日期再安排；今天不需要完成。随心练先做积压/今日未完成，再按明天、后天往后练。`:'当前没有排队项。随心练先做今日队列，再按明天、后天往后练习。');
  const studied=studiedWordIds(data.words,events);
  $('#word-count').textContent=studied.size;$('#card-count').textContent=data.cards.filter(c=>studied.has(c.wordId)).length;
  const quizIds=new Set(data.cards.map(c=>c.wordId));
  const unquizzed=data.words.filter(w=>!quizIds.has(w.id)&&!learned(w.id)&&w.review?.suggestedDate&&w.review.suggestedDate<=dayKey()).length;
  const studiedGloss=[...studied].filter(isGlossaryWordId).length;
  const unstudiedCount=studyMeta.sharded
   ?data.words.filter(w=>!w.studyCatalog&&!studied.has(w.id)).length+Math.max(0,studyMeta.totalCatalogWords-studiedGloss)
   :data.words.filter(w=>!studied.has(w.id)).length;
  $('#coverage-note').textContent=`当前 ${[...quizIds].filter(id=>studied.has(id)).length} / ${studied.size} 个已学习词可练习。另备有 ${unstudiedCount} 个未学习词的资料，查词不加入复习。${unquizzed?`另有 ${unquizzed} 个到期词待补题。`:''}`;
}

function setView(next){
  if(!['review','reading','library','relax','journal'].includes(next))next='review';const changed=next!==view;if(changed){reading?.leave();relax?.leave?.();stopAudio();}view=next;
  for(const name of ['review','reading','library','relax','journal'])$(`#${name}-view`).hidden=name!==next;
  document.querySelectorAll('[data-view]').forEach(b=>{b.classList.toggle('active',b.dataset.view===next);if(b.dataset.view===next)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});
  if(next==='reading')reading?.render();
  if(next==='library'){prepareLibrary();renderLibrary();}
  if(next==='relax'){if(!relax)relax=initRelax({qa:qaMode,announce});else relax.enter();}
  if(next==='journal')renderJournal();
  if(next==='review'){renderCard();if(changed)renderStats();}
  history.replaceState(null,'','#'+next);if(changed)window.scrollTo({top:0,behavior:'instant'});
}
function startRound(mode='daily',ids=null){
  const topic=$('#topic').value;
  const queue=makeRound(data.cards,{mode,topic:ids?'all':topic,favorites:state.favorites,events:allEvents(),ids,words:data.words,masteredOps:state.masteredOps});
  state.active={scheduleVersion:SCHEDULE_VERSION,bankSize:data.cards.length,date:dayKey(),sessionId:uid(),ids:queue,index:0,answers:[],mode,topic,orders:queue.map(id=>shuffle([cardMap.get(id).answer,...cardMap.get(id).distractors])),revealed:false};
  persist();setView('review');renderStats();
}
function highlight(card){return reading?reading.text(card.example,false,{target:card.target}):esc(card.example);}

function renderCard(){
  if(!syncReady){$('#quiz-card').innerHTML='<div class="empty"><h2>正在整理今天的复习</h2><p>先同步已做过的题和已学会标记。</p></div>';return;}
  if(!state.active){startRound('daily');return;}
  if(state.active&&!resumeReviewRound(state.active,dayKey())){startRound('daily');return;}
  reconcileRound();renderReadingSuggestions();const round=state.active;if(!round)return;
  document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('selected',b.dataset.mode===round.mode));
  $('#favorite-mode').classList.toggle('selected',round.mode==='favorites');
  $('#toggle-delayed').setAttribute('aria-pressed',state.delayed);$('#toggle-delayed').textContent=state.delayed?'已开启「先想再选」':'开启「先想再选」';
  const todayPlan=cachedDailyPlan(dayKey(),false);
  $('#queue-intro').textContent=round.mode==='free'?'随心练 · 先做今天未完成和到期候补，再按明天、后天往后复习。想停就停。':todayPlan.cleanup.remainingAtDayStart?'本轮存货暂按简单词优先，清过一次后恢复原顺序；每日最多100个义项。':'今日阅读与选择题共用最多100个义项，按原复习顺序安排。';
  if(!round.ids.length){const daily=round.mode==='daily',free=round.mode==='free',text=daily?'这会儿，没有待复习的题。':free?'这个主题暂时没有已排期的词可练。':round.mode==='mistakes'?'这里没有需要重练的词。':'这里没有可练习的收藏词。';$('#quiz-card').innerHTML=`<div class="empty"><p class="eyebrow">ON PREND SON TEMPS</p><h2>${text}</h2><p>${daily?'可以继续任意复习，或去读一个故事。':free?'可以换个主题，或到词库选一个词。':'已学会的词已排除。你也可以从词条里手动选择一个用法练习。'}</p><div class="button-row">${daily?'<button class="primary" data-mode="free">继续任意复习 →</button>':''}<button class="${daily?'secondary':'primary'}" data-go="reading">去读一个故事 →</button><button class="secondary" data-action="all">查看全部主题</button></div></div>`;return;}
  if(round.index>=round.ids.length){const answers=round.answers.filter(Boolean),correct=answers.filter(e=>e.correct).length;$('#quiz-card').innerHTML=`<div class="round-end"><p class="eyebrow">BIEN JOUÉ !</p><h2>这次练了 ${answers.length} 个词。</h2><div class="round-score">${correct}<small> / ${answers.length}</small></div><p>${correct===answers.length?'这次很顺利。还想练，可以看看是否还有待复习的义项。':'还不熟的词会按复习间隔继续安排；也可以现在主动再练。'}</p><div class="button-row"><button class="primary" data-mode="free">${round.mode==='free'?'再来一轮任意复习':'继续任意复习'} →</button><button class="secondary" data-go="reading">去阅读 →</button><button class="secondary" data-mode="daily">查看今日待复习</button>${correct<answers.length?'<button class="secondary" data-action="retry">重练这次错词</button>':''}</div><p class="fine">${memoryOnly?'请到足迹导出当前进度。':'作答已保存。'}</p></div>`;return;}

  const answer=round.answers[round.index],current=cardMap.get(round.ids[round.index]);
  const card=displayedQuizCard(round,current),word=wordMap.get(card.wordId);
  const reveal=!state.delayed||round.revealed||answer,wordOnly=card.kind==='word';
  const counter=roundCounter(round),events=allEvents(),schedule=reviewSchedule(current,word,events),stageLabel=reviewStageLabel(schedule);
  const historyRecords=senseReviewHistory(card,events,cardHistory);
  const headwordAudioText=recordingForText(word.word)?word.word:(recordingForText(card.target)?card.target:word.word);
  const hasExampleAudio=!wordOnly&&!!recordingForText(card.example);
  const stageBadge=schedule.completed?'已完成 6 档':schedule.finalRound?'最后一轮 · 6/6':schedule.stage>=0?`第 ${schedule.stage+1}/${REVIEW_INTERVALS.length} 档 · ${schedule.interval}天`:schedule.recoveryStage!==null?`巩固中 · 恢复至第 ${schedule.recoveryStage+1} 档`:'新巩固';
  const canBoost=!!answer&&answer.correct&&!answer.lookupUsed&&!schedule.completed&&schedule.boostedToday!==dayKey()&&schedule.stage>=0;
  const justGraduated=!!answer&&answer.correct&&schedule.completed&&schedule.lastStageChangeDay===dayKey();
  const feedbackScheduleNote=answer?(schedule.completed?'本义项已完成全部 6 档，结束自动复习！':schedule.due?`下次复习：${schedule.due}${schedule.recoveryStage!==null?`（巩固后恢复至第 ${schedule.recoveryStage+1} 档）`:`（${schedule.interval} 天后）`}`:''):'';
  $('#quiz-card').classList.toggle('is-answered',!!answer);
  $('#quiz-card').classList.toggle('is-revealed',!!reveal);
  $('#quiz-card').innerHTML=`<div class="card-meta"><span class="badge">${wordOnly?'历史词义题 · 已作答':esc(card.group)+' · '+stageBadge}</span><span class="counter"><button type="button" class="text-btn history-peek-btn" data-action="sense-history" title="查看本义项复习记录（不泄题、不计提示）">复习记录${historyRecords.length?` (${historyRecords.length})`:''}</button><span class="progress-dots" aria-hidden="true">${!['daily','free'].includes(round.mode)&&round.ids.length<=12?round.ids.map((_,i)=>`<i class="${i<round.index?'done':i===round.index?'now':''}"></i>`).join(''):''}</span>${esc(counter)}</span></div>
  <div class="word-area"><div class="word-line"><h2 class="word-title ${word.word.length>20?'long':''}" lang="fr">${esc(word.word)}</h2><div class="word-actions">${audioButton(headwordAudioText,'朗读词语')}${starButton(word.id)}${masteryButton(word.id)}</div></div><p class="word-pos">${esc(word.pos)} <span aria-hidden="true">·</span> ${round.mode==='daily'?esc(todayPlan.items.find(r=>senseKey(r.card)===senseKey(card))?.reason||schedule.reason):'自主选择练习'}</p>${stageLabel?`<p class="review-milestone ${schedule.finalRound?'is-final':''}" role="status">${esc(stageLabel)}</p>`:''}${wordOnly?'':`<div class="example-row"><p class="example" lang="fr">${highlight(card)}</p>${hasExampleAudio?audioButton(card.example,'朗读例句'):''}</div><button class="text-btn quiz-sentence-help" data-explain-text="${esc(card.example)}">查看整句译文 · 计为提示 ↗</button>`}<p class="question">${wordOnly?(reveal?'这个词或表达，是什么意思？':'先在心里想一想，这个词或表达是什么意思？'):(reveal?'这个词在这句话里，是什么意思？':'先在心里想一想，这个词在句中是什么意思？')}</p></div>
  ${reveal?`<div class="options">${round.orders[round.index].map((choice,i)=>`<button class="option ${answer?(choice===card.answer?'correct':choice===answer.choice?'wrong':'dim'):''}" data-choice="${i}" ${answer?'disabled':''}><span class="option-letter">${answer&&choice===card.answer?'✓':answer&&choice===answer.choice?'×':String.fromCharCode(65+i)}</span><span>${esc(choice)}</span></button>`).join('')}</div>`:'<div class="reveal-wrap"><button class="secondary" data-action="reveal">想好了，看看选项 <kbd class="kbd-hint">Space</kbd></button></div>'}
  ${answer?`<div class="feedback ${answer.correct?'':'incorrect'}" role="status"><div class="feedback-head">${answer.correct?(answer.lookupUsed?'✓ 看提示后选对了（仅降 1 档，不清零）。':'✓ 选对了。'):answer.choice==='__unknown__'?'先记住这个意思，再遇见它。':'差一点，'+(wordOnly?'这个词或表达的意思是：':'这句话里是：')+esc(card.answer)}</div>${wordOnly?'':`<p>${esc(card.translation)}</p>`}<p>${wordOnly?'词义':'本句词义'}：${esc(card.answer)}${card.target!==word.word?' · 句中形式：<span lang="fr">'+esc(card.target)+'</span>':''}</p>${feedbackScheduleNote?`<p class="fine feedback-schedule">${esc(feedbackScheduleNote)}</p>`:''}<div class="feedback-actions"><button class="primary" data-action="next"><span>${round.index+1===round.ids.length?'看看本轮结果':'下一个词'}</span><span>→</span></button>${canBoost?'<button type="button" class="secondary" data-action="boost" title="直接多升一档">很熟 · 跳一档 ↑</button>':''}${justGraduated?'<button type="button" class="secondary" data-action="keep-final" title="保留在最后一轮，60天后再确认一次">还没稳，再留一轮</button>':''}</div></div>`:'<div class="pre-answer-actions"><button class="text-btn" data-action="unknown">还想不起来，看看意思</button><span aria-hidden="true">·</span><button class="text-btn" data-action="snooze" title="不计错、不掉档，安排到 7 天后">先放 7 天</button></div>'}`;
  reading?.prefetchQuizCard?.(card,word);
}
function answerQuestion(choice){
  const round=state.active;if(!round||round.index>=round.ids.length||round.answers[round.index])return;
  const card=cardMap.get(round.ids[round.index]);
  if(readingAssignments(allEvents()).get(senseKey(card))?.hold){
   startRound(round.mode, ['single','retry'].includes(round.mode)?round.ids:null);
   announce('这个义项已加入短文阅读。');
   return;
  }
  if(![card.answer,...card.distractors,'__unknown__'].includes(choice))return;
  const plan=cachedDailyPlan(dayKey(),round.mode==='free');
  const sense=senseKey(card);
  const ahead=plan.items.some(r=>r.advanced&&senseKey(r.card)===sense)||plan.future.some(r=>senseKey(r.card)===sense);
  const event={...(ahead?{reviewAhead:true}:{}),id:round.sessionId+':'+round.index,sessionId:round.sessionId,cardId:card.id,revision:card.revision||1,wordId:card.wordId,answer:card.answer,example:card.example,at:new Date().toISOString(),choice,correct:choice===card.answer,lookupUsed:!!round.lookupUsed,type:choiceType(card),senseId:senseKey(card)};
  if(!state.events.some(e=>e.id===event.id))state.events.push(event);round.answers[round.index]=event;persist();renderCard();renderStats();
  $('#quiz-card [data-action="next"]')?.focus({preventScroll:true});
}
function mergeReferenceCatalog(rows,wk){
 const source=wk?.refStubs&&Object.keys(wk.refStubs).length?wk.refStubs:wk?.references;
 if(!source)return rows;
 const seen=new Set(rows.map(r=>r.key||libraryQuery(r.lemma)));
 const extra=[];
 for(const [key,ref] of Object.entries(source)){
  const normKey=libraryQuery(key);
  if(seen.has(normKey))continue;
  seen.add(normKey);
  const head=libraryQuery(ref.lemma);
  const sid=studyKey(key);
  const studyId=wordMap?.get(sid)?.id||(wk?.enrollable?.has(key)?sid:null);
  extra.push({
   id:studyId,
   lemma:ref.lemma,
   pos:ref.pos||'',
   summary:ref.summary||ref.meaning||'',
   head,
   key:normKey,
   aliases:[],
   search:libraryQuery(`${ref.lemma} ${ref.summary||ref.meaning||''}`),
   siteReference:true,
  });
 }
 return extra.length?[...rows,...extra]:rows;
}
function prepareLibrary(){
 if(catalog||catalogRequest)return;
 const url=assetVersion?`library-index.json?v=${encodeURIComponent(assetVersion)}`:'library-index.json';
 catalogRequest=Promise.all([
  fetch(url,assetVersion?undefined:{cache:'no-store'}).then(response=>{
   if(!response.ok)throw Error('library-index');
   return response.json();
  }),
  reading?.prepareKnowledge?.().catch(()=>null)||Promise.resolve(null),
 ]).then(([rows,wk])=>{
  if(!Array.isArray(rows)||!rows.length)throw Error('library-index');
  const base=rows.map(row=>row.studyId?{...row,id:row.studyId}:row);
  catalog=mergeReferenceCatalog(base,wk||reading?.getKnowledge?.());
  if(view==='library')renderLibrary();
 }).catch(()=>{
  catalogRequest=null;
  if(view==='library')renderLibrary();
 });
}
function scheduleLibrary(){
 if(!libraryFrame)libraryFrame=requestAnimationFrame(()=>{
  libraryFrame=0;
  if(view==='library')renderLibrary();
 });
}
function renderLibrary(){
 const query=libraryQuery($('#search').value);
 const events=allEvents(),studied=studiedWordIds(data.words,events),mastered=masteredIds(state),favorites=new Set(state.favorites);
 const matches=searchLibrary(catalog||[],query,{studied,mastered,favorites,quizWords,
  filter:$('#mastery-filter').value,onlyFavorites:$('#only-favorites').checked,onlyQuizzes:$('#only-quizzes').checked});
 $('#snapshot-date').textContent=data.snapshotDate;
 $('#search-count').textContent=catalog?`找到 ${matches.length} 个词条`:catalogRequest?'正在加载词库…':'';
 const list=$('#word-list');
 if(!catalog){
  list.innerHTML=catalogRequest?'':'<div class="empty"><p>词库暂时没加载出来。</p><button class="secondary" data-retry-library>重试</button></div>';
 }else if(matches.length){
  list.innerHTML=matches.slice(0,visibleWords).map(({entry:w,outside})=>{
   const hasStudied=studied.has(w.id);
   const label=outside?'筛选范围外':!w.id?'拓展词':!hasStudied?(w.siteReference?'参考词条':'仅供查阅'):quizWords.has(w.id)?'可练习':'';
   return `<article class="word-item">
    <button class="word-open" ${w.id?`data-word="${esc(w.id)}"`:`data-lexicon="${esc(w.lemma)}"`} aria-label="查看 ${esc(w.lemma)}">
     <strong class="word-preview-name" lang="fr">${esc(w.lemma)}</strong>
     ${w.pos?`<span class="word-preview-pos">${esc(w.pos)}</span>`:''}
     <span class="word-preview-meaning">${esc(w.summary)}</span>
     ${label?`<span class="word-preview-status">${esc(label)}</span>`:''}
    </button>
    ${hasStudied?`<div class="library-word-actions">${starButton(w.id)}${masteryButton(w.id,mastered.has(w.id))}</div>`:''}
   </article>`;
  }).join('');
 }else {
  list.innerHTML='<div class="empty"><h2>还没有找到这个词</h2><p>试试中文意思、法语原形，或取消筛选。</p></div>';
 }
 $('#load-more').hidden=matches.length<=visibleWords;
}
function openWord(id){reading?.openWord(id);}
function renderJournal(){
  reading?.journal();
  const events=allEvents();
  $('#learning-snapshot').textContent=`词库更新于 ${data.snapshotDate} · ${studiedWordIds(data.words,events).size} 个已学习词条 · ${(data.learningEvents||[]).length} 项学习记录`;
  const quizEvents=events.filter(isQuiz),readingSessions=new Set(events.filter(isReading).map(e=>e.sessionId));
  const words=new Set(events.filter(e=>isQuiz(e)||isReading(e)).map(e=>e.wordId)),days=activeStudyDays(events);
  const pendingMistakes=makeRound(data.cards,{mode:'mistakes',words:data.words,events,masteredOps:state.masteredOps});
  $('#journal-stats').innerHTML=[[words.size,'练过/读过的不同词'],[readingSessions.size,'完成阅读篇次'],[quizEvents.length,'选择题作答次数'],[pendingMistakes.length,'等待巩固的义项'],[days.size,'有学习的日子']].map(([num,label])=>`<div class="stat-tile"><strong>${num}</strong><span>${label}</span></div>`).join('');
  const noon=new Date(dayKey()+'T12:00:00+08:00');let activity='';for(let i=13;i>=0;i--){const date=new Date(noon.getTime()-i*86400000),key=dayKey(date),act=dayActivity(events,key);activity+=`<div class="activity-day ${i===0?'today':''}" title="${key}：共 ${act.total} 词（阅读 ${act.readingCount} · 选择题 ${act.quizCount}）"><i class="${act.total>=15?'l3':act.total>=5?'l2':act.total?'l1':''}">${act.total||'·'}</i><span>${key.slice(5).replace('-','/')}</span></div>`;}$('#activity').innerHTML=activity;
  const filteredRecent=events.filter(e=>{
   if(isEnrollment(e))return false;
   if(recentFilter==='reading')return isReading(e)||isPlan(e);
   if(recentFilter==='quiz')return isQuiz(e);
   if(recentFilter==='forgot')return isForgotten(e)||(isQuiz(e)&&(!e.correct||e.lookupUsed));
   return true;
  }).sort((a,b)=>b.at.localeCompare(a.at));
  document.querySelectorAll('[data-recent-filter]').forEach(b=>b.classList.toggle('is-active',b.dataset.recentFilter===recentFilter));
  $('#recent-list').innerHTML=filteredRecent.length?filteredRecent.slice(0,recentLimit).map(e=>`<div class="recent-row"><div><strong lang="fr">${esc(wordMap.get(e.wordId)?.word||e.lemma||e.wordId)}</strong><small>${isSnooze(e)?'暂放延后':isBoost(e)?'超熟跳档':isKeepFinal(e)?'末轮保留':isPlan(e)?'阅读安排':isReading(e)?'阅读理解':isForgotten(e)?'本人报告':e.type==='word-meaning-choice'?'词义选择':'例句选择'} · ${esc(e.meaning||e.answer||cardMap.get(e.cardId)?.answer||'')} · ${new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(e.at))}</small></div><span class="result-tag ${e.correct||isSnooze(e)||isBoost(e)||isKeepFinal(e)||(isReading(e)&&e.outcome==='understood')?'':'bad'}">${isSnooze(e)?`延后 ${e.days||7} 天`:isBoost(e)?'跳升一档':isKeepFinal(e)?'再留一轮':isPlan(e)?(e.action==='assign'?'安排阅读 · 未完成':'已转回选择题'):isReading(e)?(e.outcome==='understood'?'本次读懂':e.outcome==='assisted'?'需要帮助':'这次没记住'):isForgotten(e)?'这次没记住':`${e.lookupUsed?'查提示后 · ':''}${e.correct?'词义选对':e.choice==='__unknown__'?'还想不起来':'误选：'+esc(e.choice)}`}</span></div>`).join(''):'<p class="muted">这个分类下暂无记录。</p>';
  const moreBtn=$('#recent-more');
  if(moreBtn)moreBtn.hidden=filteredRecent.length<=recentLimit;
}
function exportProgress(){const content={version:1,app:'词间',exportedAt:new Date().toISOString(),snapshotDate:data.snapshotDate,taskType:'meaning-choice',events:state.events,favorites:state.favorites,favoriteOps:state.favoriteOps,masteredOps:state.masteredOps};const url=URL.createObjectURL(new Blob([JSON.stringify(content,null,2)],{type:'application/json'}));const anchor=document.createElement('a');anchor.href=url;anchor.download=`词间-学习备份-${dayKey()}.json`;document.body.append(anchor);anchor.click();anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);announce('已生成备份，请保存下载的文件。');}
function restoreActive(value){
  // Retire the accidental separate mode; actual answers and session IDs stay intact.
  if(value?.mode==='easy')value={...value,mode:'daily'};
  if(!resumeReviewRound(value,dayKey()))return null;
  if(!value||!Array.isArray(value.ids)||!value.ids.length||value.ids.length>data.cards.length||new Set(value.ids).size!==value.ids.length||value.ids.some(id=>!cardMap.has(id))||!Number.isInteger(value.index)||value.index<0||value.index>value.ids.length||typeof value.sessionId!=='string'||!Array.isArray(value.orders)||value.orders.length!==value.ids.length||!['daily','mistakes','favorites','single','retry','free'].includes(value.mode)||(!Number.isInteger(value.scheduleVersion)||value.scheduleVersion<2||value.scheduleVersion>SCHEDULE_VERSION)||(value.mode==='daily'&&value.date!==dayKey()))return null;
  const answers=value.ids.map((id,i)=>state.events.find(e=>e.id===value.sessionId+':'+i&&e.cardId===id));
  if(answers.slice(0,value.index).some(e=>!e))return null;
  const orders=migrateQuestionOrders(value.ids,value.orders,answers,data.cards,cardHistory);if(!orders)return null;
  return {...value,orders,answers,revealed:!!value.revealed};
}
function populateTopicOptions(){
 const preferred=['生活日常','表达辨析','出行通知','分类环保','新语境','读书词汇','新义辨析','阅读05补充','时间空间'];
 const groups=[...new Set(data.cards.map(c=>c.group).filter(Boolean))];
 groups.sort((a,b)=>{
  const ia=preferred.indexOf(a),ib=preferred.indexOf(b);
  if(ia!==-1||ib!==-1)return (ia===-1?999:ia)-(ib===-1?999:ib);
  return a.localeCompare(b,'zh-CN');
 });
 const select=$('#topic');
 select.innerHTML='<option value="all">全部主题</option>'+groups.map(g=>`<option value="${esc(g)}">${esc(g)}</option>`).join('');
 return groups;
}
async function init(){
  const initialView=new URLSearchParams(location.search).has('topic')||new URLSearchParams(location.search).has('body')?'reading':location.hash.slice(1);
  try{
   const metaResp=await fetch('build-meta.json',{cache:'no-store'});
   if(metaResp.ok)assetVersion=(await metaResp.json()).version||'';
  }catch{}
  if(initialView==='library')prepareLibrary();
  const recordings=loadRecordings(assetVersion);
  try{
   const ver=assetVersion?`?v=${encodeURIComponent(assetVersion)}`:'';
   const fetchOpt=ver?undefined:{cache:'no-store'};
   const fetchStudy=()=>fetch('study-core.json'+ver,fetchOpt).then(r=>r.ok?r:fetch('study-data.json'+ver,fetchOpt));
   const [response,archive,study]=await Promise.all([fetch('data.json'+ver,fetchOpt),fetch('card-history.json'+ver,fetchOpt),fetchStudy()]);
   if(!response.ok||!archive.ok||!study.ok)throw Error();
   const [base,history,studyCatalog]=await Promise.all([response.json(),archive.json(),study.json()]);
   studyMeta={sharded:!!studyCatalog.sharded,totalCatalogWords:studyCatalog.totalCatalogWords||studyCatalog.words?.length||0};
   data=withStudyCatalog(base,studyCatalog);
   cardHistory=[...history,...(studyCatalog.history||[])];
   historyKeys=new Set(cardHistory.map(c=>c.id+':'+(c.revision||1)));
   if(!data.words?.length||!data.cards?.length)throw Error();
  }catch{$('#load-state').innerHTML='词库暂时没有加载成功。请检查网络后刷新页面。<br><button class="secondary" onclick="location.reload()">重新加载</button>';return;}
  wordMap=new Map(data.words.map(w=>[w.id,w]));cardMap=new Map(data.cards.map(c=>[c.id,c]));quizWords=new Set(data.cards.map(c=>c.wordId));
  const topicGroups=populateTopicOptions();
  try{
   const stored=localStorage.getItem(storageKey);
   if(stored){
    const parsed=JSON.parse(stored);
    await ensureStudyWords(extractGlossIds(parsed));
    const checked=validateBackup(parsed,data.cards,data.words,cardHistory);
    const delayed=parsed.delayedPrefV2?!!parsed.delayed:true;
    state={...emptyState(),...checked,delayed,delayedPrefV2:true};
    state.favoriteOps=parsed.favoriteOps?validateFavoriteOps(parsed.favoriteOps,data.words):state.favorites.map(wordId=>({wordId,saved:true,changedAt:'2000-01-01T00:00:00.000Z',operationId:'legacy:'+wordId}));
    state.active=restoreActive(parsed.active);
    lastWrittenJson=stored;
   }
  }catch{loadError=true;memoryOnly=true;$('#storage-warning').hidden=false;$('#storage-warning').textContent='现有记录暂时无法读取，原始数据已保留。这次可以继续练习，离开前请导出新记录。';}
  state.favoriteOps??=[];
  $('#load-state').hidden=true;if(qaMode){const note=document.createElement('p');note.className='notice qa-notice';note.textContent='界面测试模式：测试作答与个人学习进度分开保存。';$('#main').prepend(note);}$('#date-label').textContent=new Intl.DateTimeFormat('fr-FR',{timeZone:'Asia/Shanghai',day:'numeric',month:'long',year:'numeric'}).format(new Date());
  if(state.active){$('#topic').value=['all',...topicGroups].includes(state.active.topic)?state.active.topic:'all';}
  await recordings;
  reading=createReading({data,assetVersion,setView,getState:()=>state,starButton,masteryButton,audioButton,announce,onForgotten:reportForgotten,onEnroll:enrollStudy,onComplete:completeReading,onPlan:planReading,allEvents,getDueSenses:()=>{const p=cachedDailyPlan(dayKey(),false);return new Set([...p.items,...p.overflow].map(r=>senseKey(r.card)));},currentQuizCard,historyFor:card=>senseReviewHistory(card,allEvents(),cardHistory),canRecord:()=>syncReady&&!loadError,onLookup:()=>{if(view==='review'&&state.active&&!state.active.answers[state.active.index]){state.active.lookupUsed=true;persist();}}});
  reading.prepareKnowledge?.().then(wk=>{if(wk&&catalog){catalog=mergeReferenceCatalog(catalog,wk);if(view==='library')renderLibrary();}});
  showSyncStatus($('#sync-status'),qaMode?'本机预览':'正在连接云端');setView(initialView||'review');installInlineLookup(reading);if(view==='review')renderStats();
  sync=connectSync({key:storageKey,data,history:cardHistory,enabled:!qaMode&&!loadError,getState:()=>state,beforeValidate:payload=>ensureStudyWords(extractGlossIds(payload)),apply:merged=>{
   state=merged;persist(true);
   if(view==='journal')renderJournal();
   if(view==='library')renderLibrary();
   if(view==='review'){renderCard();renderStats();}
   if(view==='reading'){reading.refreshMarks();reading.render();}
  },onReady:()=>{
   syncReady=true;
   if(view==='reading')reading.render();
   if(view==='review'){
    if(state.active?.mode==='daily'&&!state.active.answers.some(Boolean))startRound('daily');
    else {renderCard();renderStats();}
   }
  }});
  document.addEventListener('click',event=>{
    const b=event.target.closest('button,a');if(!b)return;
    if(b.dataset.assignReading){const a=data.articles.find(a=>a.id===b.dataset.assignReading);planReading(a,readingTargets(a));setView('reading');reading.openArticle(a.id,0,null);}
    else if(b.dataset.reviewArticle){setView('reading');reading.openArticle(b.dataset.reviewArticle,0,null);}
    else if(b.dataset.releaseReading){const a=data.articles.find(a=>a.id===b.dataset.releaseReading);planReading(a,[...readingAssignments(allEvents()).values()].filter(p=>p.articleId===a.id),'release');}
    else if(b.matches('[data-retry-library]')){prepareLibrary();renderLibrary();}
    else if(b.matches('[data-view]'))setView(b.dataset.view);
    else if(b.matches('[data-go]'))setView(b.dataset.go);
    else if(b.matches('.brand')){event.preventDefault();setView('review');}
    else if(b.matches('[data-mode]'))startRound(b.dataset.mode);
    else if(b.matches('[data-mastered]'))saveMastered(b.dataset.mastered);
    else if(b.matches('[data-star]'))saveFavorite(b.dataset.star);
    else if(b.matches('[data-speak]'))speak(b.dataset.speak);
    else if(b.matches('[data-source-article]')){$('#word-dialog').close();reading.openArticle(b.dataset.sourceArticle,Number(b.dataset.sourceParagraph),b.dataset.sourceWord);}
    else if(b.matches('[data-source-event]')){$('#word-dialog').close();setView('journal');const row=document.getElementById('event-'+b.dataset.sourceEvent);if(row){row.open=true;row.scrollIntoView({block:'start'});row.querySelector('summary').focus();}}
    else if(b.matches('[data-source-return]'))openWord(b.dataset.sourceReturn);
    else if(b.matches('[data-word]'))openWord(b.dataset.word);
    else if(b.matches('[data-lexicon]'))reading?.openLemma(b.dataset.lexicon);
    else if(b.matches('[data-practice]')){$('#word-dialog').close();startRound('single',[b.dataset.practice]);}
    else if(b.matches('[data-choice]'))answerQuestion(state.active.orders[state.active.index][Number(b.dataset.choice)]);
    else if(b.dataset.action==='unknown')answerQuestion('__unknown__');
    else if(b.dataset.action==='snooze')snoozeCurrent(7);
    else if(b.dataset.action==='boost')boostCurrent();
    else if(b.dataset.action==='keep-final')keepFinalCurrent();
    else if(b.dataset.action==='sense-history'){const card=currentQuizCard();const answered=!!state.active?.answers[state.active.index];if(card)reading?.openSenseHistory(card,!answered);}
    else if(b.dataset.action==='reveal'){state.active.revealed=true;persist();renderCard();}
    else if(b.dataset.action==='next'){state.active.index++;state.active.revealed=false;state.active.lookupUsed=false;persist();renderCard();const r=$('#quiz-card').getBoundingClientRect();if(r.top<54||r.top>window.innerHeight*0.45)$('#quiz-card').scrollIntoView({block:'nearest',behavior:'smooth'});}
    else if(b.dataset.action==='all'){$('#topic').value='all';startRound(state.active?.mode==='free'?'free':'daily');}
    else if(b.dataset.action==='retry')startRound('retry',state.active.answers.filter(e=>e&&!e.correct).map(e=>e.cardId));
    else if(b.dataset.recentFilter){recentFilter=b.dataset.recentFilter;recentLimit=25;renderJournal();}
  });
  if($('#recent-more'))$('#recent-more').onclick=()=>{recentLimit+=30;renderJournal();};
  if($('#mobile-review-tools-btn'))$('#mobile-review-tools-btn').onclick=()=>{const rv=$('#review-view');const open=rv.classList.toggle('show-mobile-tools');$('#mobile-review-tools-btn').setAttribute('aria-expanded',String(open));$('#mobile-review-tools-btn').textContent=open?'收起 ▴':'筛选 ▾';};
  $('#favorite-mode').onclick=()=>startRound('favorites');$('#new-round').onclick=()=>{persist();setView('reading');announce('这次进度已保留，回来可以接着练。');};
  $('#topic').onchange=()=>startRound(['daily','mistakes','favorites','free'].includes(state.active?.mode)?state.active.mode:'daily');
  $('#toggle-delayed').onclick=()=>{state.delayed=!state.delayed;state.delayedPrefV2=true;state.active.revealed=false;persist();renderCard();};
  $('#search').addEventListener('input',event=>{if(!event.isComposing){visibleWords=40;scheduleLibrary();}});
  $('#search').addEventListener('compositionend',()=>{visibleWords=40;scheduleLibrary();});
  for(const selector of ['#only-favorites','#only-quizzes','#mastery-filter'])$(selector).addEventListener('change',()=>{visibleWords=40;renderLibrary();});
  $('#load-more').onclick=()=>{visibleWords+=40;renderLibrary();};$('#close-dialog').onclick=()=>$('#word-dialog').close();
  $('#word-dialog').addEventListener('click',e=>{if(e.target===$('#word-dialog')){const r=$('#word-dialog').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('#word-dialog').close();}});
  $('#export').onclick=exportProgress;$('#import').onclick=()=>$('#import-file').click();
  $('#refresh-learning').onclick=()=>{persist();if(memoryOnly||loadError){announce('当前进度暂未保存，请先导出备份，再刷新页面。',true);return;}location.reload();};
  $('#import-file').onchange=async event=>{const file=event.target.files[0];if(!file)return;try{if(file.size>8*1024*1024)throw Error('备份文件过大，请选择 8 MB 以内的词间备份。');const backup=JSON.parse(await file.text());await ensureStudyWords(extractGlossIds(backup));const incoming=validateBackup(backup,data.cards,data.words,cardHistory);const importedOps=backup.favoriteOps?validateFavoriteOps(backup.favoriteOps,data.words):incoming.favorites.map(wordId=>({wordId,saved:true,changedAt:'2000-01-01T00:00:00.000Z',operationId:'legacy:'+wordId}));const before=state.events.length;const merged=mergeBackup(state,incoming);state=merged;state.favoriteOps=mergeFavoriteOps(state.favoriteOps,importedOps);state.favorites=state.favoriteOps.filter(o=>o.saved).map(o=>o.wordId);state.active=null;persist();startRound('daily');setView('journal');renderStats();announce(`导入完成，新增 ${state.events.length-before} 次作答。`);}catch(error){announce(error instanceof SyntaxError?'文件不是有效的 JSON 备份，原记录未改动。':error.message,true);}finally{event.target.value='';}};
  window.addEventListener('hashchange',()=>setView(location.hash.slice(1)));
  window.addEventListener('storage',async event=>{if(event.key!==storageKey||!event.newValue)return;try{const other=JSON.parse(event.newValue);await ensureStudyWords(extractGlossIds(other));const incoming=validateBackup(other,data.cards,data.words,cardHistory);state=mergeBackup(state,{events:incoming.events,favorites:[],masteredOps:incoming.masteredOps});state.favoriteOps=mergeFavoriteOps(state.favoriteOps,validateFavoriteOps(other.favoriteOps||[],data.words));state.favorites=state.favoriteOps.filter(o=>o.saved).map(o=>o.wordId);lastWrittenJson=event.newValue;sync?.schedule();renderStats();if(view==='journal')renderJournal();if(view==='library')renderLibrary();if(view==='review')renderCard();}catch{announce('另一个页面的记录暂时无法合并，请先导出当前进度。',true);}});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&dayKey()!==lastDay){lastDay=dayKey();if(view==='review'){if(['daily','free'].includes(state.active?.mode))startRound('daily');renderStats();}if(view==='journal')renderJournal();}});
  document.addEventListener('keydown',event=>{
   if(view!=='review'||document.querySelector('dialog[open]')||event.repeat||event.altKey||event.ctrlKey||event.metaKey||/INPUT|TEXTAREA|SELECT/.test(event.target.tagName))return;
   const round=state.active;if(!round||round.index>=round.ids.length)return;
   const answered=!!round.answers[round.index];
   if(event.key===' '){
    event.preventDefault();
    if(answered)$('#quiz-card [data-action="next"]')?.click();
    else if(state.delayed&&!round.revealed)$('#quiz-card [data-action="reveal"]')?.click();
    return;
   }
   if(event.key==='Enter'&&answered){event.preventDefault();$('#quiz-card [data-action="next"]')?.click();return;}
   if(event.key==='0'&&!answered){event.preventDefault();$('#quiz-card [data-action="unknown"]')?.click();return;}
   if((event.key==='s'||event.key==='S')&&!answered){event.preventDefault();$('#quiz-card [data-action="snooze"]')?.click();return;}
   if(event.key==='r'||event.key==='R'){event.preventDefault();$('#quiz-card [data-speak]')?.click();return;}
   const n=Number(event.key)-1;
   if(n>=0&&n<4&&!answered&&(!state.delayed||round.revealed))$('#quiz-card [data-choice="'+n+'"]')?.click();
  });
}
init();
