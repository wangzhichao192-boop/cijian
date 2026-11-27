import {escapeHtml as esc} from './core.js?v=20261127-p1';
import {bare,sentences} from './context.js?v=20261127-p1';
import {showsWordOrigin} from './word-entry.js?v=20261127-p1';
import {makeWordUsage,splitWordFamily,redundantText} from './word-card-content.js?v=20261127-p1';

// The word dialog and the two in-page topic cards share the same knowledge pages.
export function createWordPages({data,bundle,engine,text,audio,hasRelatedEntry=()=>false}) {
 const cardsByWord=new Map();
 for(const card of data.cards){
  if(!cardsByWord.has(card.wordId))cardsByWord.set(card.wordId,[]);
  cardsByWord.get(card.wordId).push(card);
 }
 function familyPanel(family,heading,link){
  if(!family.length)return '';
  return `<section class="lexicon-section">${heading?`<h3>${esc(heading)}</h3>`:''}<ul class="word-related-list">
   ${family.map(f=>{
    const lemma=f.fr||f.word,key=bare(lemma);
    const exists=hasRelatedEntry(key)||engine.find(lemma)||bundle.lexicon[key]||bundle.details?.[key]||bundle.topicDetails?.[key];
    return `<li>
     ${exists?`<button class="text-btn" ${link}="${esc(lemma)}" lang="fr">${esc(lemma)} <span aria-hidden="true">↗</span></button>`:`<span lang="fr" data-no-lookup>${esc(lemma)}</span>`}
     ${f.zh?`<p>${f.relation?`<span class="fine">${esc(f.relation)} · </span>`:''}${esc(f.zh)}</p>`:''}
     ${f.note?`<p>${esc(f.note)}</p>`:''}
    </li>`;
   }).join('')}
  </ul></section>`;
 }
 function originPanel(topic,k,complete,common){
  const explanation=complete?.explanation;
  const origin=explanation?.origin||complete?.authoredOrigin||topic?.origin||(topic?.label?topic.explanation:'')||k?.etym?.summary;
  const notes=explanation?[explanation.memory]:[common?.connection,topic?.memory||k?.memory,topic?.english].filter(Boolean);
  if(!origin&&!notes.length)return '';
  const sourceLinks=explanation?.references||[
   ...(k?.etym?[{label:k.etym.label,url:k.etym.url}]:[]),...(topic?.references||[]),...(k?.references||[]),
   ...(common?.source?[{label:'CNRTL · 词源与历史',url:common.source}]:[]),
   ...(complete?.sourceUrl?[{label:'核对词典出处',url:complete.sourceUrl}]:[])
  ];
  const links=[...new Map(sourceLinks.filter(source=>source?.url).map(source=>[source.url,source])).values()];
  return `<section class="lexicon-section word-origin-block">
   ${notes.length?`<h3>怎么记</h3>${notes.map(note=>`<p>${esc(note)}</p>`).join('')}`:''}
   ${origin?`<h3>词形和来历</h3><p class="word-origin-statement">${esc(origin)}</p>`:''}
   ${links.length?`<h3>出处</h3><div class="word-source-links">${links.map(r=>`<a class="reference-link" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(r.label)}</a>`).join('')}</div>`:''}
  </section>`;
 }
 function exampleCard(e,label=''){
  const zh=bundle.translations[e.fr]||(e.zh?.startsWith('阅读语境')?'':e.zh);
  return `<article class="lexicon-example">${label?`<p class="word-context-gloss">${esc(label)}</p>`:''}<div class="example-with-audio"><p lang="fr">${text(e.fr,false,{target:e.form})}</p>${audio(e.fr)}</div>${zh?`<p class="example-translation">${esc(zh)}</p>`:''}${e.note?`<p class="fine">${esc(e.note)}</p>`:''}<button class="text-btn" data-explain-text="${esc(e.fr)}">看这句的结构 ↗</button></article>`;
 }
 function disclosure(title,content){
  return content?`<details class="word-disclosure"><summary>${esc(title)}</summary>${content}</details>`:'';
 }
 function usagePage({item,meaning,sample,topic,k,entry,examples,forms,common,dictionary,key}){
  const {uses,other,patterns}=makeWordUsage({
   topic:common ? {...topic,senses:common.senses} : topic,k,entry,examples,summary:meaning||'这个词的详细讲解还未整理。',
   hasTranslation:e=>Boolean(bundle.translations[e.fr]||e.zh&&!e.zh.startsWith('阅读语境'))
  });
  const formList=forms.length?`<ul class="form-list">${forms.map(f=>`<li lang="fr">${text(f,false)}</li>`).join('')}</ul>`:'';
  const tips=[topic?.note,topic?.pronunciation,topic?.label==='身体部位'?null:topic?.explanation,topic?.contrast].filter(Boolean);
  const glosses=(entry?.meanings||[]).filter(r=>r.meaning!==meaning&&!uses.some(u=>redundantText(u.title,r.meaning)));
  const matched=new Set(uses.map(u=>u.example?.fr));
  const context=sample&&item.r?.meaning&&!matched.has(sample.fr)?exampleCard(sample,'这句话里 · '+item.r.meaning):'';
  const remaining=other.filter(e=>e.fr!==sample?.fr);
  const supplementary=[...new Set(tips)].map(tip=>`<p>${esc(tip)}</p>`).join('')+
   (common||topic?.senses?.length ? k?.uses||[] : []).map(u=>`<p><strong lang="fr">${text(u.pattern,false)}</strong> · ${esc(u.explain)}</p>`).join('')+
   patterns.map(p=>`<p><strong lang="fr">${text(p.fr,false)}</strong> · ${esc(p.zh)}</p>`).join('')+
   glosses.map(g=>`<p>${esc(g.meaning)}</p>`).join('');
  const cards=uses.map((u,i)=>{
   const body=`${u.pattern?`<p class="usage-pattern" lang="fr">${text(u.pattern,false)}</p>`:''}
    ${u.detail&&!redundantText(u.title,u.detail)?`<p>${esc(u.detail)}</p>`:''}
    ${u.example?exampleCard(u.example):''}`;
   return uses.length===1?`<section class="word-sense-card"><h3>${esc(u.title)}</h3>${body}</section>`:
    `<details class="word-sense-card" data-sense-page="${i}" ${i===(item.senseIndex||0)?'open':''}><summary>${esc(u.title)}</summary>${body}</details>`;
  }).join('');
  const posNames={noun:'名词',verb:'动词',adj:'形容词',adv:'副词',prep:'介词',conj:'连词',pron:'代词',det:'限定词',article:'冠词',intj:'感叹词',name:'专名',phrase:'短语',proverb:'谚语',num:'数词'};
  const definitions=(dictionary||[]).map(group=>{
   const gender=group.gender?.replace('masculine','阳性').replace('feminine','阴性');
   return `<h4>${esc([posNames[group.pos]||group.pos,gender].filter(Boolean).join(' · '))}</h4><ol lang="en" data-no-lookup>${group.definitions.map(d=>`<li>${esc(d)}</li>`).join('')}</ol>`;
  }).join('');
  return `<div class="word-sense-pages">${cards}</div>
   ${context}
   ${definitions?disclosure('同一拼写的词典释义（英）',definitions+`<p class="fine"><a href="https://en.wiktionary.org/wiki/${encodeURIComponent(key)}#French" target="_blank" rel="noopener">Wiktionary</a> · Kaikki · <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a></p>`):''}
   ${disclosure('更多例句',remaining.map(e=>exampleCard(e,e.meaning)).join(''))}
   ${disclosure('搭配与辨析',supplementary)}
   ${disclosure('词形与变位',formList)}`;
 }
 function render(item,scope='word'){
  const w=item.word||engine.byId.get(item.id)||engine.find(item.lemma);
  const lemma=item.lemma||bare(w?.word||''),key=bare(lemma);
  const k=bundle.wordLexicon?.[w?.id]||bundle.lexicon[key]||bundle.lexicon[bare(w?.word||'')];
  const topic=bundle.topicDetails?.[key],entry=bundle.details?.[key];
  const complete=bundle.wordNotes?.[w?.studyCatalog?key:w?.id||key];
  const common=bundle.commonSenses?.[key],dictionary=bundle.dictionarySenses?.[key];
  const meaning=common?common.senses.map(s=>s.meaning).join('；'):topic?.origin?topic.summary:k?.summary||w?.meaning||topic?.summary||entry?.summary||item.r?.meaning||bundle.glossary[key]?.meaning;
  const pos=topic?.pos||item.r?.pos||entry?.meanings?.find(r=>r.pos)?.pos||'';
  const ipa=topic?.ipa?.replaceAll('/','');
  const sample=item.sentence?{fr:item.sentence,form:item.r?.phrase?.text||item.r?.token}:null;
  const cards=w&&item.includePractice!==false?cardsByWord.get(w.id)||[]:[];
  const quizExamples=cards.filter(c=>c.kind!=='word'&&!c.quizOnly).map(c=>({fr:c.example,zh:c.translation}));
  const examples=[...(topic?.senses||[]),...(topic?.examples||[]),...(k?.examples||[]),...(w?.examples||[]),...(entry?.examples||[]),...quizExamples]
   .filter((e,i,list)=>e.fr!==sample?.fr&&list.findIndex(other=>other.fr===e.fr)===i);
  const usable = w?.studyCatalog ? examples.filter(e=>sentences(e.fr).length===1) : examples;
  const usages = w?.studyCatalog&&entry ? {...entry,contexts:entry.contexts.filter(e=>sentences(e.fr).length===1)} : entry;
  const forms=[...new Set([topic?.forms,...(k?.forms||[]),...(w?.forms||[]),...(w?.usage||[]),...(!topic?.forms?(entry?.forms||[]):[])].filter(Boolean))];
  const usage=usagePage({item,meaning,sample,topic,k,entry:usages,examples:usable,forms,common,dictionary,key});
  if(!showsWordOrigin(w?.word||lemma,w?.pos||k?.pos||topic?.pos||entry?.pos||pos)){
   item.panel='meaning';
   const html=`<div class="word-detail-layout word-detail-layout--single" data-word-pages><div class="word-detail-panels">${usage}</div></div>`;
   return {w,k,topic,entry,lemma,meaning,pos,ipa,cards,html};
  }
  const authoredFamily=complete?.explanation?.family||[];
  const authoredKeys=new Set(authoredFamily.map(f=>bare(f.word)));
  const supplementalFamily=[...new Map([
   ...(common?.family||[]),...(topic?.family||[]),
   ...(!complete?.explanation?(k?.family||[]):[])
  ].map(f=>[bare(f.fr||f.word),f])).values()];
  const family=[...authoredFamily,...supplementalFamily.filter(f=>!authoredKeys.has(bare(f.fr||f.word)))];
  const familyLink=scope==='word'?'data-help-lemma':'data-lexicon';
  const related=splitWordFamily(family.filter(f=>f.zh||f.note),[]);
  const familyPage=familyPanel(related.family,'同族与衍生',familyLink)+
   familyPanel(related.forms,'词形与用法',familyLink)+familyPanel(related.components,'组成词',familyLink)+
   familyPanel(related.related,'其他关联与表达',familyLink);
  const panels=[
   ['meaning','用法与例句',usage],
   ['origin',complete?.explanation?.origin||complete?.authoredOrigin||topic?.origin||topic?.label||k?.etym||common?.source?'词源与助记':'助记',originPanel(topic,k,complete,common)],
   ['family',related.family.length?'衍生词':'相关词',familyPage]
  ].filter(([, ,body])=>body);
  const active=panels.some(([id])=>id===item.panel)?item.panel:'meaning';item.panel=active;
  const html=`
   <div class="word-detail-layout" data-word-pages>
    <nav class="word-detail-tabs" role="tablist" aria-label="词条分栏">
     ${panels.map(([id,label])=>`<button type="button" role="tab" id="${scope}-tab-${id}" data-help-tab="${id}" aria-controls="${scope}-panel-${id}" aria-selected="${id===active}" tabindex="${id===active?0:-1}">${label}</button>`).join('')}
    </nav>
    <div class="word-detail-panels">
     ${panels.map(([id,,body])=>`<div class="word-detail-panel" id="${scope}-panel-${id}" role="tabpanel" aria-labelledby="${scope}-tab-${id}" tabindex="0" ${id===active?'':'hidden'}>${body}</div>`).join('')}
    </div>
   </div>
   `;
  return {w,k,topic,entry,lemma,meaning,pos,ipa,cards,html};
 }
 return {render};
}

