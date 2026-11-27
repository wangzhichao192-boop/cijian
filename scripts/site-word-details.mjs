import fs from 'node:fs';
import {bare, normalizeForm, sentences, tokens} from '../public/context.js';

const read = name => JSON.parse(fs.readFileSync(new URL('../'+name,import.meta.url),'utf8'));
const hasChinese = zh => /\p{Script=Han}/u.test(zh||'');
const keyOf = lemma => bare(lemma);

export function buildSiteWordDetails({engine, glossary, lexicon, contexts, translations, sources, exampleOnlyForms=new Set()}) {
 const entries = new Map();
 const rowFor = lemma => {
  const key = keyOf(lemma);
  if (!entries.has(key)) entries.set(key,{lemma,gloss:new Map(),forms:new Set(),examples:new Map()});
  return entries.get(key);
 };
 const topicDetails = {};
 for (const [topic,label] of [['body-parts','身体部位'],['kitchen','烹饪与厨房']]) {
  for (const word of read('public/topics/'+topic+'.json').words) {
   const key=keyOf(word.fr);
   topicDetails[key] = {name:word.fr,summary:word.zh,ipa:word.ipa,
    forms:word.forms,uses:word.usage,examples:word.examples,family:word.family,
    memory:word.memory,english:word.english,pronunciation:word.pronunciation,
    note:word.tip,contrast:word.contrast,explanation:word.etymology,references:word.sources,label};
  }
 }
 for (const [lemma, detail] of Object.entries(read('scripts/supplemental-word-details.json'))) {
  const key=keyOf(lemma);
  topicDetails[key] = {...topicDetails[key],...detail};
 }
 const collect = (fr, result, zh) => {
  if (result.wordId || !result.known || !result.lemma || !hasChinese(result.meaning)) return;
  if (exampleOnlyForms.has(normalizeForm(result.token))) return;
  const key=keyOf(result.lemma);
  if (lexicon[key]) return;
  const entry=rowFor(result.lemma), form=result.phrase?.text||result.token;
  entry.gloss.set(result.meaning, result.pos||'');
  entry.forms.add(form);
  if (!hasChinese(zh) || tokens(fr).length<3 || fr===form || /;\s*[A-D][.]$/.test(fr) || /^[A-D][.]\s/.test(fr)) return;
  const example={fr,zh,form,meaning:result.meaning,...(result.reason?{note:result.reason}:{})};
  const previous=entry.examples.get(fr);
  if (!previous || form.length>previous.form.length) entry.examples.set(fr, example);
 };
 for (const [fr, rows] of Object.entries(contexts)) {
  for (const row of rows) collect(fr,row,translations[fr]);
 }
 for (const {fr} of sources) {
  if (contexts[fr]) continue;
  for (const token of tokens(fr)) collect(fr,engine.resolve(fr,token.text,token.start),translations[fr]);
 }
 for (const [form, info] of Object.entries(glossary)) {
  const key=keyOf(info.lemma||form), entry=entries.get(key);
  if (!entry) continue;
  if (hasChinese(info.meaning) && form===key) entry.gloss.set(info.meaning,info.pos||'');
  if (form!==key && normalizeForm(info.lemma||'')===key) entry.forms.add(form);
 }
 const details = {};
 for (const [key, entry] of entries) {
  const authored=topicDetails[key];
  const head=glossary[key];
  const candidates=[...entry.examples.values()].sort((a,b)=>
   Number(!/[.!?…]$/u.test(a.fr))-Number(!/[.!?…]$/u.test(b.fr))||
   sentences(a.fr).length-sentences(b.fr).length||a.fr.length-b.fr.length);
  const chosen=[];
  for(const example of candidates) if(chosen.length<3&&!chosen.some(e=>e.meaning===example.meaning)) chosen.push(example);
  for(const example of candidates) if(chosen.length<3&&!chosen.includes(example)) chosen.push(example);
  const meanings=[...entry.gloss].map(([meaning,pos])=>({meaning,pos:/辅助词典/.test(pos)?'':pos}));
  const summary=authored?.summary||(hasChinese(head?.meaning)?head.meaning.split('｜').at(-1):meanings[0].meaning);
  const forms=[...new Set([...entry.forms].map(form=>form===form.toUpperCase()?form:form.replace(/^\p{Lu}/u,l=>l.toLocaleLowerCase('fr'))))].filter(form=>normalizeForm(form)!==key).slice(0,16);
  const byMeaning=new Map();
  for(const example of candidates)if(!byMeaning.has(example.meaning))byMeaning.set(example.meaning,example);
  const contexts=[...byMeaning.values()];
  details[key]={lemma:authored?.name||entry.lemma,summary,meanings,forms,examples:chosen,contexts};
 }
 const added=fs.readFileSync(new URL('encounter-examples.tsv',import.meta.url),'utf8').trim().split('\n');
 for(const row of added){
  const [lemma,fr,zh]=row.split('|'), key=keyOf(lemma);
  if(!fr||!hasChinese(zh))throw Error('Invalid encounter example: '+row);
  const entry=details[key];
  if(!entry)throw Error('Example without encounter entry: '+lemma);
  if(!entry.examples.some(e=>e.fr===fr))entry.examples.unshift({fr,zh});
 }
 for(const [key,entry] of Object.entries(details)) {
  if(!entry.contexts.length&&entry.examples.length)entry.contexts=entry.examples.map(e=>({...e,meaning:entry.summary}));
  if(!entry.examples.length&&!topicDetails[key]?.examples?.length&&!topicDetails[key]?.senses?.length)throw Error('Missing bilingual encounter example: '+entry.lemma);
 }
 return {details, topicDetails, addedExamples:added.length};
}
