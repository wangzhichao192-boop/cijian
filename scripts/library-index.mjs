import {bare} from '../public/context.js';
import {libraryQuery} from '../public/library-search.js';

export function buildLibraryIndex(words, reader, engine) {
 const extra={...reader.details,...reader.lexicon};
 for (const [key,record] of Object.entries(reader.topicDetails)) {
  extra[key]={...extra[key],...record,lemma:record.name};
 }
 const formsByLemma=new Map();
 for (const [form,row] of Object.entries(reader.glossary)) {
  if (!row.lemma) continue;
  const key=bare(row.lemma);
  if (!formsByLemma.has(key)) formsByLemma.set(key,[]);
  formsByLemma.get(key).push(form);
 }
 function guideForms(record) {
  const forms=record?.forms;
  return Array.isArray(forms) ? forms : (forms||'').split(/\s+[·→]\s+/u);
 }
 function row(lemma, summary, pos, aliases, searchable, id) {
  const head=libraryQuery(lemma),key=libraryQuery(bare(lemma));
  const senses=reader.commonSenses?.[bare(lemma)]?.senses;
  if(senses){
   const posTag=(pos||'').match(/动词|名词|形容词|副词|连词|介词|代词|数词|限定词|冠词|感叹/)?.[0];
   const genderTag=(pos||'').match(/阳性|阴性/)?.[0];
   const ordered=posTag&&senses.some(s=>s.pos)
    ?[...senses].sort((a,b)=>{
     const score=s=>(s.pos?.includes(posTag)?2:0)+(genderTag&&s.pos?.includes(genderTag)?1:0);
     return score(b)-score(a);
    })
    :senses;
   summary=ordered.map(s=>s.meaning).join('；');
  }
  const available=[...new Set(aliases.filter(Boolean).map(libraryQuery))].filter(form=>form!==head && form!==key);
  return {lemma,summary,pos:pos||'',head,key,aliases:available,search:libraryQuery([lemma,summary,id,...searchable].filter(Boolean).join(' ')),...(id?{id}:{})};
 }
 return [
  ...words.map(word=>{
   const key=bare(word.word);
   const own=reader.wordLexicon[word.id],topic=reader.topicDetails[key],general=reader.lexicon[key];
   return row(word.word,topic?.origin?topic.summary:word.meaning,word.pos,
    [...engine.aliases(word.word).split(' '),...guideForms(own),...guideForms(topic),...(formsByLemma.get(key)||[])],
    [word.meaning,general?.summary,...(topic?.senses||[]).map(s=>s.meaning)],word.id);
  }),
  ...Object.entries(extra).filter(([key])=>!engine.find(key)).map(([key,record])=>
   row(record.lemma||key,record.summary,record.pos,
    [...guideForms(record),...(formsByLemma.get(key)||[])],
    [...(record.senses||[]).map(s=>s.meaning),...(record.meanings||[]).map(s=>s.meaning)]))
 ];
}
