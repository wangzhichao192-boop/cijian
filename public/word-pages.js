import {escapeHtml as esc} from './core.js?v=20261127-p1';
import {bare,cleanComponentLemma,sentences} from './context.js?v=20261208-sg1';
import {showsWordOrigin} from './word-entry.js?v=20261208-sg1';
import {makeWordUsage,splitWordFamily,redundantText} from './word-card-content.js?v=20261208-sg1';

function formatJe(form=''){
 if(/^[aeiouyàâäéèêëîïôöùûüœ]/i.test(form)||/^h(?:abit|ésit|onor|éberg|ypoth|umid|url|ygi)/i.test(form))return `j’${form}`;
 return `je ${form}`;
}

// The word dialog and the two in-page topic cards share the same knowledge pages.
export function createWordPages({data,bundle,engine,text,audio,hasRelatedEntry=()=>false}) {
 const cardsByWord=new Map();
 for(const card of data.cards){
  if(!cardsByWord.has(card.wordId))cardsByWord.set(card.wordId,[]);
  cardsByWord.get(card.wordId).push(card);
 }
 function entryExists(lemma){
  const key=bare(lemma);
  return Boolean(
   hasRelatedEntry(key)||engine.find(lemma)||bundle.lexicon[key]||bundle.details?.[key]||
   bundle.topicDetails?.[key]||bundle.knowledge?.references?.[key]||bundle.knowledge?.refStubs?.[key]||bundle.knowledge?.entries?.[key]
  );
 }
 function splitEntryCandidates(raw=''){
  const clean=raw.trim();
  if(!clean||/[（(](?:拉丁语|英语|古法语|希腊语|德语|意大利语|西班牙语)/.test(clean))return [];
  const stripped=clean.replace(/\s*[（(][^）)]*[）)]\s*$/,'').replace(/\s*\+\s*(?:不定式|名词|从句|动词|infinitif|inf\.?|n\.?).*$/i,'').trim();
  if(!stripped)return [];
  if(/^un\s*\/\s*une\s+/i.test(stripped)){
   const stem=stripped.replace(/^un\s*\/\s*une\s+/i,'').trim();
   return [{label:clean,target:'un '+stem}];
  }
  if(stripped.includes('/')){
   const parts=stripped.split(/\s*\/\s*/).map(s=>s.trim()).filter(Boolean);
   if(parts.length===2){
    const a=bare(parts[0]),b=bare(parts[1]);
    const sameStem=b&&(b.startsWith(a.slice(0,Math.max(3,a.length-3)))||a.startsWith(b.slice(0,Math.max(3,b.length-3))));
    if(!sameStem&&a&&b&&a!==b&&entryExists(parts[0])&&entryExists(parts[1])){
     return parts.map(p=>({label:p,target:p}));
    }
    return [{label:clean,target:parts[0]}];
   }
  }
  if(/^[a-zà-ÿœ'-]+,\s*[a-zà-ÿœ'-]+$/i.test(stripped)){
   return [{label:clean,target:stripped.split(/,\s*/)[0]}];
  }
  return [{label:clean,target:stripped}];
 }
 function isForeignFamilyItem(raw='',relation=''){
  const clean=(raw||'').trim();
  if(/[（(](?:拉丁语|英语|古法语|希腊语|德语|意大利语|西班牙语)/.test(clean))return true;
  const rel=(relation||'').trim();
  if(/^(?:英语|英文)|(?:意大利语同(?:族|源)词|西班牙语借入来源|古法语|拉丁语词源)/.test(rel)&&!entryExists(clean))return true;
  return false;
 }
 function resolveLinkTarget(raw=''){
  if(!raw)return null;
  if(entryExists(raw))return raw;
  const cands=splitEntryCandidates(raw);
  for(const c of cands)if(entryExists(c.target))return c.target;
  const cleaned=cleanComponentLemma(raw);
  if(cleaned&&entryExists(cleaned))return cleaned;
  const stem=(cleaned||bare(raw)).replace(/\s+(?:à|de)$/,'');
  if(stem&&entryExists(stem))return stem;
  const unrefl=stem.replace(/^(?:se |s['’])/,'');
  if(unrefl&&unrefl!==stem&&entryExists(unrefl))return unrefl;
  if(/^des\s+/i.test(stem)){
   const noDes=stem.replace(/^des\s+/i,'');
   if(entryExists(noDes))return noDes;
   const sg=noDes.replace(/s$/,'');
   if(sg&&entryExists(sg))return sg;
  }
  if(/^les\s+/i.test(raw.trim())){
   const sg=stem.replace(/s$/,'');
   if(sg&&sg!==stem&&entryExists(sg))return sg;
  }
  return null;
 }
 function renderWordLink(lemma,link,currentKey){
  const key=bare(lemma);
  if(key===currentKey)return `<strong class="wk-current-word" lang="fr" data-no-lookup>${esc(lemma)}</strong>`;
  const target=resolveLinkTarget(lemma);
  if(target)return `<button type="button" class="wk-word-link" ${link}="${esc(target)}" lang="fr">${esc(lemma)} <span aria-hidden="true">↗</span></button>`;
  return `<span lang="fr" data-no-lookup>${esc(lemma)}</span>`;
 }
 function conjugationPanel(conj){
  if(!conj?.present?.length)return '';
  const rows=[
   ['je',formatJe(conj.present[0])],
   ['tu',`tu ${conj.present[1]}`],
   ['il / elle',`il ${conj.present[2]}`],
   ['nous',`nous ${conj.present[3]}`],
   ['vous',`vous ${conj.present[4]}`],
   ['ils / elles',`ils ${conj.present[5]}`],
  ];
  return `<section class="wk-card wk-conj-card" data-no-lookup>
   <div class="wk-card-head">
    <span class="section-kicker">动词变位</span>
    <span class="wk-pattern-pill">${esc(conj.pattern)}</span>
   </div>
   <div class="wk-conj-grid" lang="fr" data-no-lookup>
    ${rows.map(([pron,form])=>`<div class="wk-conj-cell"><span class="wk-conj-pron">${esc(pron)}</span><strong>${esc(form)}</strong></div>`).join('')}
   </div>
   <div class="wk-conj-foot">
    <span>过去分词：<strong lang="fr" data-no-lookup>${esc(conj.pastParticiple)}</strong></span>
    <span>复合时态助动词：<strong lang="fr" data-no-lookup>${esc(conj.auxiliary)}</strong></span>
   </div>
  </section>`;
 }
 function contrastPanel(contrast,currentKey,link){
  if(!contrast?.items?.length)return '';
  return `<section class="wk-card wk-contrast-card" data-no-lookup>
   <span class="section-kicker">相关词辨析</span>
   <h3>${esc(contrast.title)}</h3>
   <div class="wk-table-wrap">
    <table class="wk-table wk-contrast-table">
     <thead><tr><th scope="col">单词</th><th scope="col">含义</th><th scope="col">核心区别</th></tr></thead>
     <tbody>
      ${contrast.items.map(it=>{
       const isCur=bare(it.fr)===currentKey;
       return `<tr class="${isCur?'is-current':''}">
        <td class="wk-col-word">${renderWordLink(it.fr,link,currentKey)}</td>
        <td class="wk-col-zh">${esc(it.zh)}</td>
        <td class="wk-col-diff">${esc(it.diff)}</td>
       </tr>`;
      }).join('')}
     </tbody>
    </table>
   </div>
  </section>`;
 }
 function breakdownPanel(breakdown){
  if(!breakdown)return '';
  return `<section class="wk-card wk-breakdown-card" data-no-lookup>
   <span class="section-kicker">${breakdown.parts?.length?'构词拆解':'词源脉络'}</span>
   <p class="wk-formula" lang="fr" data-no-lookup>${esc(breakdown.formula)}</p>
   ${breakdown.latin?`<p class="wk-latin">${esc(breakdown.latin)}</p>`:''}
   ${breakdown.parts?.length?`<div class="wk-morphemes">${breakdown.parts.map(p=>`<div class="wk-morpheme">
    <strong class="wk-piece" lang="fr" data-no-lookup>${esc(p.piece)}</strong>
    <span class="wk-piece-zh">${esc(p.meaning)}</span>
    ${p.en?`<span class="wk-piece-en" lang="en" data-no-lookup>EN · ${esc(p.en)}</span>`:''}
   </div>`).join('')}</div>`:''}
  </section>`;
 }
 function englishPanel(links){
  if(!links?.length)return '';
  const hasFaux=links.some(l=>l.falseFriend);
  return `<section class="wk-card wk-english-card ${hasFaux?'has-faux':''}" data-no-lookup>
   <span class="section-kicker">${hasFaux?'英语联系 · 注意假朋友':'英语同源联系'}</span>
   <ul class="wk-en-list">
    ${links.map(l=>`<li class="${l.falseFriend?'is-faux':''}">
     <div class="wk-en-head">
      <strong lang="en" data-no-lookup>${esc(l.en)}</strong>
      ${l.falseFriend?'<span class="wk-faux-badge">假朋友 Faux-ami</span>':''}
     </div>
     <p>${esc(l.note)}</p>
    </li>`).join('')}
   </ul>
  </section>`;
 }
 function imageryPanel(memoryImage,simpleTip){
  if(!memoryImage&&!simpleTip)return '';
  return `<section class="wk-card wk-memory-card">
   ${memoryImage?`<div class="wk-memory-block"><span class="section-kicker">记忆画面</span><p>${esc(memoryImage)}</p></div>`:''}
   ${simpleTip?`<div class="wk-tip-block"><span class="section-kicker">简单记忆</span><p><strong>${esc(simpleTip)}</strong></p></div>`:''}
  </section>`;
 }
 function rootFamilyPanel(rootFamily,currentKey,link){
  if(!rootFamily?.members?.length)return '';
  return `<section class="wk-card wk-root-card" data-no-lookup>
   <span class="section-kicker">同源词族</span>
   <h3>${esc(rootFamily.title)}</h3>
   ${rootFamily.latin?`<p class="wk-latin">${esc(rootFamily.latin)}</p>`:''}
   ${rootFamily.rootTip?`<p class="wk-root-tip">${esc(rootFamily.rootTip)}</p>`:''}
   <div class="wk-table-wrap">
    <table class="wk-table wk-family-table">
     <thead><tr><th scope="col">法语</th><th scope="col">英语同源 / 对应</th><th scope="col">构词与含义</th></tr></thead>
     <tbody>
      ${rootFamily.members.map(m=>{
       const isCur=bare(m.fr)===currentKey;
       return `<tr class="${isCur?'is-current':''}">
        <td class="wk-col-word">${renderWordLink(m.fr,link,currentKey)}</td>
        <td class="wk-col-en" lang="en" data-no-lookup>${esc(m.en||'—')}</td>
        <td class="wk-col-logic"><span class="wk-logic-zh">${esc(m.zh)}</span>${m.logic?`<small>${esc(m.logic)}</small>`:''}</td>
       </tr>`;
      }).join('')}
     </tbody>
    </table>
   </div>
  </section>`;
 }
 function derivedCollocationsPanel(collocs,currentKey,link){
  if(!collocs?.length)return '';
  return collocs.map(c=>`<section class="wk-card wk-derived-card">
   <span class="section-kicker">常用衍生词与搭配</span>
   <h3>${renderWordLink(c.word,link,currentKey)}${c.pos?` <small class="wk-pos-tag">${esc(c.pos)}</small>`:''}</h3>
   ${c.intro?`<p class="wk-derived-intro">${esc(c.intro)}</p>`:''}
   <div class="wk-table-wrap">
    <table class="wk-table wk-colloc-table">
     <thead><tr><th scope="col">搭配</th><th scope="col">含义</th></tr></thead>
     <tbody>
      ${c.items.map(it=>`<tr><td lang="fr">${text(it.fr,false)}</td><td>${esc(it.zh)}</td></tr>`).join('')}
     </tbody>
    </table>
   </div>
  </section>`).join('');
 }
 function familyPanel(family,heading,link){
  if(!family.length)return '';
  return `<section class="lexicon-section">${heading?`<h3>${esc(heading)}</h3>`:''}<ul class="word-related-list">
   ${family.map(f=>{
    const lemma=f.fr||f.word;
    let headHtml;
    if(isForeignFamilyItem(lemma,f.relation)){
     const isEn=/英语|英文/.test(`${lemma} ${f.relation||''}`);
     headHtml=`<strong class="word-cognate-ref"${isEn?' lang="en"':''} data-no-lookup>${esc(lemma)}</strong>`;
    }else{
     const parts=splitEntryCandidates(lemma);
     if(parts.length>1){
      headHtml=parts.map(p=>`<button class="text-btn" ${link}="${esc(p.target)}" lang="fr">${esc(p.label)} <span aria-hidden="true">↗</span></button>`).join(' <span aria-hidden="true">/</span> ');
     }else{
      const target=resolveLinkTarget(lemma);
      headHtml=target?`<button class="text-btn" ${link}="${esc(target)}" lang="fr">${esc(lemma)} <span aria-hidden="true">↗</span></button>`:`<span lang="fr" data-no-lookup>${esc(lemma)}</span>`;
     }
    }
    return `<li>
     ${headHtml}
     ${f.zh?`<p>${f.relation?`<span class="fine">${esc(f.relation)} · </span>`:''}${esc(f.zh)}</p>`:''}
     ${f.note?`<p>${esc(f.note)}</p>`:''}
    </li>`;
   }).join('')}
  </ul></section>`;
 }
 function originPanel(topic,k,complete,common,wk){
  const explanation=complete?.explanation;
  const hasGoldSpotlight=Boolean(wk?.memoryImage&&wk?.breakdown);
  const origin=hasGoldSpotlight?'':(explanation?.origin||complete?.authoredOrigin||topic?.origin||(topic?.label?topic.explanation:'')||k?.etym?.summary);
  const notes=hasGoldSpotlight?[]:(explanation?[explanation.memory]:[common?.connection,topic?.memory||k?.memory,topic?.english].filter(Boolean));
  const wkMarkup=breakdownPanel(wk?.breakdown)+englishPanel(wk?.englishLinks)+imageryPanel(wk?.memoryImage,wk?.simpleTip);
  if(!wkMarkup&&!origin&&!notes.length)return '';
  const sourceLinks=explanation?.references||[
   ...(k?.etym?[{label:k.etym.label,url:k.etym.url}]:[]),...(topic?.references||[]),...(k?.references||[]),
   ...(common?.source?[{label:'CNRTL · 词源与历史',url:common.source}]:[]),
   ...(complete?.sourceUrl?[{label:'核对词典出处',url:complete.sourceUrl}]:[])
  ];
  const links=[...new Map(sourceLinks.filter(source=>source?.url).map(source=>[source.url,source])).values()];
  const legacyBlock=(origin||notes.length||links.length)?`<section class="lexicon-section word-origin-block">
   ${notes.length?`<h3>怎么记</h3>${notes.map(note=>`<p>${esc(note)}</p>`).join('')}`:''}
   ${origin?`<h3>词形和来历</h3><p class="word-origin-statement">${esc(origin)}</p>`:''}
   ${links.length?`<h3>出处</h3><div class="word-source-links">${links.map(r=>`<a class="reference-link" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(r.label)}</a>`).join('')}</div>`:''}
  </section>`:'';
  return wkMarkup+legacyBlock;
 }
 function exampleCard(e,label=''){
  const zh=bundle.translations[e.fr]||(e.zh?.startsWith('阅读语境')?'':e.zh);
  return `<article class="lexicon-example">${label?`<p class="word-context-gloss">${esc(label)}</p>`:''}<div class="example-with-audio"><p lang="fr">${text(e.fr,false,{target:e.form})}</p>${audio(e.fr)}</div>${zh?`<p class="example-translation">${esc(zh)}</p>`:''}${e.note?`<p class="fine">${esc(e.note)}</p>`:''}<button class="text-btn" data-explain-text="${esc(e.fr)}">看这句的结构 ↗</button></article>`;
 }
 function disclosure(title,content){
  return content?`<details class="word-disclosure"><summary>${esc(title)}</summary>${content}</details>`:'';
 }
 function usagePage({item,meaning,sample,topic,k,entry,examples,forms,common,dictionary,key,wk,contrastGroup,familyLink}){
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
  const defaultSense=(()=>{
   if(item.senseIndex!==undefined)return item.senseIndex;
   const targetPos=item.word?.pos||'';
   const posTag=targetPos.match(/动词|名词|形容词|副词|连词|介词|代词|数词|限定词|冠词|感叹/)?.[0];
   if(!posTag||!common?.senses?.some(s=>s.pos))return 0;
   const genderTag=targetPos.match(/阳性|阴性/)?.[0];
   const exact=genderTag?common.senses.findIndex(s=>s.pos?.includes(posTag)&&s.pos?.includes(genderTag)):-1;
   if(exact>=0)return exact;
   const idx=common.senses.findIndex(s=>s.pos?.includes(posTag));
   return idx>=0?idx:0;
  })();
  const cards=uses.map((u,i)=>{
   const body=`${u.pattern?`<p class="usage-pattern" lang="fr">${text(u.pattern,false)}</p>`:''}
    ${u.detail&&!redundantText(u.title,u.detail)?`<p>${esc(u.detail)}</p>`:''}
    ${u.example?exampleCard(u.example):''}`;
   return uses.length===1?`<section class="word-sense-card"><h3>${esc(u.title)}</h3>${body}</section>`:
    `<details class="word-sense-card" data-sense-page="${i}" ${i===defaultSense?'open':''}><summary>${esc(u.title)}</summary>${body}</details>`;
  }).join('');
  const posNames={noun:'名词',verb:'动词',adj:'形容词',adv:'副词',prep:'介词',conj:'连词',pron:'代词',det:'限定词',article:'冠词',intj:'感叹词',name:'专名',phrase:'短语',proverb:'谚语',num:'数词'};
  const definitions=(dictionary||[]).map(group=>{
   const gender=group.gender?.replace('masculine','阳性').replace('feminine','阴性');
   return `<h4>${esc([posNames[group.pos]||group.pos,gender].filter(Boolean).join(' · '))}</h4><ol lang="en" data-no-lookup>${group.definitions.map(d=>`<li>${esc(d)}</li>`).join('')}</ol>`;
  }).join('');
  const bridge=common?.connection?`<p class="word-sense-bridge">${esc(common.connection)}</p>`:'';
  return `${bridge}<div class="word-sense-pages">${cards}</div>
   ${context}
   ${contrastPanel(contrastGroup||wk?.contrast,key,familyLink)}
   ${conjugationPanel(wk?.conjugation)}
   ${definitions?disclosure('同一拼写的词典释义（英）',definitions+`<p class="fine"><a href="https://en.wiktionary.org/wiki/${encodeURIComponent(key)}#French" target="_blank" rel="noopener">Wiktionary</a> · Kaikki · <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a></p>`):''}
   ${disclosure('更多例句',remaining.map(e=>exampleCard(e,e.meaning)).join(''))}
   ${disclosure('搭配与辨析',supplementary)}
   ${disclosure('词形与变位',formList)}`;
 }
 function render(item,scope='word'){
  const cleanLemma=cleanComponentLemma(item.lemma||'');
  const stemLemma=(cleanLemma||bare(item.lemma||'')).replace(/\s+(?:à|de)$/,'');
  const w=item.word||engine.byId.get(item.id)||engine.find(item.lemma)||engine.find(cleanLemma)||engine.find(stemLemma);
  const lemma=item.lemma||bare(w?.word||''),rawKey=bare(lemma);
  const hasKey=k=>Boolean(k&&(bundle.knowledge?.references?.[k]||bundle.knowledge?.refStubs?.[k]||bundle.knowledge?.entries?.[k]||bundle.lexicon[k]||bundle.details?.[k]||bundle.topicDetails?.[k]));
  const key=hasKey(rawKey)||w?rawKey:hasKey(cleanLemma)?cleanLemma:hasKey(stemLemma)?stemLemma:cleanLemma||rawKey;
  const refEntry=bundle.knowledge?.references?.[key]||bundle.knowledge?.refStubs?.[key]||null;
  const wk=bundle.knowledge?.entries?.[key]||null;
  const rootFamily=wk?.rootFamilyId?bundle.knowledge?.roots?.[wk.rootFamilyId]||null:null;
  const contrastGroup=wk?.contrastId?bundle.knowledge?.contrasts?.[wk.contrastId]||null:null;
  const k=bundle.wordLexicon?.[w?.id]||bundle.lexicon[key]||bundle.lexicon[bare(w?.word||'')];
  const topic=bundle.topicDetails?.[key],entry=bundle.details?.[key];
  const complete=bundle.wordNotes?.[w?.studyCatalog?key:w?.id||key];
  const common=bundle.commonSenses?.[key],dictionary=bundle.dictionarySenses?.[key];
  const meaning=common?common.senses.map(s=>s.meaning).join('；'):topic?.origin?topic.summary:k?.summary||w?.meaning||topic?.summary||entry?.summary||refEntry?.summary||refEntry?.meaning||item.r?.meaning||bundle.glossary[key]?.meaning;
  const pos=topic?.pos||item.r?.pos||refEntry?.pos||entry?.meanings?.find(r=>r.pos)?.pos||'';
  const ipa=topic?.ipa?.replaceAll('/','');
  const sample=item.sentence?{fr:item.sentence,form:item.r?.phrase?.text||item.r?.token}:null;
  const cards=w&&item.includePractice!==false?cardsByWord.get(w.id)||[]:[];
  const quizExamples=cards.filter(c=>c.kind!=='word'&&!c.quizOnly).map(c=>({fr:c.example,zh:c.translation}));
  const examples=[...(topic?.senses||[]),...(topic?.examples||[]),...(k?.examples||[]),...(w?.examples||[]),...(entry?.examples||[]),...(refEntry?.examples||[]),...quizExamples]
   .filter((e,i,list)=>e.fr!==sample?.fr&&list.findIndex(other=>other.fr===e.fr)===i);
  const usable = w?.studyCatalog ? examples.filter(e=>sentences(e.fr).length===1) : examples;
  const usages = w?.studyCatalog&&entry ? {...entry,contexts:entry.contexts.filter(e=>sentences(e.fr).length===1)} : entry;
  const forms=[...new Set([topic?.forms,...(k?.forms||[]),...(w?.forms||[]),...(w?.usage||[]),...(refEntry?.forms||[]),...(!topic?.forms?(entry?.forms||[]):[])].filter(Boolean))];
  const familyLink=scope==='word'?'data-help-lemma':'data-lexicon';
  const usage=usagePage({item,meaning,sample,topic,k,entry:usages,examples:usable,forms,common,dictionary,key,wk,contrastGroup,familyLink});
  const rawPos=w?.pos||k?.pos||topic?.pos||entry?.pos||pos||'';
  const rawHead=bare(w?.word||lemma).replace(/^(?:se |s')/u,'');
  const isMultiWordPhrase=/句子|整句|短语|表达|搭配|结构|谚语|\b(?:sentence|phrase|idiom|proverb)\b/iu.test(rawPos)||/\s/.test(rawHead);
  const hasRichKnowledge=!isMultiWordPhrase&&Boolean(wk?.breakdown||wk?.englishLinks?.length||wk?.memoryImage||rootFamily||wk?.derivedCollocations?.length||wk?.family?.length||refEntry?.related?.length);
  if(!showsWordOrigin(w?.word||lemma,rawPos)&&!hasRichKnowledge){
   item.panel='meaning';
   const html=`<div class="word-detail-layout word-detail-layout--single" data-word-pages><div class="word-detail-panels">${usage}</div></div>`;
   return {w,k,topic,entry,refEntry,lemma:refEntry?.lemma||lemma,meaning,pos,ipa,cards,html};
  }
  const wkFamily=wk?.family||[];
  const authoredFamily=complete?.explanation?.family||[];
  const supplementalFamily=[...new Map([
   ...(common?.family||[]),...(topic?.family||[]),...(refEntry?.related||[]),
   ...(!complete?.explanation?(k?.family||[]):[])
  ].map(f=>[bare(f.fr||f.word),f])).values()];
  const rootKeys=new Set((rootFamily?.members||[]).map(m=>bare(m.fr)));
  const seenFam=new Set();
  const family=[...wkFamily,...authoredFamily,...supplementalFamily].filter(f=>{
   const fk=bare(f.fr||f.word);
   if(!fk||fk===key||rootKeys.has(fk)||seenFam.has(fk))return false;
   seenFam.add(fk);
   return true;
  });
  const related=splitWordFamily(family.filter(f=>f.zh||f.note),[]);
  const familyPage=rootFamilyPanel(rootFamily,key,familyLink)+
   derivedCollocationsPanel(wk?.derivedCollocations,key,familyLink)+
   familyPanel(related.family,rootFamily?'更多同族与衍生':'同族与衍生',familyLink)+
   familyPanel(related.forms,'词形与用法',familyLink)+familyPanel(related.components,'组成词',familyLink)+
   familyPanel(related.related,'其他关联与表达',familyLink);
  const originBody=originPanel(topic,k,complete,common,wk);
  const originLabel=wk&&(wk.breakdown||wk.englishLinks?.length)?'词源与英语':(complete?.explanation?.origin||complete?.authoredOrigin||topic?.origin||topic?.label||k?.etym||common?.source?'词源与助记':'助记');
  const familyLabel=rootFamily?'词族与衍生':(related.family.length||wk?.derivedCollocations?.length?'衍生词':'相关词');
  const panels=[
   ['meaning','用法与例句',usage],
   ['origin',originLabel,originBody],
   ['family',familyLabel,familyPage]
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
  return {w,k,topic,entry,refEntry,lemma:refEntry?.lemma||lemma,meaning,pos,ipa,cards,html};
 }
 function syncCatalog(newCards=[]){
  for(const card of newCards){
   if(!cardsByWord.has(card.wordId))cardsByWord.set(card.wordId,[]);
   const list=cardsByWord.get(card.wordId);
   if(!list.some(c=>c.id===card.id))list.push(card);
  }
 }
 return {render,syncCatalog};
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
