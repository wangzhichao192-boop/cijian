import test from 'node:test';
import assert from 'node:assert/strict';
import {dailyReviewPlan,reviewSchedule,dayKey} from '../public/core.js';
import {progressChanged,opsDigest} from '../public/sync.js';
import {readFileSync,readdirSync} from 'node:fs';
import {bare,makeWordIndex,sentences} from '../public/context.js';
import {createWordPages} from '../public/word-pages.js';
import {withStudyCatalog,escapeHtml,validateBackup,studyEnrollment,studyKey,studiedWordIds} from '../public/core.js';
import {wordHelpShard,studyShardId,expandLookupIndex} from '../public/word-help-data.js';
import {buildWordHelpShards} from '../scripts/word-help-shards.mjs';
import {buildWeakIndex,latestWeakEvent} from '../public/reading.js';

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
 const base=read('data'),wk=read('word-knowledge'),bundle={...read('reader-help'),knowledge:wk};
 const data=withStudyCatalog(base,read('study-data'));
 const engine=makeWordIndex(base.words);
 const services={data,engine,text:escapeHtml,audio:()=>''};
 const full=createWordPages({...services,bundle});
 const shards=buildWordHelpShards(base,bundle,wk);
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

test('per-article help bundles match full reader-data contexts and stay tiny',()=>{
 const read=file=>JSON.parse(readFileSync(new URL(`../public/${file}`,import.meta.url),'utf8'));
 const data=read('data.json'),full=read('reader-data.json');
 for(const article of data.articles){
  const raw=readFileSync(new URL(`../public/article-help/${article.id}.json`,import.meta.url),'utf8');
  assert.ok(Buffer.byteLength(raw)<250*1024,`article-help/${article.id}.json too large: ${Buffer.byteLength(raw)}`);
  const part=JSON.parse(raw);
  for(const p of article.paragraphs){
   for(const s of sentences(p)){
    assert.deepEqual(part.contexts[s.text],full.contexts[s.text],`${article.id}: ${s.text}`);
   }
  }
  for(const item of article.exerciseItems||[]){
   for(const o of item.options||[]){
    if(full.translations[o])assert.equal(part.translations[o],full.translations[o],`${article.id} option: ${o}`);
   }
  }
 }
});

test('per-topic help bundles match full reader-help for every body and kitchen word',()=>{
 const read=file=>JSON.parse(readFileSync(new URL(`../public/${file}`,import.meta.url),'utf8'));
 const base=read('data.json'),wk=read('word-knowledge.json'),bundle={...read('reader-help.json'),knowledge:wk};
 const data=withStudyCatalog(base,read('study-data.json'));
 const engine=makeWordIndex(base.words);
 const services={data,engine,text:escapeHtml,audio:()=>''};
 const full=createWordPages({...services,bundle});
 for(const [topicFile,helpFile,scope] of [
  ['topics/body-parts.json','article-help/topic-body.json','body-topic'],
  ['topics/kitchen.json','article-help/topic-kitchen.json','kitchen-topic']
 ]){
  const raw=readFileSync(new URL(`../public/${helpFile}`,import.meta.url),'utf8');
  assert.ok(Buffer.byteLength(raw)<180*1024,`${helpFile} too large: ${Buffer.byteLength(raw)}`);
  const topicHelp=JSON.parse(raw);
  const known=new Set(topicHelp.relatedEntries||[]);
  const sliced=createWordPages({...services,bundle:topicHelp,hasRelatedEntry:key=>known.has(key)});
  const topic=read(topicFile);
  for(const w of topic.words){
   assert.equal(sliced.render({lemma:w.fr},scope).html,full.render({lemma:w.fr},scope).html,`${topicFile}:${w.fr}`);
  }
 }
});

test('public JS modules never import duplicate ?v= versions of the same module',()=>{
 const dir=new URL('../public/',import.meta.url);
 const specs=new Map();
 for(const name of readdirSync(dir).filter(f=>f.endsWith('.js'))){
  const src=readFileSync(new URL(name,dir),'utf8');
  for(const m of src.matchAll(/(?:from|import)\s*['"](\.\/[^'"]+?\.js(?:\?[^'"]*)?)['"]/g)){
   const spec=m[1],base=spec.split('?')[0];
   if(!specs.has(base))specs.set(base,new Set());
   specs.get(base).add(spec);
  }
 }
 const dupes=[...specs.entries()].filter(([,set])=>set.size>1);
 assert.deepEqual(dupes,[],'Duplicate module URLs found');
});

