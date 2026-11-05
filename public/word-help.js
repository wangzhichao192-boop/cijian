import {escapeHtml as esc,studiedWordIds} from './core.js?v=20261105-books-reference-4';
import {bare,tokens} from './context.js';
import {recordingFor,pauseForHelp,leaveHelp,stopAudio} from './audio.js?v=20261105-books-reference-4';
import {renderEncounters} from './encounters.js?v=20261105-books-reference-4';
export function createWordHelp({data,bundle,engine,text,getState,onLookup,starButton,masteryButton,audioButton,announce,onForgotten}){
 const dialog=document.querySelector('#word-dialog'),host=document.querySelector('#word-detail');let stack=[],pageY=0,opener=null,restoreOnClose=true,openingHash='';
 const head=dialog.querySelector('.dialog-head');head.innerHTML='<button class="help-back text-btn" data-help-back aria-label="返回上一个解释">← 返回</button><span class="help-location">随手查词</span><button id="close-dialog" class="icon-btn" aria-label="关闭词条">×</button>';
 dialog.classList.add('help-sheet');
 const audio=(fr,label='听这句')=>recordingFor(fr)?audioButton(fr,label):'';
 function pending(w){return w?.referenceOnly&&!studiedWordIds(data.words,[...(data.reviewEvents||[]),...getState().events]).has(w.id);}
 function title(w,k){const name=w?.word||k?.lemma||'';return `<div class="lexicon-heading"><div>${k?'':'<p class="section-kicker">基础词条</p>'}<h2 id="detail-title" lang="fr">${esc(name)}</h2><p class="lexicon-meta">${esc(k?.pos||w?.pos||'')}${k?.ipa?' <span class="ipa">/'+esc(k.ipa)+'/</span>':''}</p></div><div class="lexicon-tools">${audio(name,'听单词')}${w?.id&&!pending(w)?starButton(w.id)+masteryButton(w.id):''}</div></div>${pending(w)?'<p class="help-footnote">未学习 · 资料已备好。查词不会加入复习；标记没记住、实际作答或确认读完后才记录。</p>':''}${w?.id?`<div class="word-feedback"><button class="text-btn forgotten-btn" data-forgotten="${w.id}" ${stack.at(-1)?.feedbackId?'disabled':''}>${stack.at(-1)?.feedbackId?'已记下 · 这次没记住':'这次没记住'}</button></div>`:''}`;}
 function open(item,push=true){
  if(!dialog.open){stack=[];pageY=window.scrollY;opener=document.activeElement;restoreOnClose=true;openingHash=location.hash;pauseForHelp();document.documentElement.classList.add('help-is-open');}
  if(push&&stack.length)stack.at(-1).scroll=dialog.scrollTop;
  if(push)stack.push(item);else stack[stack.length-1]=item;
  render(item);if(!dialog.open)dialog.showModal();dialog.scrollTop=item.scroll||0;
 }
 function contextCard(r,sentence){return `<section class="current-meaning"><span class="section-kicker">${r.precise?'这句话里':r.ambiguous?'候选解释':'词义参考'}</span><strong>${esc(r.meaning)}</strong>${r.reason?`<p>${esc(r.reason)}</p>`:''}${r.elision?`<p class="fine">${esc(r.elision)}</p>`:''}<blockquote lang="fr">${text(sentence,false,{target:r.phrase?.text||r.token})}</blockquote>${r.ambiguous?'<p class="fine">这个词有多个词性，下面可分别查看；这里的释义仅作候选参考。</p>':''}</section>`;}
 function renderQuick(item){const {r,sentence}=item,w=engine.byId.get(r.wordId),k=bundle.wordLexicon?.[w?.id]||bundle.lexicon[bare(r.lemma)];
  host.innerHTML=`${title(w||{word:r.lemma,pos:r.pos},k)}${r.token!==r.lemma?`<p class="surface-form">句中看到的是 <span lang="fr">${esc(r.token)}</span></p>`:''}${contextCard(r,sentence)}<div class="help-primary-actions"><button class="primary" data-help-full>了解这个词 <span>→</span></button><button class="secondary" data-help-sentence>看这句话</button></div>${r.ambiguous&&r.options.length>1?`<div class="candidate-entries">${r.options.map(w=>`<button class="text-btn" data-help-word="${w.id}">${esc(w.word)} · ${esc(w.pos)}</button>`).join('')}</div>`:''}<p class="help-footnote">查询不记作已学会${item.fromQuiz?' · 本题记为看过提示后作答':''}</p>`;
  if(r.phrase&&tokens(r.phrase.text).length>1){const pieces=tokens(r.phrase.text).slice(0,5).map(t=>engine.resolve(sentence,t.text,r.phrase.start+t.start,{components:true}));host.insertAdjacentHTML('beforeend',`<div class="phrase-components"><span>看组成词</span>${pieces.map(c=>`<button class="text-btn" data-help-lemma="${esc(c.lemma)}" lang="fr">${esc(c.lemma)}</button>`).join('')}</div>`);}
 }
 function renderFull(item){const w=engine.byId.get(item.id)||engine.find(item.lemma),lemma=item.lemma||bare(w?.word||''),k=bundle.wordLexicon?.[w?.id]||bundle.lexicon[bare(lemma)]||bundle.lexicon[bare(w?.word||'')];
  if(!w&&!k){host.innerHTML=`${title({word:lemma,pos:item.r?.pos||''})}<p class="lexicon-summary">${esc(bundle.glossary[bare(lemma)]?.meaning||'这个词的详细讲解还未整理。')}</p><p class="fine">这里保留词语本身的资料，更多用法可继续补充。</p>`;return;}
  const examples=[],cards=data.cards.filter(c=>c.wordId===w?.id);
  for(const e of [...(k?.examples||[]),...(w?.examples||[]),...cards.filter(c=>c.kind!=='word'&&!c.quizOnly).map(c=>({fr:c.example,zh:c.translation}))])if(!examples.some(x=>x.fr===e.fr))examples.push(e);
  const forms=[...new Set([...(k?.forms||[]),...(w?.forms||[]),...(w?.usage||[])])];
  host.innerHTML=`${title(w,k)}<p class="lexicon-summary">${esc(k?.summary||w.meaning)}</p><nav class="lexicon-index" aria-label="词条内导航">${k?.uses?.length?'<a href="#lexicon-uses" data-help-anchor="lexicon-uses">用法</a>':''}${examples.length?'<a href="#lexicon-examples" data-help-anchor="lexicon-examples">例句</a>':''}${forms.length?'<a href="#lexicon-forms" data-help-anchor="lexicon-forms">形式</a>':''}${k?.memory?'<a href="#lexicon-memory" data-help-anchor="lexicon-memory">理解与联想</a>':''}<a href="#lexicon-origin" data-help-anchor="lexicon-origin">词源与出处</a></nav>
  ${k?.uses?.length?`<section class="lexicon-section" id="lexicon-uses"><h3>怎么用</h3>${k.uses.map((u,i)=>`<article class="usage-block"><span class="usage-number">${String(i+1).padStart(2,'0')}</span><div><h4>${esc(u.title)}</h4><p class="usage-pattern" lang="fr">${text(u.pattern,false)}</p><p>${esc(u.explain)}</p></div></article>`).join('')}</section>`:''}
  ${examples.length?`<section class="lexicon-section" id="lexicon-examples"><h3>放进句子里</h3>${examples.map(e=>{const zh=bundle.translations[e.fr]||(e.zh.startsWith('阅读语境')?'':e.zh);return `<article class="lexicon-example"><div class="example-with-audio"><p lang="fr">${text(e.fr,false)}</p>${audio(e.fr)}</div>${zh?`<p class="example-translation">${esc(zh)}</p>`:''}<button class="text-btn" data-explain-text="${esc(e.fr)}">看这句的结构 ↗</button></article>`;}).join('')}</section>`:''}
  ${forms.length?`<section class="lexicon-section" id="lexicon-forms"><h3>形式与搭配提醒</h3><ul class="form-list">${forms.map(f=>`<li>${text(f,false)}</li>`).join('')}</ul></section>`:''}
  ${k?.memory?`<section class="lexicon-section" id="lexicon-memory"><h3>这样理解，更容易记住</h3><p>${esc(k.memory)}</p>${k.family?.length?`<div class="word-family">${k.family.map(f=>`<button data-help-lemma="${esc(f.word)}"><span lang="fr">${esc(f.word)}</span><span>${esc(f.zh)}</span><small>${esc(f.relation)}</small></button>`).join('')}</div>`:''}</section>`:''}
  ${cards.length?`<section class="lexicon-section"><h3>想试试这个用法？</h3><div class="practice-links">${cards.map(c=>`<button class="secondary" data-practice="${c.id}">${esc(c.answer)} →</button>`).join('')}</div></section>`:''}
  <section class="lexicon-section origin-section" id="lexicon-origin"><h3>词源与出处</h3>${k?.etym?`<p>${esc(k.etym.summary)}</p><a class="reference-link" href="${esc(k.etym.url)}" target="_blank" rel="noopener noreferrer">${esc(k.etym.label)} ↗</a>`:`<p class="fine">${k?'词源待补充。':'当前为基础词条，详细词源待补充。'}</p>`}${k?.references?.map(r=>`<a class="reference-link" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(r.label)} ↗</a>`).join('')||''}</section>
  ${w?`<button class="learning-trail-link" data-help-trail="${w.id}"><span>我的学习足迹</span><span>我在哪见过这个词 ↗</span></button>`:''}`;
 }
 function renderSentence(item){const sentence=item.sentence,zh=bundle.translations[sentence]||item.translation;const notes=bundle.notes[sentence]||[],rs=(bundle.contexts[sentence]||tokens(sentence).map(t=>engine.resolve(sentence,t.text,t.start)));
  const seen=new Set(),keys=rs.filter(r=>r.known&&(r.phrase||r.reason||bundle.lexicon[bare(r.lemma)])&&!['un','être','avoir','que','qui'].includes(r.lemma)).filter(r=>{const key=r.phrase?.lemma||r.lemma;if(seen.has(key))return false;seen.add(key);return true;}).slice(0,5);
  host.innerHTML=`<p class="section-kicker">把这句话读明白</p><h2 id="detail-title" class="sentence-help-title">句子小解</h2><div class="sentence-original" lang="fr">${text(sentence,false)}</div>${audio(sentence,'听这句')}<section class="sentence-translation"><span class="section-kicker">句意</span><p>${esc(zh||'这句还没有核对过的中文译文，可以先看下面的表达线索，或复制到 GPT 询问。')}</p></section>${notes.length?`<section class="lexicon-section"><h3>关键在这里</h3>${notes.map((n,i)=>`<p class="sentence-note"><span>${i+1}</span>${esc(n)}</p>`).join('')}</section>`:''}${keys.length?`<section class="lexicon-section"><h3>把表达连起来看</h3>${keys.map(r=>`<button class="sentence-key" data-help-lemma="${esc(r.lemma)}"><span lang="fr">${esc(r.phrase?.text||r.token)}</span><span>${esc(r.meaning)}</span>${r.reason?`<small>${esc(r.reason)}</small>`:''}</button>`).join('')}</section>`:''}<button class="secondary" data-copy-sentence>复制原句，去 GPT 问</button><p class="help-footnote">看解释不自动新增学习次数。</p>`;
 }
 function render(item){dialog.classList.toggle('quick-help',item.type==='quick');head.querySelector('[data-help-back]').hidden=stack.length<2;head.querySelector('.help-location').textContent=item.type==='sentence'?'读懂一句话':item.type==='paragraph'?'一句一句读':item.type==='trail'?'我的学习足迹':item.type==='full'?'词语小讲解':'这句话里的词';
  if(item.type==='quick')renderQuick(item);else if(item.type==='full')renderFull(item);else if(item.type==='sentence')renderSentence(item);else if(item.type==='paragraph'){host.innerHTML=`<p class="section-kicker">一句一句读</p><h2 id="detail-title">这一段</h2><div class="paragraph-help-list">${item.paragraph.sentences.map((s,i)=>`<section><span class="section-kicker">${String(i+1).padStart(2,'0')}</span><p lang="fr">${text(s.fr,false)}</p><p>${esc(s.zh)}</p><button class="text-btn" data-explain-text="${esc(s.fr)}">讲解这句 ↗</button></section>`).join('')}</div>`;}else{const w=engine.byId.get(item.id);host.innerHTML=title(w)+renderEncounters(w,data,getState().events).replace('这个词，我在哪见过？','我的学习足迹');}
 }
 function close(){if(dialog.open)dialog.close();}
 dialog.addEventListener('close',()=>{document.documentElement.classList.remove('help-is-open');if(restoreOnClose&&location.hash===openingHash){window.scrollTo({top:pageY,behavior:'instant'});opener?.focus?.({preventScroll:true});}leaveHelp();});
 dialog.addEventListener('click',async e=>{const b=e.target.closest('button,a');if(!b)return;
  const current=stack.at(-1);if(b.matches('[data-source-article],[data-source-event],[data-practice]')){restoreOnClose=false;stopAudio();}
  if(b.dataset.forgotten){const id=onForgotten?.(b.dataset.forgotten,{context:current.type==='quick'?current.sentence:'',meaning:current.type==='quick'?current.r.meaning:(engine.byId.get(b.dataset.forgotten)?.meaning||'')});if(id){current.feedbackId=id;const scroll=dialog.scrollTop;render(current);dialog.scrollTop=scroll;}return;}
  if(b.id==='close-dialog')close();
  if(b.hasAttribute('data-help-back')&&stack.length>1){stack.pop();const previous=stack.at(-1);render(previous);dialog.scrollTop=previous.scroll||0;}
  if(b.hasAttribute('data-help-full'))open({type:'full',id:current.r.wordId,lemma:current.r.lemma,fromQuiz:current.fromQuiz});
  if(b.hasAttribute('data-help-sentence'))sentence(current.sentence,current.fromQuiz);
  if(b.dataset.explainText)sentence(b.dataset.explainText,current.fromQuiz);
  if(b.dataset.helpWord)openWord(b.dataset.helpWord,current);
  if(b.dataset.helpLemma){const lemma=b.dataset.helpLemma,w=engine.find(lemma);open({type:'full',id:w?.id,lemma,fromQuiz:current.fromQuiz});}
  if(b.dataset.helpTrail)open({type:'trail',id:b.dataset.helpTrail});
  if(b.dataset.helpAnchor){e.preventDefault();document.getElementById(b.dataset.helpAnchor)?.scrollIntoView({block:'start',behavior:'smooth'});}
  if(b.hasAttribute('data-copy-sentence')){try{await navigator.clipboard.writeText(current.sentence+'\n我的问题：');announce('原句已复制，可以粘贴到 GPT。');}catch{announce('暂时无法复制，可以手动选择原句。',true);}}
 });
 function sentence(fr,fromQuiz=false,translation){if(fromQuiz)onLookup();open({type:'sentence',sentence:fr,fromQuiz,translation});}
 function openWord(id,context){open({type:'full',id,...(context?{fromQuiz:context.fromQuiz}:{})});}
 return {openWord,openLemma:lemma=>open({type:'full',lemma}),openQuick(sentence,token,start,fromQuiz){if(fromQuiz)onLookup();const r=bundle.contexts[sentence]?.find(r=>r.start===start&&r.token===token)||engine.resolve(sentence,token,start);open({type:'quick',r,sentence,fromQuiz});},sentence,paragraph:p=>open({type:'paragraph',paragraph:p}),close,refresh(){if(dialog.open&&stack.at(-1))render(stack.at(-1));}};
}
