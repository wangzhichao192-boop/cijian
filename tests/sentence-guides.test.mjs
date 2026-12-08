import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {makeContextEngine,tokens,sentences,bare,normalizeForm,cleanComponentLemma} from '../public/context.js';
import {cleanSentenceMeaning,cleanSentenceReason,selectSentenceFallback,matchSentenceWord} from '../public/word-help.js';

const read=rel=>JSON.parse(fs.readFileSync(new URL(`../${rel}`,import.meta.url),'utf8'));
const data=read('public/data.json');
const reader=read('public/reader-data.json');
const wk=read('public/word-knowledge.json');

test('context engine handles accented French boundaries and slash-article headwords cleanly',()=>{
 const engine=makeContextEngine(data,reader.glossary,reader.lexicon,reader.curated);
 const resolve=(fr,tok)=>{const t=tokens(fr).find(x=>x.text===tok);assert.ok(t,`missing ${tok} in ${fr}`);return engine.resolve(fr,t.text,t.start);};
 const cafe=resolve('Il l’invite à prendre un café chez lui.','prendre');
 assert.match(cafe.meaning,/喝/);
 const aux=resolve('Samedi, j’ai passé la matinée avec trois amis.','j’ai');
 assert.match(aux.meaning,/助动词/);
 const med=resolve('J’ai rendez-vous avec le médecin à dix heures.','médecin');
 assert.ok(!/\/\s*une/.test(med.reason),`broken slash lemma in reason: ${med.reason}`);
});

test('sentence fallback cleans dictionary metadata and filters bare article spam',()=>{
 assert.equal(cleanSentenceMeaning('做；faisait 为未完成过去时；天气结构 il faisait...。'),'做');
 assert.equal(cleanSentenceMeaning('放置；本句poser des questions为提问'),'放置');
 assert.equal(cleanSentenceMeaning('展示、表现（动词现在时）；la montre为手表'),'展示、表现');
 assert.equal(cleanSentenceMeaning('地方、地点；endroit的复数，本文指大学里的地点'),'地方、地点');
 assert.equal(cleanSentenceMeaning('认识、了解；认识／了解；connaissait 为未完成过去时。'),'认识、了解');
 assert.equal(cleanSentenceMeaning('3；三；/tʁwa/，区别 très /tʁɛ/。'),'3；三');

 assert.equal(cleanSentenceReason({reason:'句中形式 arrivé → arriver'}),'');
 assert.equal(cleanSentenceReason({reason:'这里与后面的名词组成名词短语。'}),'');
 assert.equal(cleanSentenceReason({reason:'按本书原句核对的形式。'}),'');
 assert.equal(cleanSentenceReason({reason:'les 放在动词前作直接宾语。'}),'les 放在动词前作直接宾语。');

 const engine=makeContextEngine(data,reader.glossary,reader.lexicon,reader.curated);
 const fr='À la mairie, un avis annonce que la petite bibliothèque de la commune est fermée.';
 const rs=tokens(fr).map(t=>({...engine.resolve(fr,t.text,t.start),start:t.start,end:t.end}));
 const picked=selectSentenceFallback(rs,6);
 assert.ok(!picked.some(r=>r.pos==='冠词'),`bare article leaked into fallback: ${picked.map(r=>r.token).join(', ')}`);
 assert.ok(picked.some(r=>r.token==='mairie'));
 assert.ok(picked.some(r=>r.token==='avis'));
 assert.ok(picked.some(r=>r.token==='fermée'));

 const pronFr='Elle les trouve enfin sous un livre.';
 const pronRs=tokens(pronFr).map(t=>({...engine.resolve(pronFr,t.text,t.start),start:t.start,end:t.end}));
 const pronPicked=selectSentenceFallback(pronRs,6);
 assert.ok(pronPicked.some(r=>r.token==='les'&&r.pos==='代词'),'direct-object pronoun les should stay in fallback');
});

test('matchSentenceWord resolves both single tokens and enclosing chunks for quick lookup',()=>{
 const sent='Le soir, nous étions six à table, tous d’anciens camarades de lycée.';
 const words=[
  {t:'étions',l:'être',m:'当时在场',n:'未完成过去时'},
  {t:'à table',l:'table',m:'围坐在餐桌旁',n:'固定搭配，不加冠词'},
  {t:'d’anciens',l:'ancien',m:'从前的、老（同学）',n:'放在名词前表昔日的'},
 ];
 const etStart=sent.indexOf('étions');
 assert.equal(matchSentenceWord(words,sent,'étions',etStart)?.t,'étions');
 const tabStart=sent.indexOf('table');
 assert.equal(matchSentenceWord(words,sent,'table',tabStart)?.t,'à table');
 const ancStart=sent.indexOf('d’anciens');
 assert.equal(matchSentenceWord(words,sent,'d’anciens',ancStart)?.t,'d’anciens');
});

test('all 471 reading and book sentences have verified contextual notes, clickable word breakdowns, and synced article bundles',()=>{
 const engine=makeContextEngine(data,reader.glossary,reader.lexicon,reader.curated);
 const knownLookup=lemma=>{
  const raw=String(lemma||'').trim();
  if(!raw)return false;
  const k=bare(raw),clean=cleanComponentLemma(raw),stem=(clean||k).replace(/\s+(?:à|de)$/,'');
  return Boolean(
   engine.find(raw)||engine.find(clean)||engine.find(stem)
   ||wk.entries?.[k]||wk.entries?.[clean]||wk.entries?.[stem]
   ||wk.references?.[k]||wk.references?.[clean]||wk.references?.[stem]
   ||reader.lexicon?.[k]||reader.lexicon?.[clean]
   ||reader.details?.[k]||reader.details?.[clean]
   ||reader.glossary?.[k]||reader.glossary?.[clean]
  );
 };

 let totalSentences=0;
 for(const article of data.articles){
  const artHelp=read(`public/article-help/${article.id}.json`);
  for(const p of article.paragraphs){
   for(const s of sentences(p)){
    totalSentences++;
    const fr=s.text;
    const notes=reader.notes[fr];
    const words=reader.sentenceWords?.[fr];
    assert.ok(Array.isArray(notes)&&notes.length>=1,`missing notes for ${article.id}: ${fr}`);
    assert.ok(Array.isArray(words)&&words.length>=1,`missing sentenceWords for ${article.id}: ${fr}`);
    if(tokens(fr).length>=4)assert.ok(words.length>=2,`too few sentenceWords (${words.length}) for ${article.id}: ${fr}`);
    assert.deepEqual(artHelp.notes[fr],notes,`article-help notes mismatch ${article.id}: ${fr}`);
    assert.deepEqual(artHelp.sentenceWords?.[fr],words,`article-help sentenceWords mismatch ${article.id}: ${fr}`);
    for(const note of notes){
     assert.ok(!/\*\*|`/.test(note),`raw markdown in note (${article.id}): ${note}`);
    }
    const normSent=normalizeForm(fr);
    for(const item of words){
     assert.ok(item.t&&item.l&&item.m&&item.n,`incomplete word entry in ${article.id}: ${JSON.stringify(item)}`);
     assert.ok(normSent.includes(normalizeForm(item.t)),`token/chunk "${item.t}" not found in ${article.id}: ${fr}`);
     assert.ok(knownLookup(item.l),`unclickable lemma "${item.l}" (for "${item.t}") in ${article.id}: ${fr}`);
     assert.ok(!/\*\*|`/.test(item.m+item.n),`raw markdown in word item (${article.id}): ${JSON.stringify(item)}`);
    }
   }
  }
 }
 assert.equal(totalSentences,471);
});
