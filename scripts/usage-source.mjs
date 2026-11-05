// Authored dictionary knowledge, indexed by stable word ID, never review evidence.
import fs from 'node:fs';
import {bare} from '../public/context.js';

export function loadWordUsage(words, curated) {
 const authored={};
 for(const file of ['lexicon-usage-a.json','lexicon-usage-b.json','lexicon-usage-c.json']) {
  const entries=JSON.parse(fs.readFileSync(new URL(file,import.meta.url),'utf8'));
  for(const [id,k] of Object.entries(entries)) {
   if(authored[id])throw Error('Duplicate dictionary ID: '+id);
   authored[id]=k;
  }
 }
 for(const entry of JSON.parse(fs.readFileSync(new URL('book-reference-source.json',import.meta.url),'utf8')))authored[entry.id]=entry.usage;
 const known=new Set(words.map(w=>w.id)),result={};
 for(const id of Object.keys(authored))if(!known.has(id))throw Error('Unknown dictionary ID: '+id);
 for(const w of words) {
  const original=curated[bare(w.word)],entry=authored[w.id]||original;
  if(!entry)throw Error('Missing authored usage: '+w.id+' '+w.word);
  const k=structuredClone(entry);
  if(!k.summary?.trim()||!k.uses?.length||!k.memory?.trim())throw Error('Incomplete usage: '+w.id);
  for(const u of k.uses)if(!u.title?.trim()||!u.pattern?.trim()||!u.explain?.trim())throw Error('Incomplete construction: '+w.id);
  if(!Array.isArray(k.forms))throw Error('Invalid forms: '+w.id);
  if(authored[w.id]&&(!k.examples?.length||k.examples.some(e=>!e.fr?.trim()||!e.zh?.trim())))throw Error('Missing bilingual example: '+w.id);
  k.wordIds=[w.id];
  result[w.id]=k;
 }
 return result;
}
