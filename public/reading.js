import {createTopicHub as createTopics} from './topic-hub.js?v=20261208-sg1';
import {createReaderPlayer,paragraphStart,recordingFor} from './audio.js?v=20261129-drama2';
import {translateIcon} from './ui.js?v=20261127-p1';
import {escapeHtml as esc,isReading,isPlan,isEnrollment,isForgotten,isReviewAction,isReviewArticle,readingAssignments,senseKey,dayKey,reviewSchedule,studyKey,isShortReading,completedSenses} from './core.js?v=20261127-p1';
import {bare,normalizeForm,cleanComponentLemma,makeContextEngine,makeWordIndex,tokens,sentences,targetStart} from './context.js?v=20261208-sg1';
import {feedbackCard,reviewSensesByWord} from './sense-feedback.js?v=20261127-p1';
import {createWordHelp} from './word-help.js?v=20261208-sg1';
import {createWordPages} from './word-pages.js?v=20261208-sg1';
import {emptyWordHelpData,emptyKnowledgeBundle,expandLookupIndex,wordHelpFields,wordHelpShard} from './word-help-data.js?v=20261208-sg1';
import {renderExercisePanel,formatExercisesForCopy,saveExerciseDraft,parseOrderExercise} from './reading-exercises.js?v=20261127-p1';

export function buildWeakIndex(events,masteredOps=[]){
 const mastered=new Set();
 for(const op of masteredOps)if(op.saved)mastered.add(op.wordId);
 const legacyForgot=new Map(),senseForgot=new Map(),readingByCtx=new Map(),quizByExample=new Map();
 for(let i=0;i<events.length;i++){
  const e=events[i];
  if(isPlan(e)||isEnrollment(e)||isReviewAction(e))continue;
  const entry={seq:i,event:e};
  if(e.type==='self-reported-forgot'){
   if(!e.senseId)legacyForgot.set(e.wordId,entry);
   else senseForgot.set(e.wordId+'\0'+e.senseId,entry);
  }else if(isReading(e)){
   if(e.context)readingByCtx.set(e.wordId+'\0'+e.context,entry);
  }else{
   if(e.example)quizByExample.set(e.wordId+'\0'+e.example,entry);
  }
 }
 return {mastered,legacyForgot,senseForgot,readingByCtx,quizByExample};
}

export function latestWeakEvent(idx,wordId,senseId,context){
 let best=idx.legacyForgot.get(wordId);
 if(senseId){
  const sf=idx.senseForgot.get(wordId+'\0'+senseId);
  if(sf&&(!best||sf.seq>best.seq))best=sf;
 }
 if(context){
  const rd=idx.readingByCtx.get(wordId+'\0'+context);
  if(rd&&(!best||rd.seq>best.seq))best=rd;
  const qz=idx.quizByExample.get(wordId+'\0'+context);
  if(qz&&(!best||qz.seq>best.seq))best=qz;
 }
 return best?.event||null;
}

export function computeArticleFocusUnits(article,{events,cards,byId,dueSenses,startedAt}){
 const today=dayKey();
 const assigned=[...readingAssignments(events,today).values()].filter(p=>p.articleId===article.id);
 const assignedSet=new Set(assigned.map(p=>p.senseId));
 const doneToday=completedSenses(events,today,cards);
 const start=[startedAt,...assigned.map(p=>p.at)].filter(Boolean).sort()[0]||new Date().toISOString();
 const reports=events.filter(e=>isForgotten(e)&&e.context&&(e.at>=start||dayKey(new Date(e.at))===today)&&(article.title===e.context||article.paragraphs.some(p=>p.includes(e.context))));
 const reportedSenses=new Set();
 for(const rep of reports){
  if(rep.senseId)reportedSenses.add(rep.senseId);
  else {
   for(const u of article.reviewUnits||[])if(u.wordId===rep.wordId)reportedSenses.add(u.senseId);
  }
 }
 const cardBySense=new Map(cards.map(c=>[senseKey(c),c]));
 const reviewable=isReviewArticle(article);
 const focusMap=new Map();
 for(const u of assigned){
  const card=cardBySense.get(u.senseId);
  const sched=card?reviewSchedule(card,byId.get(u.wordId),events):null;
  focusMap.set(u.senseId,{...u,source:'assigned',reportedForgot:reportedSenses.has(u.senseId),finalRound:!!sched?.finalRound&&sched.lastStageChangeDay!==today});
 }
 if(reviewable){
  for(const u of article.reviewUnits||[]){
   if(focusMap.has(u.senseId)||doneToday.has(u.senseId))continue;
   const isDue=dueSenses.has(u.senseId);
   const isRep=reportedSenses.has(u.senseId);
   if(!isDue&&!isRep)continue;
   const card=cardBySense.get(u.senseId);
   const sched=card?reviewSchedule(card,byId.get(u.wordId),events):null;
   focusMap.set(u.senseId,{...u,source:isDue?'incidental':'reported',reportedForgot:isRep,finalRound:!!sched?.finalRound&&sched.lastStageChangeDay!==today});
  }
 }
 return {assigned,focusUnits:[...focusMap.values()],reportedSenses};
}

