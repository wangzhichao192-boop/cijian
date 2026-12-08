import fs from 'node:fs';
import crypto from 'node:crypto';
import lexicon from './lexicon-source.mjs';
import {loadWordUsage} from './usage-source.mjs';
import {relaxContexts} from './relax-contexts.mjs';
import {readingContexts} from './reading-contexts.mjs';
import {bookContexts} from './book-contexts.mjs';
import {addLookupForms,addNominalForms} from './lookup-forms.mjs';
import {buildKitchenContexts} from './kitchen-contexts.mjs';
import {loadTopicTranslations} from './topic-translations.mjs';
import {siteSentenceSources,extendSentenceTranslations} from './site-sentences.mjs';
import {buildLibraryIndex} from './library-index.mjs';
import {buildStudyCatalog} from './study-catalog.mjs';
import {buildSiteWordDetails} from './site-word-details.mjs';
import {buildWordGuides} from './word-guides.mjs';
import {buildCompleteWordNotes} from './complete-word-notes.mjs';
import {buildWordHelpShards,buildLookupIndex} from './word-help-shards.mjs';
import {buildStudyShards} from './study-shards.mjs';
import {buildArticleHelp,buildTopicHelp} from './article-help.mjs';
import {buildWordKnowledge} from './build-word-knowledge.mjs';
import {wordHelpShard,wordHelpShardCount} from '../public/word-help-data.js';
const curatedContexts={...relaxContexts,...readingContexts,...bookContexts};
import {notes,cats,shop,relaxLines} from '../public/relax.js';
import {makeContextEngine,tokens,sentences,bare,normalizeForm,resolvePhraseComponents} from '../public/context.js';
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
for(const line of fs.readFileSync('scripts/site-lookup-glosses.tsv','utf8').split('\n')){
 if(!line||line.startsWith('#'))continue;
 const [forms,lemma,meaning,pos]=line.split('|');
 if(!forms||!lemma||!meaning)throw Error('Incomplete lookup gloss: '+line);
 for(const form of forms.split(',')){
  const key=normalizeForm(form);
  if(!glossary[key]?.meaning||!/\p{Script=Han}/u.test(glossary[key].meaning))glossary[key]={lemma,meaning,...(pos?{pos}:{})};
 }
}
// Explain incidental forms in examples without enrolling them in the lookup catalog.
const exampleOnlyForms=new Set();
for(const file of ['textbook-quiz-glosses.tsv','word-detail-example-glosses.tsv'])for(const line of fs.readFileSync('scripts/'+file,'utf8').trim().split('\n')){
 const [forms,lemma,meaning]=line.split('|');
 for(const form of forms.split(',')){
  const key=normalizeForm(form);
  if(glossary[key]?.meaning)continue;
  glossary[key]={lemma,meaning};
  exampleOnlyForms.add(key);
 }
}
addLookupForms(glossary,wordLexicon,data.words);
addNominalForms(glossary);
const articles=JSON.parse(fs.readFileSync('scripts/reading-help.json','utf8'));
const specific=JSON.parse(fs.readFileSync('scripts/sentence-notes.json','utf8'));
const sentenceWords={};
const sentenceGuideDir='scripts/sentence-guides';
if(fs.existsSync(sentenceGuideDir)){
 for(const file of fs.readdirSync(sentenceGuideDir).filter(f=>f.endsWith('.json')).sort()){
  const batch=JSON.parse(fs.readFileSync(`${sentenceGuideDir}/${file}`,'utf8'));
  for(const [fr,entry] of Object.entries(batch)){
   if(entry?.notes?.length)specific[fr]=entry.notes;
   if(entry?.words?.length)sentenceWords[fr]=entry.words;
  }
 }
}
const exampleRefs=JSON.parse(fs.readFileSync('scripts/lexicon-example-refs.json','utf8'));
const exampleAdditions=JSON.parse(fs.readFileSync('scripts/lexicon-example-additions.json','utf8'));
const commonSenses=JSON.parse(fs.readFileSync('scripts/common-senses.json','utf8'));
const commonBatchDir='scripts/common-senses-batches';
if(fs.existsSync(commonBatchDir)){
 for(const file of fs.readdirSync(commonBatchDir).filter(f=>f.endsWith('.json')).sort()){
  const batch=JSON.parse(fs.readFileSync(`${commonBatchDir}/${file}`,'utf8'));
  for(const [k,v] of Object.entries(batch)){
   if(!commonSenses[k]&&v?.senses?.length>=1)commonSenses[k]=v;
  }
 }
}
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
const topicHelp=loadTopicTranslations();
// Existing topic translations feed sentence help without inventing token annotations or study evidence.
for(const [fr,zh] of Object.entries(topicHelp.translations))if(!translations[fr])translations[fr]=zh;
for(const a of data.articles)for(const paragraph of a.paragraphs){
 for(const sentence of sentences(paragraph)){
  if(sentence.text===paragraph||!curatedContexts[sentence.text])continue;
  const overrides=curatedContexts[paragraph]??={};
  for(const [offset,entry] of Object.entries(curatedContexts[sentence.text]))overrides[sentence.start+Number(offset)]??=entry;
 }
}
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
const kitchenContexts=buildKitchenContexts(topicHelp.topicReadings,data,glossary,lexicon,curatedContexts);
Object.assign(contexts,kitchenContexts);
const sources=siteSentenceSources(data,wordLexicon,lexicon);
const checked=JSON.parse(fs.readFileSync('scripts/site-sentence-translations.json','utf8'));
const {units,gaps}=extendSentenceTranslations(translations,sources,checked);
if(gaps.size)throw Error('Missing sentence translations: '+JSON.stringify([...gaps.keys()]));
for(const fr of units)if(!contexts[fr]){
 contexts[fr]=tokens(fr).map(t=>({...engine.resolve(fr,t.text,t.start),start:t.start,end:t.end}));
 for(const r of contexts[fr])if(!r.known)missing.add(r.token);
}
const {details,topicDetails,addedExamples}=buildSiteWordDetails({engine,glossary,lexicon,contexts,translations,sources,exampleOnlyForms});
const result={version:2,curated:curatedContexts,reviewed:'2026-10-28',lexicon,wordLexicon,glossary,articles,translations,notes:specific,contexts,details,topicDetails,topicReadings:topicHelp.topicReadings,sourceHash:crypto.createHash('sha256').update(JSON.stringify([...corpus])).digest('hex'),coverage:{...topicHelp.coverage,detailedEntries:Object.keys(lexicon).length,personalEntries:data.words.filter(w=>!w.referenceOnly).length,referenceEntries:data.words.filter(w=>w.referenceOnly).length,contextTexts:corpus.size,occurrences:Object.values(contexts).reduce((n,a)=>n+a.length,0),unresolvedForms:missing.size,siteSentenceUnits:units.size,checkedTranslations:Object.keys(checked).length,encounterDetails:Object.keys(details).length,addedExamples}};
result.commonSenses=commonSenses;
result.dictionarySenses=JSON.parse(fs.readFileSync('scripts/dictionary-senses.json','utf8'));
// Dictionary examples have their own target sense and do not create study entries.
const exampleGlosses=JSON.parse(fs.readFileSync('scripts/sense-example-glosses.json','utf8'));
const commonSenseSentences=[];
for(const [lemma,word] of Object.entries(commonSenses)){
 const defaultPos=word.pos||'名词';
 for(const sense of word.senses){
  translations[sense.fr]=sense.zh;
  const formTarget=sense.form?normalizeForm(sense.form):null;
  const formTargetBare=formTarget?bare(formTarget):null;
  const baseForms=[lemma,lemma+'s',lemma+'x',lemma+'e',lemma+'es'].map(bare);
  let matches=tokens(sense.fr).filter(t=>{
   const nt=normalizeForm(t.text),bt=bare(t.text);
   if(formTarget){
    if(nt===formTarget||bt===formTargetBare||nt.endsWith("'"+formTarget)||nt.endsWith("’"+formTarget))return true;
    const stripped=nt.replace(/^(?:l|d|j|t|m|s|n|c|qu)['’]/,'');
    if(stripped===formTarget||bare(stripped)===formTargetBare)return true;
    const cliticStripped=stripped.replace(/(?:-(?:t-)?(?:le|la|les|moi|toi|lui|nous|vous|leur|en|y|il|elle|on|ci|là))+$/,'');
    if(cliticStripped===formTarget||bare(cliticStripped)===formTargetBare)return true;
    return false;
   }
   return baseForms.includes(bt);
  });
  if(!matches.length&&formTarget&&formTarget.includes(' ')){
   const firstTok=tokens(formTarget)[0]?.text;
   if(firstTok)matches=tokens(sense.fr).filter(t=>normalizeForm(t.text)===normalizeForm(firstTok));
  }
  if(!matches.length)throw Error('Missing '+lemma+' in '+sense.fr);
  for(const token of matches){
   (curatedContexts[sense.fr]??={})[token.start]={lemma,pos:sense.pos||defaultPos,meaning:sense.meaning,reason:sense.pattern?'常见搭配：'+sense.pattern:'本例句对应词义'};
  }
  for(const token of tokens(sense.fr)){
   const extra=exampleGlosses[token.text];
   if(extra)curatedContexts[sense.fr][token.start]=extra;
  }
  contexts[sense.fr]=tokens(sense.fr).map(t=>({...engine.resolve(sense.fr,t.text,t.start),start:t.start,end:t.end}));
  commonSenseSentences.push(sense.fr);
 }
}
const index=buildLibraryIndex(data.words,result,engine);
const study=buildWordGuides(index,result,engine);
result.guideReferences=study.references;
result.wordGuides=study.guides;
const complete=buildCompleteWordNotes(index,result,study.guides);
result.wordNotes=complete.notes;
Object.assign(result.coverage,study.coverage,complete.coverage);
const wordKnowledge=buildWordKnowledge({data,reader:result,engine});
const wordKnowledgeJson=JSON.stringify(wordKnowledge.payload);
fs.writeFileSync('public/word-knowledge.json',wordKnowledgeJson);
const studyPath='public/study-data.json';
const studyCatalog=buildStudyCatalog(index,result,data.articles,fs.existsSync(studyPath)?JSON.parse(fs.readFileSync(studyPath)):{},wordKnowledge.payload.references);
if(studyCatalog.gaps.length)throw Error('Missing independent study examples: '+studyCatalog.gaps.join(', '));
fs.writeFileSync(studyPath,JSON.stringify(studyCatalog));
const studyShards=buildStudyShards(studyCatalog,data);
const studyCoreJson=JSON.stringify(studyShards.core);
fs.writeFileSync('public/study-core.json',studyCoreJson);
fs.mkdirSync('public/study-shards',{recursive:true});
studyShards.shards.forEach((shard,i)=>{
 fs.writeFileSync(`public/study-shards/${i}.json`,JSON.stringify(shard));
});
const lookupIndexJson=JSON.stringify(buildLookupIndex({data,bundle:result,wordKnowledge:wordKnowledge.payload,enrollableKeys:studyShards.enrollableKeys}));
fs.writeFileSync('public/lookup-index.json',lookupIndexJson);
Object.assign(result.coverage,{enrollableEntries:studyCatalog.cards.length,studyGaps:studyCatalog.gaps.length});
const wkPayload=wordKnowledge.payload;
const fullEngine={...engine,resolve(sentence,token,start,settings){
 const r=engine.resolve(sentence,token,start,settings);
 if(!r.known&&wkPayload){
  const norm=normalizeForm(token||'');
  const elided=norm.match(/^(?:l|d|j|t|m|s|n|c|qu|jusqu)['’](.+)$/);
  const surface=elided?elided[1]:norm;
  const clitic=surface.replace(/(?:-(?:t-)?(?:je|tu|il|elle|on|nous|vous|ils|elles|le|la|les|moi|toi|lui|leur|en|y|ci|là))+$/,'');
  const mapped=wkPayload.surfaceMap?.[norm]||wkPayload.surfaceMap?.[surface]||(clitic!==surface?wkPayload.surfaceMap?.[clitic]:null);
  if(mapped){
   const w=engine.find(mapped.lemma);
   return {...r,lemma:mapped.lemma,pos:mapped.pos||w?.pos||r.pos,meaning:mapped.meaning,reason:mapped.reason||r.reason,wordId:w?.id||null,known:true,precise:true,referenceOnly:!w};
  }
  const ref=wkPayload.references?.[bare(surface)]||wkPayload.references?.[bare(norm)]||(clitic!==surface?wkPayload.references?.[bare(clitic)]:null);
  if(ref){
   return {...r,lemma:ref.lemma,pos:ref.pos||r.pos,meaning:ref.meaning,known:true,precise:true,referenceOnly:true};
  }
  if(clitic!==surface){
   const base=engine.resolve(sentence,clitic,start,{...settings,components:true});
   if(base.known)return {...base,token,reason:base.reason||`句中形式 ${token} → ${base.lemma}`};
  }
 }
 return r;
}};
for(const fr of new Set(commonSenseSentences)){
 contexts[fr]=tokens(fr).map(t=>({...fullEngine.resolve(fr,t.text,t.start),start:t.start,end:t.end}));
}
result.sentenceWords=sentenceWords;
fs.writeFileSync('public/reader-data.json',JSON.stringify(result));
const {contexts:fullContexts,...helpData}=result;
fs.writeFileSync('public/reader-help.json',JSON.stringify(helpData));
fs.mkdirSync('public/word-help',{recursive:true});
buildWordHelpShards(data,result,wordKnowledge.payload).forEach((shard,index)=>{
 fs.writeFileSync(`public/word-help/${index}.json`,JSON.stringify(shard));
});
const sentenceShards=Array.from({length:wordHelpShardCount},()=>({}));
for(const [fr,records] of Object.entries(contexts)){
 const components={};
 for(const {phrase} of records){
  if(!phrase)continue;
  const key=`${phrase.start}:${phrase.end}`;
  if(components[key])continue;
  const pieces=resolvePhraseComponents(fullEngine,fr,phrase);
  if(pieces.length)components[key]=pieces;
 }
 sentenceShards[wordHelpShard(fr)][fr]={records,zh:translations[fr],notes:specific[fr],...(sentenceWords[fr]?{words:sentenceWords[fr]}:{}),...(Object.keys(components).length?{components}:{})};
}
fs.mkdirSync('public/sentence-help',{recursive:true});
sentenceShards.forEach((shard,index)=>fs.writeFileSync(`public/sentence-help/${index}.json`,JSON.stringify(shard)));
fs.mkdirSync('public/article-help',{recursive:true});
for(const a of data.articles){
 const artHelp=buildArticleHelp(a,{articles,contexts,translations,notes:specific,sentenceWords,lexicon,engine:fullEngine});
 fs.writeFileSync(`public/article-help/${a.id}.json`,JSON.stringify(artHelp));
}
const bodyTopic=JSON.parse(fs.readFileSync('public/topics/body-parts.json','utf8'));
fs.writeFileSync('public/article-help/topic-body.json',JSON.stringify(buildTopicHelp(bodyTopic,{data,bundle:result,wordKnowledge:wkPayload})));
const kitchenTopic=JSON.parse(fs.readFileSync('public/topics/kitchen.json','utf8'));
const kitchenExtraTexts=[];
for(const r of kitchenTopic.readings||[]){
 kitchenExtraTexts.push(r.title,r.text,...(r.paragraphs||[]));
 for(const q of r.questions||[])kitchenExtraTexts.push(q.fr,q.answer,...(q.options||[]));
}
fs.writeFileSync('public/article-help/topic-kitchen.json',JSON.stringify(buildTopicHelp(kitchenTopic,{data,bundle:result,wordKnowledge:wkPayload,extraTexts:kitchenExtraTexts})));
const buildHash=crypto.createHash('sha256')
 .update(result.sourceHash)
 .update(data.sourceHash||'')
 .update(fs.readFileSync('public/context.js'))
 .update(fs.readFileSync('public/audio-index.json'))
 .update(fs.readFileSync('public/topics/body-parts.json'))
 .update(fs.readFileSync('public/topics/kitchen.json'))
 .update(JSON.stringify(specific))
 .update(JSON.stringify(sentenceWords))
 .update(wordKnowledgeJson)
 .update(studyCoreJson)
 .update(lookupIndexJson)
 .digest('hex').slice(0,12);
fs.writeFileSync('public/build-meta.json',JSON.stringify({version:buildHash}));
fs.writeFileSync('public/library-index.json',JSON.stringify(index));
fs.mkdirSync('work',{recursive:true});fs.writeFileSync('work/lookup-unresolved.txt',[...missing].sort().join('\n'));
const exampleTexts=new Set([...Object.values(lexicon),...Object.values(wordLexicon)].flatMap(k=>k.examples.map(e=>e.fr)));
const missingAudio=[...exampleTexts].filter(t=>!recordings[t]);fs.writeFileSync('work/reader-audio-missing.json',JSON.stringify(missingAudio));
console.log(JSON.stringify({...result.coverage,wordKnowledge:wordKnowledge.stats,missingExampleAudio:missingAudio.length,missingAudioCharacters:missingAudio.reduce((n,t)=>n+t.length,0)}));
