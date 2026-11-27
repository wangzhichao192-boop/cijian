import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import path from 'node:path';
import {dayKey,normalize,makeRound,mistakeIds,firstToday,validateBackup,mergeBackup,emptyState} from '../public/core.js';
import {resolveStudyRoot} from '../scripts/study-paths.mjs';
const data=JSON.parse(readFileSync(new URL('../public/data.json',import.meta.url)));
const card=data.cards[0];
const event=(id,correct,at='2026-10-16T02:00:00.000Z')=>({id,sessionId:'test',cardId:card.id,wordId:card.wordId,at,choice:correct?card.answer:card.distractors[0],correct,type:'contextual-meaning-choice'});
test('complete snapshot and all questions reference existing words with four distinct choices',()=>{
  let vocabPath=null;try{vocabPath=path.join(resolveStudyRoot(),'单词库.md');}catch{}
  if(vocabPath&&existsSync(vocabPath)){const source=readFileSync(vocabPath,'utf8');assert.deepEqual(data.words.filter(w=>!w.referenceOnly).map(w=>w.id),[...source.matchAll(/^### .+ · (V\d+)/gm)].map(m=>m[1]));}
  assert.ok(data.cards.length>=80);
  assert.equal(new Set(data.words.map(w=>w.id)).size,data.words.length);
  assert.deepEqual(new Set(data.cards.map(c=>c.wordId)),new Set(data.words.map(w=>w.id)),'Every learned vocabulary entry needs a usable quiz');
  for(const c of data.cards){assert.ok(data.words.some(w=>w.id===c.wordId));assert.ok(c.example.toLowerCase().includes(c.target.toLowerCase()));assert.equal(new Set([c.answer,...c.distractors]).size,4);assert.ok(c.translation);}
});
test('search tolerates accents, ligatures, apostrophes and case',()=>{assert.equal(normalize('ŒUVRE ÉTÉ l’été'),"oeuvre ete l'ete");});
test('calendar uses Shanghai boundary',()=>{assert.equal(dayKey(new Date('2026-10-15T16:01:00Z')),'2026-10-16');});
test('daily topics filter the same stable shared hundred rather than creating another allowance',()=>{const opts={seed:'2026-10-16',topic:'表达辨析'};const all=makeRound(data.cards,{seed:opts.seed}),a=makeRound(data.cards,opts);assert.ok(all.length<=100);assert.ok(all.length>10);assert.equal(new Set(a).size,a.length);assert.deepEqual(a,makeRound(data.cards,opts));assert.ok(a.every(id=>all.includes(id)&&data.cards.find(c=>c.id===id).group===opts.topic));});
test('mistakes only use latest actual result, while today stats preserve first answer',()=>{const events=[event('a',false),event('b',true,'2026-10-16T03:00:00.000Z')];assert.equal(mistakeIds(events).size,0);assert.equal(firstToday(events,'2026-10-16').length,1);assert.equal(firstToday(events,'2026-10-16')[0].correct,false);assert.equal(mistakeIds([events[0]]).size,1);});
test('favorite and mistake rounds never add unrelated words',()=>{assert.deepEqual(makeRound(data.cards,{mode:'favorites',favorites:[card.wordId]}),[card.id]);assert.deepEqual(makeRound(data.cards,{mode:'mistakes',events:[event('a',false)]}),[card.id]);assert.deepEqual(makeRound(data.cards,{mode:'mistakes',events:[]}),[]);});
test('backup import is idempotent and retains wrong attempts',()=>{const backup=validateBackup({version:1,events:[event('a',false)],favorites:[card.wordId]},data.cards,data.words);const once=mergeBackup(emptyState(),backup);const twice=mergeBackup(once,backup);assert.equal(twice.events.length,1);assert.equal(twice.events[0].correct,false);assert.deepEqual(twice.favorites,[card.wordId]);});
test('invalid scores, unknown words and duplicate ID conflicts rejected without mutation',()=>{assert.throws(()=>validateBackup({version:1,events:[{...event('a',false),correct:true}],favorites:[]},data.cards,data.words));assert.throws(()=>validateBackup({version:1,events:[],favorites:['V9999']},data.cards,data.words));const state={...emptyState(),events:[event('a',false)]};assert.throws(()=>mergeBackup(state,{events:[event('a',true)],favorites:[]}));assert.equal(state.events[0].correct,false);});