export function createReading({data,assetVersion='',setView,getState,announce,onLookup,starButton,masteryButton,audioButton,onForgotten,onEnroll,onComplete,onPlan,allEvents=()=>getState().events,getDueSenses=()=>new Set(),currentQuizCard=()=>null,historyFor=()=>[],canRecord=()=>true}){
 let selected=null,selectedBook=null,section=new URLSearchParams(location.search).has('shelf')?'books':(new URLSearchParams(location.search).has('body')||new URLSearchParams(location.search).has('topic'))?'topics':'shorts',marks=true,sourceWord=null,sourceParagraph=null,rendered=null,startedAt=new Date().toISOString();
 const byId=new Map(data.words.map(w=>[w.id,w])),player=createReaderPlayer(announce),expanded=new Set();
 const reviewSenses=reviewSensesByWord(data.cards);
 const bundle={...emptyWordHelpData(),articles:Object.create(null),contexts:Object.create(null),notes:Object.create(null),sentenceWords:Object.create(null),components:Object.create(null),knowledge:emptyKnowledgeBundle()};
 const shards=new Map(),relatedEntries=new Set(),shardRelatedEntries=new Set(),lexiconWithUses=new Set(),words=data.words.filter(w=>!w.studyCatalog);
 const loadedArticles=new Set(),articleRequests=new Map(),loadedTopics=new Set(),topicRequests=new Map();
 const exerciseStateByArticle=new Map();
 const completionStateByArticle=new Map();
 const sceneDoneByArticle=new Map();
 const index=makeWordIndex(words);
 let contextEngine,helpRequest,contextRequest,knowledgeRequest,glossaryRequest,knowledgeLoaded=false,glossaryLoaded=false,fullHelp=false,fullContexts=false;
 let weakCache={key:null,index:null};
 function ensureContextEngine(){
  return contextEngine??=makeContextEngine({words,cards:data.cards.filter(c=>!byId.get(c.wordId)?.studyCatalog)},bundle.glossary,bundle.lexicon,bundle.curated,index);
 }
 const engine={...index,resolve(sentence,token,start,settings){
  const r=ensureContextEngine().resolve(sentence,token,start,settings);
  if(!r.known&&bundle.knowledge){
   const norm=normalizeForm(token||'');
   const elided=norm.match(/^(?:l|d|j|t|m|s|n|c|qu|jusqu)['’](.+)$/);
   const surface=elided?elided[1]:norm;
   const clitic=surface.replace(/-(?:le|la|les|moi|toi|lui|nous|vous|leur|en|y|il|elle|on|t-il|t-elle|t-on|ci|là)$/,'');
   const mapped=bundle.knowledge.surfaceMap?.[norm]||bundle.knowledge.surfaceMap?.[surface]||(clitic!==surface?bundle.knowledge.surfaceMap?.[clitic]:null);
   if(mapped){
    const w=index.find(mapped.lemma);
    return {...r,lemma:mapped.lemma,pos:mapped.pos||w?.pos||r.pos,meaning:mapped.meaning,reason:mapped.reason||r.reason,wordId:w?.id||null,known:true,precise:true,referenceOnly:!w};
   }
   const refFor=k=>bundle.knowledge.references?.[k]||bundle.knowledge.refStubs?.[k];
   const ref=refFor(bare(surface))||refFor(bare(norm))||(clitic!==surface?refFor(bare(clitic)):null);
   if(ref){
    return {...r,lemma:ref.lemma,pos:ref.pos||r.pos,meaning:ref.meaning,known:true,precise:true,referenceOnly:true};
   }
   if(clitic!==surface){
    const base=ensureContextEngine().resolve(sentence,clitic,start,{...settings,components:true});
    if(base.known)return {...base,token,reason:base.reason||`句中形式 ${token} → ${base.lemma}`};
   }
  }
  return r;
 }};
 (globalThis.requestIdleCallback||(fn=>setTimeout(fn,60)))(()=>{ensureContextEngine();});
 const versioned=file=>assetVersion?`${file}${file.includes('?')?'&':'?'}v=${encodeURIComponent(assetVersion)}`:file;
 const wordPages=createWordPages({data,bundle,engine,text,hasRelatedEntry:key=>relatedEntries.has(key),audio:(fr,label='听这句')=>recordingFor(fr)?audioButton(fr,label):''});
 const topics=createTopics({translation,wordPages:()=>wordPages,prepareTopic,assetVersion});
 const help=createWordHelp({data,bundle,engine,text,getState,onLookup,starButton,masteryButton,audioButton,announce,prepareWord,prepareSentence,reviewSenses,historyFor,onForgotten:(id,details)=>{
  const article=data.articles.find(a=>a.id===selected);
  const articleId=details.context&&article&&(article.title===details.context||article.paragraphs.some(p=>p.includes(details.context)))?article.id:undefined;
  const res=onForgotten?.(id,{...details,articleId});
  if(article&&articleId){
   const st=getCompletionState(article.id);
   if(details.senseId)st.overrides.set(details.senseId,'forgot');
   renderProgress(article);
  }
  return res;
 },onEnroll,wordPages});
 function getExerciseState(articleId){
  if(!exerciseStateByArticle.has(articleId))exerciseStateByArticle.set(articleId,{});
  return exerciseStateByArticle.get(articleId);
 }
 function getCompletionState(articleId){
  if(!completionStateByArticle.has(articleId))completionStateByArticle.set(articleId,{expanded:false,overrides:new Map(),keepFinal:new Set()});
  return completionStateByArticle.get(articleId);
 }
 function getSceneDone(articleId){
  if(!sceneDoneByArticle.has(articleId))sceneDoneByArticle.set(articleId,new Set());
  return sceneDoneByArticle.get(articleId);
 }
 async function fetchJson(file,noStore=false){
  const url=noStore?file:versioned(file);
  const response=await fetch(url,noStore?{cache:'no-store'}:undefined);
  if(!response.ok)throw Error(file);
  return response.json();
 }
 async function loadBundle(file){
  const next=await fetchJson(file,true);
  if(!fullHelp){Object.assign(bundle,next);contextEngine=null;}
  else if(next.contexts)bundle.contexts=next.contexts;
  if(next.contexts)fullContexts=true;
  fullHelp=true;
  return true;
 }
 function loadShard(directory,id,apply){
  const file=`${directory}/${id}.json`;
  if(!shards.has(file)){
   shards.set(file,fetchJson(file).then(shard=>{
    apply(shard);
    shards.set(file,null);
   }).catch(error=>{shards.delete(file);throw error;}));
  }
  return shards.get(file);
 }
 function mergeWordHelp(shard){
  if(fullHelp)return;
  for(const field of wordHelpFields)if(shard[field])Object.assign(bundle[field],shard[field]);
  if(shard.knowledge){
   for(const section of ['entries','references','roots','contrasts']){
    if(shard.knowledge[section])Object.assign(bundle.knowledge[section],shard.knowledge[section]);
   }
  }
  for(const key of shard.relatedEntries||[]){relatedEntries.add(key);shardRelatedEntries.add(key);}
 }
 function prepareArticle(id){
  if(fullContexts||loadedArticles.has(id))return Promise.resolve(true);
  if(!articleRequests.has(id)){
   articleRequests.set(id,fetchJson(`article-help/${id}.json`).then(part=>{
    if(part.article)bundle.articles[id]=part.article;
    if(part.contexts)Object.assign(bundle.contexts,part.contexts);
    if(part.translations)Object.assign(bundle.translations,part.translations);
    if(part.notes)Object.assign(bundle.notes,part.notes);
    if(part.sentenceWords)Object.assign(bundle.sentenceWords,part.sentenceWords);
    if(part.components)Object.assign(bundle.components,part.components);
    for(const lemma of part.lexiconWithUses||[])lexiconWithUses.add(lemma);
    loadedArticles.add(id);
    articleRequests.delete(id);
    return true;
   }).catch(()=>{
    articleRequests.delete(id);
    announce('这篇文章暂时没加载出来，可以再点一次。',true);
    return false;
   }));
  }
  return articleRequests.get(id);
 }
 function prepareTopic(kind='body'){
  const key=kind==='kitchen'?'kitchen':'body';
  if(fullHelp||loadedTopics.has(key))return Promise.resolve(true);
  if(!topicRequests.has(key)){
   topicRequests.set(key,fetchJson(`article-help/topic-${key}.json`).then(part=>{
    mergeWordHelp(part);
    loadedTopics.add(key);
    topicRequests.delete(key);
    return true;
   }).catch(()=>{
    topicRequests.delete(key);
    announce('专题词条暂时没加载出来，可以再点一次。',true);
    return false;
   }));
  }
  return topicRequests.get(key);
 }
 function prepareKnowledge(){
  if(knowledgeLoaded)return Promise.resolve(bundle.knowledge);
  if(!knowledgeRequest){
   knowledgeRequest=fetchJson('lookup-index.json').then(compact=>{
    const {knowledge,knownKeys}=expandLookupIndex(compact);
    Object.assign(bundle.knowledge.surfaceMap,knowledge.surfaceMap);
    Object.assign(bundle.knowledge.refStubs,knowledge.refStubs);
    for(const key of knowledge.enrollable)bundle.knowledge.enrollable.add(key);
    for(const key of knownKeys)relatedEntries.add(key);
    knowledgeLoaded=true;
    return bundle.knowledge;
   }).catch(()=>fetchJson('word-knowledge.json').then(wk=>{
    for(const section of ['entries','references','roots','contrasts','surfaceMap']){
     if(wk[section])Object.assign(bundle.knowledge[section],wk[section]);
    }
    for(const key of Object.keys(wk.references||{}))relatedEntries.add(key);
    for(const key of Object.keys(wk.entries||{}))relatedEntries.add(key);
    knowledgeLoaded=true;
    return bundle.knowledge;
   })).catch(()=>{
    knowledgeRequest=null;
    return null;
   });
  }
  return knowledgeRequest;
 }
 function prepareGlossary(){
  if(glossaryLoaded)return Promise.resolve(true);
  if(!glossaryRequest){
   glossaryRequest=fetchJson('glossary.json').then(g=>{
    for(const [k,v] of Object.entries(g))if(!bundle.glossary[k])bundle.glossary[k]=v;
    glossaryLoaded=true;
    return true;
   }).catch(()=>{
    glossaryRequest=null;
    return false;
   });
  }
  return glossaryRequest;
 }
 prepareKnowledge();
 prepareGlossary();
 function prepareWord(lemma,word){
  const pending=[];
  if(!knowledgeLoaded)pending.push(prepareKnowledge());
  if(!fullHelp){
   const clean=cleanComponentLemma(lemma||'');
   const stem=(clean||bare(lemma||'')).replace(/\s+(?:à|de)$/,'');
   const ids=[...new Set([lemma,word?.word,clean,stem].filter(Boolean).map(wordHelpShard))];
   for(const id of ids){
    const req=loadShard('word-help',id,mergeWordHelp);
    if(req)pending.push(req);
   }
  }
  if(pending.length)return Promise.all(pending).catch(async error=>{if(!await prepareHelp())throw error;});
 }
 function prefetchQuizCard(card,word){
  if(!card)return;
  if(card.kind!=='word'&&card.example&&!Object.hasOwn(bundle.contexts,card.example)){
   prepareSentence(card.example).catch(()=>{});
  }
  if(word?.word){
   prepareWord(word.word,word)?.catch(()=>{});
  }
 }
 async function prepareSentence(fr){
  if(Object.hasOwn(bundle.contexts,fr))return true;
  if(!fullContexts)try{
   await loadShard('sentence-help',wordHelpShard(fr),shard=>{
    if(fullContexts)return;
    for(const [sentence,{records,zh,notes,words,components}] of Object.entries(shard)){
     bundle.contexts[sentence]=records;
     if(zh)bundle.translations[sentence]=zh;
     if(notes)bundle.notes[sentence]=notes;
     if(words)bundle.sentenceWords[sentence]=words;
     if(components)bundle.components[sentence]=components;
    }
   });
   if(Object.hasOwn(bundle.contexts,fr))return true;
  }catch{return prepareContexts();}
  return true;
 }
 function prepareHelp(){
  if(fullHelp)return Promise.resolve(true);
  if(contextRequest)return contextRequest.then(ready=>ready||prepareHelp());
  return helpRequest??=loadBundle('reader-help.json').catch(()=>{
   helpRequest=null;
   announce('词条暂时没加载出来，可以再点一次。',true);
   return false;
  });
 }
 function prepareContexts(){
  return contextRequest??=loadBundle('reader-data.json').catch(()=>{
   contextRequest=null;
   announce('阅读资料暂时没加载出来，可以再点一次。',true);
   return false;
  });
 }
 function translation(fr){return bundle.translations[fr]||'';}
 function optionTranslations(options){
  if(!options.length||!options.every(translation))return '';
  return `<details class="exercise-option-translations"><summary>查看选项译文</summary><ol type="A">${options.map(o=>`<li>${esc(translation(o))}</li>`).join('')}</ol></details>`;
 }
 function resolution(fr,t){return bundle.contexts[fr]?.find(r=>r.start===t.start&&r.token===t.text)||engine.resolve(fr,t.text,t.start);}
 function currentWeakIndex(){
  const events=allEvents(),masteredOps=getState().masteredOps||[];
  const lastEv=events.at(-1),lastOp=masteredOps.at(-1);
  const key=`${events.length}:${lastEv?.id||''}:${lastEv?.at||''}|${masteredOps.length}:${lastOp?.operationId||''}:${lastOp?.saved||''}`;
  if(weakCache.key!==key){
   weakCache={key,index:buildWeakIndex(events,masteredOps)};
  }
  return weakCache.index;
 }
 function hasLexiconUses(lemma){
  return !!(lemma&&(lexiconWithUses.has(lemma)||lexiconWithUses.has(bare(lemma))||bundle.lexicon[lemma]?.uses?.length));
 }
 function weak(r,fr){
  if(r?.known&&!r.wordId&&r.lemma){const id=studyKey(bare(r.lemma));if(byId.has(id))r={...r,wordId:id};}
  if(!marks||!r?.wordId||r.ambiguous)return false;
  const idx=currentWeakIndex();
  if(idx.mastered.has(r.wordId))return false;
  const card=feedbackCard(reviewSenses.get(r.wordId),{meaning:r.meaning,context:fr});
  const last=latestWeakEvent(idx,r.wordId,card?senseKey(card):null,fr);
  return last?(isReading(last)?last.outcome!=='understood':!last.correct):!!byId.get(r.wordId)?.needsPractice&&!hasLexiconUses(r.lemma);
 }
 function text(fr,markWeak=true,options={}){
  let html='',cursor=0;const units=sentences(fr);const wanted=options.target?targetStart(fr,options.target):-1;
  for(const t of tokens(fr)){const unit=units.find(u=>t.start>=u.start&&t.end<=u.end),context=unit?.text||fr,local={text:t.text,start:t.start-(unit?.start||0)};const target=wanted>=0&&t.start<wanted+options.target.length&&t.end>wanted;
   html+=esc(fr.slice(cursor,t.start))+`<button class="lexeme ${markWeak&&weak(resolution(context,local),context)?'unfamiliar':''} ${target?'target-lexeme':''}" data-lookup="${esc(t.text)}" data-sentence="${esc(context)}" data-token-start="${local.start}" aria-label="查词 ${esc(t.text)}">${esc(t.text)}</button>`;cursor=t.end;
  }
  return `<span data-context-ready>${html+esc(fr.slice(cursor))}</span>`;
 }
 function applyMode(){const root=document.querySelector('.reader');if(!root)return;root.querySelectorAll('[data-translation-block]').forEach(el=>{el.hidden=!expanded.has(Number(el.dataset.translationBlock));});root.querySelectorAll('[data-paragraph-translation]').forEach(b=>{const open=expanded.has(Number(b.dataset.paragraphTranslation));b.setAttribute('aria-expanded',String(open));const label=open?'收起本段译文':'查看本段译文';b.setAttribute('aria-label',label);b.title=label;});}
 const books=data.books||[];
 const bookFor=a=>books.find(b=>b.id===a?.bookId);
 const chapterDone=id=>allEvents().some(e=>isReading(e)&&e.articleId===id);
 const cover=b=>{
  const catArt=b.id==='b01'?`<svg viewBox="0 0 180 125"><path d="M45 93V44l23 14q22-9 43 0l23-14v49q-4 24-45 24T45 93" fill="#82917e"/><path d="M31 115q-32-20-11-42" fill="none" stroke="#82917e" stroke-width="12" stroke-linecap="round"/><path d="M60 84h15m30 0h15" stroke="#fff4d8" stroke-width="4" stroke-linecap="round"/><path d="m84 94 6 5 6-5" fill="none" stroke="#fff4d8" stroke-width="3"/><path d="M60 111q30 8 60 0" stroke="#b56a52" stroke-width="6"/><circle cx="90" cy="116" r="5" fill="#d4b568"/></svg>`:'';
  return `<div class="book-cover" aria-hidden="true"><span>UNE PETITE HISTOIRE</span><strong lang="fr">${esc(b.title)}</strong>${catArt}<small>${esc(b.titleZh)} · ${b.chapterIds.length} 章</small></div>`;
 };
 function categoryBadge(a){
  const cat=a.category||(a.kind==='趣味拓展'||a.bookId?'casual':'standard');
  const label=a.categoryLabel||{review:'纯复习',standard:'正常阅读',study:'学习文章',casual:'轻松阅读'}[cat]||'正常阅读';
  const micro=a.format==='micro-scenes'?'<span class="cat-badge cat-micro">微情景</span>':'';
  return `<span class="cat-badge cat-${esc(cat)}">${esc(label)}</span>${micro}`;
 }
 function dueCountFor(a,dueSenses){
  if(!isReviewArticle(a)||!dueSenses?.size)return 0;
  return new Set((a.reviewUnits||[]).filter(u=>dueSenses.has(u.senseId)).map(u=>u.senseId)).size;
 }
 function sections(){return `<nav class="reading-sections" aria-label="阅读分区"><button data-reading-section="shorts" aria-pressed="${section==='shorts'}">短文<span>读一小篇</span></button><button data-reading-section="books" aria-pressed="${section==='books'}">读书<span>跟着故事走</span></button><button data-reading-section="topics" aria-pressed="${section==='topics'}">专题<span>把词连起来</span></button></nav>`;}
 function renderBooks(host){
  if(!selectedBook){host.innerHTML=sections()+`<div class="books-intro"><h2>书架</h2><p>读到哪里都可以停，下次再接着看。</p></div><div class="books-grid"><a class="book-tile" style="text-decoration:none" href="./petit-prince.html"><img src="./petit-prince-cover.webp" alt="" loading="lazy" style="width:100%;height:100%;max-height:220px;object-fit:cover;object-position:70% center;border-radius:3px"><div class="book-tile-copy"><span class="eyebrow">法语原著 · 27 章</span><h3>小王子</h3><p lang="fr">Le Petit Prince</p><p>随飞行员翻开夜航手记，沿四段航线读原著。</p><span class="book-open-label">打开本书 <span>→</span></span></div></a>${books.map(b=>`<button class="book-tile" data-book="${b.id}">${cover(b)}<div class="book-tile-copy"><span class="eyebrow">${esc(b.level)} · 原创故事 · ${b.chapterIds.length} 章</span><h3>${esc(b.titleZh)}</h3><p lang="fr">${esc(b.title)}</p><p>${esc(b.description)}</p><span class="book-open-label">打开目录 <span>→</span></span></div></button>`).join('')}</div>`;return;}
  const b=books.find(b=>b.id===selectedBook);let last;try{last=localStorage.getItem('cijian.books.last.'+b.id);}catch{}const done=b.chapterIds.filter(chapterDone).length;const resume=b.chapterIds.includes(last)?last:b.chapterIds.find(id=>!chapterDone(id))||b.chapterIds[0];
  const chapterCount=b.chapterIds.length;
  host.innerHTML=`<nav class="book-breadcrumb" aria-label="阅读位置"><button data-book-shelf>读书</button><span>／</span><span>${esc(b.titleZh)}</span></nav><section class="book-overview">${cover(b)}<div><p class="eyebrow">${esc(b.level)} · ${chapterCount} 章完结</p><h2>${esc(b.titleZh)}</h2><p class="book-french-title" lang="fr">${esc(b.title)}</p><p>${esc(b.description)}</p><p class="fine">${esc(b.author)} · 每章约 300–400 词 · ${b.audioStatus==='partial'?'部分章节已配音':b.audioStatus==='changing-voice'?'配音换声中':'全书配音已就绪'}</p><button class="primary" data-article="${resume}">${last?'接着读':'开始第一章'} →</button><p class="book-gentle-note">只读故事也很好。查词、译文和小解随手可用。</p></div></section><section class="book-chapters"><div class="book-contents-heading"><h3>全书目录</h3><span>${done?done+' 章已读':`${chapterCount} 个短章节`}</span></div><ol>${b.chapterIds.map(id=>{const a=data.articles.find(a=>a.id===id);const rec=recordingFor(a.paragraphs.join('\n\n'));const voice=rec?.voiceName||(a.chapter===1?'Roger':'Charlie');return `<li><button data-article="${a.id}"><span class="chapter-number">${a.number}</span><span class="chapter-title"><strong>${esc(a.titleZh)}</strong><span lang="fr">${esc(a.title)}</span></span><span class="chapter-meta">${a.wordCount} 词${a.audioStatus==='ready'?' · '+esc(voice):''}${a.audioStatus==='pending'?' · 待配音':''}${chapterDone(id)?' · 已读':''}<span aria-hidden="true">→</span></span></button></li>`;}).join('')}</ol></section>`;
 }
 const articleStatus=a=>allEvents().some(e=>isReading(e)&&e.articleId===a.id)?'已完成阅读':a.status;
 function renderParagraph(a,p,i,book,bookSentences){
  const sents=book?bookSentences(i):[];
  return `<section class="reader-paragraph ${sourceParagraph===i?'source-highlight':''}" id="reading-paragraph-${i}" tabindex="-1">${paragraphStart(a,i)!==null?`<button class="paragraph-play quiet-icon" data-paragraph-play="${i}" aria-label="从本段开始播放" title="从本段开始播放"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 9 6-9 6Z" fill="currentColor"/></svg></button>`:''}<button class="paragraph-translate quiet-icon" data-paragraph-translation="${i}" aria-label="查看本段译文" title="查看本段译文" aria-expanded="false" aria-controls="paragraph-zh-${i}">${translateIcon}</button><div class="paragraph-text-pair"><p class="paragraph-original" lang="fr">${text(p,!book)}</p></div>${book&&sents.length?`<details class="paragraph-sentence-help"><summary>句子小解 <span>${sents.length} 句</span></summary><div>${sents.map(row=>`<button data-explain-text="${esc(row.fr)}"><span lang="fr">${esc(row.fr)}</span><span aria-hidden="true">↗</span></button>`).join('')}</div></details>`:''}<div class="paragraph-translation" data-translation-block="${i}" hidden><p>${esc(a.translation[i]||'这段译文还未整理。')}</p></div></section>`;
 }
 function renderReaderBody(a,book,bookSentences){
  if(a.format==='micro-scenes'&&a.scenes?.length){
   const doneSet=getSceneDone(a.id);
   return `<div class="reader-body reader-micro-scenes">${a.scenes.map((scene,si)=>`<div class="micro-scene-card ${doneSet.has(si)?'is-read':''}" data-scene-card="${si}"><header class="micro-scene-head"><div><span class="micro-scene-num">情景 ${String(si+1).padStart(2,'0')}</span><h3>${esc(scene.title)}</h3></div><button type="button" class="text-btn micro-scene-check" data-scene-toggle="${si}" aria-pressed="${doneSet.has(si)}">${doneSet.has(si)?'✓ 本段已读':'标记本段已读'}</button></header>${scene.paragraphs.map(pi=>renderParagraph(a,a.paragraphs[pi],pi,book,bookSentences)).join('')}</div>`).join('')}</div>`;
  }
  return `<div class="reader-body">${a.paragraphs.map((p,i)=>renderParagraph(a,p,i,book,bookSentences)).join('')}</div>`;
 }
 function renderExercises(a){
  const host=document.querySelector('#reading-exercises-host');
  if(!host)return;
  host.innerHTML=renderExercisePanel(a,{text,optionTranslations,exerciseState:getExerciseState(a.id)});
 }
 function render(){
  const host=document.querySelector('#reading-content');document.querySelector('#reading-view').classList.toggle('article-open',!!selected);
  if(!selected){rendered=null;player.hide('reading');if(section==='topics'){
   host.innerHTML=sections()+'<div id="topics-content"><p class="fine">正在打开专题…</p></div>';
   const pane=host.querySelector('#topics-content');
   const activeTopic=new URLSearchParams(location.search).get('topic')==='kitchen'?'kitchen':'body';
   if(fullHelp||loadedTopics.has(activeTopic))topics.render(pane);
   else prepareTopic(activeTopic).then(ready=>{
    if(!pane.isConnected)return;
    if(ready)topics.render(pane);
    else pane.innerHTML='<button class="secondary" data-reading-section="topics">重新打开专题</button>';
   });
   return;
  }if(section==='books'){renderBooks(host);return;}
  const dueSenses=getDueSenses();
  host.innerHTML=sections()+`<div class="reading-grid">${data.articles.filter(a=>!a.bookId).map(a=>{const dueHit=dueCountFor(a,dueSenses);return `<button class="reading-tile" data-article="${a.id}"><span class="reading-number">${a.number}</span><div class="reading-tile-badges">${categoryBadge(a)}${dueHit?`<span class="due-hit-badge">命中 ${dueHit} 复习</span>`:''}</div><span class="eyebrow">${a.level} · ${a.wordCount} 词</span><h2 lang="fr">${esc(a.title)}</h2><p>${esc(a.paragraphs[0].slice(0,100))}…</p><span class="reading-status">${articleStatus(a)}<span>阅读 →</span></span></button>`;}).join('')}</div>`;return;}
  const a=data.articles.find(x=>x.id===selected);const book=bookFor(a);if(book){selectedBook=book.id;section='books';try{localStorage.setItem('cijian.books.last.'+book.id,a.id);}catch{}}player.show(a);if(rendered===selected){renderProgress(a);return;}rendered=selected;expanded.clear();
  const bookSentences=i=>bundle.articles[a.id]?.[i]?.sentences||sentences(a.paragraphs[i]).map(s=>({fr:s.text}));
  host.innerHTML=`${sourceWord?`<button class="text-btn source-return" data-source-return="${sourceWord}">← 返回词条 ${esc(byId.get(sourceWord)?.word||'')}</button>`:''}<div class="reader-toolbar"><button class="text-btn" data-reading-back>← ${book?'全书目录':'全部短文'}</button>${book?`<span class="book-reader-location">${esc(book.titleZh)} · 第 ${a.chapter} / ${book.chapterIds.length} 章</span>`:''}</div><article class="reader"><div class="reader-title-block"><div class="reader-badges">${categoryBadge(a)}<span class="eyebrow">${a.level} · ${a.wordCount} 词</span></div><h2 lang="fr">${esc(a.title)}</h2>${book?`<p class="chapter-chinese-title">${esc(a.titleZh)}</p>`:''}<p class="reader-caption">${articleStatus(a)}${a.audioStatus==='pending'?' · 配音待补':''}</p>${book?'':`<label class="check-label"><input id="reading-marks" type="checkbox" ${marks?'checked':''}>标记待巩固词</label>`}</div>${renderReaderBody(a,book,bookSentences)}<section class="reader-extra reading-completion" id="reading-completion"></section><div id="reading-exercises-host"></div><details class="reader-extra"><summary>表达小记 · ${a.notes.length} 条</summary>${a.notes.map(n=>`<p>${esc(n)}</p>`).join('')||'<p>可以点击正文中的词查询。</p>'}</details>${book?`<nav class="chapter-turns" aria-label="章节翻页">${a.chapter>1?`<button class="secondary" data-article="${book.chapterIds[a.chapter-2]}">← 上一章</button>`:'<span></span>'}${a.chapter<book.chapterIds.length?`<button class="primary" data-article="${book.chapterIds[a.chapter]}">下一章 →</button>`:'<button class="primary" data-reading-back>全书读完，回到目录 →</button>'}</nav>`:''}</article>`;
  renderProgress(a);renderExercises(a);host.querySelectorAll('[data-translation-block]').forEach(el=>el.id='paragraph-zh-'+el.dataset.translationBlock);applyMode();
 }
 function unitActionFor(u,compState){
  if(compState.overrides.has(u.senseId))return compState.overrides.get(u.senseId);
  return u.reportedForgot?'forgot':'understood';
 }
 function renderProgress(a){
  const host=document.querySelector('#reading-completion');if(!host)return;
  const events=allEvents(),today=dayKey();
  const done=a.completedDate===today||events.some(e=>isReading(e)&&e.articleId===a.id&&dayKey(new Date(e.at))===today);
  const dueSenses=getDueSenses();
  const {assigned,focusUnits}=computeArticleFocusUnits(a,{events,cards:data.cards,byId,dueSenses,startedAt});
  const compState=getCompletionState(a.id);
  const reviewable=isReviewArticle(a);
  const forgotCount=focusUnits.filter(u=>unitActionFor(u,compState)==='forgot').length;
  const snoozeCount=focusUnits.filter(u=>unitActionFor(u,compState)==='snooze').length;
  const incidentalCount=focusUnits.filter(u=>u.source==='incidental').length;
  const finalUnits=focusUnits.filter(u=>u.finalRound);
  const summaryLine=done
   ?'今天的阅读已记录'
   :a.bookId
    ?'本章读完，点一下记下足迹（不影响复习排期）'
    :!reviewable
     ?'轻松阅读 · 仅记足迹，不改动复习排期'
     :focusUnits.length
      ?`本篇 ${focusUnits.length} 个重点${forgotCount?` · ${forgotCount} 个待巩固`:''}${snoozeCount?` · ${snoozeCount} 个暂放7天`:''}`
      :'读完后点一下记下本次阅读';
  const subParts=[];
  if(!done&&reviewable&&incidentalCount)subParts.push(`含 ${incidentalCount} 个今日待复习顺带命中，确认读懂即抵扣`);
  if(!done&&finalUnits.length)subParts.push(`${finalUnits.length} 个处于最后一轮`);
  if(!done&&isShortReading(a.id)&&a.studyEnrollments?.length)subParts.push('读完自动收入本文新拓展词');

  const drawerHtml=!done&&compState.expanded&&focusUnits.length?`<div class="completion-drawer"><p class="fine">正文里点过的“这次没记住”已自动标为待巩固；其余默认读懂，按需微调：</p><ul class="completion-unit-list">${focusUnits.map(u=>{
   const act=unitActionFor(u,compState);
   const kept=compState.keepFinal.has(u.senseId);
   const wordLabel=byId.get(u.wordId)?.word||u.wordId;
   const tag=u.finalRound?'最后一轮':u.source==='assigned'?'指定':'今日顺带';
   return `<li class="completion-unit-row" data-unit-sense="${esc(u.senseId)}"><div class="unit-info"><strong lang="fr">${esc(wordLabel)}</strong><span>${esc(u.meaning)}</span><em class="unit-tag ${u.finalRound?'is-final':''}">${tag}</em></div><div class="unit-pills"><button type="button" class="pill-opt ${act==='understood'?'is-active':''}" data-unit-action="understood" data-unit-sense="${esc(u.senseId)}">读懂 ✓</button><button type="button" class="pill-opt is-warn ${act==='forgot'?'is-active':''}" data-unit-action="forgot" data-unit-sense="${esc(u.senseId)}">待巩固</button><button type="button" class="pill-opt ${act==='snooze'?'is-active':''}" data-unit-action="snooze" data-unit-sense="${esc(u.senseId)}">放7天</button>${u.finalRound&&act==='understood'?`<button type="button" class="pill-opt is-final-keep ${kept?'is-active':''}" data-unit-keep-final="${esc(u.senseId)}">${kept?'已选再留一轮':'再留一轮'}</button>`:''}</div></li>`;
  }).join('')}</ul></div>`:'';

  host.innerHTML=`<div class="completion-bar"><div class="completion-summary"><strong>${esc(summaryLine)}</strong>${subParts.length?`<span class="completion-sub">${esc(subParts.join(' · '))}</span>`:''}</div><div class="completion-actions">${!done&&focusUnits.length?`<button type="button" class="text-btn" data-toggle-completion-drawer aria-expanded="${compState.expanded}">${compState.expanded?'收起列表':`展开调整 (${focusUnits.length})`}</button>`:''}${assigned.length&&!done?'<button type="button" class="text-btn" data-reading-release>改做选择题</button>':''}<button type="button" class="primary" data-reading-complete ${done||!canRecord()?'disabled':''}>${done?'今天已记录':a.bookId?'我已读完本章':'我已读完本篇'}</button></div></div>${drawerHtml}`;
 }
 function journal(){document.querySelector('#learning-timeline').innerHTML=[...data.learningEvents].sort((a,b)=>Number(a.pending)-Number(b.pending)||Number(a.id==='H001')-Number(b.id==='H001')||b.date.localeCompare(a.date)).map(e=>`<details class="learning-event" id="event-${e.id}"><summary><span class="event-date">${esc(e.date)} · ${e.id}</span><strong>${esc(e.title)}</strong><span class="muted">${esc(e.status)} · ${e.wordIds.length} 个涉及词项</span></summary><p class="fine">${e.pending?'以下是安排复现的词，不计作已经学习。':'本次涉及的词项，含初学、复习和解释拓展；不表示每个词均已掌握。'}</p><div class="word-chips">${e.wordIds.map(id=>`<button data-word="${id}">${esc(byId.get(id).word)}</button>`).join('')}</div></details>`).join('');}
 document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-reading-complete')){
   const a=data.articles.find(a=>a.id===selected);
   if(!a)return;
   const events=allEvents(),dueSenses=getDueSenses();
   const {focusUnits}=computeArticleFocusUnits(a,{events,cards:data.cards,byId,dueSenses,startedAt});
   const compState=getCompletionState(a.id);
   const actions=new Map();
   for(const u of focusUnits)actions.set(u.senseId,unitActionFor(u,compState));
   onComplete?.(a,startedAt,{actions,keepFinal:new Set(compState.keepFinal),focusUnits});
   return;
  }
  if(b.hasAttribute('data-toggle-completion-drawer')){
   const a=data.articles.find(a=>a.id===selected);
   if(a){const st=getCompletionState(a.id);st.expanded=!st.expanded;renderProgress(a);}
   return;
  }
  if(b.dataset.unitAction&&b.dataset.unitSense){
   const a=data.articles.find(a=>a.id===selected);
   if(a){getCompletionState(a.id).overrides.set(b.dataset.unitSense,b.dataset.unitAction);renderProgress(a);}
   return;
  }
  if(b.dataset.unitKeepFinal){
   const a=data.articles.find(a=>a.id===selected);
   if(a){
    const set=getCompletionState(a.id).keepFinal;
    if(set.has(b.dataset.unitKeepFinal))set.delete(b.dataset.unitKeepFinal);
    else set.add(b.dataset.unitKeepFinal);
    renderProgress(a);
   }
   return;
  }
  if(b.dataset.sceneToggle!==undefined){
   const a=data.articles.find(a=>a.id===selected);
   if(a){
    const idx=Number(b.dataset.sceneToggle),set=getSceneDone(a.id);
    if(set.has(idx))set.delete(idx);else set.add(idx);
    const card=b.closest('[data-scene-card]');
    card?.classList.toggle('is-read',set.has(idx));
    b.setAttribute('aria-pressed',String(set.has(idx)));
    b.textContent=set.has(idx)?'✓ 本段已读':'标记本段已读';
   }
   return;
  }
  // B1 Interactive reading exercise handlers
  if(b.dataset.exChoice){
   const a=data.articles.find(a=>a.id===selected);if(!a)return;
   const st=getExerciseState(a.id);st[b.dataset.exChoice]={selected:Number(b.dataset.exIndex)};
   renderExercises(a);return;
  }
  if(b.dataset.exTf){
   const a=data.articles.find(a=>a.id===selected);if(!a)return;
   const st=getExerciseState(a.id);st[b.dataset.exTf]={selected:b.dataset.exVal};
   renderExercises(a);return;
  }
  if(b.dataset.exOrder){
   const a=data.articles.find(a=>a.id===selected);if(!a)return;
   const q=a.exerciseItems?.find(x=>x.id===b.dataset.exOrder);if(!q)return;
   const parsed=parseOrderExercise(q);if(!parsed)return;
   const st=getExerciseState(a.id);
   const seq=[...(st[q.id]?.sequence||[])];
   const step=b.dataset.exStep;
   const existing=seq.indexOf(step);
   if(existing>=0)seq.splice(existing,1);else if(seq.length<parsed.expected.length)seq.push(step);
   st[q.id]={sequence:seq};
   renderExercises(a);return;
  }
  if(b.dataset.exOrderReset){
   const a=data.articles.find(a=>a.id===selected);if(!a)return;
   const st=getExerciseState(a.id);st[b.dataset.exOrderReset]={sequence:[]};
   renderExercises(a);return;
  }
  if(b.dataset.exMatch){
   const a=data.articles.find(a=>a.id===selected);if(!a)return;
   const st=getExerciseState(a.id);
   const prev=st[b.dataset.exMatch]||{pairs:{}};
   st[b.dataset.exMatch]={pairs:{...prev.pairs,[b.dataset.exLeft]:b.dataset.exRight},checked:false};
   renderExercises(a);return;
  }
  if(b.dataset.exMatchCheck){
   const a=data.articles.find(a=>a.id===selected);if(!a)return;
   const st=getExerciseState(a.id);
   if(st[b.dataset.exMatchCheck])st[b.dataset.exMatchCheck]={...st[b.dataset.exMatchCheck],checked:true};
   renderExercises(a);return;
  }
  if(b.dataset.exLocate!==undefined){
   const target=document.getElementById('reading-paragraph-'+Number(b.dataset.exLocate));
   if(target){
    document.querySelectorAll('.reader-paragraph.evidence-highlight').forEach(el=>el.classList.remove('evidence-highlight'));
    target.classList.add('evidence-highlight');
    target.scrollIntoView({block:'center',behavior:'smooth'});
    target.focus({preventScroll:true});
   }
   return;
  }
  if(b.hasAttribute('data-reading-release')){const a=data.articles.find(a=>a.id===selected);onPlan?.(a,[...readingAssignments(allEvents()).values()].filter(p=>p.articleId===a.id),'release');return;}
  if(b.dataset.readingSection){section=b.dataset.readingSection;selected=null;selectedBook=null;render();return;}
  if(b.dataset.book){section='books';selectedBook=b.dataset.book;selected=null;render();window.scrollTo({top:0,behavior:'instant'});return;}
  if(b.hasAttribute('data-book-shelf')){section='books';selectedBook=null;selected=null;render();return;}
  if(b.dataset.article){const id=b.dataset.article;if(!await prepareArticle(id))return;startedAt=new Date().toISOString();selected=id;sourceWord=null;sourceParagraph=null;render();window.scrollTo({top:0,behavior:'instant'});return;}
  if(b.hasAttribute('data-reading-back')){selected=null;render();window.scrollTo({top:0,behavior:'instant'});}
  if(b.dataset.lookup){
   const context=b.dataset.sentence||b.closest('[lang="fr"]')?.textContent||b.dataset.lookup;
   const fromQuiz=!!b.closest('#quiz-card');
   const quizHeading=fromQuiz&&!!b.closest('.word-title');
   const isTarget=fromQuiz&&(quizHeading||b.classList.contains('target-lexeme'));
   const quizCard=isTarget?currentQuizCard():null;
   const sentence=quizHeading&&quizCard?quizCard.example:context;
   const skipSentenceShard=!!b.closest('#relax-content');
   help.openQuick(sentence,b.dataset.lookup,Number(b.dataset.tokenStart)||0,fromQuiz,quizCard,isTarget,{skipSentenceShard});
   return;
  }
  if(b.dataset.explainText&&!b.closest('#word-dialog')&&await prepareSentence(b.dataset.explainText)&&b.isConnected)help.sentence(b.dataset.explainText,!!b.closest('#quiz-card'));
  if(b.dataset.paragraphPlay!==undefined){const a=data.articles.find(x=>x.id===selected);player.seekParagraph(a,Number(b.dataset.paragraphPlay));return;}
  if(b.dataset.paragraphTranslation!==undefined){const i=Number(b.dataset.paragraphTranslation),set=expanded;if(set.has(i))set.delete(i);else set.add(i);applyMode();}
  if(b.hasAttribute('data-copy-questions')){
   const a=data.articles.find(x=>x.id===selected);
   if(!a)return;
   try{
    await navigator.clipboard.writeText(formatExercisesForCopy(a,getExerciseState(a.id)));
    announce('题目与你的回答已复制，可直接粘贴给 GPT 批改。');
   }catch{announce('暂时无法复制，请手动选择题目。',true);}
  }
 });
 document.addEventListener('input',e=>{
  if(e.target.matches('[data-ex-draft]'))saveExerciseDraft(e.target.dataset.exDraft,e.target.value);
 });
 function refreshMarks(){document.querySelectorAll('#reading-content [data-lookup]').forEach(b=>{const fr=b.dataset.sentence,t={text:b.dataset.lookup,start:Number(b.dataset.tokenStart)};b.classList.toggle('unfamiliar',weak(resolution(fr,t),fr));});}
 function refreshProgress(){if(selected){const a=data.articles.find(x=>x.id===selected);if(a)renderProgress(a);}}
 document.addEventListener('change',e=>{if(e.target.id==='reading-marks'){marks=e.target.checked;refreshMarks();}});
 async function openArticle(id,paragraph,wordId){const a=data.articles.find(a=>a.id===id);if(!a||!Number.isInteger(paragraph)||paragraph<0||paragraph>=a.paragraphs.length||!await prepareArticle(id))return;startedAt=new Date().toISOString();selected=id;sourceParagraph=paragraph;sourceWord=wordId;rendered=null;setView('reading');const target=document.getElementById('reading-paragraph-'+paragraph);target?.scrollIntoView({block:'center'});target?.focus({preventScroll:true});}
 function syncStudyCatalog(newWords=[],newCards=[]){
  for(const w of newWords)byId.set(w.id,w);
  for(const c of newCards){
   if(!reviewSenses.has(c.wordId))reviewSenses.set(c.wordId,new Map());
   reviewSenses.get(c.wordId).set(senseKey(c),c);
  }
  help.syncCatalog(newWords,newCards);
  wordPages.syncCatalog(newCards);
 }
 return{render,journal,text,openArticle,refreshMarks,refreshProgress,prepareKnowledge,prefetchQuizCard,syncStudyCatalog,getKnowledge:()=>bundle.knowledge,openWord:help.openWord,openLemma:help.openLemma,openSenseHistory:help.openSenseHistory,refreshHelp:help.refresh,leave(){player.hide('reading');help.close();}};
}
