import {escapeHtml as esc,studiedWordIds,studyKey,senseKey} from './core.js?v=20261127-p1';
import {bare,tokens,cleanComponentLemma,resolvePhraseComponents} from './context.js?v=20261129-comp1';
import {bindWordPages} from './word-pages.js?v=20261202-s1';
import {recordingFor,pauseForHelp,leaveHelp,stopAudio} from './audio.js?v=20261129-drama2';
import {feedbackCard} from './sense-feedback.js?v=20261127-p1';
import {renderSenseHistory} from './sense-history.js?v=20261127-p1';
import {renderEncounters} from './encounters.js?v=20261127-p1';
export function createWordHelp({data,bundle,engine,text,getState,onLookup,starButton,masteryButton,audioButton,announce,onForgotten,onEnroll,wordPages,prepareWord,prepareSentence,reviewSenses,historyFor}){
 const dialog=document.querySelector('#word-dialog'),host=document.querySelector('#word-detail');let stack=[],pageY=0,opener=null,restoreOnClose=true,openingHash='';
 const head=dialog.querySelector('.dialog-head');head.innerHTML='<button class="help-back text-btn" data-help-back aria-label="返回上一个解释">← 返回</button><span class="help-location">随手查词</span><button id="close-dialog" class="icon-btn" aria-label="关闭词条">×</button>';
 dialog.classList.add('help-sheet');
 const audio=(fr,label='听这句')=>recordingFor(fr)?audioButton(fr,label):'';
 const wordsById=new Map(data.words.map(w=>[w.id,w]));
 const quizWords=new Set(data.cards.map(c=>c.wordId));
 const wordFor=(lemma='',id)=>{
  if(id&&wordsById.has(id))return wordsById.get(id);
  const exact=engine.find(lemma);
  if(exact)return exact;
  const key=bare(lemma);
  if(wordsById.has(studyKey(key)))return wordsById.get(studyKey(key));
  const clean=cleanComponentLemma(lemma);
  if(clean&&clean!==key){
   const hit=engine.find(clean)||wordsById.get(studyKey(clean));
   if(hit)return hit;
  }
  const stem=(clean||key).replace(/\s+(?:à|de)$/,'');
  if(stem&&stem!==key&&stem!==clean)return engine.find(stem)||wordsById.get(studyKey(stem));
  return undefined;
 };
 let studiedCache={key:null,set:null};
 function getStudiedSet(){
  const evs=getState().events||[];
  const k=`${evs.length}:${evs.at(-1)?.id||''}`;
  if(studiedCache.key!==k){
   studiedCache={key:k,set:studiedWordIds(data.words,[...(data.reviewEvents||[]),...evs])};
  }
  return studiedCache.set;
 }
 function pending(w){return !w?.id||w.referenceOnly&&!getStudiedSet().has(w.id);}
 function resolveEnrollKey(lemma='',wordId=''){
  const set=bundle.knowledge?.enrollable;
  if(!set?.size)return null;
  if(typeof wordId==='string'&&wordId.startsWith('gloss:')){
   const k=wordId.slice(6);
   if(set.has(k))return k;
  }
  const key=bare(lemma);
  if(key&&set.has(key))return key;
  const clean=cleanComponentLemma(lemma);
  if(clean&&set.has(clean))return clean;
  const stem=(clean||key).replace(/\s+(?:à|de)$/,'');
  if(stem&&set.has(stem))return stem;
  return null;
 }
 function enrollment({wordId,lemma}){
  const word=wordFor(lemma,wordId);
  if(word&&!pending(word))return '';
  if(word&&quizWords.has(word.id))return '<button class="secondary enroll-study-btn" data-enroll-study>+ 加入学习</button>';
  const ek=resolveEnrollKey(lemma,wordId);
  if(ek&&!getStudiedSet().has(studyKey(ek)))return '<button class="secondary enroll-study-btn" data-enroll-study>+ 加入学习</button>';
  return '';
 }
 function feedbackFor(wordId,item) {
  const senses=reviewSenses.get(wordId);
  const senseId=item.quizCard?.wordId===wordId?senseKey(item.quizCard):null;
  const card=feedbackCard(senses,{senseId,meaning:item.r?.ambiguous?'':item.r?.meaning,context:item.sentence});
  return {senses,card,retired:!!senseId&&!card};
 }
 function feedbackControl(w,item) {
  const {senses,card,retired}=feedbackFor(w.id,item);
  if(!senses?.size||retired)return '';
  if(item.forgotten)return `<div class="word-feedback" role="status">已记下没记住的义项 · ${esc(item.forgotten)}</div>`;
  const label=card?'这次没记住 · '+card.answer:'这次没记住';
  const picker=!card&&item.pickingSense?`<div class="forgotten-senses" role="group" aria-label="选择没记住的义项">
   <p>哪个义项没记住？</p>
   ${[...senses.values()].map(c=>`<button type="button" class="secondary" data-forgotten-word="${esc(w.id)}" data-forgotten-sense="${esc(senseKey(c))}">${esc(c.answer)}<span lang="fr">${esc(c.example)}</span></button>`).join('')}
  </div>`:'';
  return `<div class="word-feedback"><button type="button" class="text-btn forgotten-btn" data-forgotten-word="${esc(w.id)}" ${card?'':`aria-expanded="${!!item.pickingSense}"`}>${esc(label)}</button>${picker}</div>`;
 }
 function title(w,k,refOnly=false){
  const name=w?.word||k?.lemma||'',active=!pending(w);
  return `<div class="lexicon-heading"><div><h2 id="detail-title" lang="fr">${esc(name)}</h2><p class="lexicon-meta">${esc(k?.pos||w?.pos||'')}${k?.ipa?' <span class="ipa">/'+esc(k.ipa)+'/</span>':''}${refOnly?' <span class="ref-only-badge">参考词条 · 未加入复习</span>':''}</p></div><div class="lexicon-tools">${audio(name,'听单词')}${active?starButton(w.id)+masteryButton(w.id):''}</div></div>${active?feedbackControl(w,stack.at(-1)):''}`;
 }
 function open(item,push=true){
  if(!dialog.open){stack=[];pageY=window.scrollY;opener=document.activeElement;restoreOnClose=true;openingHash=location.hash;pauseForHelp();document.documentElement.classList.add('help-is-open');}
  if(push&&stack.length)stack.at(-1).scroll=dialog.scrollTop;
  if(push)stack.push(item);else stack[stack.length-1]=item;
  render(item);if(!dialog.open)dialog.showModal();dialog.scrollTop=item.scroll||0;
 }
 function hasImmediateFullData(lemma,word){
  const key=bare(lemma||word?.word||''),clean=cleanComponentLemma(lemma||word?.word||''),stem=(clean||key).replace(/\s+(?:à|de)$/,'');
  return Boolean(word||bundle.knowledge?.references?.[key]||bundle.knowledge?.references?.[clean]||bundle.knowledge?.references?.[stem]||bundle.knowledge?.entries?.[key]||bundle.knowledge?.entries?.[clean]||bundle.knowledge?.entries?.[stem]||bundle.lexicon[key]||bundle.details?.[key]||bundle.topicDetails?.[key]);
 }
 function openFull(item,push=true){
  const word=wordFor(item.lemma,item.id);
  const pendingReq=prepareWord(item.lemma,word);
  const instant=hasImmediateFullData(item.lemma,word);
  item.status=pendingReq&&!instant?'loading':null;
  open(item,push);
  if(pendingReq)pendingReq.then(()=>finish(null),()=>{if(!instant)finish('error');});
  function finish(status){
   item.status=status;
   if(dialog.open&&stack.at(-1)===item){
    const scroll=dialog.scrollTop;
    render(item);
    dialog.scrollTop=scroll;
   }
  }
 }
 function contextCard(r,sentence){return `<section class="current-meaning"><span class="section-kicker">${r.precise?'这句话里':r.ambiguous?'候选解释':'词义参考'}</span><strong>${esc(r.meaning)}</strong>${r.reason?`<p>${esc(r.reason)}</p>`:''}${r.elision?`<p class="fine">${esc(r.elision)}</p>`:''}<blockquote lang="fr">${text(sentence,false,{target:r.phrase?.text||r.token})}</blockquote>${r.ambiguous?'<p class="fine">这个词有多个词性，下面可分别查看；这里的释义仅作候选参考。</p>':''}</section>`;}
 function renderQuick(item){const {r,sentence}=item,w=wordFor(r.lemma,r.wordId),k=bundle.wordLexicon?.[w?.id]||bundle.lexicon[bare(r.lemma)];
  const refOnly=pending(w)&&Boolean(r.referenceOnly||w?.referenceOnly||bundle.knowledge?.references?.[bare(r.lemma)]||bundle.knowledge?.refStubs?.[bare(r.lemma)]);
  const footnote=item.countsAsHint?'查询不记作已学会 · 本题记为看过提示后作答（答对仅降 1 档）':item.fromQuiz?'查询配角词不计提示，也不记作已学会':refOnly?'参考词条默认不加入复习；想学时点「+ 加入学习」即可':'查询不记作已学会';
  host.innerHTML=`${title(w||{word:r.lemma,pos:r.pos},k,refOnly)}${r.token!==r.lemma?`<p class="surface-form">句中形式 <span lang="fr">${esc(r.token)}</span></p>`:''}${contextCard(r,sentence)}${item.quizCard?renderSenseHistory({card:item.quizCard,records:historyFor(item.quizCard)}):''}${enrollment(r)}<div class="help-primary-actions"><button class="primary" data-help-full>了解这个词 <span>→</span></button><button class="secondary" data-help-sentence>${item.fromQuiz?'看整句译文（计为提示）':'看整句'}</button></div>${r.ambiguous&&r.options.length>1?`<div class="candidate-entries">${r.options.map(w=>`<button class="text-btn" data-help-word="${w.id}">${esc(w.word)} · ${esc(w.pos)}</button>`).join('')}</div>`:''}<p class="help-footnote">${footnote}</p>`;
  const parts=r.phrase&&!r.phrase.text?.includes('/')&&!r.phrase.lemma?.includes('/')?tokens(r.phrase.text):[];
  if(parts.length>1){
   const rawPieces=bundle.components[sentence]?.[`${r.phrase.start}:${r.phrase.end}`]||resolvePhraseComponents(engine,sentence,r.phrase);
   const phraseNorm=bare(r.phrase.lemma||'').replace(/…|\.\.\./g,' ').replace(/\s+/g,' ').trim();
   const seen=new Set(),pieces=[];
   for(const c of rawPieces){
    const lemma=cleanComponentLemma(c.lemma||c.token||'');
    const norm=lemma.replace(/…|\.\.\./g,' ').replace(/\s+/g,' ').trim();
    if(!norm||norm===phraseNorm||seen.has(norm))continue;
    seen.add(norm);
    pieces.push(lemma===c.lemma?c:{...c,lemma});
   }
   if(pieces.length){
    item.related=pieces;
    host.insertAdjacentHTML('beforeend',`<div class="phrase-components"><span>看组成词</span>${pieces.map(c=>`<button class="text-btn" data-help-lemma="${esc(c.lemma)}" lang="fr">${esc(c.lemma)}</button>`).join('')}</div>`);
   }
  }
 }
 function renderFull(item){
  const word=wordFor(item.lemma,item.id);
  if(item.status){
   host.innerHTML=`<h2 id="detail-title" lang="fr">${esc(word?.word||item.lemma||'')}</h2>${item.status==='loading'
    ?'<p class="fine" role="status">正在加载词条…</p>'
    :'<p class="fine" role="status">词条暂时加载失败。</p><button class="secondary" data-help-retry>重新加载</button>'}`;
   return;
  }
  const state={...item,word,includePractice:!pending(word)};
  const {w,k,topic,entry,refEntry,lemma,meaning,pos,ipa,cards,html}=wordPages.render(state);
  const refOnly=pending(w)&&Boolean(refEntry||w?.referenceOnly||!k&&!topic&&!entry);
  item.panel=state.panel;
  const enrollBtn=enrollment({wordId:w?.id,lemma:k?.lemma||w?.word||lemma,meaning});
  host.innerHTML=`${title(w||{word:topic?.name||k?.lemma||entry?.lemma||refEntry?.lemma||lemma,pos},k||(topic&&{ipa}),refOnly)}
   ${enrollBtn?`<div class="enroll-study-row">${enrollBtn}</div>`:''}
   ${html}
   ${cards.length?`<section class="lexicon-section word-detail-footer"><h3>练习用法</h3><div class="practice-links">${cards.map(c=>`<button class="secondary" data-practice="${esc(c.id)}">${esc(c.answer)} →</button>`).join('')}</div></section>`:''}
   ${!pending(w)?`<button class="learning-trail-link" data-help-trail="${esc(w.id)}"><span>我的学习足迹</span><span>我在哪见过这个词 ↗</span></button>`:''}`;
  bindWordPages(host,item,{onTab:()=>{dialog.scrollTop=0;}});
 }
 function renderSentence(item){const sentence=item.sentence,zh=bundle.translations[sentence]||item.translation;const notes=bundle.notes[sentence]||[],rs=(bundle.contexts[sentence]||tokens(sentence).map(t=>engine.resolve(sentence,t.text,t.start)));
  const seen=new Set(),keys=item.related=rs.filter(r=>r.known&&(r.phrase||r.reason||bundle.lexicon[bare(r.lemma)])&&!['un','être','avoir','que','qui'].includes(r.lemma)).filter(r=>{const key=r.phrase?.lemma||r.lemma;if(seen.has(key))return false;seen.add(key);return true;}).slice(0,5);
  host.innerHTML=`<p class="section-kicker">把这句话读明白</p><h2 id="detail-title" class="sentence-help-title">句子小解</h2><div class="sentence-original" lang="fr">${text(sentence,false)}</div>${audio(sentence,'听这句')}<section class="sentence-translation"><span class="section-kicker">句意</span><p>${esc(zh||'这句还没有核对过的中文译文，可以先看下面的表达线索，或复制到 GPT 询问。')}</p></section>${notes.length?`<section class="lexicon-section"><h3>关键在这里</h3>${notes.map((n,i)=>`<p class="sentence-note"><span>${i+1}</span>${esc(n)}</p>`).join('')}</section>`:''}${keys.length?`<section class="lexicon-section"><h3>把表达连起来看</h3>${keys.map(r=>`<button class="sentence-key" data-help-lemma="${esc(r.lemma)}"><span lang="fr">${esc(r.phrase?.text||r.token)}</span><span>${esc(r.meaning)}</span>${r.reason?`<small>${esc(r.reason)}</small>`:''}</button>`).join('')}</section>`:''}<button class="secondary" data-copy-sentence>复制原句，去 GPT 问</button><p class="help-footnote">看解释不自动新增学习次数。</p>`;
 }
 function render(item){dialog.classList.toggle('quick-help',item.type==='quick'||item.type==='history');dialog.classList.toggle('full-word-help',item.type==='full');head.querySelector('[data-help-back]').hidden=stack.length<2;head.querySelector('.help-location').textContent=item.type==='history'?'复习记录':item.type==='sentence'?'读懂一句话':item.type==='paragraph'?'一句一句读':item.type==='trail'?'我的学习足迹':item.type==='full'?'词语小讲解':'这句话里的词';
  if(item.type==='quick')renderQuick(item);else if(item.type==='history'){const w=wordsById.get(item.card.wordId);host.innerHTML=`<div class="lexicon-heading"><div><h2 id="detail-title" lang="fr">${esc(w?.word||item.card.target||'')}</h2><p class="lexicon-meta">${esc(w?.pos||'')}</p></div></div>${renderSenseHistory({card:item.card,records:historyFor(item.card),hideMeaning:item.hideMeaning})}`;}else if(item.type==='full')renderFull(item);else if(item.type==='sentence')renderSentence(item);else if(item.type==='paragraph'){host.innerHTML=`<p class="section-kicker">一句一句读</p><h2 id="detail-title">这一段</h2><div class="paragraph-help-list">${item.paragraph.sentences.map((s,i)=>`<section><span class="section-kicker">${String(i+1).padStart(2,'0')}</span><p lang="fr">${text(s.fr,false)}</p><p>${esc(s.zh)}</p><button class="text-btn" data-explain-text="${esc(s.fr)}">讲解这句 ↗</button></section>`).join('')}</div>`;}else{const w=wordsById.get(item.id);host.innerHTML=title(w)+renderEncounters(w,data,getState().events).replace('这个词，我在哪见过？','我的学习足迹');}
 }
 function close(){if(dialog.open)dialog.close();}
 dialog.addEventListener('close',()=>{document.documentElement.classList.remove('help-is-open');if(restoreOnClose&&location.hash===openingHash){window.scrollTo({top:pageY,behavior:'instant'});opener?.focus?.({preventScroll:true});}leaveHelp();});
 dialog.addEventListener('click',async e=>{const b=e.target.closest('button,a');if(!b)return;
  const current=stack.at(-1);if(b.matches('[data-source-article],[data-source-event],[data-practice]')){restoreOnClose=false;stopAudio();}
  if(b.hasAttribute('data-enroll-study')){
   const r=current.r;
   const rawLemma=r?.lemma||current.lemma||'',rawId=r?.wordId||current.id;
   const word=wordFor(rawLemma,rawId);
   const ek=resolveEnrollKey(rawLemma,rawId);
   const targetId=word?.id||(ek?studyKey(ek):null);
   if(!targetId)return;
   const lemma=targetId.startsWith('gloss:')?targetId.slice(6):(word?.word||rawLemma);
   const key=bare(lemma);
   const meaning=r?.meaning||word?.meaning||bundle.knowledge?.references?.[key]?.meaning||bundle.knowledge?.refStubs?.[key]?.meaning||bundle.lexicon[key]?.summary||bundle.topicDetails?.[key]?.summary||bundle.details?.[key]?.summary||bundle.glossary[key]?.meaning;
   if(lemma&&meaning){
    await onEnroll?.({wordId:targetId,lemma,meaning,context:current.sentence});
    studiedCache={key:null,set:null};
    if(current.type==='quick')openFull({type:'full',id:targetId,lemma:current.r.lemma,r:current.r,sentence:current.sentence,fromQuiz:current.fromQuiz});
    else{dialog.scrollTop=0;render(current);}
   }
   return;
  }
  if(b.dataset.forgottenWord){
   const wordId=b.dataset.forgottenWord,{senses,card,retired}=feedbackFor(wordId,current);
   if(retired||current.forgotten)return;
   const chosen=b.dataset.forgottenSense?senses?.get(b.dataset.forgottenSense):card;
   if(!chosen){
    current.pickingSense=!current.pickingSense;
    render(current);
    host.querySelector(current.pickingSense?'[data-forgotten-sense]':'.forgotten-btn')?.focus({preventScroll:true});
    return;
   }
   const id=onForgotten?.(wordId,{senseId:senseKey(chosen),context:current.sentence});
   if(id){current.forgotten=chosen.answer;const scroll=dialog.scrollTop;render(current);dialog.scrollTop=scroll;}
   return;
  }
  if(b.id==='close-dialog')close();
  if(b.hasAttribute('data-help-back')&&stack.length>1){stack.pop();const previous=stack.at(-1);render(previous);dialog.scrollTop=previous.scroll||0;}
  if(b.hasAttribute('data-help-retry'))openFull(current,false);
  if(b.hasAttribute('data-help-full'))openFull({type:'full',id:current.r.wordId,lemma:current.r.lemma,r:current.r,sentence:current.sentence,fromQuiz:current.fromQuiz,quizCard:current.quizCard,forgotten:current.forgotten});
  if(b.hasAttribute('data-help-sentence'))sentence(current.sentence,current.fromQuiz);
  if(b.dataset.explainText&&await prepareSentence(b.dataset.explainText)&&dialog.open&&stack.at(-1)===current)sentence(b.dataset.explainText,current.fromQuiz);
  if(b.dataset.helpWord)openWord(b.dataset.helpWord,current);
  if(b.dataset.helpLemma){const lemma=b.dataset.helpLemma,r=current.related?.find(result=>result.lemma===lemma),w=engine.byId.get(r?.wordId)||engine.find(lemma);openFull({type:'full',id:w?.id,lemma,r,sentence:r?current.sentence:undefined,fromQuiz:current.fromQuiz});}
  if(b.dataset.helpTrail)open({type:'trail',id:b.dataset.helpTrail});
  if(b.hasAttribute('data-copy-sentence')){try{await navigator.clipboard.writeText(current.sentence+'\n我的问题：');announce('原句已复制，可以粘贴到 GPT。');}catch{announce('暂时无法复制，可以手动选择原句。',true);}}
 });
 function sentence(fr,fromQuiz=false,translation){if(fromQuiz)onLookup();open({type:'sentence',sentence:fr,fromQuiz,translation});}
 function openWord(id,context){const lemma=wordsById.get(id)?.word||(typeof id==='string'&&id.startsWith('gloss:')?id.slice(6):undefined);openFull({type:'full',id,...(lemma?{lemma}:{}),...(context?{fromQuiz:context.fromQuiz}:{})});}
 function syncCatalog(newWords=[],newCards=[]){
  for(const w of newWords)wordsById.set(w.id,w);
  for(const c of newCards)quizWords.add(c.wordId);
  studiedCache={key:null,set:null};
 }
 function openSenseHistory(card,hideMeaning=false){if(!card)return;open({type:'history',card,hideMeaning});}
 function openQuick(sentence,token,start,fromQuiz,quizCard,countsAsHint=Boolean(fromQuiz&&quizCard),opts={}){
  if(countsAsHint)onLookup();
  const buildResult=()=>{
   const resolved=bundle.contexts[sentence]?.find(r=>r.start===start&&r.token===token)||engine.resolve(sentence,token,start);
   const card=quizCard;
   return card?{
    token,lemma:wordsById.get(card.wordId)?.word||resolved.lemma,wordId:card.wordId,
    meaning:card.answer,precise:true,
    ...(resolved.wordId===card.wordId&&resolved.meaning===card.answer?{reason:resolved.reason,elision:resolved.elision,phrase:resolved.phrase}:{})
   }:resolved;
  };
  const r=buildResult();
  const item={type:'quick',r,sentence,start,fromQuiz,quizCard,countsAsHint};
  open(item);
  const maybeRefresh=()=>{
   if(!dialog.open||stack.at(-1)!==item)return;
   const next=buildResult();
   const changed=next.known!==item.r.known||next.meaning!==item.r.meaning||next.reason!==item.r.reason||next.lemma!==item.r.lemma||next.phrase?.text!==item.r.phrase?.text;
   if(changed){
    item.r=next;
    const scroll=dialog.scrollTop;
    render(item);
    dialog.scrollTop=scroll;
   }
  };
  if(!opts.skipSentenceShard&&!Object.hasOwn(bundle.contexts,sentence)){
   prepareSentence(sentence)?.then(maybeRefresh,()=>{});
  }
  prepareWord(r.lemma,wordFor(r.lemma,r.wordId))?.then(maybeRefresh,()=>{});
 }
 return {openWord,openLemma:lemma=>openFull({type:'full',lemma}),openQuick,openSenseHistory,sentence,paragraph:p=>open({type:'paragraph',paragraph:p}),close,syncCatalog,refresh(){if(dialog.open&&stack.at(-1))render(stack.at(-1));}};
}
