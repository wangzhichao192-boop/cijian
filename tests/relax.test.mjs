import test from 'node:test';
import assert from 'node:assert/strict';
import {RELEASE_DATE,shopEpisodes,catEpisodes} from '../public/relax-content.js';
import {dailyContent,todayKey,choosePaper,chooseEpisode,catPath,mergeRelaxOps,validateRelaxOps,storyState} from '../public/relax-state.js';
const op=(key,value,at='2026-10-01T00:00:00.000Z',id='a')=>({key,value,changedAt:at,operationId:id});
test('unused stories wait through calendar gaps, while actual unfinished visits resume',()=>{
 assert.equal(todayKey(new Date('2026-10-21T16:00:00Z')),RELEASE_DATE);
 assert.equal(dailyContent('2026-10-22').cat.id,'cat-01');
 assert.equal(dailyContent('2027-01-23').cat.id,'cat-01');
 assert.equal(dailyContent('2027-01-23').shop.id,'rain');
 const ops=[op('cat:cat-04','a'),op('shop:drink',{path:['tea']})];
 assert.equal(dailyContent('2027-01-23',ops).cat.id,'cat-01');
 assert.equal(dailyContent('2027-01-23',ops).shop.id,'drink');
 assert.deepEqual(catPath(catEpisodes[3],ops),['a']);
 assert.equal(chooseEpisode('cat',ops,'cat-04').id,'cat-01');
});
test('completed visits stay stable today, untouched stock wins tomorrow, and exhaustion reuses old stock',()=>{
 const ops=[op('catpath:cat-01',{path:['a','b','a']}),op('current:cat',{id:'cat-01',date:'2026-11-05'})];
 assert.equal(dailyContent('2026-11-05',ops).cat.id,'cat-01');
 assert.equal(dailyContent('2026-11-06',ops).cat.id,'cat-02');
 const all=catEpisodes.flatMap((e,i)=>[op('catpath:'+e.id,{path:['a','b','a']}),op('seen:cat:'+e.id,`2026-10-${String(i+1).padStart(2,'0')}T00:00:00.000Z`)]);
 assert.equal(dailyContent('2026-12-31',all).catExhausted,true);
 assert.equal(chooseEpisode('cat',all,'cat-01').id,'cat-02');
});
test('new conversation progress syncs with old replies and rejects invalid paths',()=>{
 const ops=[op('cat:cat-01','b'),op('catpath:cat-01',{path:['b','a']}),op('done:shop:rain','2026-10-01T00:00:00.000Z'),op('current:cat',{id:'cat-01',date:'2026-11-05'})];
 assert.deepEqual(validateRelaxOps(JSON.parse(JSON.stringify(ops))),ops);
 assert.deepEqual(catPath(catEpisodes[0],ops),['b','a']);
 assert.deepEqual(catPath(catEpisodes[0],[...ops,op('catpath:cat-01',{path:[]})]),[]);
 assert.throws(()=>validateRelaxOps([op('catpath:cat-01',{path:['a','b','a','b']})]));
 assert.throws(()=>validateRelaxOps([op('seen:cat:missing','2026-10-01')]));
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

import {catContext,catAdventure,catDialogueLines} from '../public/relax-dialogue.js';
test('Moka uses actual Shanghai time and every old topic can continue through two more branching turns',()=>{
 assert.equal(catContext(new Date('2026-11-05T00:00:00Z')).key,'morning');
 assert.equal(catContext(new Date('2026-11-05T11:00:00Z')).key,'evening');
 assert.equal(catContext(new Date('2026-11-04T18:00:00Z')).key,'night');
 assert.equal(catContext(new Date('2026-11-07T05:00:00Z')).key,'weekend');
 for(const cat of catEpisodes){const a=catAdventure(cat);assert.ok(a.intro.fr&&a.question.zh);assert.equal(a.replies.length,2);assert.equal(a.endings.length,2);}
 for(const line of catDialogueLines()){assert.ok(line.fr.length>40&&line.zh.length>10);}
});

test('cats advance after a read across Shanghai days without requiring replies, but unread topics wait',()=>{
 const current=op('current:cat',{id:'cat-01',date:'2026-11-08'});
 const seen=op('seen:cat:cat-01','2026-11-08T12:00:00.000Z');
 assert.equal(dailyContent('2026-11-08',[current,seen]).cat.id,'cat-01');
 assert.equal(dailyContent('2026-11-09',[current,seen]).cat.id,'cat-02');
 assert.equal(dailyContent('2026-11-12',[current]).cat.id,'cat-01');
 assert.equal(dailyContent('2026-11-09',[current,seen,op('catpath:cat-01',{path:['a']})]).cat.id,'cat-02');
});

import {DRAMA_EPISODES,resolveDramaLineId} from '../public/relax-drama.js';
import {SUBTEXT_CARDS,PARIS_TRIVIA,CINEMA_CHANSON} from '../public/relax-flanerie.js';
test('mini radio drama episode has valid cast, dual endings, audio files, warmups and ordered timings',()=>{
 assert.ok(DRAMA_EPISODES.length>=1);
 const ep=DRAMA_EPISODES[0];
 assert.equal(ep.id,'ep01-voisin');
 assert.equal(ep.endings.length,2);
 assert.ok(ep.warmups.length>=3);
 for(const src of [ep.audio.part1Src,ep.audio.endingASrc,ep.audio.endingBSrc]){
  assert.ok(src,'Missing drama audio path');
  assert.ok(fs.statSync(new URL('../public/'+src,import.meta.url)).size>10000,`Drama audio too small: ${src}`);
 }
 assert.ok(ep.part1.some(l=>l.sample),'Audition sample lines must be marked');
 for(const block of [ep.part1,...ep.endings.map(e=>e.lines)]){
  let prevEnd=0;
  for(const l of block){
   assert.ok(l.start>=prevEnd&&l.end>l.start,`Non-monotonic timestamp in ${l.id}`);
   prevEnd=l.end;
   if(l.speaker!=='sfx')assert.ok(l.fr&&l.zh,`Missing bilingual text in ${l.id}`);
  }
 }
 // Follow-along subtitle line resolution: null before start, exact inside line, steady across brief inter-line pauses
 assert.equal(resolveDramaLineId(ep.part1, 0), null);
 assert.equal(resolveDramaLineId(ep.part1, 0.5), 'p1-0');
 assert.equal(resolveDramaLineId(ep.part1, 4.1), 'p1-1');
 assert.equal(resolveDramaLineId(ep.part1, 6.9), 'p1-1');
 assert.equal(resolveDramaLineId(ep.part1, 7.3), 'p1-2');
 assert.equal(resolveDramaLineId(ep.part1, 67.5), 'p1-10');
});
test('flanerie culture cards have unique IDs and bilingual French/Chinese content',()=>{
 const all=[...SUBTEXT_CARDS,...PARIS_TRIVIA,...CINEMA_CHANSON];
 assert.equal(new Set(all.map(c=>c.id)).size,all.length);
 assert.ok(SUBTEXT_CARDS.length>=6&&PARIS_TRIVIA.length>=5&&CINEMA_CHANSON.length>=5);
 for(const c of all)assert.ok(c.fr&&(c.zh||c.realMeaning),c.id);
});
