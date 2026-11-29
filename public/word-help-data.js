import {bare} from './context.js?v=20261129-comp1';

export const wordHelpFields=['lexicon','wordLexicon','glossary','details','topicDetails','commonSenses','dictionarySenses','wordNotes','translations'];
export const wordHelpShardCount=64;

export function wordHelpShard(lemma){
 let hash=0;
 for(const letter of bare(lemma))hash=Math.imul(31,hash)+letter.codePointAt(0)|0;
 return (hash>>>0)%wordHelpShardCount;
}

export function emptyWordHelpData(){
 return Object.fromEntries(wordHelpFields.map(field=>[field,Object.create(null)]));
}
