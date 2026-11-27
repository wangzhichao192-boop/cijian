import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {bare, sentences, targetStart, tokens} from '../public/context.js';
import {studyKey} from '../public/core.js';

const chinese = text => /\p{Script=Han}/u.test(text || '');
const simpleMeaning = text => text?.split('｜').at(-1)?.trim();
const partOfSpeech = {noun:'名词',verb:'动词',adj:'形容词',adv:'副词',prep:'介词',pron:'代词',conj:'连词',intj:'感叹词',name:'专名',num:'数词',det:'限定词',phrase:'短语'};
const decoys = ['修理自行车', '办理入住', '把杯子洗干净', '查阅火车时刻表', '把窗帘拉上', '把灯关上', '热带雨林', '羊毛围巾', '金属书架', '沙滩排球', '圆形餐桌', '陶瓷水杯'];

const authored = new Map(readFileSync(new URL('study-examples.tsv', import.meta.url), 'utf8').trim().split('\n').map(line => {
 const [lemma,example,translation,target,answer] = line.split('\t');
 if (targetStart(example,target)<0 || !chinese(translation) || !chinese(answer)) throw Error('Invalid study example: '+lemma);
 return [bare(lemma.trim()),{example,translation,target,answer}];
}));

export function buildStudyCatalog(index, reader, articles, previous = {}) {
 const words = [], cards = [], gaps = [], activeIds = new Set();
 const sourceSentences = new Set(articles.flatMap(a => a.paragraphs.flatMap(p => sentences(p).map(s => s.text))));
 const history = new Map((previous.history || []).map(c => [`${c.id}:${c.revision}`, c]));
 const previousWords = new Map((previous.words || []).map(word => [word.id, word]));
 for (const row of index.filter(w => !w.id)) {
  const key = bare(row.lemma);
  if (!key || key.length > 160 || !/[\p{L}]/u.test(key)) continue;
  const id = studyKey(key), detail = reader.details[key], topic = reader.topicDetails[key], entry = reader.lexicon[key];
  if (activeIds.has(id)) throw Error('Duplicate study entry: '+id);
  const forms = [...new Set([key, ...row.aliases, ...(detail?.forms || []), ...(entry?.forms || []), ...(Array.isArray(topic?.forms) ? topic.forms : (topic?.forms || '').split(/\s+[·→]\s+/u))])];
  const examples = [...(topic?.senses || []), ...(topic?.examples || []), ...(entry?.examples || []), ...(detail?.examples || []), ...(detail?.contexts || [])];
  const matches = examples.flatMap(e => {
   if (!chinese(e.zh) || !e.fr) return [];
   const target = [e.form, ...forms].find(form => form && targetStart(e.fr, form) >= 0);
   if (!target) return [];
   const parts = sentences(e.fr);
   if (parts.length !== 1 || !/[.!?…][»”"]?$/u.test(e.fr) || tokens(e.fr).length < 2) return [];
   const marked = e.meaning || detail?.contexts?.find(c => c.fr === e.fr)?.meaning;
   return [{example:e.fr, translation:e.zh, target:e.fr.slice(targetStart(e.fr,target),targetStart(e.fr,target)+target.length), answer:simpleMeaning(marked || row.summary)}];
  });
  const example = [authored.get(key), ...matches].find(e => e && !sourceSentences.has(e.example));
  if (!example) { gaps.push(row.lemma); continue; }
  const options = decoys.slice((key.codePointAt(0)%4)*3).concat(decoys);
  const distractors = [...new Set(options)].filter(d => !example.answer.includes(d) && !d.includes(example.answer) && !example.translation.includes(d)).slice(0,3);
  if (!chinese(example.answer) || distractors.length !== 3) throw Error('Invalid study question: '+row.lemma);
  const parts = [...new Set((reader.wordNotes[key]?.histories || []).map(h => partOfSpeech[h.pos]).filter(Boolean))];
  const pos = row.pos || topic?.pos || entry?.pos || detail?.meanings.find(m => m.pos)?.pos || (parts.length === 1 ? parts[0] : previousWords.get(id)?.pos || '');
  const word = {id,word:row.lemma,pos,meaning:row.summary,example:example.example,
   examples:[{fr:example.example,zh:example.translation,form:example.target,meaning:example.answer}],forms:[],referenceOnly:true,studyCatalog:true,review:{}};
  row.pos = pos;
  const card = {id:id+'-meaning-01',wordId:id,group:'新语境',kind:'context',quizOnly:true,...example,distractors};
  card.revision = Number.parseInt(createHash('sha256').update(JSON.stringify(card)).digest('hex').slice(0,8),16);
  words.push(word);
  cards.push(card);
  history.set(`${card.id}:${card.revision}`,card);
  activeIds.add(id);
  row.studyId = id;
 }
 // These words gained a separate personal sense. Keep their previously
 // enrolled senses available under their original IDs and revisions.
 for (const wordId of [studyKey('envers'),studyKey('légende')]) {
  if (activeIds.has(wordId)) continue;
  const card=(previous.cards||[]).find(item=>item.wordId===wordId)
   || (previous.history||[]).findLast(item=>item.wordId===wordId);
  if (card) cards.push(card);
 }
 // Keep prior identities readable even if a later build promotes them into the base catalog.
 for (const word of previous.words || []) if (!activeIds.has(word.id)) words.push(word);
 const cardsByWord = new Map(cards.map(c => [c.wordId,c]));
 const enrollments = {};
 const readingUnits = Object.fromEntries(articles.map(article => {
  const units = new Map(), encountered = new Map();
  for (const paragraph of article.paragraphs) for (const sentence of sentences(paragraph)) {
   for (const r of reader.contexts[sentence.text] || []) {
    if (r.wordId || r.ambiguous || !r.lemma) continue;
    const lemma = bare(r.lemma), card = cardsByWord.get(studyKey(lemma));
    if (!card) continue;
    const meaning = simpleMeaning(r.meaning);
    if (chinese(meaning) && !encountered.has(card.wordId)) {
     encountered.set(card.wordId,{wordId:card.wordId,lemma,meaning,context:sentence.text});
    }
    if (meaning !== card.answer) continue;
    units.set(card.id,{wordId:card.wordId,senseId:card.id,meaning:card.answer,context:sentence.text});
   }
  }
  enrollments[article.id] = [...encountered.values()];
  return [article.id,[...units.values()]];
 }));
 return {words,cards,history:[...history.values()],readingUnits,enrollments,gaps};
}