test('buildWeakIndex isolates senses on polysemous words and matches latest event order',()=>{
 const events=[
  {id:'1',wordId:'V0100',senseId:'V0100-01',type:'reading-review',outcome:'understood',context:'Il règle le problème.',at:'2026-11-20T01:00:00Z'},
  {id:'2',wordId:'V0100',senseId:'V0100-02',type:'self-reported-forgot',context:'Il règle la selle.',meaning:'调节',at:'2026-11-25T01:00:00Z'},
 ];
 const idx=buildWeakIndex(events,[]);
 // Forgetting sense 02 ("调节") must NOT mark sense 01 ("解决") weak
 const s1=latestWeakEvent(idx,'V0100','V0100-01','Il règle le problème.');
 assert.equal(s1?.id,'1');
 assert.equal(s1?.outcome,'understood');
 const s2=latestWeakEvent(idx,'V0100','V0100-02','Il règle la selle.');
 assert.equal(s2?.id,'2');
 assert.equal(s2?.type,'self-reported-forgot');
 // Mastered set works in O(1)
 const idxMastered=buildWeakIndex(events,[{wordId:'V0100',saved:true}]);
 assert.equal(idxMastered.mastered.has('V0100'),true);
});

test('opsDigest is order-independent and detects preference changes',()=>{
 const a={wordId:'V0001',saved:true,changedAt:'2026-11-25T00:00:00Z',operationId:'op1'};
 const b={wordId:'V0002',saved:false,changedAt:'2026-11-26T00:00:00Z',operationId:'op2'};
 assert.equal(opsDigest({favoriteOps:[a,b],masteredOps:[]}),opsDigest({favoriteOps:[b,a],masteredOps:[]}));
 assert.notEqual(opsDigest({favoriteOps:[a],masteredOps:[]}),opsDigest({favoriteOps:[{...a,saved:false}],masteredOps:[]}));
});

test('sharded lookup-index and study-core stay lean while hydrating any enrolled reference word on demand',()=>{
 const readRaw=rel=>readFileSync(new URL(`../public/${rel}`,import.meta.url),'utf8');
 const studyCoreRaw=readRaw('study-core.json');
 const lookupIndexRaw=readRaw('lookup-index.json');
 assert.ok(Buffer.byteLength(studyCoreRaw)<200*1024,`study-core.json too large: ${Buffer.byteLength(studyCoreRaw)}`);
 assert.ok(Buffer.byteLength(lookupIndexRaw)<750*1024,`lookup-index.json too large: ${Buffer.byteLength(lookupIndexRaw)}`);

 const wk=JSON.parse(readRaw('word-knowledge.json'));
 const {knowledge,knownKeys}=expandLookupIndex(JSON.parse(lookupIndexRaw));
 assert.equal(Object.keys(knowledge.refStubs).length,Object.keys(wk.references).length);
 assert.equal(Object.keys(knowledge.surfaceMap).length,Object.keys(wk.surfaceMap).length);
 assert.ok(knownKeys.length>=Object.keys(wk.references).length);

 const base=JSON.parse(readRaw('data.json'));
 const core=JSON.parse(studyCoreRaw);
 const fullStudy=JSON.parse(readRaw('study-data.json'));
 assert.equal(core.totalCatalogWords,fullStudy.words.length);
 const data=withStudyCatalog(base,core);
 const history=[...JSON.parse(readRaw('card-history.json')),...core.history];

 for(const lemma of ['empêcher','escalader','touchant','intouchable','onde']){
  const id=studyKey(lemma);
  assert.ok(knowledge.enrollable.has(lemma),`lookup-index missing enrollable key: ${lemma}`);
  const shard=JSON.parse(readRaw(`study-shards/${studyShardId(id)}.json`));
  const w=shard.words.find(x=>x.id===id);
  const c=shard.cards.find(x=>x.wordId===id);
  assert.ok(w&&c,`missing word/card in study-shard for ${lemma}`);
  const hydratedWords=[...data.words,w];
  const hydratedCards=[...data.cards,c];
  const hydratedHistory=[...history,...shard.history];
  const ev=studyEnrollment({wordId:id,lemma,meaning:w.meaning},{id:'sharded:'+lemma,sessionId:'study:'+lemma,at:'2026-12-02T10:00:00.000Z'});
  const checked=validateBackup({version:1,events:[ev],favorites:[]},hydratedCards,hydratedWords,hydratedHistory);
  assert.equal(checked.events.length,1);
  assert.equal(studiedWordIds(hydratedWords,checked.events).has(id),true);
 }
});
