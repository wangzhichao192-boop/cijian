import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {studiedWordIds,makeRound,dailyReviewPlan,validateBackup,reviewSchedule,completedSenses,withStudyCatalog,isQuiz,readingEnrollments} from '../public/core.js';
const d=JSON.parse(fs.readFileSync(new URL('../public/data.json',import.meta.url))),r=JSON.parse(fs.readFileSync(new URL('../public/reader-data.json',import.meta.url)));
const ref=d.words.find(w=>w.referenceOnly),card=d.cards.find(c=>c.wordId===ref.id),today='2026-11-05';
test('prepared book knowledge is not personal learning, queue membership or a saved event',()=>{
 const refs=d.words.filter(w=>w.referenceOnly);const catalog=JSON.parse(fs.readFileSync(new URL('../scripts/book-reference-source.json',import.meta.url)));assert.equal(refs.length,catalog.filter(e=>d.words.find(w=>w.id===e.id)?.referenceOnly).length);assert.ok(refs.length>0);assert.ok(refs.every(w=>!w.review.suggestedDate));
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

test('joining study preserves the source and queues prepared practice without grading enrollment',()=>{
 const e={id:'enrollment:one',sessionId:'enrollment:one',wordId:ref.id,type:'study-enrollment',at:'2026-11-05T01:00:00Z',lemma:ref.word,context:'La phrase rencontrée.',meaning:ref.meaning};
 const g={...e,id:'enrollment:two',wordId:'gloss:évier',lemma:'évier',meaning:'水槽'};
 const backup=validateBackup({version:1,events:[e,g],favorites:[]},d.cards,d.words);
 assert.equal(backup.events.length,2);
 assert.equal(backup.events[1].context,g.context);
 assert.ok(studiedWordIds(d.words,backup.events).has(ref.id));
 const plan=dailyReviewPlan(d.cards,{words:d.words,events:backup.events,today:'2026-11-06'});
 assert.ok([...plan.items,...plan.overflow].some(row=>row.card.wordId===ref.id));
 assert.ok(!plan.doneKeys?.size);
});

test('a glossary-word forgetting report survives validation without becoming a quiz or personal word',()=>{
 const report={id:'feedback:gloss',sessionId:'feedback:gloss',type:'self-reported-forgot',
  wordId:'gloss:évier',lemma:'évier',at:'2026-11-05T02:00:00.000Z',context:'Il lave les légumes dans l’évier.',meaning:'水槽'};
 const backup=event=>validateBackup({version:1,events:[event],favorites:[]},d.cards,d.words);
 assert.deepEqual(backup(report).events,[report]);
 assert.throws(()=>backup({...report,lemma:'four'}),/没记住/);
 assert.throws(()=>backup({...report,cardId:card.id}),/没记住/);
 assert.equal(studiedWordIds(d.words,[report]).has(report.wordId),false);
 assert.equal(makeRound(d.cards,{mode:'mistakes',words:d.words,events:[report]}).length,0);
});

test('a short-text glossary word enters the ordinary library and review after enrollment',()=>{
 const source=JSON.parse(fs.readFileSync(new URL('../public/study-data.json',import.meta.url)));
 const index=JSON.parse(fs.readFileSync(new URL('../public/library-index.json',import.meta.url)));
 const data=withStudyCatalog(d,source);
 const [articleId,units]=Object.entries(source.readingUnits).find(([id,units])=>id.startsWith('r')&&units.length);
 const unit=units[0],word=source.words.find(w=>w.id===unit.wordId),card=source.cards.find(c=>c.id===unit.senseId);
 const indexedCards = new Set(index.filter(w=>!w.id).map(w=>w.studyId));
 assert.equal(indexedCards.size,index.filter(w=>!w.id).length);
 for (const wordId of indexedCards) assert.ok(source.cards.some(card=>card.wordId===wordId),wordId);
 assert.ok(index.some(entry=>entry.studyId===word.id));
 assert.ok(r.wordNotes[word.id.slice(6)]);
 assert.ok(!studiedWordIds(data.words,[]).has(word.id));
 assert.ok(!makeRound(data.cards,{mode:'favorites',favorites:[word.id],words:data.words}).includes(card.id));
 const enrollment={id:'enrollment:short',sessionId:'enrollment:short',wordId:word.id,lemma:word.id.slice(6),type:'study-enrollment',meaning:unit.meaning,context:unit.context,at:'2026-11-19T01:00:00.000Z'};
 assert.ok(studiedWordIds(data.words,[enrollment]).has(word.id));
 assert.deepEqual(makeRound(data.cards,{mode:'favorites',favorites:[word.id],words:data.words,events:[enrollment]}),[card.id]);
 assert.ok(!isQuiz(enrollment));
 assert.equal(completedSenses([enrollment],'2026-11-19',data.cards).size,0);
 const opening=dailyReviewPlan(data.cards,{words:data.words,events:[enrollment],today:'2026-11-20'});
 assert.ok([...opening.items,...opening.overflow].some(row=>row.card.id===card.id));
 const reading={...unit,id:'short:completed',sessionId:'reading:test',articleId,type:'reading-review',outcome:'understood',at:'2026-11-19T02:00:00.000Z'};
 const quiz={cardId:card.id,revision:card.revision,senseId:card.id,wordId:word.id,id:'short:quiz',sessionId:'quiz:test',choice:card.answer,correct:true,at:'2026-11-20T02:00:00.000Z'};
 const saved=validateBackup({version:1,events:[enrollment,reading,quiz],favorites:[word.id]},data.cards,data.words,source.history);
 assert.equal(saved.events.length,3);
 assert.equal(reviewSchedule(card,word,saved.events).stage,0);
 assert.equal(reviewSchedule(card,word,saved.events).due,'2026-11-22');
});


test('finishing a short reading enrolls its prepared glossary entries once without grading them',()=>{
 const source=JSON.parse(fs.readFileSync(new URL('../public/study-data.json',import.meta.url)));
 const data=withStudyCatalog(d,source);
 const article=data.articles.find(a=>a.id.startsWith('r')&&a.studyEnrollments.length>1);
 assert.ok(article);
 const [alreadyStudied,...remaining]=article.studyEnrollments;
 const at='2026-11-19T02:00:00.000Z';
 let seq=0;
 const options={at,sessionId:'reading:test',uid:()=>`enrolled:${++seq}`};
 const events=readingEnrollments({...article,studyEnrollments:[...article.studyEnrollments,remaining[0]]},
  new Set([alreadyStudied.wordId]),options);
 assert.deepEqual(events.map(e=>e.wordId),remaining.map(e=>e.wordId));
 assert.ok(events.every(e=>e.type==='study-enrollment'&&article.paragraphs.some(p=>p.includes(e.context))));
 const saved=validateBackup({version:1,events,favorites:[]},data.cards,data.words,source.history).events;
 const studied=studiedWordIds(data.words,saved);
 assert.ok(events.every(e=>studied.has(e.wordId)));
 assert.equal(completedSenses(saved,'2026-11-19',data.cards).size,0);
 assert.deepEqual(readingEnrollments(article,new Set([...studied,alreadyStudied.wordId]),options),[]);
 assert.deepEqual(readingEnrollments({...article,id:'b01-c01'},new Set(),options),[]);
});
