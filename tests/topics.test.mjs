import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createTopics,topicWordDetail} from '../public/topics.js';
import {createWordPages} from '../public/word-pages.js';
import {makeContextEngine} from '../public/context.js';
import {showsWordOrigin} from '../public/word-entry.js';
import {escapeHtml} from '../public/core.js';
const atlas=JSON.parse(readFileSync(new URL('../public/topics/body-parts.json',import.meta.url)));
const kitchen=JSON.parse(readFileSync(new URL('../public/topics/kitchen.json',import.meta.url)));
const data=JSON.parse(readFileSync(new URL('../public/data.json',import.meta.url)));
const bundle=JSON.parse(readFileSync(new URL('../public/reader-help.json',import.meta.url)));
const wordPages=createWordPages({
 data,bundle,engine:makeContextEngine(data,bundle.glossary,bundle.lexicon,bundle.curated),
 text:escapeHtml,audio:()=>''
});

test('body atlas covers unique parts with independent knowledge and family links',()=>{
 assert.equal(atlas.words.length,23);assert.equal(new Set(atlas.words.map(w=>w.id)).size,23);
 assert.equal(atlas.words.reduce((n,w)=>n+w.family.length,0),44);
 for(const w of atlas.words){for(const key of ['fr','zh','forms','ipa','memory','example','translation','relation'])assert.ok(w[key],w.id+' '+key);assert.ok(['front','face','back'].includes(w.view));assert.ok(w.sources.every(s=>s.url.startsWith('https://')));assert.ok(!('due' in w)&&!('wordId' in w)&&!('correct' in w));}
});
test('topic navigation changes the matching card without storage or review writes',async()=>{
 global.MouseEvent=class {constructor(type,options){this.type=type;Object.assign(this,options);}};
 const handlers={};global.document={addEventListener:(type,fn)=>handlers[type]=fn};global.fetch=async()=>({ok:true,json:async()=>atlas});global.matchMedia=()=>({matches:false});
 let writes=0;global.localStorage={setItem(){writes++;}};
 const host={isConnected:true,innerHTML:'',querySelector(){return this.card;},querySelectorAll(){return [];},card:{innerHTML:'',querySelector(){return null;}}};
 const topic=createTopics({wordPages:()=>wordPages});await topic.render(host);assert.match(host.innerHTML,/la main/);assert.match(host.innerHTML,/manuscript/);
 const choose=id=>handlers.click({target:{closest:selector=>selector==='#topics-content'?host:selector==='[data-body-word]'?{dataset:{bodyWord:id}}:null}});
 choose('dent');assert.match(host.innerHTML,/la dent/);assert.match(host.innerHTML,/dentiste/);assert.match(host.innerHTML,/aria-pressed="true">头面/);
 choose('dos');assert.match(host.innerHTML,/le dos/);assert.match(host.innerHTML,/un dossier/);
 choose('main');assert.match(host.innerHTML,/la main/);choose('pied');assert.match(host.card.innerHTML,/le pied/);assert.match(host.card.innerHTML,/piéton/);assert.equal(writes,0);
 let clicked=0;handlers.keydown({key:'Enter',preventDefault(){},target:{closest:()=>({dispatchEvent(){clicked++;}})}});assert.equal(clicked,1);
});
test('every title plays an exact, standalone French recording',()=>{
 const r=JSON.parse(readFileSync(new URL('../public/audio-index.json',import.meta.url))).recordings;
 for(const w of atlas.words){assert.equal(w.audioText,w.fr);const a=r[w.audioText];assert.equal(a.verifiedText,w.fr);assert.equal(a.language,'fr');assert.equal(a.alignmentVerified,true);assert.equal(a.start,undefined);assert.equal(a.end,undefined);assert.ok(readFileSync(new URL('../public/'+a.src,import.meta.url)).length>1000);}
});
test('diagrams are excluded from prose lookup and labels are bilingual HTML',()=>{
 const lookup=readFileSync(new URL('../public/inline-lookup.js',import.meta.url),'utf8');assert.match(lookup,/skip='svg,/);
 const source=readFileSync(new URL('../public/topics.js',import.meta.url),'utf8');assert.match(source,/body-word-label/);assert.match(source,/span lang="fr"/);assert.match(source,/topicWordDetail/);
});

test('body and kitchen terms use the same knowledge pages as the full word dialog',()=>{
 for(const [group,isKitchen] of [[atlas.words,false],[kitchen.words,true]])for(const term of group){
  const state={panel:'origin'};
  const markup=topicWordDetail(term,{kitchen:isKitchen,pages:wordPages,state});
  const namespace=isKitchen?'kitchen-topic':'body-topic';
  assert.match(markup,/打开完整词条/,term.fr);
  if(!showsWordOrigin(term.fr)){
   assert.match(markup,/word-detail-layout--single/,term.fr);
   assert.doesNotMatch(markup,/data-help-tab/,term.fr);
   assert.equal(state.panel,'meaning',term.fr);
   continue;
  }
  const panels=[['meaning','用法与例句'],['origin','(?:词源与助记|助记)']];
  if(term.family.length)panels.push(['family','(?:衍生词|相关词)']);
  for(const [id,label] of panels) {
   assert.match(markup,new RegExp('id="'+namespace+'-tab-'+id+'"[^>]*>'+label+'<'),term.fr);
   assert.match(markup,new RegExp('id="'+namespace+'-panel-'+id+'"'),term.fr);
  }
  assert.equal(state.panel,'origin',term.fr);
 }
});

test('dictionary senses pair their own examples with translations and family notes',()=>{
 for(const [lemma,word] of Object.entries(bundle.commonSenses)){
  const item=wordPages.render({lemma});
  const {html,w}=item;
  const explanation=bundle.wordNotes[w?.id||lemma]?.explanation;
  assert.ok(html.includes(escapeHtml(word.connection)) || (explanation?.memory && html.includes(escapeHtml(explanation.memory))),lemma);
  const senseTag=word.senses.length===1?'h3':'summary';
  for(const sense of word.senses){
   assert.ok(html.includes(`<${senseTag}>`+escapeHtml(sense.meaning)+`</${senseTag}>`),lemma);
   assert.equal(bundle.translations[sense.fr],sense.zh);
   assert.ok(Object.values(bundle.curated[sense.fr]).some(r=>r.lemma===lemma && r.meaning===sense.meaning));
  }
 }
 const {html}=wordPages.render({lemma:'mur'});
 for(const gloss of ['砌墙封堵','厚墙、城墙','墙云'])assert.ok(html.includes(gloss));
 assert.ok(!html.includes('>wall cloud<'));
 const posts=bundle.dictionarySenses.poste;
 assert.ok(posts.some(p=>p.gender==='masculine' && p.definitions.includes('job, post')));
 assert.ok(posts.some(p=>p.gender==='feminine' && p.definitions.includes('post office')));
});

test('word history and family pages show explanations without dictionary-only fallbacks',()=>{
 const {html}=wordPages.render({id:'V1040',lemma:'guérir',panel:'origin'});
 assert.match(html,/warjan/);
 assert.match(html,/Le médecin me soigne/);
 assert.match(html,/nous guérissons/);
 assert.match(html,/data-help-lemma="la guérison"/);
 assert.match(html,/民间治疗者/);
 assert.match(html,/词形与用法[\s\S]*过去分词/);

 const unreviewed=createWordPages({data,bundle:{...bundle,
  wordNotes:{unreviewed:{histories:[{source:'Unreviewed dictionary extract'}],family:[{word:'guérison',zh:'未核对的词族'}],
   learning:{example:{fr:'Exemple copié.',zh:'搬过来的例句。',meaning:'占位释义'},relations:[{word:'guérison',zh:'自动关联'}]}}},
  wordGuides:{unreviewed:{family:[{word:'cuire',zh:'自动关联'}]}}
 },engine:makeContextEngine(data,bundle.glossary,bundle.lexicon,bundle.curated),text:escapeHtml,audio:()=>''});
 const fallback=unreviewed.render({lemma:'unreviewed'}).html;
 assert.doesNotMatch(fallback,/panel-origin|panel-family|Unreviewed dictionary extract|自动关联|搬过来的例句/);
});

test('sentences, compounds and fixed expressions open directly to their usage and examples',()=>{
 for(const [lemma,id,example] of [
  ['ce n’est pas la peine','V1366',/不用打车/],
  ['centre-ville','V0123',/市中心/],
  ['pomme de terre','V0619',/土豆/],
  ['portefeuille',undefined,/钱包/],
  ['d’habitude','V0199',/通常|平时/],
  ['tenir compte de','V0794',/考虑到|顾及/]
 ]){
  const item={lemma,id,panel:'origin'};
  const {html}=wordPages.render(item);
  assert.equal(item.panel,'meaning',lemma);
  assert.match(html,/word-detail-layout--single/,lemma);
  assert.match(html,example,lemma);
  assert.match(html,/lexicon-example/,lemma);
  assert.doesNotMatch(html,/data-help-tab|word-origin-statement|word-related-list/,lemma);
 }
 const {html}=wordPages.render({lemma:'tenir'});
 assert.match(html,/data-help-tab="origin"/);
 assert.match(html,/data-help-tab="family"/);
});
