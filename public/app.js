import {migrateQuestionOrders,roundCounter,resumeReviewRound} from './quiz-round.js?v=20261109-cat-daily-1';
import {loadRecordings,playRecording,stopAudio,recordingFor as recordingForText} from './audio.js?v=20261109-cat-daily-1';
import {STORAGE_KEY,normalize,dayKey,escapeHtml as esc,shuffle,emptyState,mistakeIds,firstToday,makeRound,validateBackup,mergeBackup,mergeFavoriteOps,validateFavoriteOps,masteredIds,reviewQueue,reviewSchedule,choiceType,isForgotten,forgottenWordIds,isQuiz,isReading,isPlan,reviewEvents,readingAssignments,dailyReviewPlan,senseKey,studiedWordIds,reviewStageLabel,SCHEDULE_VERSION} from './core.js?v=20261111-review-8';
import {installInlineLookup} from './inline-lookup.js';
import {initRelax} from './relax.js?v=20261109-cat-daily-1';
import {showSyncStatus} from './ui.js?v=20261023-visual';
import {createReading} from './reading.js?v=20261111-review-8';
import {connectSync} from './sync.js?v=20261109-cat-daily-1';
let sync,reading,cardHistory=[];
const $=s=>document.querySelector(s);
const qaMode=['127.0.0.1','localhost'].includes(location.hostname)&&new URLSearchParams(location.search).has('qa');
const storageKey=qaMode?STORAGE_KEY+'.qa':STORAGE_KEY;
let data, wordMap, cardMap, state=emptyState(), view='review', visibleWords=40, toastTimer, memoryOnly=false, lastDay=dayKey();
let loadError=false,syncReady=qaMode;
const uid=()=>crypto.randomUUID();
const allEvents=()=>reviewEvents(data?.reviewEvents||[],state.events);
const announce=(message,error=false)=>{clearTimeout(toastTimer);const el=$('#toast');el.textContent=message;el.classList.toggle('error',error);el.hidden=false;toastTimer=setTimeout(()=>el.hidden=true,4500);};
const persist=(skipSync=false)=>{try{if(loadError)throw Error('Preserve unreadable original');const stored=localStorage.getItem(storageKey);if(stored){const previous=validateBackup(JSON.parse(stored),data.cards,data.words,cardHistory);state=mergeBackup(state,{events:previous.events,favorites:[],masteredOps:previous.masteredOps});const saved=JSON.parse(stored);state.favoriteOps=mergeFavoriteOps(state.favoriteOps,validateFavoriteOps(saved.favoriteOps||[],data.words));state.favorites=state.favoriteOps.filter(o=>o.saved).map(o=>o.wordId);}localStorage.setItem(storageKey,JSON.stringify(state));if(!skipSync)sync?.schedule();}catch{memoryOnly=true;$('#storage-warning').hidden=false;}};
const favorite=id=>state.favorites.includes(id);
const learned=id=>masteredIds(state).has(id);
const masteryButton=id=>`<button class="mastery-btn ${learned(id)?'is-learned':''}" data-mastered="${id}" aria-label="${learned(id)?'取消已学会':'标记已学会'}" aria-pressed="${learned(id)}" title="${learned(id)?'取消后重新参加复习':'不再主动安排这个词'}">${learned(id)?'✓ 已学会':'○ 已学会'}</button>`;
function reportForgotten(wordId,{context='',meaning=''}={}){
 if(!wordMap.has(wordId))return null;
 const at=new Date().toISOString(),id=uid(),event={id,sessionId:'feedback:'+id,wordId,at,type:'self-reported-forgot',context:context.slice(0,2500),meaning:meaning.slice(0,1000)};
 const normalized=s=>s.replace(/[\s。，；、：？！…,.!?;:（）()]/g,'');
 const senses=data.cards.filter(c=>c.wordId===wordId&&normalized(meaning).includes(normalized(c.answer)));
 if(senses.length===1)event.senseId=senseKey(senses[0]);
 state.events.push(event);
 if(learned(wordId))state.masteredOps=mergeFavoriteOps(state.masteredOps,[{wordId,saved:false,changedAt:at,operationId:uid()}]);
 persist();renderStats();reading?.refreshMarks();
 if(view==='journal')renderJournal();if(view==='library')renderLibrary();if(view==='review')renderCard();
 announce('已记下“这次没记住”，明天优先复习；也可以到错词重练现在练。');return id;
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
  const available=makeRound(data.cards,{mode:'daily',topic:r.topic,words:data.words,events:allEvents(),masteredOps:state.masteredOps}).filter(id=>!prior.has(senseKey(cardMap.get(id))));
  const pending=available,orders=new Map(r.ids.map((id,i)=>[id,r.orders[i]])),current=r.ids[r.index];
  r.ids=[...prefix,...pending];r.orders=r.ids.map(id=>orders.get(id)||shuffle([cardMap.get(id).answer,...cardMap.get(id).distractors]));r.answers=[...r.answers.slice(0,boundary),...pending.map(()=>undefined)];r.scheduleVersion=SCHEDULE_VERSION;r.bankSize=data.cards.length;
  if(r.ids[r.index]!==current){r.revealed=false;r.lookupUsed=false;}return;
 }

 if(['daily','free'].includes(r.mode)&&(r.bankSize!==data.cards.length||r.scheduleVersion!==SCHEDULE_VERSION||r.date!==dayKey())){
  // Extend the unattempted part when the bank grows; immutable attempts and the
  // current card keep their positions, session IDs and original choice order.
  const boundary=r.index+(r.answers[r.index]?1:0),prefix=r.ids.slice(0,boundary);
  const priorWords=new Set(prefix.map(id=>senseKey(cardMap.get(id))));
  let pending=makeRound(data.cards,{mode:r.mode,topic:r.topic,words:data.words,events:allEvents(),masteredOps:state.masteredOps}).filter(id=>!priorWords.has(senseKey(cardMap.get(id))));
  const current=r.ids[r.index];if(!r.answers[r.index]&&pending.includes(current))pending=[current,...pending.filter(id=>id!==current)];
  const oldOrders=new Map(r.ids.map((id,i)=>[id,r.orders[i]]));
  r.ids=[...prefix,...pending];r.orders=r.ids.map(id=>oldOrders.get(id)||shuffle([cardMap.get(id).answer,...cardMap.get(id).distractors]));r.answers=[...r.answers.slice(0,boundary),...pending.map(()=>undefined)];r.bankSize=data.cards.length;r.scheduleVersion=SCHEDULE_VERSION;r.date=dayKey();
 }
 const available=r.mode==='daily'?new Set(reviewQueue(data.cards,{words:data.words,events:allEvents(),masteredOps:state.masteredOps,topic:r.topic}).map(x=>x.card.id)):null;
 const currentId=r.ids[r.index],kept=[];r.ids.forEach((id,i)=>{if(i<r.index||r.answers[i]||(!learned(cardMap.get(id).wordId)&&(!available||available.has(id))))kept.push(i);});
 const countBefore=kept.filter(i=>i<r.index).length;
 r.ids=kept.map(i=>r.ids[i]);r.orders=kept.map(i=>r.orders[i]);r.answers=kept.map(i=>r.answers[i]);r.index=countBefore;
 if(r.ids[r.index]!==currentId){r.lookupUsed=false;r.revealed=false;}
}

