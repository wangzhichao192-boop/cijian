import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {bare} from '../public/context.js';
import {showsWordOrigin} from '../public/word-entry.js';
import {makeWordUsage,splitWordFamily} from '../public/word-card-content.js';
import {buildCompleteWordNotes} from '../scripts/complete-word-notes.mjs';
import {resolveStudyRoot} from '../scripts/study-paths.mjs';
const data=JSON.parse(fs.readFileSync(new URL('../public/data.json',import.meta.url)));
const reader=JSON.parse(fs.readFileSync(new URL('../public/reader-data.json',import.meta.url)));
let vocabPath=null;try{vocabPath=path.join(resolveStudyRoot(),'单词库.md');}catch{}
const vocabulary=vocabPath&&fs.existsSync(vocabPath)?fs.readFileSync(vocabPath,'utf8'):null;

test('every personal word has an authored construction and a translated fixed example',()=>{
 const ids=vocabulary?[...vocabulary.matchAll(/^### .+ · (V\d+)/gm)].map(m=>m[1]):data.words.filter(w=>!w.referenceOnly).map(w=>w.id);
 assert.deepEqual(Object.keys(reader.wordLexicon).filter(id=>!data.words.find(w=>w.id===id)?.referenceOnly).sort(),ids.sort());
 assert.equal(reader.coverage.personalEntries,ids.length);
 for(const w of data.words) {
  const k=reader.wordLexicon[w.id];
  assert.deepEqual(k.wordIds,[w.id]);
  assert.ok(k.uses.length,w.id);
  for(const u of k.uses)assert.ok(u.title&&u.pattern&&u.explain,w.id);
  assert.ok(k.examples.length,w.id);
  for(const e of k.examples)assert.ok(e.fr&&e.zh&&!e.zh.startsWith('阅读语境'),w.id);
  assert.ok(!('correct' in k)&&!('learned' in k)&&!('due' in k),w.id);
 }
 if(vocabulary)assert.equal((vocabulary.match(/<!-- cijian-usage:start -->/g)||[]).length,ids.length);
});

test('homographs keep their own meanings and disagreement explains its complements',()=>{
 const entry=id=>reader.wordLexicon[id];
 assert.match(entry('V0365').summary,/费/);
 assert.match(entry('V0366').summary,/新鲜|凉/);
 assert.match(entry('V1078').summary,/职位|岗位/);
 assert.match(entry('V1230').summary,/邮/);
 const patterns=entry('V0964').uses.map(u=>u.pattern).join(' ');
 assert.match(patterns,/avec/);assert.match(patterns,/sur/);
 assert.ok(entry('V0964').examples.some(e=>/désaccord/.test(e.fr)&&e.zh));
});

test('library lookup entries have translated examples and the guidance never merges separate personal entries',()=>{
 const index=JSON.parse(fs.readFileSync(new URL('../public/library-index.json',import.meta.url)));
 assert.equal(reader.coverage.lookupExamples,index.length);
 const keys=new Set(index.map(row=>bare(row.lemma)));
 for(const row of index){
  const key=bare(row.lemma);
  const entries=[reader.wordLexicon[row.id],reader.topicDetails[key],reader.details[key],reader.lexicon[key]];
  const examples=entries.flatMap(record=>[...(record?.examples||[]),...(record?.senses||[])]);
  assert.ok(examples.some(e=>e.fr&&/\p{Script=Han}/u.test(e.zh||reader.translations[e.fr]||'')),row.lemma);
 }
 for(const [key,guide] of Object.entries(reader.wordGuides)) {
  assert.ok(keys.has(key),key);
  for(const f of [...(guide.family||[]),...(guide.components||[])])assert.ok(keys.has(bare(f.word))&&/(?:\p{Script=Han}|\d)/u.test(f.zh),key);
 }
 assert.ok(!reader.wordGuides.poste?.origin);
 assert.ok(!reader.wordGuides.coupure?.family.some(f=>f.word==='soucoupe'));
});

test('context glosses stay attached to their source sentences and curated meanings retain their examples',()=>{
 for(const detail of Object.values(reader.details))for(const e of detail.contexts){
  assert.ok(e.fr&&e.zh&&e.meaning,detail.lemma);
  if(e.form&&reader.contexts[e.fr])assert.ok(reader.contexts[e.fr].some(r=>r.meaning===e.meaning&&bare(r.lemma)===bare(detail.lemma)),detail.lemma);
 }
 assert.equal(reader.coverage.unresolvedForms,0);
 assert.equal(reader.topicDetails.retenir.senses.length,3);
 assert.match(reader.topicDetails.apercevoir.origin,/perceive.*percevoir.*apercevoir/);
});

test('only standalone words have origin or construction guides, with homographs resolved separately',()=>{
 const index=JSON.parse(fs.readFileSync(new URL('../public/library-index.json',import.meta.url)));
 assert.equal(reader.coverage.wordNoteEntries,index.filter(row=>showsWordOrigin(row.lemma,row.pos)).length);
 assert.equal(reader.coverage.originUnresolved,0);
 for(const row of index){
  const key=bare(row.lemma),note=reader.wordNotes[row.id||key];
  if(!showsWordOrigin(row.lemma,row.pos)){
   assert.equal(note,undefined,row.lemma);
   const guide=reader.wordGuides[key];
   assert.ok(!guide?.origin&&!guide?.family&&!guide?.parts,row.lemma);
   continue;
  }
  assert.ok(note,row.lemma);
  assert.ok(note.note||note.histories?.length||reader.wordGuides[key]?.origin,row.lemma);
 }
 assert.match(reader.wordNotes.V1078.note,/岗位/);
 assert.match(reader.wordNotes.V1230.note,/邮递/);
 const registration=index.find(r=>bare(r.lemma)==="s'inscrire");
 assert.match(reader.wordNotes[registration.id||bare(registration.lemma)].note,/登记/);
});

test('publication rejects a new word with usage but no origin or context for its construction',()=>{
 const row={id:'V9998',lemma:'testfictionnel',summary:'临时测试词'};
 const draft={details:{},topicDetails:{},lexicon:{},wordLexicon:{V9998:{examples:[{fr:'Un testfictionnel.',zh:'一个测试词。'}]}}};
 assert.throws(()=>buildCompleteWordNotes([row],draft,{}),/testfictionnel/);
});

test('editorial count reflects actual explanations, separately from available reference records',()=>{
 const index=JSON.parse(fs.readFileSync(new URL('../public/library-index.json',import.meta.url)));
 const authored=Object.values(reader.wordNotes).filter(row=>row.explanation);
 assert.equal(reader.coverage.explainedOrigins,authored.length);
 assert.equal(reader.coverage.editorialOriginsPending,reader.coverage.wordNoteEntries-authored.length);
 for(const {explanation} of authored){
  assert.ok(explanation.origin&&explanation.memory&&explanation.origin!==explanation.memory);
  assert.ok(explanation.references.every(r=>r.label&&r.url.startsWith('https://')));
  assert.ok(explanation.family.every(r=>r.zh&&r.relation&&r.note));
 }
 assert.match(reader.wordNotes.V0620.explanation.memory,/portable/);
 assert.match(reader.wordNotes.V0621.explanation.origin,/port/);
 assert.notEqual(reader.wordNotes.V0620.explanation.origin,reader.wordNotes.V0621.explanation.origin);
 assert.match(reader.wordNotes.serviette.explanation.memory,/table|bain/);
 assert.match(reader.wordNotes.V0118.explanation.memory,/Cet hôtel/);
 assert.match(reader.wordNotes.V1283.explanation.memory,/Ce qui.*Ce que/);
 assert.notEqual(reader.wordNotes.V0118.explanation.origin,reader.wordNotes.V1283.explanation.origin);
 assert.match(index.find(row=>row.lemma==='celui').pos,/阳性单数/);
 assert.match(index.find(row=>row.lemma==='celle').pos,/阴性单数/);
});

test('one usage page per sense keeps curated pairs and literal constructions with their own examples',()=>{
 const uses=record=>makeWordUsage({...record,hasTranslation:e=>Boolean(e.zh)});
 const glimpse=uses({topic:reader.topicDetails.apercevoir,examples:[],summary:'瞥见'});
 assert.equal(glimpse.uses.length,2);
 assert.match(glimpse.uses[0].example.zh,/瞥见/);
 assert.match(glimpse.uses[1].example.zh,/忘带钥匙/);
 const disagreement=reader.wordLexicon.V0964;
 const result=uses({k:disagreement,summary:disagreement.summary,examples:disagreement.examples});
 assert.match(result.uses[0].example.fr,/en désaccord avec/);
 assert.equal(result.uses[2].example,undefined);
 const dossier=reader.details.dossier;
 assert.match(uses({entry:dossier,summary:dossier.summary,examples:dossier.examples}).uses[0].example.zh,/结案/);
});

test('word-family links are kept separate from short-phrase components and related expressions',()=>{
 const derived={word:'apercevoir',relation:'派生词'};
 const related={word:'qui',relation:'语义关联'};
 const component={word:'tenir',relation:'短语里的词'};
 assert.deepEqual(splitWordFamily([derived,related,{...component,relation:'构词基础'}],[component]),{
  family:[derived],forms:[],related:[related],components:[component]
 });
});
