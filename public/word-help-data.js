import {bare} from './context.js?v=20261129-comp1';

export const wordHelpFields=['lexicon','wordLexicon','glossary','details','topicDetails','commonSenses','dictionarySenses','wordNotes','translations'];
export const wordHelpShardCount=64;

export function wordHelpShard(lemma){
 let hash=0;
 for(const letter of bare(lemma))hash=Math.imul(31,hash)+letter.codePointAt(0)|0;
 return (hash>>>0)%wordHelpShardCount;
}

export function studyShardId(wordId=''){
 const raw=String(wordId||'');
 const key=(raw.startsWith('gloss:')?raw.slice(6):raw).normalize('NFC').toLocaleLowerCase('fr').replaceAll('’',"'").trim();
 let hash=0;
 for(const letter of key)hash=Math.imul(31,hash)+letter.codePointAt(0)|0;
 return (hash>>>0)%wordHelpShardCount;
}

export function emptyWordHelpData(){
 return Object.fromEntries(wordHelpFields.map(field=>[field,Object.create(null)]));
}

export function emptyKnowledgeBundle(){
 return {
  version:1,
  roots:Object.create(null),
  contrasts:Object.create(null),
  entries:Object.create(null),
  references:Object.create(null),
  refStubs:Object.create(null),
  surfaceMap:Object.create(null),
  enrollable:new Set(),
 };
}

export function expandLookupIndex(compact){
 const out=emptyKnowledgeBundle();
 if(!compact||typeof compact!=='object')return {knowledge:out,knownKeys:[]};
 for(const [key,row] of Object.entries(compact.refs||{})){
  if(!Array.isArray(row)||!row[0])continue;
  out.refStubs[key]={lemma:row[0],pos:row[1]||'',meaning:row[2]||''};
 }
 for(const [form,row] of Object.entries(compact.surface||{})){
  if(typeof row==='string'){
   const ref=out.refStubs[row];
   if(ref)out.surfaceMap[form]={lemma:ref.lemma,pos:ref.pos,meaning:ref.meaning};
   continue;
  }
  if(!Array.isArray(row)||!row[0])continue;
  if(row.length<=2){
   const ref=out.refStubs[row[0]];
   if(ref)out.surfaceMap[form]={lemma:ref.lemma,pos:ref.pos,meaning:ref.meaning,reason:row[1]||`句中形式 ${form} → ${ref.lemma}`};
   continue;
  }
  out.surfaceMap[form]={lemma:row[0],pos:row[1]||'',meaning:row[2]||'',...(row[3]?{reason:row[3]}:{})};
 }
 for(const key of compact.enrollable||[])out.enrollable.add(key);
 const knownKeys=[...Object.keys(out.refStubs),...(compact.known||[])];
 return {knowledge:out,knownKeys};
}