function saveFavorite(id){const saved=!favorite(id);state.favoriteOps=mergeFavoriteOps(state.favoriteOps,[{wordId:id,saved,changedAt:new Date().toISOString(),operationId:uid()}]);state.favorites=state.favoriteOps.filter(o=>o.saved).map(o=>o.wordId);persist();renderStats();if(view==='library')renderLibrary();if(view==='review')renderCard();if($('#word-dialog').open)reading?.refreshHelp();}
const starButton=id=>`<button class="icon-btn ${favorite(id)?'saved':''}" data-star="${id}" aria-label="${favorite(id)?'取消收藏':'收藏词条'}" aria-pressed="${favorite(id)}">${favorite(id)?'★':'☆'}</button>`;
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
 const queue=existingQueue||reviewQueue(data.cards,{words:data.words,events:allEvents(),masteredOps:state.masteredOps,includeAssigned:true});
 const candidates=new Map((article.reviewUnits||[]).map(u=>[u.senseId,u]));
 if(article.completedDate===dayKey()||allEvents().some(e=>isReading(e)&&e.articleId===article.id&&dayKey(new Date(e.at))===dayKey()))return [];
 return queue.filter(r=>candidates.has(senseKey(r.card))).sort((a,b)=>Number(!(isForgotten(a.last||{})||a.last?.correct===false||a.last?.lookupUsed))-Number(!(isForgotten(b.last||{})||b.last?.correct===false||b.last?.lookupUsed))||a.interval-b.interval||(a.due||'9999').localeCompare(b.due||'9999')).slice(0,8).map(r=>candidates.get(senseKey(r.card)));
}
function planReading(article,units,action='assign'){
 if(!syncReady||loadError){announce('先等待进度同步；原记录会保留。',true);return;}
 if(action==='assign'){
  const active=new Set(dailyReviewPlan(data.cards,{words:data.words,events:allEvents(),masteredOps:state.masteredOps}).items.map(r=>senseKey(r.card)));
  units=units.filter(u=>active.has(u.senseId));if(!units.length){announce('这些词已完成或仍在排队，请从今日队列选择。');return;}
 }
 const at=new Date().toISOString(),sessionId='plan:'+uid();
 for(const u of units)state.events.push({id:uid(),sessionId,wordId:u.wordId,senseId:u.senseId,articleId:article.id,at,type:'reading-plan',context:u.context,meaning:u.meaning,action});
 persist();reconcileRound();renderStats();if(view==='review')renderCard();if(view==='reading')reading.render();
 announce(action==='assign'?`已安排 ${units.length} 个义项进阅读，读完后才算完成。`:'已转回选择题，复习日期保持不变。');
}
function completeReading(article,startedAt){
 if(!syncReady||loadError){announce('请等待进度同步后再保存阅读。',true);return;}
 const events=allEvents(),assigned=[...readingAssignments(events).values()].filter(p=>p.articleId===article.id),start=[startedAt,...assigned.map(p=>p.at)].sort()[0];
 const at=new Date().toISOString(),sessionId='reading:'+uid(),reports=events.filter(e=>isForgotten(e)&&(e.at>=start||dayKey(new Date(e.at))===dayKey()&&e.context&&(article.title===e.context||article.paragraphs.some(p=>p.includes(e.context)))));
 for(const u of article.reviewUnits||[]){
  const forgotten=reports.some(e=>e.wordId===u.wordId&&(!e.senseId||e.senseId===u.senseId));
  state.events.push({id:uid(),sessionId,wordId:u.wordId,senseId:u.senseId,articleId:article.id,at,type:'reading-review',context:u.context,meaning:u.meaning,outcome:forgotten?'forgot':'understood'});
 }
 persist();reconcileRound();renderStats();reading.render();announce('阅读已记录；明确忘记的词明天复习，其他已核对义项抵扣今天的任务。');
}
function renderReadingSuggestions(){
 let host=$('#reading-suggestions');if(!host){host=document.createElement('div');host.id='reading-suggestions';$('#quiz-card').before(host);}
 if(!syncReady){host.innerHTML='';return;}
 const candidateQueue=reviewQueue(data.cards,{words:data.words,events:allEvents(),masteredOps:state.masteredOps,includeAssigned:true});
 const active=new Set(candidateQueue.map(r=>senseKey(r.card))),assigned=readingAssignments(allEvents()),byArticle=new Map();for(const p of assigned.values()){if(!active.has(p.senseId))continue;if(!byArticle.has(p.articleId))byArticle.set(p.articleId,[]);byArticle.get(p.articleId).push(p);}
 const assignedHTML=[...byArticle].map(([id,units])=>{const a=data.articles.find(a=>a.id===id);return `<div class="review-reading-plan"><strong>待阅读 · ${esc(a.title)}</strong><p>今日队列中的 ${units.length} 个义项；读完才算完成。</p><div class="button-row"><button class="secondary" data-review-article="${id}">继续阅读</button><button class="text-btn" data-release-reading="${id}">改做选择题</button></div></div>`;}).join('');
 const suggestions=data.articles.map(a=>({a,units:readingTargets(a,candidateQueue)})).filter(r=>r.units.length&&!byArticle.has(r.a.id)).sort((a,b)=>b.units.length-a.units.length).slice(0,3);
 host.innerHTML=assignedHTML+`<details class="reader-extra"><summary>用阅读完成一部分复习</summary><p class="fine">只从今日100个以内的队列挑选，优先主题适合的薄弱词；其余继续选择题。安排不计学习。</p>${suggestions.map(({a,units})=>`<p><button class="text-btn" data-assign-reading="${a.id}">${esc(a.title)} · ${units.length} 个今日义项 →</button></p>`).join('')||'<p class="fine">今日队列暂没有适合现有文章的义项；可以在 GPT 请求新的主题阅读。</p>'}</details>`;
}
function renderStats(){
  const today=firstToday(state.events),events=allEvents(),plan=dailyReviewPlan(data.cards,{words:data.words,events,masteredOps:state.masteredOps}),completed=plan.completedCount,active=new Set(plan.items.map(r=>senseKey(r.card))),assignments=new Map([...readingAssignments(events)].filter(([id])=>active.has(id))),correct=today.filter(e=>e.correct).length,days=new Set(state.events.filter(isQuiz).map(e=>dayKey(new Date(e.at))));
  const left=plan.items.length-assignments.size,total=completed+plan.items.length;
  $('#today-count').textContent=completed;$('#today-total').textContent=`已复习 · ${left} 个待选择 · ${assignments.size} 个待阅读`;$('#today-meter').style.width=(total?completed/total*100:0)+'%';
  $('#today-correct').textContent=today.length?`${correct} / ${today.length}`:'—';$('#days-count').textContent=days.size;
  const wrong=mistakeIds(state.events),forgotten=forgottenWordIds(state.events);
  $('#mistake-badge').textContent=new Set(data.cards.filter(c=>(wrong.has(c.id)||forgotten.has(c.wordId))&&!learned(c.wordId)).map(c=>c.wordId)).size;
  $('#today-message').textContent=assignments.size?`今日还剩 ${assignments.size} 个待阅读、${left} 个待选择，共用100个上限。`:left?`今日还剩 ${left} 个，共用100个上限。其余已排队，今天不用做。`:completed?'今天的复习已完成，可以安心休息；想继续时再随心练。':'今天暂没有待完成的任务，可以读一篇短文。';
  $('#waiting-note').textContent=(plan.adaptive.enabled?`积压时适当放宽间隔，最长120天；今日只安排已到期项，不提前凑数。${plan.adaptive.postponedCount?`今天有 ${plan.adaptive.postponedCount} 项适当后移。`:''} `:'')+(plan.overflow.length?`另有 ${plan.overflow.length} 个义项在候补池，后续日期再安排；今天不需要完成。随心练先处理今日队列，再自选复习排队到期项。`:'当前没有排队项。随心练会先处理今日队列里尚未完成的义项。');
  const studied=studiedWordIds(data.words,events);
  $('#word-count').textContent=studied.size;$('#card-count').textContent=data.cards.filter(c=>studied.has(c.wordId)).length;
  const quizIds=new Set(data.cards.map(c=>c.wordId));
  const unquizzed=data.words.filter(w=>!quizIds.has(w.id)&&!learned(w.id)&&w.review?.suggestedDate&&w.review.suggestedDate<=dayKey()).length;
  $('#coverage-note').textContent=`当前 ${[...quizIds].filter(id=>studied.has(id)).length} / ${studied.size} 个已学习词可练习。另备有 ${data.words.filter(w=>!studied.has(w.id)).length} 个未学习词的资料，查词不加入复习。${unquizzed?`另有 ${unquizzed} 个到期词待补题。`:''}`;
}

