import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
const d=JSON.parse(fs.readFileSync(new URL('../public/data.json',import.meta.url))),r=JSON.parse(fs.readFileSync(new URL('../public/reader-data.json',import.meta.url))),recordings=JSON.parse(fs.readFileSync(new URL('../public/audio-index.json',import.meta.url))).recordings;
test('book has a stable six-chapter hierarchy with short, uncompleted chapters',()=>{
 const b=d.books.find(b=>b.id==='b01');assert.equal(b.chapterIds.length,6);assert.equal(new Set(b.chapterIds).size,6);
 b.chapterIds.forEach((id,i)=>{const a=d.articles.find(a=>a.id===id);assert.equal(a.bookId,b.id);assert.equal(a.chapter,i+1);assert.ok(a.wordCount>90&&a.wordCount<=400);assert.equal(a.status,'待阅读');assert.equal(a.completedDate,null);assert.equal(a.questionsZh.length,6);assert.ok(a.answers.every(x=>x.fr&&x.zh));});
 const source=JSON.parse(fs.readFileSync(new URL('../scripts/review-source.json',import.meta.url)));const recorded=new Map(source.events.map(e=>[e.id,e]));for(const e of d.reviewEvents.filter(e=>b.chapterIds.includes(e.articleId)))assert.deepEqual(e,{...recorded.get(e.id),at:new Date(recorded.get(e.id)?.at).toISOString()},'Book evidence must come from a saved real source event');
});
test('every book body word has a lookup and every sentence has a reviewed translation and note',()=>{
 for(const a of d.articles.filter(a=>a.bookId))for(const p of r.articles[a.id])for(const s of p.sentences){assert.ok(s.zh);assert.ok(r.notes[s.fr]?.length,s.fr);for(const token of r.contexts[s.fr])assert.ok(token.known,`${a.id}: ${token.token}`);}
});
test('all six chapters use the user-approved cached voices',()=>{
 const b=d.books.find(b=>b.id==='b01');assert.equal(b.audioStatus,'ready');for(const a of d.articles.filter(a=>a.bookId)){const recording=recordings[a.paragraphs.join('\n\n')];assert.equal(a.audioStatus,'ready');assert.equal(recording.voiceName,a.chapter===1?'Roger':'Charlie');}
});

test('ready book sentence clips reuse the chapter recording and exact source alignment',()=>{
 for(const a of d.articles.filter(a=>a.bookId&&a.audioStatus==='ready')){const whole=recordings[a.paragraphs.join('\n\n')];for(const p of r.articles[a.id])for(const s of p.sentences){const clip=recordings[s.fr];assert.equal(clip.src,whole.src);assert.equal(clip.clipKind,'book-sentence');assert.ok(clip.end>clip.start&&clip.start>=0);assert.equal(clip.voiceName,a.chapter===1?'Roger':'Charlie');}}
});
test('reported book nouns resolve to personal entries, have new-context cards and next-day feedback',async()=>{
 const {makeContextEngine}=await import('../public/context.js');const {reviewSchedule}=await import('../public/core.js');const engine=makeContextEngine(d,r.glossary,r.lexicon,r.curated);
 for(const [token,id,fr]of [['casserole','V1308','Le chat mange, puis regarde la casserole avec beaucoup d’intérêt.'],['collier','V1309','Sous son cou, Nora remarque un petit collier rouge.']]){assert.equal(engine.resolve(fr,token,fr.indexOf(token)).wordId,id);const word=d.words.find(w=>w.id===id),card=d.cards.find(c=>c.wordId===id),feedback=d.reviewEvents.find(e=>e.id==='D008-20261105:'+id);assert.ok(word&&card&&feedback);assert.notEqual(card.example,fr);assert.equal(feedback.type,'self-reported-forgot');assert.equal(reviewSchedule(card,word,[feedback]).due,'2026-11-06');assert.equal(feedback.correct,undefined);}
});
