import fs from 'node:fs';
import crypto from 'node:crypto';
import lexicon from './lexicon-source.mjs';
import {loadWordUsage} from './usage-source.mjs';
import {relaxContexts} from './relax-contexts.mjs';
import {readingContexts} from './reading-contexts.mjs';
import {bookContexts} from './book-contexts.mjs';
const curatedContexts={...relaxContexts,...readingContexts,...bookContexts};
import {notes,cats,shop,relaxLines} from '../public/relax.js';
import {makeContextEngine,tokens,sentences,bare,normalizeForm} from '../public/context.js';
const data=JSON.parse(fs.readFileSync('public/data.json','utf8'));
const wordLexicon=loadWordUsage(data.words,lexicon);
const glossary=JSON.parse(fs.readFileSync('public/glossary.json','utf8'));
const extraPath='scripts/lookup-supplement.json';
if(fs.existsSync(extraPath))for(const [form,entry]of Object.entries(JSON.parse(fs.readFileSync(extraPath,'utf8'))))glossary[normalizeForm(form)]=typeof entry==='string'?{meaning:entry}:entry;
for(const row of fs.readFileSync('scripts/relax-glossary.tsv','utf8').split('\n')){if(!row.trim())continue;const [form,lemma,meaning]=row.split('\t');glossary[normalizeForm(form.trim())]={lemma,meaning,pos:'辅助词典'};}
for(const row of fs.readFileSync('scripts/quiz-glossary.tsv','utf8').split('\n')){
 if(!row.trim()||row.startsWith('#'))continue;
 const [forms,lemma,meaning]=row.split('|');
 for(const form of forms.split(',')){
  const key=normalizeForm(form.trim());if(!glossary[key])glossary[key]={lemma,meaning,pos:'例句辅助词典'};
 }
}
for(const file of fs.readdirSync('scripts').filter(f=>/^usage-glossary(?:-[a-z]+)?\.tsv$/.test(f)).sort())for(const row of fs.readFileSync('scripts/'+file,'utf8').split('\n')){
 if(!row.trim()||row.startsWith('#'))continue;
 const [forms,lemma,meaning,pos]=row.split('|');
 for(const form of forms.split(',')){
  const key=normalizeForm(form.trim());if(!glossary[key])glossary[key]={lemma,meaning,pos:pos||'用法例句辅助词典'};
 }
}
const articles=JSON.parse(fs.readFileSync('scripts/reading-help.json','utf8'));
const specific=JSON.parse(fs.readFileSync('scripts/sentence-notes.json','utf8'));
const exampleRefs=JSON.parse(fs.readFileSync('scripts/lexicon-example-refs.json','utf8'));
const exampleAdditions=JSON.parse(fs.readFileSync('scripts/lexicon-example-additions.json','utf8'));
const corpus=new Set(),translations={};
function add(text,zh=''){if(!text)return;corpus.add(text);if(zh)translations[text]=zh;for(const s of sentences(text))corpus.add(s.text);}
for(const a of data.articles){const paragraphs=articles[a.id];if(!paragraphs||paragraphs.length!==a.paragraphs.length)throw Error('Missing reading help '+a.id);
 a.paragraphs.forEach((p,i)=>{const curated=paragraphs[i];if(curated.text!==p)throw Error('Changed article: review translations and annotations before publishing '+a.id+':'+i);const parsed=sentences(p);if(parsed.length!==curated.sentences.length||parsed.some((s,j)=>s.text!==curated.sentences[j].fr))throw Error('Sentence boundaries changed '+a.id);curated.sentences.forEach(s=>add(s.fr,s.zh));add(p,a.translation[i]);});
 a.questions.forEach(q=>add(q));for(const answer of a.answers||[])add(answer.fr,answer.zh);add(a.title);
}
for(const c of data.cards)if(c.kind!=='word')add(c.example,c.translation);
for(const w of data.words){add(w.word);for(const e of w.examples||[])add(e.fr,e.zh.startsWith('阅读语境')?'':e.zh);}
for(const k of Object.values(wordLexicon))for(const e of k.examples||[])add(e.fr,translations[e.fr]||e.zh);
for(const examples of Object.values(exampleAdditions))for(const e of examples)add(e.fr,e.zh);
for(const n of notes)add(n[1],n[2]);for(const c of cats)add(c[0],c[1]);for(const s of shop){add(s.fr,s.story);add(s.name,s.zh);}
for(const line of relaxLines())add(line.fr,line.zh);
const engine=makeContextEngine(data,glossary,lexicon,curatedContexts),contexts={},missing=new Set();
for(const text of corpus){contexts[text]=tokens(text).map(t=>{const r=engine.resolve(text,t.text,t.start);if(!r.known)missing.add(t.text);return{...r,start:t.start,end:t.end};});}
const recordings=JSON.parse(fs.readFileSync('public/audio-index.json','utf8')).recordings;
for(const [lemma,k] of Object.entries(lexicon)){
 const related=data.words.filter(w=>bare(w.word)===lemma||k.base&&bare(w.word)===k.base);
 k.examples=[];
 for(const w of related)for(const e of w.examples||[])if(!k.examples.some(x=>x.fr===e.fr))k.examples.push(e);
 // Include existing, verified sentence translations without inventing new examples.
 for(const text of Object.keys(translations)){
  if(k.examples.length>=4)break;
  if(!sentences(text).length||sentences(text).length>1)continue;
  if(contexts[text]?.some(r=>r.lemma===lemma)&&!k.examples.some(x=>x.fr===text))k.examples.push({fr:text,zh:translations[text]});
 }
 const refs=exampleRefs[lemma];if(!refs)throw Error('Curate example references for '+lemma);
 const chosen=[...new Set([...refs,...(exampleAdditions[lemma]||[]).map(e=>e.fr)])];
 k.examples=chosen.map(fr=>{if(!corpus.has(fr))throw Error('Changed example: review reference '+fr);const previous=k.examples.find(e=>e.fr===fr);return{fr,zh:translations[fr]||(previous?.zh&&!previous.zh.startsWith('阅读语境')?previous.zh:'')};});
}
const extraTranslations=JSON.parse(fs.readFileSync('scripts/extra-translations.json','utf8'));
for(const [fr,zh] of Object.entries(extraTranslations)){if(!corpus.has(fr))throw Error('Stale supplemental sentence translation: '+fr);translations[fr]=zh;}
for(const w of data.words)if(!wordLexicon[w.id].examples?.length)wordLexicon[w.id].examples=lexicon[bare(w.word)]?.examples||[];
const result={version:2,curated:curatedContexts,reviewed:'2026-10-28',lexicon,wordLexicon,glossary,articles,translations,notes:specific,contexts,sourceHash:crypto.createHash('sha256').update(JSON.stringify([...corpus])).digest('hex'),coverage:{detailedEntries:Object.keys(lexicon).length,personalEntries:data.words.filter(w=>!w.referenceOnly).length,referenceEntries:data.words.filter(w=>w.referenceOnly).length,contextTexts:corpus.size,occurrences:Object.values(contexts).reduce((n,a)=>n+a.length,0),unresolvedForms:missing.size}};
fs.writeFileSync('public/reader-data.json',JSON.stringify(result));
fs.mkdirSync('work',{recursive:true});fs.writeFileSync('work/lookup-unresolved.txt',[...missing].sort().join('\n'));
const exampleTexts=new Set([...Object.values(lexicon),...Object.values(wordLexicon)].flatMap(k=>k.examples.map(e=>e.fr)));
const missingAudio=[...exampleTexts].filter(t=>!recordings[t]);fs.writeFileSync('work/reader-audio-missing.json',JSON.stringify(missingAudio));
console.log(JSON.stringify({...result.coverage,missingExampleAudio:missingAudio.length,missingAudioCharacters:missingAudio.reduce((n,t)=>n+t.length,0)}));
