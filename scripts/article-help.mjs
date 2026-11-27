import {bare,sentences,tokens} from '../public/context.js';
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
  const words=tokens(phrase.text);
  if(words.length>1)components[key]=words.slice(0,5).map(token=>engine.resolve(fr,token.text,phrase.start+token.start,{components:true}));
 }
 return Object.keys(components).length?components:null;
}

export function buildArticleHelp(article,{articles,contexts,translations,notes,lexicon,engine}){
 const contextTexts=new Set(),metaTexts=new Set();
 const artMeta=articles[article.id]||[];
 collectTexts([article.title,...(article.paragraphs||[]),...(article.questions||[])],contextTexts,metaTexts);
 for(const p of artMeta)collectTexts((p.sentences||[]).map(s=>s.fr),contextTexts,metaTexts);
 for(const ans of article.answers||[])collectTexts([ans.fr],contextTexts,metaTexts);
 for(const item of article.exerciseItems||[]){
  collectTexts([item.fr,...(item.options||[]),item.answer?.fr,item.answer?.evidence],contextTexts,metaTexts);
 }
 const artContexts={},artTranslations={},artNotes={},artComponents={},lexiconWithUses=new Set();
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
 }
 return {
  id:article.id,
  article:artMeta,
  contexts:artContexts,
  translations:artTranslations,
  notes:artNotes,
  components:artComponents,
  lexiconWithUses:[...lexiconWithUses].sort()
 };
}

export function buildTopicHelp(topicData,{data,bundle,extraTexts=[]}){
 const out=emptyWordHelpData();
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
  ...Object.values(out.wordNotes).flatMap(value=>value.explanation?.family||[])
 ];
 out.relatedEntries=[...new Set(families.map(word=>bare(word.fr||word.word)))].filter(key=>bundle.lexicon[key]||bundle.details[key]||bundle.topicDetails[key]);
 return out;
}
