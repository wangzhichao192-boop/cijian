import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {topicWordDetail} from '../public/topics.js';
import {createKitchen,kitchenPagePlan} from '../public/kitchen.js';
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url))),d=read('public/topics/kitchen.json'),recordings=read('public/audio-index.json').recordings;
test('kitchen vocabulary is independent knowledge and preserves semantic group distinctions',()=>{
 assert.equal(typeof createKitchen,'function');assert.equal(d.words.length,22);assert.equal(new Set(d.words.map(w=>w.id)).size,22);assert.deepEqual([...new Set(d.words.map(w=>w.group))].sort(),['equipment','methods','prep','tools']);
 for(const w of d.words){assert.equal(w.examples.length,3);assert.equal(w.usage.length,4);assert.ok(w.family.every(f=>f.fr&&f.zh&&f.note));assert.ok(w.sources.every(s=>s.url.startsWith('https://')));for(const key of ['wordId','due','correct','completedDate'])assert.equal(w[key],undefined);}
});
test('every kitchen title retains its exact standalone French recording',()=>{
 for(const w of d.words){const a=recordings[w.fr];assert.equal(a.verifiedText,w.fr);assert.equal(a.language,'fr');assert.ok(['Hugo','Maxime','Kael'].includes(a.voiceName));assert.ok(a.sourceText.startsWith('En français : '));assert.equal(a.sourceText,'En français : '+w.fr+'.');assert.equal(a.alignmentVerified,true);assert.equal(a.start,undefined);assert.equal(a.end,undefined);assert.ok(fs.readFileSync(new URL('../public/'+a.src,import.meta.url)).length>1000);}
});
test('expanded readings retain substantial paragraphs and matching clean voice recordings',()=>{
 for(const s of d.readings){assert.ok(s.wordCount>=200&&s.wordCount<=300);assert.equal(s.paragraphs.length,6);assert.equal(s.translations.length,6);assert.equal(s.text,s.paragraphs.join('\n\n'));assert.equal(s.questions.length,7);assert.equal(s.questions.filter(q=>q.kind==='表达回忆').length,3);assert.equal(new Set(s.questions.slice(0,4).map(q=>q.kind)).size,4);assert.ok(s.questions.every(q=>s.text.includes(q.evidence)));
  assert.equal(s.audioStatus,'ready');const a=recordings[s.text];assert.equal(a.verifiedText,s.text);assert.equal(a.alignmentVerified,true);assert.equal(a.language,'fr');assert.equal(a.paragraphStarts.length,6);assert.equal(a.paragraphStarts[0],0);assert.ok(a.paragraphStarts.every((x,i)=>i===0||x>a.paragraphStarts[i-1]));assert.equal(a.audioProcessing.addedBackgroundAudio,false);assert.ok(['Hugo','Maxime','Kael'].includes(a.voiceName));assert.ok(fs.readFileSync(new URL('../public/'+a.src,import.meta.url)).length>1000);
 }
});
test('responsive pagination preserves every paragraph, note and question exactly once',()=>{
 for(const s of d.readings)for(const opts of [{},{compact:true},{mobile:true}]){const p=kitchenPagePlan(s,opts);const indices=kind=>p.filter(x=>x.kind===kind).flatMap(x=>Array.from({length:x.end-x.start},(_,i)=>x.start+i));assert.deepEqual(indices('text'),[0,1,2,3,4,5]);assert.deepEqual(indices('notes'),[0,1,2,3,4,5]);assert.deepEqual(p.filter(x=>x.question!==undefined).map(x=>x.question),[0,1,2,3,4,5,6]);assert.equal(p.filter(x=>x.kind==='text').length,opts.mobile?6:opts.compact?3:2);}
});
test('long kitchen names retain exact pronunciation labels and standalone deep links',()=>{
 global.matchMedia=()=>({matches:true});const w=d.words.find(w=>w.id==='planche'),html=topicWordDetail(w,{kitchen:true,pages:{render:()=>({html:''})}});assert.match(html,/data-topic-audio="une planche à découper"/);assert.match(html,/topic=kitchen&term=planche/);assert.match(html,/← 选词/);assert.doesNotMatch(html,/部位学习页/);
});

test('topic questions are pinned to the same authored exercise source',()=>{
 const source=read('scripts/reading-exercises.json');for(const s of d.readings){const ex=source['topic-kitchen-'+s.id];assert.deepEqual(ex.paragraphs,s.paragraphs);assert.equal(ex.items.filter(q=>q.group==='mixed').length,4);assert.equal(ex.items.filter(q=>q.group==='expression').length,3);assert.deepEqual(ex.items.map(q=>q.fr),s.questions.map(q=>q.fr));assert.deepEqual(ex.items.map(q=>q.answer.fr),s.questions.map(q=>q.answer));}
});

test('short first versions are retained separately from the replacement readings',()=>{
 const history=read('scripts/kitchen-reading-history.json').versions[0];assert.equal(history.revision,1);for(const old of history.readings){const fresh=d.readings.find(s=>s.id===old.id);assert.ok(fresh);assert.notEqual(fresh.text,old.text);assert.ok(recordings[old.text]);assert.notEqual(recordings[fresh.text].src,recordings[old.text].src);}
});
