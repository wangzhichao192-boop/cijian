import {bare,cleanComponentLemma,sentences,tokens,resolvePhraseComponents} from '../public/context.js';
import {emptyWordHelpData} from '../public/word-help-data.js';

function collectTexts(list,contextTarget,metaTarget=contextTarget){
 for(const text of list){
  if(!text||typeof text!=='string')continue;
  metaTarget.add(text);
  const parts=sentences(text);
  if(parts.length){
   for(const s of parts){
    contextTarget.add(s.text);
    metaTarget.add(s.text);
   }
  }else{
   contextTarget.add(text);
  }
 }
}

function phraseComponents(fr,records,engine){
 const components={};
 for(const {phrase} of records){
  if(!phrase)continue;
  const key=`${phrase.start}:${phrase.end}`;
  if(components[key])continue;
  const pieces=resolvePhraseComponents(engine,fr,phrase);
  if(pieces.length)components[key]=pieces;
 }
 return Object.keys(components).length?components:null;
}

export function buildArticleHelp(article,{articles,contexts,translations,notes,sentenceWords={},lexicon,engine}){
 const contextTexts=new Set(),metaTexts=new Set();
 const artMeta=articles[article.id]||[];
 collectTexts([article.title,...(article.paragraphs||[]),...(article.questions||[])],contextTexts,metaTexts);
 for(const p of artMeta)collectTexts((p.sentences||[]).map(s=>s.fr),contextTexts,metaTexts);
 for(const ans of article.answers||[])collectTexts([ans.fr],contextTexts,metaTexts);
 for(const item of article.exerciseItems||[]){
  collectTexts([item.fr,...(item.options||[]),item.answer?.fr,item.answer?.evidence],contextTexts,metaTexts);
 }
 const artContexts={},artTranslations={},artNotes={},artSentenceWords={},artComponents={},lexiconWithUses=new Set();
 for(const fr of contextTexts){
  if(contexts[fr]){
   artContexts[fr]=contexts[fr];
   const comp=phraseComponents(fr,contexts[fr],engine);
   if(comp)artComponents[fr]=comp;
   for(const r of contexts[fr]){
    if(r.lemma&&lexicon[r.lemma]?.uses?.length)lexiconWithUses.add(r.lemma);
    if(r.lemma&&lexicon[bare(r.lemma)]?.uses?.length)lexiconWithUses.add(bare(r.lemma));
   }
  }
 }
 for(const fr of metaTexts){
  if(translations[fr])artTranslations[fr]=translations[fr];
  if(notes[fr])artNotes[fr]=notes[fr];
  if(sentenceWords[fr])artSentenceWords[fr]=sentenceWords[fr];
 }
 return {
  id:article.id,
  article:artMeta,
  contexts:artContexts,
  translations:artTranslations,
  notes:artNotes,
  ...(Object.keys(artSentenceWords).length?{sentenceWords:artSentenceWords}:{}),
  components:artComponents,
  lexiconWithUses:[...lexiconWithUses].sort()
 };
}

