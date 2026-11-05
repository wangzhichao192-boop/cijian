import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {studiedWordIds,makeRound,dailyReviewPlan,validateBackup,reviewSchedule} from '../public/core.js';
const d=JSON.parse(fs.readFileSync(new URL('../public/data.json',import.meta.url))),r=JSON.parse(fs.readFileSync(new URL('../public/reader-data.json',import.meta.url)));
const ref=d.words.find(w=>w.referenceOnly),card=d.cards.find(c=>c.wordId===ref.id),today='2026-11-05';
test('prepared book knowledge is not personal learning, queue membership or a saved event',()=>{
 const refs=d.words.filter(w=>w.referenceOnly);assert.equal(refs.length,42);assert.ok(refs.every(w=>!w.review.suggestedDate));
 const learned=studiedWordIds(d.words,d.reviewEvents),pending=new Set(refs.map(w=>w.id));assert.ok(refs.every(w=>!learned.has(w.id)));
 for(const mode of ['daily','free','favorites','mistakes']){const ids=makeRound(d.cards,{mode,words:d.words,events:d.reviewEvents,favorites:[...pending],seed:today});assert.ok(ids.every(id=>!pending.has(d.cards.find(c=>c.id===id).wordId)),mode);}
 assert.ok(!d.reviewEvents.some(e=>pending.has(e.wordId)));
 const ids=makeRound(d.cards,{words:d.words,events:[],ids:[card.id]});assert.deepEqual(ids,[card.id]);assert.ok(!studiedWordIds(d.words,[]).has(ref.id),'opening explicit practice does not yet count');
});
test('actual forgetting activates just that entry, survives validation and becomes due tomorrow',()=>{
 const e={id:'reference:test',sessionId:'feedback:test',wordId:ref.id,senseId:card.id,type:'self-reported-forgot',at:'2026-11-05T01:00:00Z',context:'Un chat gris entre et s’assoit sur sa seule chaise.',meaning:card.answer};
 const checked=validateBackup({version:1,events:[e],favorites:[]},d.cards,d.words);assert.equal(checked.events.length,1);
 const active=studiedWordIds(d.words,[e]);assert.ok(active.has(ref.id));assert.ok(!active.has(d.words.filter(w=>w.referenceOnly)[1].id));assert.equal(reviewSchedule(card,ref,[e]).due,'2026-11-06');
 const p=dailyReviewPlan(d.cards,{words:d.words,events:[e],today:'2026-11-06'});assert.ok([...p.items,...p.overflow].some(r=>r.card.wordId===ref.id));
});
test('book completion IDs are accepted; reading plans do not activate unstudied references',()=>{
 const a=d.articles.find(a=>a.bookId&&a.reviewUnits.some(u=>d.words.find(w=>w.id===u.wordId)?.referenceOnly));const u=a.reviewUnits.find(u=>d.words.find(w=>w.id===u.wordId)?.referenceOnly);
 const base={id:'book:read',sessionId:'reading:test',at:'2026-11-05T01:00:00Z',articleId:a.id,...u};
 const plan={...base,type:'reading-plan',action:'assign'};assert.ok(!studiedWordIds(d.words,[plan]).has(u.wordId));
 const e={...base,type:'reading-review',outcome:'understood'};assert.equal(validateBackup({version:1,events:[e],favorites:[]},d.cards,d.words).events.length,1);assert.ok(studiedWordIds(d.words,[e]).has(u.wordId));
});
test('every ordinary book token resolves to a prepared or personal entry',()=>{
 for(const a of d.articles.filter(a=>a.bookId))for(const p of r.articles[a.id])for(const s of p.sentences)for(const t of r.contexts[s.fr])if(!['nora','paul','Minuit','Lucie'].includes(t.lemma))assert.ok(t.wordId,a.id+' '+t.token);
});
