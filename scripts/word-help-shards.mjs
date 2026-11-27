import {bare} from '../public/context.js';
import {emptyWordHelpData,wordHelpShard,wordHelpShardCount} from '../public/word-help-data.js';

export function buildWordHelpShards(data,bundle){
 const shards=Array.from({length:wordHelpShardCount},emptyWordHelpData);
 const words=new Map(data.words.map(word=>[word.id,word]));
 function addTranslations(shard,value){
  if(!value||typeof value!=='object')return;
  const fr=value.fr;
  if(fr&&bundle.translations[fr])shard.translations[fr]=bundle.translations[fr];
  for(const part of Object.values(value))addTranslations(shard,part);
 }
 for(const field of ['lexicon','wordLexicon','glossary','details','topicDetails','commonSenses','dictionarySenses','wordNotes']){
  for(const [key,value] of Object.entries(bundle[field])){
   const lemma=words.get(key)?.word||key;
   const shard=shards[wordHelpShard(lemma)];
   shard[field][key]=field==='wordNotes'
    ?{explanation:value.explanation,authoredOrigin:value.authoredOrigin,sourceUrl:value.sourceUrl}
    :value;
   if(field!=='wordNotes')addTranslations(shard,value);
  }
 }
 for(const word of data.words)addTranslations(shards[wordHelpShard(word.word)],word.examples);
 for(const card of data.cards){
  const word=words.get(card.wordId);
  if(word&&!card.quizOnly&&card.kind!=='word')addTranslations(shards[wordHelpShard(word.word)],{fr:card.example});
 }
 for(const shard of shards){
  const families=[
   ...['lexicon','wordLexicon','topicDetails','commonSenses'].flatMap(field=>Object.values(shard[field]).flatMap(value=>value.family||[])),
   ...Object.values(shard.wordNotes).flatMap(value=>value.explanation?.family||[])
  ];
  shard.relatedEntries=[...new Set(families.map(word=>bare(word.fr||word.word)))].filter(key=>bundle.lexicon[key]||bundle.details[key]||bundle.topicDetails[key]);
 }
 return shards;
}
