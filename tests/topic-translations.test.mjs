import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {sentences,tokens} from '../public/context.js';
import {loadTopicTranslations} from '../scripts/topic-translations.mjs';
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const bundle=read('public/reader-data.json'),kitchen=read('public/topics/kitchen.json'),help=read('scripts/topic-reading-help.json');

test('every selectable kitchen prose sentence has its own Chinese translation',()=>{
 let count=0;
 for(const story of kitchen.readings){const rows=help['topic-kitchen-'+story.id];
  story.paragraphs.forEach((paragraph,i)=>{assert.equal(rows[i].text,paragraph);assert.deepEqual(rows[i].sentences.map(s=>s.fr),sentences(paragraph).map(s=>s.text));for(const s of rows[i].sentences){assert.match(s.zh,/\p{Script=Han}/u);assert.ok(bundle.translations[s.fr]);count++;}});
 }
 assert.equal(count,73);assert.equal(bundle.coverage.topicSentenceTranslations,count);
 assert.equal(bundle.translations['La soupe doit maintenant mijoter doucement.'],'现在，汤需要小火慢慢炖。');
 assert.equal(bundle.translations['« Ils ne dorent pas du tout ! »'],'“它们根本没有煎出金黄色呀！”');
});
test('existing paired topic examples reach sentence help without a missing-translation placeholder',()=>{
 const topic=loadTopicTranslations();for(const fr of Object.keys(topic.translations))assert.ok(bundle.translations[fr]?.trim(),fr);
 assert.equal(bundle.translations['Je fais cuire le riz.'],'我把米煮熟。');
});
test('formal reading sentence translations remain available alongside topic prose',()=>{
 const data=read('public/data.json');for(const a of data.articles)for(const p of bundle.articles[a.id])for(const s of p.sentences)assert.ok(bundle.translations[s.fr],s.fr);
});

test('kitchen prose lookups cover exact tokens and use culinary senses',()=>{
 for(const paragraphs of Object.values(help))for(const paragraph of paragraphs)for(const {fr} of paragraph.sentences){
  assert.deepEqual(bundle.contexts[fr].map(({token,start,end})=>({text:token,start,end})), tokens(fr));
  for(const row of bundle.contexts[fr])assert.ok(row.known && /\p{Script=Han}/u.test(row.meaning), row.token+' in '+fr);
 }
 const lookup=(needle,token)=>Object.entries(bundle.contexts).find(([sentence])=>sentence.includes(needle))?.[1].find(row=>row.token===token);
 assert.match(lookup('Tom lave les légumes dans l’évier','l’évier').meaning,/水槽/);
 assert.match(lookup('elle fait revenir l’oignon','revenir').meaning,/煸炒/);
 assert.match(lookup('Ils ne dorent pas du tout','dorent').meaning,/金黄色/);
 assert.match(lookup('les retourne avec la spatule','retourne').meaning,/翻个面/);
});

test('every current exercise, review example and leisure line has sentence-level Chinese',async()=>{
 const {siteSentenceSources,extendSentenceTranslations}=await import('../scripts/site-sentences.mjs');
 const data=read('public/data.json');
 const sources=siteSentenceSources(data,bundle.wordLexicon,bundle.lexicon);
 for(const {fr} of sources)assert.match(bundle.translations[fr],/\p{Script=Han}/u,fr);
 const {units}=extendSentenceTranslations({...bundle.translations},sources);
 for(const fr of units)assert.match(bundle.translations[fr],/\p{Script=Han}/u,fr);
 assert.equal(bundle.translations['Pour participer à un concours.'],'为了参加比赛。');
 assert.equal(bundle.translations['Tu poses ta tasse sous la lampe.'],'你把杯子放在灯下。');
 assert.equal(bundle.translations['Il leur explique comment aller au musée.'],'他给他们指去博物馆的路。');
});

test('encountered vocabulary has translated examples and authored topic details',()=>{
 for(const [lemma, entry] of Object.entries(bundle.details)){
  assert.match(entry.summary,/\p{Script=Han}/u,lemma);
  assert.ok(entry.examples.length,lemma);
  for(const example of entry.examples)assert.match(example.zh,/\p{Script=Han}/u,example.fr);
 }
 assert.ok(bundle.topicDetails['évier'].uses.some(row=>row.fr==='un évier de cuisine'));
 assert.ok(bundle.topicDetails['faire revenir'].contrast.includes('revenir'));
 assert.ok(bundle.details['embouchure'].examples[0].zh.includes('河口'));
});
