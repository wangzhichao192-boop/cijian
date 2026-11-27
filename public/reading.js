import {createTopicHub as createTopics} from './topic-hub.js?v=20261127-p1';
import {createReaderPlayer,paragraphStart,recordingFor} from './audio.js?v=20261127-p1';
import {translateIcon} from './ui.js?v=20261127-p1';
import {escapeHtml as esc,isReading,isPlan,isEnrollment,readingAssignments,senseKey,dayKey,reviewSchedule,studyKey,isShortReading} from './core.js?v=20261127-p1';
import {bare,makeContextEngine,makeWordIndex,tokens,sentences,targetStart} from './context.js?v=20261127-p1';
import {feedbackCard,reviewSensesByWord} from './sense-feedback.js?v=20261127-p1';
import {createWordHelp} from './word-help.js?v=20261127-p1';
import {createWordPages} from './word-pages.js?v=20261127-p1';
import {emptyWordHelpData,wordHelpFields,wordHelpShard} from './word-help-data.js?v=20261127-p1';

export function buildWeakIndex(events,masteredOps=[]){
 const mastered=new Set();
 for(const op of masteredOps)if(op.saved)mastered.add(op.wordId);
 const legacyForgot=new Map(),senseForgot=new Map(),readingByCtx=new Map(),quizByExample=new Map();
 for(let i=0;i<events.length;i++){
  const e=events[i];
  if(isPlan(e)||isEnrollment(e))continue;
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

export function createReading({data,assetVersion='',setView,getState,announce,onLookup,starButton,masteryButton,audioButton,onForgotten,onEnroll,onComplete,onPlan,allEvents=()=>getState().events,currentQuizCard=()=>null,historyFor=()=>[],canRecord=()=>true}){
 let selected=null,selectedBook=null,section=(new URLSearchParams(location.search).has('body')||new URLSearchParams(location.search).has('topic'))?'topics':'shorts',marks=true,sourceWord=null,sourceParagraph=null,rendered=null,startedAt=new Date().toISOString();
 const byId=new Map(data.words.map(w=>[w.id,w])),player=createReaderPlayer(announce),expanded=new Set();
 const reviewSenses=reviewSensesByWord(data.cards);
 const bundle={...emptyWordHelpData(),articles:Object.create(null),contexts:Object.create(null),notes:Object.create(null),components:Object.create(null)};
 const shards=new Map(),relatedEntries=new Set(),lexiconWithUses=new Set(),words=data.words.filter(w=>!w.studyCatalog);
 const loadedArticles=new Set(),articleRequests=new Map(),loadedTopics=new Set(),topicRequests=new Map();
 const index=makeWordIndex(words);
 let contextEngine,helpRequest,contextRequest,fullHelp=false,fullContexts=false;
 let weakCache={key:null,index:null};
 const engine={...index,resolve(...args){
  contextEngine??=makeContextEngine({words,cards:data.cards.filter(c=>!byId.get(c.wordId)?.studyCatalog)},bundle.glossary,bundle.lexicon,bundle.curated,index);
  return contextEngine.resolve(...args);
 }};
 const versioned=file=>assetVersion?`${file}${file.includes('?')?'&':'?'}v=${encodeURIComponent(assetVersion)}`:file;
 const wordPages=createWordPages({data,bundle,engine,text,hasRelatedEntry:key=>relatedEntries.has(key),audio:(fr,label='听这句')=>recordingFor(fr)?audioButton(fr,label):''});
 const topics=createTopics({translation,wordPages:()=>wordPages,prepareTopic,assetVersion});
 const help=createWordHelp({data,bundle,engine,text,getState,onLookup,starButton,masteryButton,audioButton,announce,prepareWord,prepareSentence,reviewSenses,historyFor,onForgotten:(id,details)=>{
  const article=data.articles.find(a=>a.id===selected);
  const articleId=details.context&&article&&(article.title===details.context||article.paragraphs.some(p=>p.includes(details.context)))?article.id:undefined;
  return onForgotten?.(id,{...details,articleId});
 },onEnroll,wordPages});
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
  for(const key of shard.relatedEntries||[])relatedEntries.add(key);
 }
 function prepareArticle(id){
  if(fullContexts||loadedArticles.has(id))return Promise.resolve(true);
  if(!articleRequests.has(id)){
   articleRequests.set(id,fetchJson(`article-help/${id}.json`).then(part=>{
    if(part.article)bundle.articles[id]=part.article;
    if(part.contexts)Object.assign(bundle.contexts,part.contexts);
    if(part.translations)Object.assign(bundle.translations,part.translations);
    if(part.notes)Object.assign(bundle.notes,part.notes);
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
 function prepareWord(lemma,word){
  if(fullHelp)return;
  const ids=[...new Set([lemma,word?.word].filter(Boolean).map(wordHelpShard))];
  const pending=ids.map(id=>loadShard('word-help',id,mergeWordHelp)).filter(Boolean);
  if(pending.length)return Promise.all(pending).catch(async error=>{if(!await prepareHelp())throw error;});
 }
 async function prepareSentence(fr){
  if(Object.hasOwn(bundle.contexts,fr))return true;
  if(!fullContexts)try{
   await loadShard('sentence-help',wordHelpShard(fr),shard=>{
    if(fullContexts)return;
    for(const [sentence,{records,zh,notes,components}] of Object.entries(shard)){
     bundle.contexts[sentence]=records;
     if(zh)bundle.translations[sentence]=zh;
     if(notes)bundle.notes[sentence]=notes;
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
 function sections(){return `<nav class="reading-sections" aria-label="阅读分区"><button data-reading-section="shorts" aria-pressed="${section==='shorts'}">短文<span>读一小篇</span></button><button data-reading-section="books" aria-pressed="${section==='books'}">读书<span>跟着故事走</span></button><button data-reading-section="topics" aria-pressed="${section==='topics'}">专题<span>把词连起来</span></button></nav>`;}
 function renderBooks(host){
  if(!selectedBook){host.innerHTML=sections()+`<div class="books-intro"><h2>书架</h2><p>读到哪里都可以停，下次再接着看。</p></div><div class="books-grid">${books.map(b=>`<button class="book-tile" data-book="${b.id}">${cover(b)}<div class="book-tile-copy"><span class="eyebrow">${esc(b.level)} · 原创故事 · ${b.chapterIds.length} 章</span><h3>${esc(b.titleZh)}</h3><p lang="fr">${esc(b.title)}</p><p>${esc(b.description)}</p><span class="book-open-label">打开目录 <span>→</span></span></div></button>`).join('')}</div>`;return;}
  const b=books.find(b=>b.id===selectedBook);let last;try{last=localStorage.getItem('cijian.books.last.'+b.id);}catch{}const done=b.chapterIds.filter(chapterDone).length;const resume=b.chapterIds.includes(last)?last:b.chapterIds.find(id=>!chapterDone(id))||b.chapterIds[0];
  const chapterCount=b.chapterIds.length;
  host.innerHTML=`<nav class="book-breadcrumb" aria-label="阅读位置"><button data-book-shelf>读书</button><span>／</span><span>${esc(b.titleZh)}</span></nav><section class="book-overview">${cover(b)}<div><p class="eyebrow">${esc(b.level)} · ${chapterCount} 章完结</p><h2>${esc(b.titleZh)}</h2><p class="book-french-title" lang="fr">${esc(b.title)}</p><p>${esc(b.description)}</p><p class="fine">${esc(b.author)} · 每章约 300–400 词 · ${b.audioStatus==='partial'?'部分章节已配音':b.audioStatus==='changing-voice'?'配音换声中':'全书配音已就绪'}</p><button class="primary" data-article="${resume}">${last?'接着读':'开始第一章'} →</button><p class="book-gentle-note">只读故事也很好。查词、译文和小解随手可用。</p></div></section><section class="book-chapters"><div class="book-contents-heading"><h3>全书目录</h3><span>${done?done+' 章已读':`${chapterCount} 个短章节`}</span></div><ol>${b.chapterIds.map(id=>{const a=data.articles.find(a=>a.id===id);const rec=recordingFor(a.paragraphs.join('\n\n'));const voice=rec?.voiceName||(a.chapter===1?'Roger':'Charlie');return `<li><button data-article="${a.id}"><span class="chapter-number">${a.number}</span><span class="chapter-title"><strong>${esc(a.titleZh)}</strong><span lang="fr">${esc(a.title)}</span></span><span class="chapter-meta">${a.wordCount} 词${a.audioStatus==='ready'?' · '+esc(voice):''}${a.audioStatus==='pending'?' · 待配音':''}${chapterDone(id)?' · 已读':''}<span aria-hidden="true">→</span></span></button></li>`;}).join('')}</ol></section>`;
 }
 const articleStatus=a=>allEvents().some(e=>isReading(e)&&e.articleId===a.id)?'已完成阅读':a.status;
 function exercisePanel(a){
  if(!a.exerciseItems?.length)return '';
  const mixed=a.exerciseItems.filter(q=>q.group==='mixed'),expression=a.exerciseItems.filter(q=>q.group==='expression');
  const labels={'choice':'选择','true-false':'判断与依据','order':'排序','matching':'匹配','recall':'回忆表达','retell':'复述'};
  function group(items,title,note,start){return `<section class="exercise-group"><h3>${title}</h3><p class="exercise-instruction">${note}</p><ol class="exercise-list" start="${start}">${items.map(q=>`<li data-exercise-id="${esc(q.id)}"><span class="exercise-type">${labels[q.type]||'理解'}</span><p class="recall-question" lang="fr">${text(q.fr)}</p><p class="recall-question-zh">${esc(q.zh)}</p>${q.options.length?`<ol class="exercise-options" type="A">${q.options.map(o=>`<li lang="fr">${text(o,false)}</li>`).join('')}</ol>${optionTranslations(q.options)}`:''}<details class="recall-answer"><summary>${q.type==='retell'?'查看复述示例与依据':'查看参考答案与依据'}</summary><p lang="fr">${text(q.answer.fr)}</p><p class="answer-zh">${esc(q.answer.zh)}</p><details class="exercise-evidence"><summary>原文依据</summary><p lang="fr">${esc(q.answer.evidence)}</p></details></details></li>`).join('')}</ol></section>`;}
  return `<details class="reader-extra reader-recall" open><summary>阅读练习 · ${mixed.length} 道混合题＋${expression.length} 道表达（回忆）题</summary>${group(mixed,'混合理解题','可以回看正文定位信息，先作答，再核对答案。',1)}${group(expression,'表达（回忆）题','先遮住正文、词汇和译文，用自己的话回答；可以口述或书写。',mixed.length+1)}<button class="secondary" data-copy-questions>复制题目，去 GPT 作答</button></details>`;
 }
 function render(){
  const host=document.querySelector('#reading-content');document.querySelector('#reading-view').classList.toggle('article-open',!!selected);
  if(!selected){rendered=null;player.hide();if(section==='topics'){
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
  }if(section==='books'){renderBooks(host);return;}host.innerHTML=sections()+`<div class="reading-grid">${data.articles.filter(a=>!a.bookId).map(a=>`<button class="reading-tile" data-article="${a.id}"><span class="reading-number">${a.number}</span><span class="eyebrow">${a.kind} · ${a.level} · ${a.wordCount} 词</span><h2 lang="fr">${esc(a.title)}</h2><p>${esc(a.paragraphs[0].slice(0,100))}…</p><span class="reading-status">${articleStatus(a)}<span>阅读 →</span></span></button>`).join('')}</div>`;return;}
  const a=data.articles.find(x=>x.id===selected);const book=bookFor(a);if(book){selectedBook=book.id;section='books';try{localStorage.setItem('cijian.books.last.'+book.id,a.id);}catch{}}player.show(a);if(rendered===selected){renderProgress(a);return;}rendered=selected;expanded.clear();
  const bookSentences=i=>bundle.articles[a.id]?.[i]?.sentences||sentences(a.paragraphs[i]).map(s=>({fr:s.text}));
  host.innerHTML=`${sourceWord?`<button class="text-btn source-return" data-source-return="${sourceWord}">← 返回词条 ${esc(byId.get(sourceWord)?.word||'')}</button>`:''}<div class="reader-toolbar"><button class="text-btn" data-reading-back>← ${book?'全书目录':'全部短文'}</button>${book?`<span class="book-reader-location">${esc(book.titleZh)} · 第 ${a.chapter} / ${book.chapterIds.length} 章</span>`:''}</div><article class="reader"><div class="reader-title-block"><p class="eyebrow">${a.kind} · ${a.level} · ${a.wordCount} 词</p><h2 lang="fr">${esc(a.title)}</h2>${book?`<p class="chapter-chinese-title">${esc(a.titleZh)}</p>`:''}<p class="reader-caption">${articleStatus(a)}${a.audioStatus==='pending'?(book?' · 配音待补':' · 配音待补'):''}</p>${book?'':`<label class="check-label"><input id="reading-marks" type="checkbox" ${marks?'checked':''}>标记待巩固词</label>`}</div><div class="reader-body">${a.paragraphs.map((p,i)=>{const sents=book?bookSentences(i):[];return `<section class="reader-paragraph ${sourceParagraph===i?'source-highlight':''}" id="reading-paragraph-${i}" tabindex="-1">${paragraphStart(a,i)!==null?`<button class="paragraph-play quiet-icon" data-paragraph-play="${i}" aria-label="从本段开始播放" title="从本段开始播放"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 9 6-9 6Z" fill="currentColor"/></svg></button>`:''}<button class="paragraph-translate quiet-icon" data-paragraph-translation="${i}" aria-label="查看本段译文" title="查看本段译文" aria-expanded="false" aria-controls="paragraph-zh-${i}">${translateIcon}</button><div class="paragraph-text-pair"><p class="paragraph-original" lang="fr">${text(p,!book)}</p></div>${book&&sents.length?`<details class="paragraph-sentence-help"><summary>句子小解 <span>${sents.length} 句</span></summary><div>${sents.map(row=>`<button data-explain-text="${esc(row.fr)}"><span lang="fr">${esc(row.fr)}</span><span aria-hidden="true">↗</span></button>`).join('')}</div></details>`:''}<div class="paragraph-translation" data-translation-block="${i}" hidden><p>${esc(a.translation[i]||'这段译文还未整理。')}</p></div></section>`;}).join('')}</div>${exercisePanel(a)}<section class="reader-extra reading-completion" id="reading-completion"></section><details class="reader-extra"><summary>表达小记 · ${a.notes.length} 条</summary>${a.notes.map(n=>`<p>${esc(n)}</p>`).join('')||'<p>可以点击正文中的词查询。</p>'}</details>${book?`<nav class="chapter-turns" aria-label="章节翻页">${a.chapter>1?`<button class="secondary" data-article="${book.chapterIds[a.chapter-2]}">← 上一章</button>`:'<span></span>'}${a.chapter<book.chapterIds.length?`<button class="primary" data-article="${book.chapterIds[a.chapter]}">下一章 →</button>`:'<button class="primary" data-reading-back>全书读完，回到目录 →</button>'}</nav>`:''}</article>`;
  renderProgress(a);host.querySelectorAll('[data-translation-block]').forEach(el=>el.id='paragraph-zh-'+el.dataset.translationBlock);applyMode();
 }
 function renderProgress(a){
  const host=document.querySelector('#reading-completion');if(!host)return;
  const events=allEvents();
  const assigned=[...readingAssignments(events).values()].filter(p=>p.articleId===a.id),done=a.completedDate===dayKey()||events.some(e=>isReading(e)&&e.articleId===a.id&&dayKey(new Date(e.at))===dayKey());
  const finalUnits=assigned.filter(u=>{const c=data.cards.find(c=>senseKey(c)===u.senseId&&c.wordId===u.wordId);if(!c)return false;const r=reviewSchedule(c,byId.get(u.wordId),events);return r.finalRound&&r.lastStageChangeDay!==dayKey();});
  const finalNote=!done&&finalUnits.length?`<p class="review-milestone">最后一轮：${finalUnits.map(u=>esc(byId.get(u.wordId)?.word||u.wordId)+'（'+esc(u.meaning)+'）').join('、')}。本次读懂且没有遗忘或求助后，这些用法结束自动复习。</p>`:'';
  host.innerHTML=`<p><strong>${done?'今天的阅读已记录':a.bookId?'本章读完，愿意的话记下这次阅读':assigned.length?`本篇有 ${assigned.length} 个义项待阅读复习`:'读完后记录这次阅读'}</strong></p><p class="fine">没记住的词请点词后选择“这次没记住”；其余按约定记本次读懂。${assigned.length?'这些待阅读义项读完后才更新排期。':'读完后记一次阅读复习，选择题照常安排。'}</p>${!done&&isShortReading(a.id)&&a.studyEnrollments?.length?'<p class="fine">读完后，本文尚未加入学习的拓展词会加入个人词库。</p>':''}${finalNote}<div class="button-row"><button class="primary" data-reading-complete ${done||!canRecord()?'disabled':''}>${done?'今天已记录':a.bookId?'我已读完本章':'我已读完本篇'}</button>${assigned.length?'<button class="text-btn" data-reading-release>改做选择题</button>':''}</div>`;
 }
 function journal(){document.querySelector('#learning-timeline').innerHTML=[...data.learningEvents].sort((a,b)=>Number(a.pending)-Number(b.pending)||Number(a.id==='H001')-Number(b.id==='H001')||b.date.localeCompare(a.date)).map(e=>`<details class="learning-event" id="event-${e.id}"><summary><span class="event-date">${esc(e.date)} · ${e.id}</span><strong>${esc(e.title)}</strong><span class="muted">${esc(e.status)} · ${e.wordIds.length} 个涉及词项</span></summary><p class="fine">${e.pending?'以下是安排复现的词，不计作已经学习。':'本次涉及的词项，含初学、复习和解释拓展；不表示每个词均已掌握。'}</p><div class="word-chips">${e.wordIds.map(id=>`<button data-word="${id}">${esc(byId.get(id).word)}</button>`).join('')}</div></details>`).join('');}
 document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-reading-complete')){const a=data.articles.find(a=>a.id===selected);if(a)onComplete?.(a,startedAt);return;}
  if(b.hasAttribute('data-reading-release')){const a=data.articles.find(a=>a.id===selected);onPlan?.(a,[...readingAssignments(allEvents()).values()].filter(p=>p.articleId===a.id),'release');return;}
  if(b.dataset.readingSection){section=b.dataset.readingSection;selected=null;selectedBook=null;render();return;}
  if(b.dataset.book){section='books';selectedBook=b.dataset.book;selected=null;render();window.scrollTo({top:0,behavior:'instant'});return;}
  if(b.hasAttribute('data-book-shelf')){section='books';selectedBook=null;selected=null;render();return;}
  if(b.dataset.article){const id=b.dataset.article;if(!await prepareArticle(id))return;startedAt=new Date().toISOString();selected=id;sourceWord=null;sourceParagraph=null;render();window.scrollTo({top:0,behavior:'instant'});return;}
  if(b.hasAttribute('data-reading-back')){selected=null;render();window.scrollTo({top:0,behavior:'instant'});}
  if(b.dataset.lookup){
   const context=b.dataset.sentence||b.closest('[lang="fr"]')?.textContent||b.dataset.lookup;
   const dialog=b.closest('#word-dialog');
   if(await prepareSentence(context)&&b.isConnected&&!b.closest('[hidden]')&&(!dialog||dialog.open)){
    const fromQuiz=!!b.closest('#quiz-card');
    const quizHeading=fromQuiz&&b.closest('.word-title');
    const quizCard=fromQuiz&&(quizHeading||b.classList.contains('target-lexeme'))?currentQuizCard():null;
    const sentence=quizHeading&&quizCard?quizCard.example:context;
    help.openQuick(sentence,b.dataset.lookup,Number(b.dataset.tokenStart)||0,fromQuiz,quizCard);
   }
  }
  if(b.dataset.explainText&&!b.closest('#word-dialog')&&await prepareSentence(b.dataset.explainText)&&b.isConnected)help.sentence(b.dataset.explainText,!!b.closest('#quiz-card'));
  if(b.dataset.paragraphPlay!==undefined){const a=data.articles.find(x=>x.id===selected);player.seekParagraph(a,Number(b.dataset.paragraphPlay));return;}
  if(b.dataset.paragraphTranslation!==undefined){const i=Number(b.dataset.paragraphTranslation),set=expanded;if(set.has(i))set.delete(i);else set.add(i);applyMode();}
  if(b.hasAttribute('data-copy-questions')){const a=data.articles.find(x=>x.id===selected);try{await navigator.clipboard.writeText(a.title+'\n'+a.exerciseItems.map((q,i)=>`${i===0?'混合理解题\n':q.group==='expression'&&a.exerciseItems[i-1].group!=='expression'?'\n表达（回忆）题：先遮住正文\n':''}${i+1}. ${q.fr}\n${q.zh}${q.options.map((o,j)=>`\n${String.fromCharCode(65+j)}. ${o}`).join('')}\n我的回答：`).join('\n'));announce('题目已复制，可以粘贴到 GPT 作答。');}catch{announce('暂时无法复制，请手动选择题目。',true);}}
 });
 function refreshMarks(){document.querySelectorAll('#reading-content [data-lookup]').forEach(b=>{const fr=b.dataset.sentence,t={text:b.dataset.lookup,start:Number(b.dataset.tokenStart)};b.classList.toggle('unfamiliar',weak(resolution(fr,t),fr));});}
 document.addEventListener('change',e=>{if(e.target.id==='reading-marks'){marks=e.target.checked;refreshMarks();}});
 async function openArticle(id,paragraph,wordId){const a=data.articles.find(a=>a.id===id);if(!a||!Number.isInteger(paragraph)||paragraph<0||paragraph>=a.paragraphs.length||!await prepareArticle(id))return;startedAt=new Date().toISOString();selected=id;sourceParagraph=paragraph;sourceWord=wordId;rendered=null;setView('reading');const target=document.getElementById('reading-paragraph-'+paragraph);target?.scrollIntoView({block:'center'});target?.focus({preventScroll:true});}
 return{render,journal,text,openArticle,refreshMarks,openWord:help.openWord,openLemma:help.openLemma,refreshHelp:help.refresh,leave(){player.hide();help.close();}};
}
