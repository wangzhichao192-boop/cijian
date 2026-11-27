import fs from 'node:fs';
import {sentences} from '../public/context.js';
import {validateBackup,senseKey,withStudyCatalog} from '../public/core.js';
import {FIRST_REVIEW_DATES} from '../public/review-intake.js';
const data=JSON.parse(fs.readFileSync('public/data.json')),reader=JSON.parse(fs.readFileSync('public/reader-data.json')),source=JSON.parse(fs.readFileSync('scripts/review-source.json'));
for(const card of data.cards)if(source.senseAliases[card.id])card.senseId=source.senseAliases[card.id];
const study=JSON.parse(fs.readFileSync('public/study-data.json'));
const merged=withStudyCatalog(data,study);
const checked=validateBackup({version:1,events:source.events,favorites:[]},merged.cards,merged.words,[...JSON.parse(fs.readFileSync('public/card-history.json')),...study.history]);
for(const e of checked.events){
 if(e.type==='self-reported-forgot'){
  if(!e.senseId||!e.context.trim()||!e.meaning.trim())throw Error('Shared self-report requires a verified sense and actual report context: '+e.id);
  continue;
 }
 if(!['reading-review','reading-plan'].includes(e.type))throw Error('Only verified reading evidence or explicit self-reports belong in review-source');
 if(!data.articles.some(a=>a.id===e.articleId&&e.context&&a.paragraphs.some(p=>p.includes(e.context))))throw Error('Reading evidence must use exact actual body context: '+e.id);
}
data.reviewEvents=checked.events;
const byCardId = new Map(data.cards.map(card=>[card.id,card]));
for (const [cardId,date] of Object.entries(FIRST_REVIEW_DATES)) {
 const card=byCardId.get(cardId);
 if (!card) throw Error('Unknown first-review question: '+cardId);
 card.firstReviewDate=date;
}
const norm=s=>s.replace(/[\s。，；、：？！…,.!?;:（）()]/g,'');
for(const a of data.articles){
 const found=new Map();
 for(const paragraph of a.paragraphs)for(const sentence of sentences(paragraph))for(const r of reader.contexts[sentence.text]||[]){
  if(!r.wordId||r.ambiguous)continue;
  for(const c of data.cards.filter(c=>c.wordId===r.wordId)){
   // Exact meaning containment only. A spelling match cannot transfer another
   // sense's score; unmatched uses stay for the assistant's full-body audit.
   const answer=norm(c.answer),meaning=norm(r.meaning||'');
   if(!answer||!meaning.includes(answer))continue;
   if(!r.precise&&/[；;]/.test(r.meaning))continue;
   const key=senseKey(c);if(!found.has(key))found.set(key,{wordId:r.wordId,senseId:key,meaning:c.answer,context:sentence.text});
  }
 }
 for(const u of source.readingUnits?.[a.id]||[]){
  const card=data.cards.find(c=>c.wordId===u.wordId&&senseKey(c)===u.senseId);
  if(!card||u.meaning!==card.answer||!u.context||!a.paragraphs.some(p=>p.includes(u.context)))throw Error('Invalid reviewed contextual unit: '+a.id+' '+u.senseId);
  found.set(u.senseId,u);
 }
 a.reviewUnits=[...found.values()];
}
fs.writeFileSync('public/data.json',JSON.stringify(data));
console.log(JSON.stringify({sharedReviewVersion:1,readingEvents:checked.events.filter(e=>e.type==='reading-review').length,reportedFeedback:checked.events.filter(e=>e.type==='self-reported-forgot').length,articleUnits:data.articles.map(a=>[a.id,a.reviewUnits.length])}));