export function buildTopicHelp(topicData,{data,bundle,wordKnowledge=null,extraTexts=[]}){
 const wk=wordKnowledge||bundle.knowledge||null;
 const out=emptyWordHelpData();
 if(wk)out.knowledge={entries:Object.create(null),references:Object.create(null),roots:Object.create(null),contrasts:Object.create(null)};
 const targetLemmas=new Set((topicData.words||[]).map(w=>bare(w.fr)));
 const words=new Map(data.words.map(word=>[word.id,word]));
 const targetWordIds=new Set(data.words.filter(w=>targetLemmas.has(bare(w.word))).map(w=>w.id));

 function addTranslations(value){
  if(!value||typeof value!=='object')return;
  const fr=value.fr;
  if(fr&&bundle.translations[fr])out.translations[fr]=bundle.translations[fr];
  for(const part of Object.values(value))addTranslations(part);
 }

 for(const field of ['lexicon','wordLexicon','glossary','details','topicDetails','commonSenses','dictionarySenses','wordNotes']){
  for(const [key,value] of Object.entries(bundle[field]||{})){
   const word=words.get(key);
   const match=targetWordIds.has(key)||targetLemmas.has(bare(word?.word||key));
   if(!match)continue;
   out[field][key]=field==='wordNotes'
    ?{explanation:value.explanation,authoredOrigin:value.authoredOrigin,sourceUrl:value.sourceUrl}
    :value;
   if(field!=='wordNotes')addTranslations(value);
  }
 }
 if(wk){
  for(const lemma of targetLemmas){
   const entry=wk.entries?.[lemma];
   if(entry){
    out.knowledge.entries[lemma]=entry;
    if(entry.rootFamilyId&&wk.roots?.[entry.rootFamilyId])out.knowledge.roots[entry.rootFamilyId]=wk.roots[entry.rootFamilyId];
    if(entry.contrastId&&wk.contrasts?.[entry.contrastId])out.knowledge.contrasts[entry.contrastId]=wk.contrasts[entry.contrastId];
   }
   const ref=wk.references?.[lemma];
   if(ref){
    out.knowledge.references[lemma]=ref;
    addTranslations(ref.examples);
   }
  }
 }
 for(const word of data.words){
  if(targetWordIds.has(word.id))addTranslations(word.examples);
 }
 for(const card of data.cards){
  if(targetWordIds.has(card.wordId)&&!card.quizOnly&&card.kind!=='word'){
   addTranslations({fr:card.example});
  }
 }
 const texts=new Set();
 collectTexts(extraTexts,texts);
 for(const fr of texts){
  if(bundle.translations[fr])out.translations[fr]=bundle.translations[fr];
 }
 const families=[
  ...['lexicon','wordLexicon','topicDetails','commonSenses'].flatMap(field=>Object.values(out[field]).flatMap(value=>value.family||[])),
  ...Object.values(out.wordNotes).flatMap(value=>value.explanation?.family||[]),
  ...(out.knowledge?[
   ...Object.values(out.knowledge.roots).flatMap(r=>r.members||[]),
   ...Object.values(out.knowledge.contrasts).flatMap(c=>c.items||[]),
   ...Object.values(out.knowledge.references).flatMap(r=>r.related||[]),
   ...Object.values(out.knowledge.entries).flatMap(e=>[
    ...(e.derivedCollocations||[]).map(c=>({word:c.word})),
    ...(e.family||[]),
    ...(e.contrast?.items||[]),
   ]),
  ]:[])
 ];
 const relatedKeysFor=raw=>{
  const stripped=(raw||'').trim().replace(/\s*[（(][^）)]*[）)]\s*$/,'').replace(/\s*\+\s*(?:不定式|名词|从句|动词|infinitif|inf\.?|n\.?).*$/i,'').trim();
  const cleaned=cleanComponentLemma(stripped);
  const stem=(cleaned||bare(stripped)).replace(/\s+(?:à|de)$/,'');
  const out=[bare(raw||''),bare(stripped),cleaned,stem].filter(Boolean);
  const unrefl=stem.replace(/^(?:se |s['’])/,'');
  if(unrefl&&unrefl!==stem)out.push(unrefl);
  if(/^des\s+/i.test(stem)){
   const noDes=stem.replace(/^des\s+/i,'');
   out.push(noDes,noDes.replace(/s$/,''));
  }
  if(/^les\s+/i.test(stripped))out.push(stem.replace(/s$/,''));
  if(stripped.includes('/'))for(const p of stripped.split(/\s*\/\s*/))if(bare(p))out.push(bare(p));
  if(/^[a-zà-ÿœ'-]+,\s*[a-zà-ÿœ'-]+$/i.test(stripped))out.push(bare(stripped.split(/,\s*/)[0]));
  return out;
 };
 out.relatedEntries=[...new Set(families.flatMap(word=>relatedKeysFor(word.fr||word.word)))].filter(key=>bundle.lexicon[key]||bundle.details[key]||bundle.topicDetails[key]||wk?.references?.[key]||wk?.entries?.[key]);
 return out;
}
