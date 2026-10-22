import test from 'node:test';
import assert from 'node:assert/strict';
import {RELEASE_DATE,shopEpisodes,catEpisodes} from '../public/relax-content.js';
import {dailyContent,todayKey,choosePaper,mergeRelaxOps,validateRelaxOps,storyState} from '../public/relax-state.js';
const op=(key,value,at='2026-10-01T00:00:00.000Z',id='a')=>({key,value,changedAt:at,operationId:id});
test('Beijing daily topics stay stable, change at midnight, and stop claiming new content after the pack ends',()=>{
 assert.equal(todayKey(new Date('2026-10-21T16:00:00Z')),RELEASE_DATE);
 assert.equal(dailyContent('2026-10-22').cat.id,'cat-01');
 assert.equal(dailyContent('2026-10-23').cat.id,'cat-02');
 assert.equal(dailyContent('2026-11-21').catExhausted,true);
 assert.equal(dailyContent('2026-10-29').shopReplay,true);
});
test('all seven stories have two valid branches with visible state changes at both steps',()=>{
 assert.equal(shopEpisodes.length,7);assert.equal(catEpisodes.length,30);
 for(const s of shopEpisodes){assert.equal(s.choices.length,2);assert.equal(s.second.choices.length,2);assert.notDeepEqual(s.choices[0].effect,s.choices[1].effect);assert.notDeepEqual(s.second.choices[0].effect,s.second.choices[1].effect);
 for(const a of s.choices)for(const b of s.second.choices){assert.ok(Object.keys(storyState(s,[a.id,b.id])).length);validateRelaxOps([op('shop:'+s.id,{path:[a.id,b.id]})]);}}
});
test('paper history survives category changes and reloading, and no immediate repeat occurs',()=>{
 const cards=[{id:'a'},{id:'b'},{id:'c'}];let ops=[];let last=null;
 for(let i=0;i<3;i++){const next=choosePaper(cards,ops,last,()=>0);assert.ok(!ops.some(o=>o.key==='paper:seen:'+next.id));ops=mergeRelaxOps(ops,[op('paper:seen:'+next.id,'2026-10-22T00:00:0'+i+'.000Z')]);last=next.id;}
 const restored=validateRelaxOps(JSON.parse(JSON.stringify(ops)));assert.notEqual(choosePaper(cards,restored,last,()=>0).id,last);
 assert.equal(choosePaper([{id:'b'},{id:'c'}],restored,last,()=>0).id,'b');
});
test('cloud merge retains favorite removals and independent stories and is idempotent',()=>{
 const a=op('paper:saved:lit-001',true),b=op(a.key,false,'2026-10-01T01:00:00.000Z','b'),cat=op('cat:cat-01','a');
 assert.deepEqual(mergeRelaxOps([a,cat],[b]),mergeRelaxOps([b],[a,cat]));
 assert.deepEqual(mergeRelaxOps([b],[b]),[b]);assert.equal(mergeRelaxOps([a],[b])[0].value,false);
 assert.throws(()=>validateRelaxOps([op('mastered:V0001',true)]));assert.throws(()=>validateRelaxOps([op('shop:rain',{path:['invalid']})]));
 assert.throws(()=>validateRelaxOps([op('cat:cat-01','evil')]));assert.throws(()=>validateRelaxOps([op('paper:saved:lit-001',true,'2999-01-01T00:00:00.000Z')]));
});
import fs from 'node:fs';
import {literaryCards} from '../public/relax-literature.js';
import {makeContextEngine,tokens,sentences} from '../public/context.js';
test('literary cards have verified provenance, independent paraphrases and balanced categories',()=>{
 assert.equal(literaryCards.length,30);assert.equal(new Set(literaryCards.map(c=>c.id)).size,30);
 for(const k of ['poem','book','maxim'])assert.equal(literaryCards.filter(c=>c.kind===k).length,10);
 for(const c of literaryCards){assert.equal(c.provenance,'quote');assert.match(c.source,/^https:\/\/fr\.wikisource\.org\/wiki\//);assert.ok(c.author&&c.work&&c.note&&c.easyFr&&c.easyZh&&c.zh);assert.notEqual(c.fr,c.easyFr);}
});
test('literary homographs and restriction structures use the exact authored occurrence',()=>{
 const d=JSON.parse(fs.readFileSync(new URL('../public/data.json',import.meta.url))),r=JSON.parse(fs.readFileSync(new URL('../public/reader-data.json',import.meta.url))),engine=makeContextEngine(d,r.glossary,r.lexicon,r.curated);
 const resolve=(id,token,n=0)=>{let found=[];for(const s of sentences(literaryCards.find(c=>c.id===id).fr))for(const t of tokens(s.text))if(t.text.toLowerCase()===token.toLowerCase())found.push(engine.resolve(s.text,t.text,t.start));return found[n];};
 assert.equal(resolve('lit-002','si').pos,'副词');assert.equal(resolve('lit-004','d’été').lemma,'été');assert.equal(resolve('lit-004','d’été').pos,'名词');
 assert.match(resolve('lit-009','Part').meaning,/传出/);assert.match(resolve('lit-019','bien').meaning,/顺当/);assert.equal(resolve('lit-019','bien').phrase,null);
 assert.equal(resolve('lit-010','les',0).pos,'冠词');assert.equal(resolve('lit-010','les',1).pos,'代词');
 assert.equal(resolve('lit-016','que').lemma,'ne… que');assert.equal(resolve('lit-016','qu’il').lemma,'que');assert.equal(resolve('lit-016','biens').wordId,null);
 assert.equal(resolve('lit-024','que').lemma,'ne… que');assert.equal(resolve('lit-028','portent').lemma,'porter');assert.equal(resolve('lit-028','portent').phrase,null);
});
test('every new leisure sentence is recorded or explicitly tracked as pending without paid browser generation',async()=>{
 const {relaxLines}=await import('../public/relax.js');const recordings=JSON.parse(fs.readFileSync(new URL('../public/audio-index.json',import.meta.url))).recordings;const pending=JSON.parse(fs.readFileSync(new URL('../public/relax-audio-pending.json',import.meta.url))).texts;
 for(const line of relaxLines())assert.ok(recordings[line.fr]||pending.includes(line.fr),line.fr);
 for(const text of pending)assert.ok(!recordings[text]);
});
