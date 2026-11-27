import test from 'node:test';
import assert from 'node:assert/strict';
import {dailyReviewPlan,reviewSchedule,dayKey} from '../public/core.js';
import {progressChanged} from '../public/sync.js';
import {readFileSync} from 'node:fs';
import {bare,makeWordIndex} from '../public/context.js';
import {createWordPages} from '../public/word-pages.js';
import {withStudyCatalog,escapeHtml} from '../public/core.js';
import {wordHelpShard} from '../public/word-help-data.js';
import {buildWordHelpShards} from '../scripts/word-help-shards.mjs';

test('bulk scheduling preserves per-sense history, revisions and duplicate event handling',()=>{
 const cards=[{id:'a',wordId:'w',revision:2,scheduleRevisions:[1]}, {id:'b',wordId:'w',revision:1}, {id:'c',wordId:'other'}];
 const words=[{id:'w'},{id:'other'}];
 const event=(id,at,extra)=>({id,at:at+'T04:00:00Z',wordId:'w',cardId:'a',revision:1,correct:true,...extra});
 const first=event('first','2026-10-10',{});
 const events=[event('later','2026-10-13',{}),first,event('forgot-b','2026-10-15',{type:'self-reported-forgot',senseId:'b'}),event('other-sense','2026-10-16',{senseId:'not-a'}),first];
 const plan=dailyReviewPlan(cards,{words,events,today:'2026-10-26'});
 for(const row of [...plan.items,...plan.overflow]){
  const {card,...actual}=row;
  assert.deepEqual(actual,reviewSchedule(card,words.find(w=>w.id===card.wordId),events));
 }
 assert.equal(plan.items.length,3);
 assert.equal(plan.items.find(r=>r.card.id==='a').due,'2026-10-20');
 assert.equal(plan.items.find(r=>r.card.id==='b').due,'2026-10-16');
 assert.equal(dayKey(new Date('2026-10-25T15:59:59Z')),'2026-10-25');
 assert.equal(dayKey(new Date('2026-10-25T16:00:00Z')),'2026-10-26');
});

test('unchanged cloud history avoids rerendering but remote evidence and preference cancellations apply',()=>{
 const op={wordId:'w',saved:true,changedAt:'2026-10-25T00:00:00Z',operationId:'one'};
 const previous={events:[{id:'a'}],favoriteOps:[op],masteredOps:[op]};
 const same=structuredClone(previous);
 assert.equal(progressChanged(previous,same),false);
 assert.equal(progressChanged(previous,{...same,events:[...same.events,{id:'b'}]}),true);
 assert.equal(progressChanged(previous,{...same,events:[{id:'a',reviewAhead:true}]}),true);
 for(const key of ['favoriteOps','masteredOps']){
  assert.equal(progressChanged(previous,{...same,[key]:[{...op,saved:false,operationId:'cancel'}]}),true);
  assert.equal(progressChanged(previous,{...same,[key]:[{...op,operationId:'newer',changedAt:'2026-10-26T00:00:00Z'}]}),true);
 }
 const another={...op,wordId:'z'};
 assert.equal(progressChanged({...previous,favoriteOps:[op,another]},{...same,favoriteOps:[another,op]}),false);
});

test('exact guide entries remain findable under filters and aliases do not hide exact headwords',async()=>{
 const {searchLibrary,libraryQuery}=await import('../public/library-search.js');
 const catalog=JSON.parse(readFileSync(new URL('../public/library-index.json',import.meta.url),'utf8'));
 const studied=new Set(catalog.filter(row=>row.id).map(row=>row.id));
 const base={studied,mastered:new Set(),favorites:new Set(),quizWords:studied};
 const guides=['apercevoir','percevoir','une démarche','un délai','obtenir','découvrir','une rencontre','remettre'];
 for(const word of guides){
  const rows=searchLibrary(catalog,libraryQuery(word),{...base,onlyFavorites:true});
  assert.equal(rows[0]?.entry.lemma,word);
  assert.equal(rows[0].outside,true);
 }
 for(const [query,word] of [['demarche','une démarche'],['delai','un délai'],['aperçois','apercevoir'],['手续','une démarche']]){
  assert.equal(searchLibrary(catalog,libraryQuery(query),base)[0]?.entry.lemma,word);
 }
 assert.ok(searchLibrary(catalog,'',base).every(row=>row.entry.id));
});

test('word pages render identical content from the selected shard without loading the full dictionary',()=>{
 const read=file=>JSON.parse(readFileSync(new URL(`../public/${file}.json`,import.meta.url),'utf8'));
 const base=read('data'),bundle=read('reader-help');
 const data=withStudyCatalog(base,read('study-data'));
 const engine=makeWordIndex(base.words);
 const services={data,engine,text:escapeHtml,audio:()=>''};
 const full=createWordPages({...services,bundle});
 const shards=buildWordHelpShards(base,bundle);
 const pages=shards.map(shard=>{
  const known=new Set(shard.relatedEntries);
  return createWordPages({...services,bundle:shard,hasRelatedEntry:key=>known.has(key)});
 });
 const words=new Map(data.words.map(word=>[word.id,word]));
 for(const {lemma,id} of read('library-index')){
  const word=words.get(id)||engine.find(lemma)||words.get(`gloss:${bare(lemma)}`);
  const entry={lemma,id,word,includePractice:!!word&&!word.referenceOnly};
  const index=wordHelpShard(lemma);
  assert.equal(pages[index].render({...entry}).html,full.render({...entry}).html,lemma);
 }
 const size=object=>Buffer.byteLength(JSON.stringify(object));
 assert.ok(Math.max(...shards.map(size))<size(bundle)/25);
});
