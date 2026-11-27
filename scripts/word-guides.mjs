import fs from 'node:fs';
import {bare, tokens} from '../public/context.js';
import {showsWordOrigin} from '../public/word-entry.js';

const snapshot = name => JSON.parse(fs.readFileSync(new URL(name,import.meta.url),'utf8'));
const commonEnglish = new Set(`active affair aid amity apostrophe architecture article artisan artist assist attentive autumn avenue baguette base bomb bonbon bouquet bourgeois boutique brilliant bureau calm campaign caress carton cartoon casserole cause cereal certain certificate chaise chapter chef cinema climate close concert coup couple course crayon crepe croissant date debut degree dentist department derange dessert detail develop displacement encore ensemble envelope envisage exist expose exposition expression facade facilitate faux florist formula garage gourmet gratitude grave group hotel humour ideal imagine infection journal judgement judgment lamp large legume lemonade lentil lever locale machine madame malady manual matinee menu message meter metro minute mobilise mobilize mode mousse mustache nasal nature numeric option page parachute parasol passage passport personnel petite philosophy photography plane plateau point pose program promenade proprietary question reality realizable report restaurant role rouge salon sauce sculpt serve sombre spectacle technique telephone television tender toilet unique utilise utilize vague ventral version vest zero`.split(/\s+/));

export function buildWordGuides(index, reader, engine) {
 const etymology = snapshot('etymdb-headwords.json');
 const morphology = snapshot('morpholex-headwords.json');
 const wiktionary = snapshot('wiktionary-headwords.json');
 const rows = new Map();
 for(const row of index) {
  const key = bare(row.lemma);
  if(!rows.has(key)) rows.set(key,[]);
  rows.get(key).push(row);
 }
 const related = (lemma, relation) => {
  const entries = rows.get(lemma);
  if(!entries?.length) return null;
  return {word:entries[0].lemma,zh:[...new Set(entries.map(row=>row.summary))].join('；'),relation};
 };
 const guides = {};
 const missingExamples = [];
 let bilingual = 0;
 for(const [key, entries] of rows) {
  const detail = reader.details[key], topic = reader.topicDetails[key], curated = reader.lexicon[key];
  for(const row of entries) {
   const own = reader.wordLexicon[row.id];
   const examples = [own,topic,detail,curated].flatMap(record=>[...(record?.examples||[]),...(record?.senses||[])]);
   if(examples.some(e=>e.fr&&/\p{Script=Han}/u.test(e.zh||reader.translations[e.fr]||''))) bilingual++;
   else missingExamples.push(row.lemma);
  }
  const pieces = new Map();
  const components = tokens(key);
  if(components.length>1) for(const token of components) {
   const resolved = engine.resolve(key,token.text,token.start,{components:true});
   const lemma = bare(resolved.lemma||'');
   const row = related(lemma,'短语里的词');
   if(lemma!==key&&row&&!pieces.has(lemma)) pieces.set(lemma,{...row,zh:resolved.meaning||row.zh});
  }
  if(!entries.some(row=>showsWordOrigin(row.lemma,row.pos))) {
   if(pieces.size) guides[key]={components:[...pieces.values()]};
   continue;
  }
  const etym = etymology.entries[key], morph = morphology.entries[key], wiki = wiktionary.entries[key];
  const unambiguous = entries.length === 1;
  // Prefer direct modern relations and keep useful expressions behind them.
  const direct = [...(wiki?.parts||[]).filter(word=>rows.has(word)).map(word=>[word,'构词基础']),
   ...(etym?.family||[]).map(([word,kind])=>[word,kind==='base'?'构词基础':'派生词']),
   ...(wiki?.family||[]).map(word=>[word,tokens(word).length>1?'相关表达':'派生词']),
   ...(morph?.family||[]).map(word=>[word,'同族词'])];
  const unique = new Map();
  for(const [word,relation] of direct) if(!unique.has(word)&&word!==key) unique.set(word,relation);
  const family = unambiguous ? [...unique].map(([word,relation])=>related(word,relation)).filter(Boolean).slice(0,6) : [];
  const english = unambiguous ? etym?.english?.filter(word=>commonEnglish.has(word))||[] : [];
  const parts = unambiguous ? wiki?.parts||morph?.parts||[] : [];
  const origin = unambiguous ? wiki?.origin||etym?.origin : null;
  if(family.length||pieces.size||english.length||parts.length||origin) guides[key]={
   ...(family.length?{family}:{}),...(pieces.size?{components:[...pieces.values()]}:{}),
   ...(english.length?{english}:{}),...(parts.length?{parts}:{}),...(origin?{origin}:{}),
   ...(unambiguous&&wiki?{wiktionary:true}:{}),...(unambiguous&&morph?{morphology:true}:{}),
   ...(unambiguous&&etym?{etymology:true}:{})
  };
 }
 if(missingExamples.length)throw Error('Missing bilingual lookup examples: '+missingExamples.join(' | '));
 return {
  guides,
  references:{etymology:{label:etymology.source,url:etymology.url},morphology:{label:morphology.source,url:morphology.url},wiktionary:{label:wiktionary.source,url:wiktionary.url}},
  coverage:{lookupExamples:bilingual,researchGuides:Object.keys(guides).length,
   morphologicalGuides:Object.values(guides).filter(g=>g.parts||g.family).length,
   historicalGuides:Object.values(guides).filter(g=>g.origin).length,
   englishGuides:Object.values(guides).filter(g=>g.english).length}
 };
}
