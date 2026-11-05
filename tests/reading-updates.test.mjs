import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {makeContextEngine} from '../public/context.js';
const data=JSON.parse(fs.readFileSync(new URL('../public/data.json',import.meta.url))),reader=JSON.parse(fs.readFileSync(new URL('../public/reader-data.json',import.meta.url))),engine=makeContextEngine(data,reader.glossary,reader.lexicon,reader.curated);
test('reading05 distinguishes neutral ce, tonic elle, noun annonce and state état',()=>{
 for(const [fr,token,id] of [
 ['Il reste encore plusieurs livres, mais ce ne sont plus tous les mêmes.','ce','V1283'],
 ['Elle se rend compte que ce livre n’est pas à elle.','ce','V0118'],
 ['Elle se rend compte que ce livre n’est pas à elle.','elle','V0271'],
 ['Nora affiche une annonce : « Ces livres sont gratuits.','annonce','V1285'],
 ['Ils décident de laisser la boîte sur la table et de regarder chaque samedi si tout est en bon état.','état','V1284']]){
 const at=token==='elle'?fr.lastIndexOf(token):fr.indexOf(token);assert.equal(engine.resolve(fr,token,at).wordId,id);
 }
});
test('every recall question has a reviewed bilingual answer tied to unchanged source',()=>{
 const source=JSON.parse(fs.readFileSync(new URL('../scripts/reading-answers.json',import.meta.url)));
 for(const a of data.articles.filter(a=>a.questions.length)){
 assert.deepEqual(a.paragraphs,source[a.id].paragraphs);assert.deepEqual(a.questions,source[a.id].questions);assert.equal(a.answers.length,a.questions.length);
 for(const x of a.answers)assert.ok(x.fr&&x.zh);
 }
});
test('reading completion preserves the reported difficulties without grading supplied answers',()=>{
 const e=data.reviewEvents.filter(e=>e.sessionId==='R005-20261025');assert.ok(e.length>70);
 for(const [id,outcome]of [['V0395-meaning-01','forgot'],['V0271-tonic-01','forgot'],['V1283-01','assisted']])assert.equal(e.find(x=>x.senseId===id).outcome,outcome);
 for(const x of e){assert.equal(x.correct,undefined);assert.equal(x.choice,undefined);}
});
test('each paragraph jump uses reviewed times belonging to that exact recording and text',()=>{
 const timing=JSON.parse(fs.readFileSync(new URL('../scripts/reading-audio-timings.json',import.meta.url))),recordings=JSON.parse(fs.readFileSync(new URL('../public/audio-index.json',import.meta.url))).recordings;
 for(const a of data.articles.filter(a=>a.audioStatus!=='pending')){const r=recordings[a.paragraphs.join('\n\n')],t=timing[a.id];assert.deepEqual(t.paragraphs,a.paragraphs);assert.equal(r.src,t.src);assert.deepEqual(r.paragraphStarts,t.paragraphStarts);assert.equal(r.paragraphStarts.length,a.paragraphs.length);assert.equal(r.paragraphStarts[0],0);for(let i=1;i<r.paragraphStarts.length;i++)assert.ok(r.paragraphStarts[i]>r.paragraphStarts[i-1]&&r.paragraphStarts[i]<t.duration);}
});
