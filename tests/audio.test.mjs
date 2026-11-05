import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {notes,cats,shop} from '../public/relax.js';
import {bare} from '../public/context.js';
const data=JSON.parse(fs.readFileSync(new URL('../public/data.json',import.meta.url)));
const deferred=new Set(JSON.parse(fs.readFileSync(new URL('../scripts/deferred-word-audio.json',import.meta.url))).texts);
const index=()=>JSON.parse(fs.readFileSync(new URL('../public/audio-index.json',import.meta.url))).recordings;
test('all displayed dictionary examples have saved sentence audio',()=>{
 const reader=JSON.parse(fs.readFileSync(new URL('../public/reader-data.json',import.meta.url)));
 const recordings=index();
 const texts=[...data.words.flatMap(w=>(w.examples||[]).map(e=>e.fr)),...[...Object.values(reader.lexicon),...Object.values(reader.wordLexicon||{})].flatMap(k=>k.examples.map(e=>e.fr))];
 for(const text of texts)assert.ok(recordings[text]||deferred.has(text),`Unrecorded example: ${text}`);
 for(const k of Object.values(reader.lexicon)){const heading=data.words.find(w=>bare(w.word)===bare(k.lemma))?.word||k.lemma;assert.ok(recordings[heading]||deferred.has(heading),`Unrecorded dictionary heading: ${heading}`);}
});
test('all existing audio buttons and reading articles have saved recordings',()=>{
 const recordings=index();
 // Newly authored quiz-only sentences may have no recording by user request.
 const texts=[...data.words.map(w=>w.word),...data.cards.filter(c=>!c.quizOnly).map(c=>c.example),...data.articles.filter(a=>a.audioStatus!=='pending').map(a=>a.paragraphs.join('\n\n')),...notes.map(n=>n[1]),...cats.map(c=>c[0]),...shop.map(s=>s.fr)];
 for(const text of texts)assert.ok(recordings[text]||deferred.has(text)&&!data.articles.some(a=>a.paragraphs.join("\n\n")===text),`Missing recording: ${text.slice(0,60)}`);
});
test('audio assets exist and word segments have valid, non-overlapping boundaries',()=>{
 const groups=new Map();
 for(const [text,r] of Object.entries(index())){
  assert.match(r.src,/^audio\/[a-f0-9]{20}\.(?:mp3|m4a)$/);
  assert.ok(fs.statSync(new URL('../public/'+r.src,import.meta.url)).size>1000);
  if(r.start!==undefined){assert.ok(Number.isFinite(r.start)&&Number.isFinite(r.end)&&r.start>=0&&r.end>r.start,text);if(r.clipKind!=='book-sentence'){if(!groups.has(r.src))groups.set(r.src,[]);groups.get(r.src).push(r);}}
 }
 for(const segments of groups.values()){
  segments.sort((a,b)=>a.start-b.start);
  for(let i=1;i<segments.length;i++)assert.ok(segments[i].start>=segments[i-1].end,`Overlapping words in ${segments[i].src}`);
 }
});