function setView(next){
  if(!['review','reading','library','relax','journal'].includes(next))next='review';const changed=next!==view;if(changed){reading?.leave();stopAudio();}view=next;
  for(const name of ['review','reading','library','relax','journal'])$(`#${name}-view`).hidden=name!==next;
  document.querySelectorAll('[data-view]').forEach(b=>{b.classList.toggle('active',b.dataset.view===next);if(b.dataset.view===next)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});
  if(next==='reading')reading?.render();if(next==='library')renderLibrary();if(next==='journal')renderJournal();if(next==='review')renderCard();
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
  if(state.active&&!resumeReviewRound(state.active,dayKey())){startRound('daily');return;}
  reconcileRound();renderReadingSuggestions();const round=state.active;if(!round)return;
  document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('selected',b.dataset.mode===round.mode));
  $('#favorite-mode').style.color=round.mode==='favorites'?'var(--green)':'';
  $('#toggle-delayed').setAttribute('aria-pressed',state.delayed);$('#toggle-delayed').textContent=state.delayed?'已开启「先想再选」':'开启「先想再选」';
  $('#queue-intro').textContent=round.mode==='free'?'随心练 · 不设每日上限，想停就停；优先今日队列未完成项，再自选加练。':dailyReviewPlan(data.cards,{words:data.words,events:allEvents(),masteredOps:state.masteredOps}).cleanup.remainingAtDayStart?'本轮存货暂按简单词优先，清过一次后恢复原顺序；每日最多100个义项。':'今日阅读与选择题共用最多100个义项，按原复习顺序安排。';
  if(!round.ids.length){const daily=round.mode==='daily',free=round.mode==='free',text=daily?'这会儿，没有待复习的题。':free?'这里暂时没有可练习的词。':round.mode==='mistakes'?'这里没有需要重练的词。':'这里没有可练习的收藏词。';$('#quiz-card').innerHTML=`<div class="empty"><p class="eyebrow">ON PREND SON TEMPS</p><h2>${text}</h2><p>${daily?'可以继续任意复习，或去读一个故事。':free?'可以换个主题，或到词库选一个词。':'已学会的词已排除。你也可以从词条里手动选择一个用法练习。'}</p><div class="button-row">${daily?'<button class="primary" data-mode="free">继续任意复习 →</button>':''}<button class="${daily?'secondary':'primary'}" data-go="reading">去读一个故事 →</button><button class="secondary" data-action="all">查看全部主题</button></div></div>`;return;}
  if(round.index>=round.ids.length){const answers=round.answers.filter(Boolean),correct=answers.filter(e=>e.correct).length;$('#quiz-card').innerHTML=`<div class="round-end"><p class="eyebrow">BIEN JOUÉ !</p><h2>这次练了 ${answers.length} 个词。</h2><div class="round-score">${correct}<small> / ${answers.length}</small></div><p>${correct===answers.length?'这次很顺利。想再练一会儿，也可以继续。':'还不熟的词会按复习间隔继续安排；也可以现在主动再练。'}</p><div class="button-row"><button class="primary" data-mode="free">${round.mode==='free'?'再来一轮任意复习':'继续任意复习'} →</button><button class="secondary" data-go="reading">去阅读 →</button><button class="secondary" data-mode="daily">查看今日待复习</button>${correct<answers.length?'<button class="secondary" data-action="retry">重练这次错词</button>':''}</div><p class="fine">${memoryOnly?'请到足迹导出当前进度。':'作答已保存。'}</p></div>`;return;}

  const answer=round.answers[round.index],current=cardMap.get(round.ids[round.index]);
  const card=answer?(cardHistory.find(c=>c.id===current.id&&(c.revision||1)===(answer.revision||1))||current):current,word=wordMap.get(card.wordId);
  const reveal=!state.delayed||round.revealed||answer,wordOnly=card.kind==='word';
  const counter=roundCounter(round),schedule=reviewSchedule(current,word,allEvents()),stageLabel=reviewStageLabel(schedule);
  $('#quiz-card').innerHTML=`<div class="card-meta"><span class="badge">${wordOnly?'历史词义题 · 已作答':esc(card.group)+' · 例句'}</span><span class="counter"><span class="progress-dots" aria-hidden="true">${!['daily','free'].includes(round.mode)&&round.ids.length<=12?round.ids.map((_,i)=>`<i class="${i<round.index?'done':i===round.index?'now':''}"></i>`).join(''):''}</span>${esc(counter)}</span></div>
  <div class="word-area"><div class="word-line"><h2 class="word-title ${word.word.length>20?'long':''}" lang="fr">${esc(word.word)}</h2><div class="word-actions">${recordingForText(card.example)?audioButton(card.example,wordOnly?'朗读词语':'朗读例句'):''}${starButton(word.id)}${masteryButton(word.id)}</div></div><p class="word-pos">${esc(word.pos)} <span aria-hidden="true">·</span> ${round.mode==='daily'?esc(dailyReviewPlan(data.cards,{words:data.words,events:allEvents(),masteredOps:state.masteredOps}).items.find(r=>senseKey(r.card)===senseKey(card))?.reason||reviewSchedule(card,word,allEvents()).reason):'自主选择练习'}</p>${stageLabel?`<p class="review-milestone" role="status">${esc(stageLabel)}</p>`:''}${wordOnly?'':`<p class="example" lang="fr">${highlight(card)}</p><button class="text-btn quiz-sentence-help" data-explain-text="${esc(card.example)}">看整句 · 会显示译文 ↗</button>`}<p class="question">${wordOnly?(reveal?'这个词或表达，是什么意思？':'先在心里想一想，这个词或表达是什么意思？'):(reveal?'这个词在这句话里，是什么意思？':'先在心里想一想，这个词在句中是什么意思？')}</p></div>
  ${reveal?`<div class="options">${round.orders[round.index].map((choice,i)=>`<button class="option ${answer?(choice===card.answer?'correct':choice===answer.choice?'wrong':'dim'):''}" data-choice="${i}" ${answer?'disabled':''}><span class="option-letter">${answer&&choice===card.answer?'✓':answer&&choice===answer.choice?'×':String.fromCharCode(65+i)}</span><span>${esc(choice)}</span></button>`).join('')}</div>`:'<div class="reveal-wrap"><button class="secondary" data-action="reveal">想好了，看看选项</button></div>'}
  ${answer?`<div class="feedback ${answer.correct?'':'incorrect'}" role="status"><div class="feedback-head">${answer.correct?'✓ 选对了。':answer.choice==='__unknown__'?'先记住这个意思，再遇见它。':'差一点，'+(wordOnly?'这个词或表达的意思是：':'这句话里是：')+esc(card.answer)}</div>${wordOnly?'':`<p>${esc(card.translation)}</p>`}<p>${wordOnly?'词义':'本句词义'}：${esc(card.answer)}${card.target!==word.word?' · 句中形式：<span lang="fr">'+esc(card.target)+'</span>':''}</p><button class="primary" data-action="next"><span>${round.index+1===round.ids.length?'看看本轮结果':'下一个词'}</span><span>→</span></button></div>`:'<div style="padding:0 32px 18px;text-align:center"><button class="text-btn" data-action="unknown">还想不起来，看看意思</button></div>'}`;
}
function answerQuestion(choice){
  const round=state.active;if(!round||round.index>=round.ids.length||round.answers[round.index])return;
  const card=cardMap.get(round.ids[round.index]);if(![card.answer,...card.distractors,'__unknown__'].includes(choice))return;
  const event={id:round.sessionId+':'+round.index,sessionId:round.sessionId,cardId:card.id,revision:card.revision||1,wordId:card.wordId,answer:card.answer,example:card.example,at:new Date().toISOString(),choice,correct:choice===card.answer,lookupUsed:!!round.lookupUsed,type:choiceType(card),senseId:senseKey(card)};
  if(!state.events.some(e=>e.id===event.id))state.events.push(event);round.answers[round.index]=event;persist();renderCard();renderStats();
  $('#quiz-card [data-action="next"]')?.focus({preventScroll:true});
}
function renderLibrary(){
  const filter=$('#mastery-filter').value;const query=normalize($('#search').value.trim()),fav=$('#only-favorites').checked,only=$('#only-quizzes').checked,quizWords=new Set(data.cards.map(c=>c.wordId));
  const studied=studiedWordIds(data.words,allEvents());
  const result=data.words.filter(w=>(studied.has(w.id)||!!query)&&(filter==='all'||(filter==='learned'?learned(w.id):!learned(w.id)))&&(!fav||favorite(w.id))&&(!only||quizWords.has(w.id))&&(!query||normalize(w.word+' '+w.meaning+' '+w.id+' '+(reading?.searchText(w)||'')).includes(query)));
  const extras=query&&!fav&&!only&&filter==='all'?(reading?.searchExtras(query)||[]):[];
  $('#search-count').textContent=`找到 ${result.length+extras.length} 个词条${fav?' · 我的收藏':''}`;$('#snapshot-date').textContent=data.snapshotDate;
  $('#word-list').innerHTML=result.length?result.slice(0,visibleWords).map(w=>`<article class="word-item"><button class="word-open" data-word="${w.id}" aria-label="查看 ${esc(w.word)}"><strong lang="fr">${esc(w.word)}</strong><small>${esc(w.pos)}${!studied.has(w.id)?' · 未学习 · 资料已备好':quizWords.has(w.id)?' · 可练习':''}</small><p>${esc(w.meaning.length>70?w.meaning.slice(0,70)+'…':w.meaning)}</p></button><div class="library-word-actions">${studied.has(w.id)?starButton(w.id)+masteryButton(w.id):''}</div></article>`).join(''):extras.length?'':'<div class="empty"><h2>还没有找到这个词</h2><p>试试中文意思、法语原形，或取消筛选。</p></div>';
  if(extras.length)$('#word-list').insertAdjacentHTML('beforeend',extras.map(k=>`<article class="word-item"><button class="word-open" data-lexicon="${esc(k.lemma)}"><strong lang="fr">${esc(k.lemma)}</strong><small>${esc(k.pos)} · 拓展词典</small><p>${esc(k.summary)}</p></button></article>`).join(''));
  $('#load-more').hidden=result.length<=visibleWords;
}
function openWord(id){reading?.openWord(id);}
function renderJournal(){
  reading?.journal();
  $('#learning-snapshot').textContent=`词库更新于 ${data.snapshotDate} · ${studiedWordIds(data.words,allEvents()).size} 个已学习词条 · ${(data.learningEvents||[]).length} 项学习记录`;
  const quizEvents=state.events.filter(isQuiz),words=new Set(quizEvents.map(e=>e.wordId)),days=new Set(state.events.filter(isQuiz).map(e=>dayKey(new Date(e.at))));
  const wrong=mistakeIds(state.events),forgotten=forgottenWordIds(state.events);
  const pendingMistakes=new Set(data.cards.filter(c=>(wrong.has(c.id)||forgotten.has(c.wordId))&&!learned(c.wordId)).map(c=>c.wordId));
  $('#journal-stats').innerHTML=[[words.size,'练过的不同词'],[quizEvents.length,'实际作答次数'],[pendingMistakes.size,'等待重练的词'],[days.size,'有练习的日子']].map(([num,label])=>`<div class="stat-tile"><strong>${num}</strong><span>${label}</span></div>`).join('');
  const noon=new Date(dayKey()+'T12:00:00+08:00');let activity='';for(let i=13;i>=0;i--){const date=new Date(noon.getTime()-i*86400000),key=dayKey(date),count=firstToday(state.events,key).length;activity+=`<div class="activity-day ${i===0?'today':''}" title="${key}：${count} 个词"><i class="${count>=10?'l3':count>=5?'l2':count?'l1':''}">${count||'·'}</i><span>${key.slice(5).replace('-','/')}</span></div>`;}$('#activity').innerHTML=activity;
  $('#recent-list').innerHTML=state.events.length?[...state.events].sort((a,b)=>b.at.localeCompare(a.at)).slice(0,20).map(e=>`<div class="recent-row"><div><strong lang="fr">${esc(wordMap.get(e.wordId)?.word||e.wordId)}</strong><small>${isPlan(e)?'阅读安排':isReading(e)?'阅读理解':isForgotten(e)?'本人报告':e.type==='word-meaning-choice'?'词义选择':'例句选择'} · ${esc(e.meaning||e.answer||cardMap.get(e.cardId)?.answer||'')} · ${new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(e.at))}</small></div><span class="result-tag ${e.correct||isReading(e)&&e.outcome==='understood'?'':'bad'}">${isPlan(e)?(e.action==='assign'?'安排阅读 · 未完成':'已转回选择题'):isReading(e)?(e.outcome==='understood'?'本次读懂':e.outcome==='assisted'?'需要帮助':'这次没记住'):isForgotten(e)?'这次没记住':`${e.lookupUsed?'查词后 · ':''}${e.correct?'词义选对':e.choice==='__unknown__'?'还想不起来':'误选：'+esc(e.choice)}`}</span></div>`).join(''):'<p class="muted">还没有作答记录。从第一个词开始吧。</p>';
}
function exportProgress(){const content={version:1,app:'词间',exportedAt:new Date().toISOString(),snapshotDate:data.snapshotDate,taskType:'meaning-choice',events:state.events,favorites:state.favorites,favoriteOps:state.favoriteOps,masteredOps:state.masteredOps};const url=URL.createObjectURL(new Blob([JSON.stringify(content,null,2)],{type:'application/json'}));const anchor=document.createElement('a');anchor.href=url;anchor.download=`词间-学习备份-${dayKey()}.json`;document.body.append(anchor);anchor.click();anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);announce('已生成备份，请保存下载的文件。');}
function restoreActive(value){
  // Retire the accidental separate mode; actual answers and session IDs stay intact.
  if(value?.mode==='easy')value={...value,mode:'daily'};
  if(!resumeReviewRound(value,dayKey()))return null;
  if(!value||!Array.isArray(value.ids)||!value.ids.length||value.ids.length>data.cards.length||new Set(value.ids).size!==value.ids.length||value.ids.some(id=>!cardMap.has(id))||!Number.isInteger(value.index)||value.index<0||value.index>value.ids.length||typeof value.sessionId!=='string'||!Array.isArray(value.orders)||value.orders.length!==value.ids.length||!['daily','mistakes','favorites','single','retry','free'].includes(value.mode)||![2,3,4,5,6,7,8].includes(value.scheduleVersion)||(value.mode==='daily'&&value.date!==dayKey()))return null;
  const answers=value.ids.map((id,i)=>state.events.find(e=>e.id===value.sessionId+':'+i&&e.cardId===id));
  if(answers.slice(0,value.index).some(e=>!e))return null;
  const orders=migrateQuestionOrders(value.ids,value.orders,answers,data.cards,cardHistory);if(!orders)return null;
  return {...value,orders,answers,revealed:!!value.revealed};
}
async function init(){
  const initialView=location.hash.slice(1);
  try{const response=await fetch('data.json',{cache:'no-store'});if(!response.ok)throw Error();data=await response.json();const archive=await fetch('card-history.json',{cache:'no-store'});if(!archive.ok)throw Error();cardHistory=await archive.json();if(!data.words?.length||!data.cards?.length)throw Error();}catch{$('#load-state').innerHTML='词库暂时没有加载成功。请检查网络后刷新页面。<br><button class="secondary" onclick="location.reload()">重新加载</button>';return;}
  wordMap=new Map(data.words.map(w=>[w.id,w]));cardMap=new Map(data.cards.map(c=>[c.id,c]));
  try{const stored=localStorage.getItem(storageKey);if(stored){const parsed=JSON.parse(stored);const checked=validateBackup(parsed,data.cards,data.words,cardHistory);state={...emptyState(),...checked,delayed:!!parsed.delayed};state.favoriteOps=parsed.favoriteOps?validateFavoriteOps(parsed.favoriteOps,data.words):state.favorites.map(wordId=>({wordId,saved:true,changedAt:'2000-01-01T00:00:00.000Z',operationId:'legacy:'+wordId}));state.active=restoreActive(parsed.active);}}catch{loadError=true;memoryOnly=true;$('#storage-warning').hidden=false;$('#storage-warning').textContent='现有记录暂时无法读取，原始数据已保留。这次可以继续练习，离开前请导出新记录。';}
  state.favoriteOps??=[];
  $('#load-state').hidden=true;if(qaMode){const note=document.createElement('p');note.className='notice qa-notice';note.textContent='界面测试模式：测试作答与个人学习进度分开保存。';$('#main').prepend(note);}$('#date-label').textContent=new Intl.DateTimeFormat('fr-FR',{timeZone:'Asia/Shanghai',day:'numeric',month:'long',year:'numeric'}).format(new Date());
  if(state.active){$('#topic').value=['all','生活日常','表达辨析','出行通知','分类环保','新语境'].includes(state.active.topic)?state.active.topic:'all';}else startRound();
  await loadRecordings();
  reading=createReading({data,setView,getState:()=>state,starButton,masteryButton,audioButton,announce,onForgotten:reportForgotten,onComplete:completeReading,onPlan:planReading,allEvents,canRecord:()=>syncReady&&!loadError,onLookup:()=>{if(view==='review'&&state.active&&!state.active.answers[state.active.index]){state.active.lookupUsed=true;persist();}}});await reading.ready;
  showSyncStatus($('#sync-status'),qaMode?'本机预览':'正在连接云端');initRelax({qa:qaMode,announce});renderStats();setView(initialView||'review');installInlineLookup(reading);
  sync=connectSync({key:storageKey,data,history:cardHistory,enabled:!qaMode&&!loadError,getState:()=>state,apply:merged=>{state=merged;persist(true);renderStats();reading?.refreshMarks();if(view==='journal')renderJournal();if(view==='library')renderLibrary();if(view==='review')renderCard();if(view==='reading')reading.render();},onReady:()=>{syncReady=true;if(view==='reading')reading.render();if(state.active?.mode==='daily'&&!state.active?.answers.some(Boolean)){const previousView=view;startRound('daily');if(previousView!=='review')setView(previousView);}else{reconcileRound();renderCard();}}});
  document.addEventListener('click',event=>{
    const b=event.target.closest('button,a');if(!b)return;
    if(b.dataset.assignReading){const a=data.articles.find(a=>a.id===b.dataset.assignReading);planReading(a,readingTargets(a));setView('reading');reading.openArticle(a.id,0,null);}
    else if(b.dataset.reviewArticle){setView('reading');reading.openArticle(b.dataset.reviewArticle,0,null);}
    else if(b.dataset.releaseReading){const a=data.articles.find(a=>a.id===b.dataset.releaseReading);planReading(a,[...readingAssignments(allEvents()).values()].filter(p=>p.articleId===a.id),'release');}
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
    else if(b.dataset.action==='reveal'){state.active.revealed=true;persist();renderCard();}
    else if(b.dataset.action==='next'){state.active.index++;state.active.revealed=false;state.active.lookupUsed=false;persist();renderCard();$('#quiz-card').scrollIntoView({block:'nearest',behavior:'smooth'});}
    else if(b.dataset.action==='all'){$('#topic').value='all';startRound(state.active?.mode==='free'?'free':'daily');}
    else if(b.dataset.action==='retry')startRound('retry',state.active.answers.filter(e=>e&&!e.correct).map(e=>e.cardId));
  });
  $('#favorite-mode').onclick=()=>startRound('favorites');$('#new-round').onclick=()=>{persist();setView('reading');announce('这次进度已保留，回来可以接着练。');};
  $('#topic').onchange=()=>startRound(['daily','mistakes','favorites','free'].includes(state.active?.mode)?state.active.mode:'daily');
  $('#toggle-delayed').onclick=()=>{state.delayed=!state.delayed;state.active.revealed=false;persist();renderCard();};
  for(const selector of ['#search','#only-favorites','#only-quizzes','#mastery-filter'])$(selector).addEventListener(selector==='#search'?'input':'change',()=>{visibleWords=40;renderLibrary();});
  $('#load-more').onclick=()=>{visibleWords+=40;renderLibrary();};$('#close-dialog').onclick=()=>$('#word-dialog').close();
  $('#word-dialog').addEventListener('click',e=>{if(e.target===$('#word-dialog')){const r=$('#word-dialog').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('#word-dialog').close();}});
  $('#export').onclick=exportProgress;$('#import').onclick=()=>$('#import-file').click();
  $('#refresh-learning').onclick=()=>{persist();if(memoryOnly||loadError){announce('当前进度暂未保存，请先导出备份，再刷新页面。',true);return;}location.reload();};
  $('#import-file').onchange=async event=>{const file=event.target.files[0];if(!file)return;try{if(file.size>8*1024*1024)throw Error('备份文件过大，请选择 8 MB 以内的词间备份。');const backup=JSON.parse(await file.text());const incoming=validateBackup(backup,data.cards,data.words,cardHistory);const importedOps=backup.favoriteOps?validateFavoriteOps(backup.favoriteOps,data.words):incoming.favorites.map(wordId=>({wordId,saved:true,changedAt:'2000-01-01T00:00:00.000Z',operationId:'legacy:'+wordId}));const before=state.events.length;const merged=mergeBackup(state,incoming);state=merged;state.favoriteOps=mergeFavoriteOps(state.favoriteOps,importedOps);state.favorites=state.favoriteOps.filter(o=>o.saved).map(o=>o.wordId);state.active=null;persist();startRound('daily');setView('journal');renderStats();announce(`导入完成，新增 ${state.events.length-before} 次作答。`);}catch(error){announce(error instanceof SyntaxError?'文件不是有效的 JSON 备份，原记录未改动。':error.message,true);}finally{event.target.value='';}};
  window.addEventListener('hashchange',()=>setView(location.hash.slice(1)));
  window.addEventListener('storage',event=>{if(event.key!==storageKey||!event.newValue)return;try{const incoming=validateBackup(JSON.parse(event.newValue),data.cards,data.words,cardHistory);state=mergeBackup(state,{events:incoming.events,favorites:[],masteredOps:incoming.masteredOps});const other=JSON.parse(event.newValue);state.favoriteOps=mergeFavoriteOps(state.favoriteOps,validateFavoriteOps(other.favoriteOps||[],data.words));state.favorites=state.favoriteOps.filter(o=>o.saved).map(o=>o.wordId);sync?.schedule();renderStats();if(view==='journal')renderJournal();if(view==='library')renderLibrary();if(view==='review')renderCard();}catch{announce('另一个页面的记录暂时无法合并，请先导出当前进度。',true);}});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&dayKey()!==lastDay){lastDay=dayKey();if(['daily','free'].includes(state.active?.mode))startRound('daily');renderStats();if(view==='journal')renderJournal();}});
  document.addEventListener('keydown',event=>{if(view!=='review'||document.querySelector('dialog[open]')||event.repeat||event.altKey||event.ctrlKey||event.metaKey||/INPUT|TEXTAREA|SELECT/.test(event.target.tagName))return;const n=Number(event.key)-1;if(n>=0&&n<4&&(!state.delayed||state.active.revealed))$('#quiz-card [data-choice="'+n+'"]')?.click();});
}
init();