export function bindWordPages(host,item,{onTab=()=>{}}={}) {
 const root=host.querySelector('[data-word-pages]');
 if(!root)return;
 const tabs=[...root.querySelectorAll('[data-help-tab]')];
 const panels=[...root.querySelectorAll('[role="tabpanel"]')];

 function selectTab(tab) {
  if(item.panel===tab.dataset.helpTab)return;
  item.panel=tab.dataset.helpTab;
  for(const [i,button] of tabs.entries()) {
   const chosen=button===tab;
   button.setAttribute('aria-selected',String(chosen));
   button.tabIndex=chosen?0:-1;
   panels[i].hidden=!chosen;
  }
  root.querySelector('.word-detail-panels').scrollTop=0;
  onTab();
 }
 for(const card of root.querySelectorAll('details[data-sense-page]')) {
  card.addEventListener('toggle',()=>{if(card.open)item.senseIndex=Number(card.dataset.sensePage);});
 }
 root.addEventListener('click',e=>{
  const button=e.target.closest('button');
  if(button?.dataset.helpTab)selectTab(button);
 });
 root.addEventListener('keydown',e=>{
  const tab=e.target.closest('[data-help-tab]');
  if(!tab||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
  const index=tabs.indexOf(tab);
  const next=e.key==='Home'?0:e.key==='End'?tabs.length-1:
   (index+(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1)+tabs.length)%tabs.length;
  e.preventDefault();
  selectTab(tabs[next]);tabs[next].focus({preventScroll:true});
 });
}
