import fs from 'node:fs';
import {sentences, tokens} from '../public/context.js';
import {notes, cats, shop, relaxLines} from '../public/relax.js';

const read = file => JSON.parse(fs.readFileSync(new URL('../'+file, import.meta.url), 'utf8'));
const ignoredLabel = text => /^[A-D][.]$/u.test(text) || /^[A-D](?:\s*→\s*[A-D])+\.?$/u.test(text);
const hasChinese = text => /\p{Script=Han}/u.test(text || '');
const splitChinese = text => text.match(/[^。！？]+(?:[。！？]+[”’」』）]*|$)/gu)?.map(part=>part.trim()).filter(Boolean) || [];

export function siteSentenceSources(data, wordLexicon, lexicon) {
 const sources = [];
 const add = (group, fr, zh='', align=false) => {
  if (typeof fr==='string' && fr.trim() && tokens(fr).length) sources.push({group, fr, zh, align});
 };
 for (const a of data.articles) {
  add('titles', a.title, a.titleZh);
  for (const q of a.exerciseItems) {
   add('prompts', q.fr, q.zh);
   add('answers', q.answer.fr, q.answer.zh);
   add('evidence', q.answer.evidence);
   for (const option of q.options) add('options', option);
  }
 }
 for (const b of data.books||[]) add('titles',b.title,b.titleZh);
 for (const card of data.cards) add('cards', card.example, card.translation, true);
 for (const entry of [...Object.values(wordLexicon), ...Object.values(lexicon)]) {
  for (const e of entry.examples) add('examples', e.fr, e.zh, true);
 }
 for (const n of notes) add('relax', n[1], n[2], true);
 for (const c of cats) add('relax', c[0], c[1], true);
 for (const s of shop) {
  add('relax', s.fr, s.story, true);
  add('relax', s.name, s.zh);
 }
 for (const line of relaxLines()) add('relax', line.fr, line.zh, true);
 for (const row of fs.readFileSync(new URL('encounter-examples.tsv',import.meta.url),'utf8').trim().split('\n')) {
  const [,fr,zh]=row.split('|');
  add('examples',fr,zh);
 }
 for (const detail of Object.values(read('scripts/supplemental-word-details.json'))) {
  for(const u of [...(detail.uses||[]),...(detail.examples||[]),...(detail.senses||[])]) add('topic',u.fr,u.zh);
 }
 for (const name of ['body-parts','kitchen']) {
  const topic = read('public/topics/'+name+'.json');
  for (const w of topic.words) {
   add('topic', w.example, w.translation);
   for (const row of [...w.examples, ...w.usage, ...w.family]) add('topic', row.fr, row.zh);
  }
  for (const story of topic.readings || []) {
   for (const q of story.questions) {
    add('prompts', q.fr, q.zh);
    add('answers', q.answer);
    add('evidence', q.evidence);
    for (const option of q.options || []) add('options', option);
   }
  }
 }
 return sources;
}

export function extendSentenceTranslations(translations, sources, checked={}) {
 for (const [fr,zh] of Object.entries(checked)) {
  if (!hasChinese(zh)) throw Error('Missing Chinese for '+fr);
  translations[fr] = zh;
 }
 for (const label of ['A.','B.','C.','D.']) translations[label] ??= '选项 '+label[0]+'。';
 for (const {fr,zh,align} of sources) {
  if (!hasChinese(zh) || zh.startsWith('阅读语境')) continue;
  translations[fr] ??= zh;
  const units = sentences(fr);
  if (units.length===1) translations[units[0].text] ??= zh;
  // Existing paired passages can be reused when the original sentence boundaries line up.
  if (!align || units.length<2) continue;
  const chinese = splitChinese(zh);
  if (chinese.length!==units.length || chinese.some(part=>!hasChinese(part))) continue;
  for (const [i,unit] of units.entries()) translations[unit.text] ??= chinese[i];
 }
 const gaps = new Map();
 const units = new Set();
 for (const {group,fr,zh} of sources) {
  for (const unit of sentences(fr)) {
   if (!tokens(unit.text).length || ignoredLabel(unit.text)) continue;
   units.add(unit.text);
   if (!hasChinese(translations[unit.text]) && !gaps.has(unit.text)) gaps.set(unit.text,{group,fr,zh});
  }
  const parts=sentences(fr).map(s=>translations[s.text]);
  if (!translations[fr] && parts.length && parts.every(hasChinese)) translations[fr]=parts.join('');
 }
 return {units, gaps};
}
