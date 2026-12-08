import {bare,cleanComponentLemma} from '../public/context.js';
import {emptyWordHelpData,wordHelpShard,wordHelpShardCount} from '../public/word-help-data.js';

function relatedKeysFor(raw=''){
 const keys=[];
 const add=s=>{const k=bare(s||'');if(k)keys.push(k);};
 const stripped=raw.trim().replace(/\s*[（(][^）)]*[）)]\s*$/,'').replace(/\s*\+\s*(?:不定式|名词|从句|动词|infinitif|inf\.?|n\.?).*$/i,'').trim();
 add(raw);
 add(stripped);
 const cleaned=cleanComponentLemma(stripped);
 if(cleaned)keys.push(cleaned);
 const stem=(cleaned||bare(stripped)).replace(/\s+(?:à|de)$/,'');
 if(stem)keys.push(stem);
 const unrefl=stem.replace(/^(?:se |s['’])/,'');
 if(unrefl&&unrefl!==stem)keys.push(unrefl);
 if(/^des\s+/i.test(stem)){
  const noDes=stem.replace(/^des\s+/i,'');
  keys.push(noDes,noDes.replace(/s$/,''));
 }
 if(/^les\s+/i.test(stripped))keys.push(stem.replace(/s$/,''));
 if(stripped.includes('/'))for(const p of stripped.split(/\s*\/\s*/))add(p);
 if(/^[a-zà-ÿœ'-]+,\s*[a-zà-ÿœ'-]+$/i.test(stripped))add(stripped.split(/,\s*/)[0]);
 return keys;
}

export function buildWordHelpShards(data,bundle,wordKnowledge=null){
 const wk=wordKnowledge||bundle.knowledge||null;
 const shards=Array.from({length:wordHelpShardCount},()=>{
  const s=emptyWordHelpData();
  if(wk)s.knowledge={entries:Object.create(null),references:Object.create(null),roots:Object.create(null),contrasts:Object.create(null)};
  return s;
 });
 const words=new Map(data.words.map(word=>[word.id,word]));
 function addTranslations(shard,value){
  if(!value||typeof value!=='object')return;
  const fr=value.fr;
  if(fr&&bundle.translations[fr])shard.translations[fr]=bundle.translations[fr];
  for(const part of Object.values(value))addTranslations(shard,part);
 }
 for(const field of ['lexicon','wordLexicon','glossary','details','topicDetails','commonSenses','dictionarySenses','wordNotes']){
  for(const [key,value] of Object.entries(bundle[field]||{})){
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
 if(wk){
  for(const [key,entry] of Object.entries(wk.entries||{})){
   const shard=shards[wordHelpShard(key)];
   shard.knowledge.entries[key]=entry;
   if(entry.rootFamilyId&&wk.roots?.[entry.rootFamilyId]){
    shard.knowledge.roots[entry.rootFamilyId]=wk.roots[entry.rootFamilyId];
   }
   if(entry.contrastId&&wk.contrasts?.[entry.contrastId]){
    shard.knowledge.contrasts[entry.contrastId]=wk.contrasts[entry.contrastId];
   }
  }
  for(const [key,ref] of Object.entries(wk.references||{})){
   const shard=shards[wordHelpShard(key)];
   shard.knowledge.references[key]=ref;
   addTranslations(shard,ref.examples);
  }
 }
 const knownEntry=key=>Boolean(
  bundle.lexicon?.[key]||bundle.details?.[key]||bundle.topicDetails?.[key]||
  wk?.references?.[key]||wk?.entries?.[key]
 );
 for(const shard of shards){
  const families=[
   ...['lexicon','wordLexicon','topicDetails','commonSenses'].flatMap(field=>Object.values(shard[field]).flatMap(value=>value.family||[])),
   ...Object.values(shard.wordNotes).flatMap(value=>value.explanation?.family||[]),
   ...(shard.knowledge?[
    ...Object.values(shard.knowledge.roots).flatMap(r=>r.members||[]),
    ...Object.values(shard.knowledge.contrasts).flatMap(c=>c.items||[]),
    ...Object.values(shard.knowledge.references).flatMap(r=>r.related||[]),
    ...Object.values(shard.knowledge.entries).flatMap(e=>[
     ...(e.derivedCollocations||[]).map(c=>({word:c.word})),
     ...(e.family||[]),
     ...(e.contrast?.items||[]),
    ]),
   ]:[])
  ];
  shard.relatedEntries=[...new Set(families.flatMap(word=>relatedKeysFor(word.fr||word.word)))].filter(knownEntry);
 }
 return shards;
}

export function buildLookupIndex({data,bundle,wordKnowledge,enrollableKeys=[]}){
 const refs=Object.create(null);
 for(const [key,ref] of Object.entries(wordKnowledge?.references||{})){
  if(!ref?.lemma)continue;
  refs[key]=[ref.lemma,ref.pos||'',ref.summary||ref.meaning||''];
 }
 const surface=Object.create(null);
 for(const [form,row] of Object.entries(wordKnowledge?.surfaceMap||{})){
  if(!row?.lemma)continue;
  const pos=row.pos||'',meaning=row.meaning||'';
  const rk=bare(row.lemma);
  const ref=refs[rk];
  if(ref&&ref[0]===row.lemma&&ref[1]===pos&&ref[2]===meaning){
   if(!row.reason)surface[form]=rk;
   else if(row.reason===`句中形式 ${form} → ${row.lemma}`)surface[form]=[rk];
   else surface[form]=[rk,row.reason];
  }else{
   surface[form]=row.reason?[row.lemma,pos,meaning,row.reason]:[row.lemma,pos,meaning];
  }
 }
 const dataKeys=new Set((data.words||[]).map(w=>bare(w.word)));
 const known=new Set();
 for(const map of [bundle.lexicon,bundle.details,bundle.topicDetails,wordKnowledge?.entries]){
  for(const key of Object.keys(map||{})){
   if(!refs[key]&&!dataKeys.has(key))known.add(key);
  }
 }
 return {
  v:1,
  surface,
  refs,
  known:[...known].sort(),
  enrollable:[...new Set(enrollableKeys)].sort(),
 };
}
