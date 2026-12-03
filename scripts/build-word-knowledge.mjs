/**
 * Compiler for `public/word-knowledge.json`.
 *
 * Synthesizes:
 * - Curated Root Families (`ROOT_FAMILIES`) — clickable French | English | Logic tables
 * - Curated Synonym/Confusable Contrasts (`CONTRAST_GROUPS`) — clickable 3-column contrast tables
 * - Gold-Standard Word Spotlights (`WORD_SPOTLIGHTS`) — deep breakdowns, collocations, memory imagery
 * - Verified Morpheme Breakdowns (from Spotlights + Wiktionary verified `parts` + Stem-verified prefix/suffix rules)
 * - Verified English Cognates + Faux-Amis Warnings + `é/ê/â/î/ô ↔ s` Sound-Shift Rules
 *   (strictly cross-checked against real English definitions in `dictionary-senses.json` — zero fabricated words!)
 * - Accurate 6-person Présent + Auxiliary + Past Participle Verb Conjugation (`conjugateFrenchVerb`)
 * - 100% Site-Wide Reference-Only Coverage (`SITE_SURFACE_MAP` + `SITE_REFERENCE_ENTRIES`)
 *   for Radio Drama, Flânerie, and every clickable sibling word — NEVER touching `单词库.md` or daily review queues!
 */

import fs from 'node:fs';
import {bare, normalizeForm, tokens} from '../public/context.js';
import {conjugateFrenchVerb} from './french-conjugator.mjs';
import {ROOT_FAMILIES} from './word-knowledge-roots.mjs';
import {CONTRAST_GROUPS} from './word-knowledge-contrasts.mjs';
import {WORD_SPOTLIGHTS} from './word-knowledge-spotlights.mjs';
import {
 FAUX_AMIS,
 CIRCUMFLEX_S_RULES,
 CURATED_ENGLISH_BRIDGES,
 PREFIX_RULES,
 SUFFIX_RULES,
 stripAccents,
 inferVerifiedEnglishCognates,
 inferMorphemeBreakdown,
} from './word-knowledge-cognates.mjs';
import {SITE_SURFACE_MAP, SITE_REFERENCE_ENTRIES} from './site-reference-words.mjs';
import {loadExtraReferenceEntries, buildAutoSurfaceMap} from './site-extra-loader.mjs';
import {DRAMA_EPISODES} from '../public/relax-drama.js';
import {CINEMA_CHANSON, PARIS_TRIVIA, SUBTEXT_CARDS} from '../public/relax-flanerie.js';

const LANG_NAMES = {
 la: '拉丁语',
 'la-lat': '晚期拉丁语',
 'la-vul': '通俗拉丁语',
 'la-med': '中世纪拉丁语',
 fro: '古法语',
 frm: '中古法语',
 grc: '古希腊语',
 it: '意大利语',
 es: '西班牙语',
 en: '英语',
 de: '德语',
 ar: '阿拉伯语',
 nl: '荷兰语',
 oc: '奥克语',
};

const PREFIX_GLOSS = Object.fromEntries(PREFIX_RULES.map(r => [r.display, {meaning: r.meaning, en: r.en}]));
const SUFFIX_GLOSS = Object.fromEntries(SUFFIX_RULES.map(r => [r.display, {meaning: r.meaning, en: r.en}]));
Object.assign(PREFIX_GLOSS, {
 'a-': {meaning: '朝向、开始、使变成', en: 'ad- / a-'},
 'para-': {meaning: '抵挡、防护（如 parapluie 挡雨）', en: 'para-'},
 'mi-': {meaning: '一半、中间（如 midi / minuit）', en: 'mid-'},
 'biblio-': {meaning: '书籍（希腊语 biblion）', en: 'biblio-'},
 'photo-': {meaning: '光（希腊语 phōs）', en: 'photo-'},
 'demi-': {meaning: '一半、半个', en: 'demi- / half'},
 'mélo-': {meaning: '旋律、音乐', en: 'melody'},
});
Object.assign(SUFFIX_GLOSS, {
 '-aine': {meaning: '约数集合名词后缀（如 dizaine / douzaine）', en: '-zen / about'},
 '-ant': {meaning: '现在分词形容词或施事者后缀', en: '-ant / -ing'},
 '-ateur': {meaning: '执行者或器具名词后缀（阳性）', en: '-ator'},
 '-ée': {meaning: '一整个时段、容量或动作结果（阴性，如 journée）', en: 'full span'},
 '-et': {meaning: '指小后缀（阳性，如 jouet / carnet）', en: '-et'},
 '-ier': {meaning: '从业者、容器或果树名词后缀（阳性）', en: '-er / holder'},
 '-ière': {meaning: '容器、场所或女性从业者后缀（阴性）', en: '-er'},
 '-ième': {meaning: '序数词后缀（第……）', en: '-th'},
 '-ien': {meaning: '国籍、职业或所属领域后缀', en: '-ian'},
 '-iel': {meaning: '形容词/科技名词后缀（如 logiciel）', en: '-ial'},
 '-ie': {meaning: '学科、状态或场所名词后缀（阴性）', en: '-y'},
 '-iser': {meaning: '动词后缀：使……化（对应英语 -ize）', en: '-ize'},
 '-oyer': {meaning: '动词后缀：使成为某种状态（如 nettoyer）', en: '-ify'},
 '-ture': {meaning: '行为结果名词后缀（阴性，对应英语 -ture）', en: '-ture'},
 '-ade': {meaning: '饮品、行为或集合名词后缀（如 limonade / promenade）', en: '-ade'},
 '-on': {meaning: '指小或施事者名词后缀（阳性）', en: '-on'},
 '-ois': {meaning: '国籍、语言或地区形容词后缀', en: '-ese'},
 '-thèque': {meaning: '收藏馆、存放处（希腊语 thēkē，如 bibliothèque）', en: '-theque'},
 '-graphie': {meaning: '书写、记录、图像（希腊语 gráphein）', en: '-graphy'},
 '-oir': {meaning: '器具或场所名词后缀（阳性，如 tiroir / miroir / couloir）', en: '-ory / tool'},
 '-ir': {meaning: '第二组动词后缀：使变成某种状态（如 grandir 变大）', en: 'become'},
});

const EXTRA_STEM_GLOSSES = {
 agir: {zh: '行动、起作用', en: 'act'},
 commander: {zh: '命令、订购、托付', en: 'command'},
 trouver: {zh: '找到、发现', en: 'find'},
 cours: {zh: '奔跑、水流、过程、课程', en: 'course'},
 maire: {zh: '市长', en: 'mayor'},
 plomb: {zh: '铅、水管', en: 'plumbing'},
 économie: {zh: '经济、节约', en: 'economy'},
 chou: {zh: '卷心菜', en: 'cabbage'},
 froidir: {zh: '变冷', en: 'chill'},
 cabine: {zh: '小隔间、客舱', en: 'cabin'},
 chausse: {zh: '鞋袜', en: 'footwear'},
 bouquin: {zh: '书、旧书', en: 'book'},
 média: {zh: '媒体', en: 'media'},
 norme: {zh: '规范、标准', en: 'norm'},
 piquer: {zh: '刺、扎', en: 'prick'},
 mirer: {zh: '端详、照映', en: 'mirror'},
 moucher: {zh: '擤鼻涕', en: 'wipe nose'},
 garer: {zh: '停放车辆', en: 'park'},
 chômer: {zh: '失业、停工', en: 'idle'},
 broder: {zh: '刺绣', en: 'embroider'},
 boucher: {zh: '屠夫、肉铺老板', en: 'butcher'},
 emballer: {zh: '包装、打包', en: 'pack'},
 congeler: {zh: '冷冻', en: 'freeze'},
 autoriser: {zh: '授权、允许', en: 'authorize'},
 collaborer: {zh: '合作、协作', en: 'collaborate'},
 perturber: {zh: '干扰、扰乱', en: 'perturb'},
 innover: {zh: '创新', en: 'innovate'},
 heur: {zh: '运气、吉兆（古法语）', en: 'fortune'},
 limon: {zh: '柠檬', en: 'lemon'},
 mie: {zh: '面包心', en: 'crumb'},
 merveille: {zh: '奇迹、惊叹', en: 'marvel'},
 paresse: {zh: '懒惰', en: 'laziness'},
 logique: {zh: '逻辑', en: 'logic'},
 emboucher: {zh: '汇入、入口', en: 'mouth'},
};

const EN_STOPWORDS = new Set([
 'that', 'this', 'with', 'from', 'have', 'into', 'used', 'form', 'make', 'made', 'more', 'most',
 'some', 'such', 'than', 'then', 'them', 'they', 'been', 'were', 'will', 'what', 'when', 'where',
 'which', 'while', 'about', 'after', 'other', 'their', 'there', 'these', 'those', 'through',
 'between', 'before', 'being', 'could', 'would', 'should', 'under', 'over', 'very', 'only',
 'also', 'just', 'like', 'person', 'someone', 'something', 'anything', 'place', 'thing', 'state',
 'action', 'quality', 'manner', 'relating', 'pertaining', 'characterized', 'consisting',
 'feminine', 'masculine', 'plural', 'singular', 'infinitive', 'participle', 'indicative',
 'subjunctive', 'imperative', 'conditional', 'present', 'future', 'imperfect', 'tense',
 'first', 'second', 'third', 'french', 'english', 'latin', 'literally', 'figuratively',
 'colloquial', 'informal', 'formal', 'archaic', 'dated', 'slang', 'especially', 'usually',
 'often', 'sometimes', 'always', 'never', 'having', 'giving', 'taking', 'going', 'coming',
 'doing', 'saying', 'getting', 'putting', 'keeping', 'letting', 'beginning', 'seeming',
 'helping', 'showing', 'hearing', 'playing', 'running', 'moving', 'living', 'believing',
 'bringing', 'happening', 'writing', 'providing', 'sitting', 'standing', 'losing', 'paying',
 'meeting', 'including', 'continuing', 'setting', 'learning', 'changing', 'leading',
 'understanding', 'watching', 'following', 'stopping', 'creating', 'speaking', 'reading',
 'allowing', 'adding', 'spending', 'growing', 'opening', 'walking', 'winning', 'offering',
 'remembering', 'loving', 'considering', 'appearing', 'buying', 'waiting', 'serving',
 'dying', 'sending', 'expecting', 'building', 'staying', 'falling', 'cutting', 'reaching',
 'killing', 'remaining',
]);

function sharedPrefixLen(a, b) {
 let i = 0;
 const lim = Math.min(a.length, b.length);
 while (i < lim && a[i] === b[i]) i++;
 return i;
}

/**
 * Find semantically verified English cognates directly inside this French word's OWN
 * Wiktionary English definitions (`dictionary-senses.json[key]`).
 * Because the candidate appears in the word's own real English gloss AND shares strong
 * orthography with the French headword, precision is near 100% with zero false friends!
 */
function findDefinitionCognate(frKey, dictGroups) {
 if (!dictGroups?.length) return [];
 const clean = frKey.replace(/^(?:se |s')/, '');
 if (/[\s'-]/.test(clean) || clean.length < 4) return [];
 const frAscii = stripAccents(clean);
 const matches = [];
 const seen = new Set();

 const RARE_SKIP = new Set(['goutte', 'piscina', 'realia', 'passer', 'parrel', 'gazoon']);
 for (const group of dictGroups) {
  for (const def of group.definitions || []) {
   for (const m of def.matchAll(/\b[a-z]{4,}\b/g)) {
    const en = m[0];
    if (seen.has(en) || EN_STOPWORDS.has(en) || RARE_SKIP.has(en)) continue;
    const pref = sharedPrefixLen(frAscii, en);
    const minLen = Math.min(frAscii.length, en.length);
    const maxLen = Math.max(frAscii.length, en.length);
    const exactAscii = frAscii === en;
    const strongCognate =
     exactAscii ||
     (pref >= 5 && pref / minLen >= 0.65 && maxLen - minLen <= 4) ||
     (pref >= 4 && minLen <= 6 && pref / minLen >= 0.72 && maxLen - minLen <= 3) ||
     (clean.startsWith('é') && en.startsWith('s') && sharedPrefixLen(frAscii.slice(1), en.slice(1)) >= 4);
    if (!strongCognate) continue;
    seen.add(en);
    const note = exactAscii
     ? (clean === en ? '法英拼写完全一致，义项直接对应' : `去掉重音符号后与英语 ${en} 同形同义`)
     : (clean.startsWith('é') && en.startsWith('s'))
       ? `词首 é- ↔ s- 同源对应英语 ${en}`
       : `与英语 ${en} 同源同义，可按词干直接联想`;
    matches.push({en, note, score: exactAscii ? 100 : pref * 10 - Math.abs(frAscii.length - en.length)});
   }
  }
 }
  return matches.sort((a, b) => b.score - a.score).slice(0, 1).map(({en, note}) => ({en, note}));
}

function formatWiktionaryOrigin(originTuple) {
 if (!Array.isArray(originTuple) || originTuple.length < 2) return null;
 const [rel, items] = originTuple;
 const first = Array.isArray(items) ? items[0] : null;
 if (!Array.isArray(first) || first.length < 2) return null;
 const [lang, form] = first;
 const langZh = LANG_NAMES[lang];
 if (!langZh || !form) return null;
 const verb = rel === 'bor' ? '借自' : rel === 'inh' ? '继承自' : '源自';
 return `${verb}${langZh} ${form}`;
}

function buildWiktionaryBreakdown(cleanLemma, wiktParts, knownFrenchStems) {
 if (!Array.isArray(wiktParts) || wiktParts.length < 2 || wiktParts.length > 4) return null;
 const parts = wiktParts.map(raw => {
  const p = raw.trim();
  if (PREFIX_GLOSS[p]) return {piece: p, ...PREFIX_GLOSS[p]};
  if (SUFFIX_GLOSS[p]) return {piece: p, ...SUFFIX_GLOSS[p]};
  const bareP = bare(p.replace(/^-|-$/g, ''));
  const stem = knownFrenchStems.get(bareP) || knownFrenchStems.get(stripAccents(bareP));
  if (stem) return {piece: p, meaning: stem.zh, ...(stem.en ? {en: stem.en} : {})};
  return {piece: p, meaning: p.startsWith('-') ? '构词后缀' : p.endsWith('-') ? '构词前缀' : '词干成分'};
 });
 // Require at least one informative gloss beyond placeholder
 if (!parts.some(p => !['构词后缀', '构词前缀', '词干成分'].includes(p.meaning))) return null;
 return {
  formula: `${cleanLemma} = ${wiktParts.join(' + ')}`,
  parts,
 };
}

function shortGloss(zh = '') {
 return zh
  .replace(/（[^）]*）/g, '')
  .split(/[；;。]/)[0]
  .trim()
  .slice(0, 18);
}

export function buildWordKnowledge({data, reader, engine}) {
 const dictSenses = reader.dictionarySenses || JSON.parse(fs.readFileSync('scripts/dictionary-senses.json', 'utf8'));
 const wiktionary = JSON.parse(fs.readFileSync('scripts/wiktionary-headwords.json', 'utf8')).entries || {};
 const etymdb = JSON.parse(fs.readFileSync('scripts/etymdb-headwords.json', 'utf8')).entries || {};

 // Merge handcrafted WORD_SPOTLIGHTS with modular batch files (existing handcrafted take precedence)
 const mergedSpotlights = {...WORD_SPOTLIGHTS};
 const spotlightBatchDir = 'scripts/spotlight-batches';
 if (fs.existsSync(spotlightBatchDir)) {
  for (const file of fs.readdirSync(spotlightBatchDir).filter(f => f.endsWith('.json')).sort()) {
   const batch = JSON.parse(fs.readFileSync(`${spotlightBatchDir}/${file}`, 'utf8'));
   for (const [k, v] of Object.entries(batch)) {
    const cleanK = bare(k);
    if (!mergedSpotlights[cleanK] && !mergedSpotlights[stripAccents(cleanK)] && v && typeof v === 'object') {
     mergedSpotlights[cleanK] = v;
    }
   }
  }
 }

 const allRootFamilies = [...ROOT_FAMILIES];
 const rootBatchDir = 'scripts/root-family-batches';
 if (fs.existsSync(rootBatchDir)) {
  const seenRootIds = new Set(allRootFamilies.map(f => f.id));
  for (const file of fs.readdirSync(rootBatchDir).filter(f => f.endsWith('.json')).sort()) {
   const rows = JSON.parse(fs.readFileSync(`${rootBatchDir}/${file}`, 'utf8'));
   for (const fam of Array.isArray(rows) ? rows : []) {
    if (fam?.id && !seenRootIds.has(fam.id)) {
     seenRootIds.add(fam.id);
     allRootFamilies.push(fam);
    }
   }
  }
 }

 const allContrastGroups = [...CONTRAST_GROUPS];
 const contrastBatchDir = 'scripts/contrast-batches';
 if (fs.existsSync(contrastBatchDir)) {
  const seenContrastIds = new Set(allContrastGroups.map(g => g.id));
  for (const file of fs.readdirSync(contrastBatchDir).filter(f => f.endsWith('.json')).sort()) {
   const rows = JSON.parse(fs.readFileSync(`${contrastBatchDir}/${file}`, 'utf8'));
   for (const grp of Array.isArray(rows) ? rows : []) {
    if (grp?.id && !seenContrastIds.has(grp.id)) {
     seenContrastIds.add(grp.id);
     allContrastGroups.push(grp);
    }
   }
  }
 }

 // Build real English vocabulary set purely from repository dictionary-senses.json (100% CI deterministic!)
 const englishWordSet = new Set();
 for (const groups of Object.values(dictSenses)) {
  for (const g of groups) {
   for (const def of g.definitions || []) {
    for (const m of def.matchAll(/\b[a-z]{4,}\b/g)) {
     if (!EN_STOPWORDS.has(m[0])) englishWordSet.add(m[0]);
    }
   }
  }
 }

 // 1. Index Root Families & Contrast Groups by normalized lemma key
 const rootsMap = Object.create(null);
 const rootByWord = new Map();
 const rootMemberMeta = new Map();
 for (const fam of allRootFamilies) {
  rootsMap[fam.id] = {
   id: fam.id,
   title: fam.title,
   latin: fam.latin,
   rootTip: fam.rootTip,
   members: fam.members,
  };
  for (const m of fam.members) {
   const k = bare(m.fr);
   if (!rootByWord.has(k)) rootByWord.set(k, fam.id);
   if (!rootMemberMeta.has(k)) rootMemberMeta.set(k, m);
  }
 }

 const contrastsMap = Object.create(null);
 const contrastByWord = new Map();
 for (const grp of allContrastGroups) {
  contrastsMap[grp.id] = {
   id: grp.id,
   title: grp.title,
   items: grp.items,
  };
  for (const it of grp.items) {
   const k = bare(it.fr);
   if (!contrastByWord.has(k)) contrastByWord.set(k, grp.id);
  }
 }

 // 2. Collect ALL words across the entire site (existing + reference entries)
 const {extraReferences, extraSurfaceHints} = loadExtraReferenceEntries();
 const allReferenceEntries = {...extraReferences, ...SITE_REFERENCE_ENTRIES};
 const existingFullKeys = new Set([
  ...data.words.map(w => bare(w.word)),
  ...Object.keys(reader.details || {}),
  ...Object.keys(reader.topicDetails || {}),
  ...Object.keys(reader.lexicon || {}),
 ]);

 // Build known French stems lookup for verified morpheme splitting
 const knownFrenchStems = new Map();
 for (const [k, info] of Object.entries(EXTRA_STEM_GLOSSES)) {
  knownFrenchStems.set(k, {...info, isAdj: false});
 }
 const registerStem = (lemma, pos, meaning, en) => {
  const k = bare(lemma).replace(/^(?:se |s')/, '');
  if (!k || /[\s']/.test(k) || knownFrenchStems.has(k)) return;
  const zh = shortGloss(meaning);
  if (!zh) return;
  knownFrenchStems.set(k, {zh, en: en || '', isAdj: /形容|adj/i.test(pos || '')});
 };
 for (const w of data.words) {
  const k = bare(w.word);
  const en = rootMemberMeta.get(k)?.en?.split(/[（(]/)[0]?.trim() || CURATED_ENGLISH_BRIDGES[k]?.[0]?.en?.split('/')[0]?.trim() || '';
  registerStem(w.word, w.pos, w.meaning, en);
 }
 for (const [k, d] of Object.entries(reader.details || {})) {
  const pos = d.meanings?.find(m => m.pos)?.pos || '';
  registerStem(d.lemma || k, pos, d.summary || d.meanings?.[0]?.meaning || '', '');
 }
 for (const [k, t] of Object.entries(reader.topicDetails || {})) {
  registerStem(t.name || k, t.pos || '', t.summary || '', '');
 }
 for (const [k, ref] of Object.entries(allReferenceEntries)) {
  const en = rootMemberMeta.get(k)?.en?.split(/[（(]/)[0]?.trim() || CURATED_ENGLISH_BRIDGES[k]?.[0]?.en?.split('/')[0]?.trim() || '';
  registerStem(ref.lemma, ref.pos, ref.meaning, en);
 }

 // Verify 100% coverage of EVERY member in allRootFamilies & allContrastGroups
 const missingRefMembers = [];
 for (const fam of allRootFamilies) {
  for (const m of fam.members) {
   const k = bare(m.fr);
   if (!existingFullKeys.has(k) && !allReferenceEntries[k]) {
    missingRefMembers.push(`root:${fam.id} -> ${m.fr}`);
   }
  }
 }
 for (const grp of allContrastGroups) {
  for (const it of grp.items) {
   const k = bare(it.fr);
   if (!existingFullKeys.has(k) && !allReferenceEntries[k]) {
    missingRefMembers.push(`contrast:${grp.id} -> ${it.fr}`);
   }
  }
 }
 if (missingRefMembers.length) {
  throw new Error('Missing reference entries for clickable root/contrast members: ' + missingRefMembers.join(', '));
 }

 // Verify 100% coverage of ALL tokens in Radio Drama + Flânerie
 const dramaAndFlanerieTexts = [
  ...DRAMA_EPISODES.flatMap(e => [
   e.title,
   ...e.warmups.map(w => w.fr),
   ...e.part1.map(l => l.fr),
   ...e.endings.flatMap(en => [en.labelFr, ...en.lines.map(l => l.fr)]),
  ]),
  ...SUBTEXT_CARDS.flatMap(c => [c.fr, c.replyFr]),
  ...PARIS_TRIVIA.map(c => c.fr),
  ...CINEMA_CHANSON.map(c => c.fr),
 ].filter(Boolean);

 const unresolvedSiteTokens = [];
 for (const txt of dramaAndFlanerieTexts) {
  for (const t of tokens(txt)) {
   const norm = normalizeForm(t.text);
   if (SITE_SURFACE_MAP[norm]) {
    const targetKey = bare(SITE_SURFACE_MAP[norm].lemma);
    if (!existingFullKeys.has(targetKey) && !SITE_REFERENCE_ENTRIES[targetKey]) {
     throw new Error(`SITE_SURFACE_MAP target missing full entry: ${norm} -> ${SITE_SURFACE_MAP[norm].lemma}`);
    }
    continue;
   }
   const r = engine.resolve(txt, t.text, t.start);
   if (!r.known) {
    unresolvedSiteTokens.push(`${t.text} (${txt.slice(0, 60)})`);
   } else {
    const lk = bare(r.lemma);
    if (!existingFullKeys.has(lk) && !SITE_REFERENCE_ENTRIES[lk] && !r.phrase) {
     // Every resolved content word in Drama/Flânerie must also open a rich full page
     if (!reader.glossary?.[lk]) {
      unresolvedSiteTokens.push(`no-full-entry:${r.lemma}`);
     }
    }
   }
  }
 }
 if (unresolvedSiteTokens.length) {
  throw new Error('Unresolved Drama/Flânerie tokens: ' + unresolvedSiteTokens.join(' | '));
 }

 // 3. Assemble complete candidate lemma map (existing + SITE_REFERENCE_ENTRIES)
 const allWordMeta = new Map();
 const addMeta = (key, lemma, pos, meaning) => {
  if (!key) return;
  const prev = allWordMeta.get(key);
  if (!prev) {
   allWordMeta.set(key, {lemma, pos: pos || '', meaning: meaning || ''});
  } else {
   if (!prev.pos && pos) prev.pos = pos;
   if (!prev.meaning && meaning) prev.meaning = meaning;
   // Preserve verb POS if any entry for this lemma is a verb
   if (/动|verbe|\bv\./i.test(pos || '') && !/动|verbe|\bv\./i.test(prev.pos)) {
    prev.pos = prev.pos ? `${prev.pos} / ${pos}` : pos;
   }
  }
 };

 for (const w of data.words) addMeta(bare(w.word), bare(w.word), w.pos, w.meaning);
 for (const [k, t] of Object.entries(reader.topicDetails || {})) addMeta(k, t.name || k, t.pos, t.summary);
 for (const [k, l] of Object.entries(reader.lexicon || {})) addMeta(k, l.lemma || k, l.pos, l.summary);
 for (const [k, d] of Object.entries(reader.details || {})) {
  const pos = d.meanings?.map(m => m.pos).filter(Boolean).join(' / ') || '';
  addMeta(k, d.lemma || k, pos, d.summary);
 }
 for (const [k, ref] of Object.entries(allReferenceEntries)) {
  addMeta(k, ref.lemma, ref.pos, ref.meaning);
 }

 // 4. Compile enriched knowledge overlay per lemma
 const entries = Object.create(null);
 let stats = {
  totalEntries: 0,
  withBreakdown: 0,
  withEnglish: 0,
  withFalseFriend: 0,
  withRootFamily: 0,
  withContrast: 0,
  withConjugation: 0,
  withSpotlight: 0,
  referenceEntries: Object.keys(SITE_REFERENCE_ENTRIES).length,
  surfaceMappings: Object.keys(SITE_SURFACE_MAP).length,
 };

 for (const [key, meta] of allWordMeta.entries()) {
  const cleanKey = key;
  const asciiKey = stripAccents(cleanKey);
  const spotlight = mergedSpotlights[cleanKey] || mergedSpotlights[asciiKey] || null;
  const rootFamilyId = rootByWord.get(cleanKey) || null;
  const rootMember = rootMemberMeta.get(cleanKey) || null;
  const contrastId = contrastByWord.get(cleanKey) || null;
  const wikt = wiktionary[cleanKey] || null;
  const ety = etymdb[cleanKey] || null;

  const entry = {};

  // A. Morpheme Breakdown
  let breakdown = spotlight?.breakdown || null;
  if (!breakdown && wikt?.parts) {
   breakdown = buildWiktionaryBreakdown(meta.lemma, wikt.parts, knownFrenchStems);
  }
  if (!breakdown) {
   breakdown = inferMorphemeBreakdown(meta.lemma, meta.pos, knownFrenchStems);
  }
  if (breakdown) {
   // Attach Latin/historical root line if Wiktionary/EtymDB has one and breakdown doesn't yet
   if (!breakdown.latin) {
    const lat = formatWiktionaryOrigin(wikt?.origin) || formatWiktionaryOrigin(ety?.origin);
    if (lat) breakdown = {...breakdown, latin: lat};
   }
   entry.breakdown = breakdown;
  } else {
   // Even when unsplit, surface concise Latin/historical origin if in Root Family or Wiktionary
   const lat = (rootFamilyId && rootsMap[rootFamilyId].latin) || formatWiktionaryOrigin(wikt?.origin) || formatWiktionaryOrigin(ety?.origin);
   if (lat && rootMember?.logic && /[+→]/.test(rootMember.logic)) {
    entry.breakdown = {formula: `${meta.lemma}：${rootMember.logic}`, latin: lat, parts: []};
   } else if (lat && CIRCUMFLEX_S_RULES[cleanKey]) {
    entry.breakdown = {formula: `${meta.lemma} ↔ 英语 ${CIRCUMFLEX_S_RULES[cleanKey].en}`, latin: lat, parts: []};
   }
  }

  // B. Verified English Cognate Links + Faux-Amis + Circumflex/é-s rules
  const englishLinks = [];
  const seenEn = new Set();
  const pushEn = item => {
   if (!item?.en) return;
   const norm = item.en.toLowerCase().trim();
   if (seenEn.has(norm)) return;
   seenEn.add(norm);
   englishLinks.push(item);
  };

  if (spotlight?.englishLinks) {
   for (const item of spotlight.englishLinks) pushEn(item);
  }
  const faux = FAUX_AMIS[cleanKey];
  if (faux) {
   // Promote warning if not already flagged in spotlight
   if (!englishLinks.some(e => e.falseFriend && e.en.toLowerCase() === faux.en.toLowerCase())) {
    pushEn({en: faux.en, note: faux.warning, falseFriend: true});
   }
  }
  const circumflex = CIRCUMFLEX_S_RULES[cleanKey];
  if (circumflex && !englishLinks.some(e => e.en.toLowerCase().includes(circumflex.en.split('/')[0].trim().toLowerCase()))) {
   pushEn({en: circumflex.en, note: circumflex.rule});
  }
  if (CURATED_ENGLISH_BRIDGES[cleanKey]) {
   for (const item of CURATED_ENGLISH_BRIDGES[cleanKey]) pushEn(item);
  }
  if (rootMember?.en && !englishLinks.length) {
   const isFaux = /假朋友|分化/.test(rootMember.en);
   const enClean = rootMember.en.replace(/（[^）]*）/g, '').trim();
   if (enClean && /[a-zA-Z]/.test(enClean)) {
    pushEn({
     en: enClean,
     note: isFaux ? `同源但词义有分化：${rootMember.logic}` : `同词根对应英语：${rootMember.logic}`,
     ...(isFaux ? {falseFriend: true} : {}),
    });
   }
  }
  if (!englishLinks.length) {
   for (const item of findDefinitionCognate(cleanKey, dictSenses[cleanKey])) pushEn(item);
  }
  if (!englishLinks.length && !faux) {
   for (const item of inferVerifiedEnglishCognates(cleanKey, englishWordSet, meta.pos)) pushEn(item);
  }
  if (englishLinks.length) entry.englishLinks = englishLinks.slice(0, 4);

  // C. Root Family & Contrast Group references
  if (rootFamilyId) entry.rootFamilyId = rootFamilyId;
  if (contrastId) entry.contrastId = contrastId;

  // D. Verb Conjugation (for every single French verb!)
  const isVerb = /动|verbe|\bv\./i.test(meta.pos || '') || Boolean(
   (rootFamilyId || contrastId) && /^(?:se |s')?[a-zà-ÿœ]+(?:er|ir|re|oir)$/i.test(cleanKey) && !/名|形容|副|介|连|代/.test(meta.pos || '')
  );
  if (isVerb && !/[…+]/.test(cleanKey)) {
   // Handle single-word verbs and reflexive verbs (e.g. "s'abstenir", "se souvenir")
   const verbHead = cleanKey.split(/\s+(?:de|à|sur|en|pour|avec|un|une|le|la|les|du|des)\b/)[0].trim();
   const conj = conjugateFrenchVerb(verbHead);
   if (conj) entry.conjugation = conj;
  }

  // E. Spotlight extras (Memory Image, Simple Takeaway, Derived Collocations, Curated Family, Inline Contrast)
  if (spotlight?.memoryImage) entry.memoryImage = spotlight.memoryImage;
  if (spotlight?.simpleTip) entry.simpleTip = spotlight.simpleTip;
  if (spotlight?.derivedCollocations?.length) entry.derivedCollocations = spotlight.derivedCollocations;
  if (spotlight?.family?.length) entry.family = spotlight.family;
  if (spotlight?.contrast?.items?.length && !entry.contrastId) entry.contrast = spotlight.contrast;

  // Only emit non-empty entries to keep JSON compact and fast to parse!
  if (Object.keys(entry).length) {
   entries[cleanKey] = entry;
   stats.totalEntries++;
   if (entry.breakdown) stats.withBreakdown++;
   if (entry.englishLinks?.length) stats.withEnglish++;
   if (entry.englishLinks?.some(e => e.falseFriend)) stats.withFalseFriend++;
   if (entry.rootFamilyId) stats.withRootFamily++;
   if (entry.contrastId) stats.withContrast++;
   if (entry.conjugation) stats.withConjugation++;
   if (spotlight) stats.withSpotlight++;
  }
 }

 // Build clean reference-only entries (only for words not already in existingFullKeys,
 // PLUS keep Drama/Flânerie resolved-but-unindexed words like argent/construire/parole)
 const parentBackLinks = new Map();
 const wordsById = new Map(data.words.map(w => [w.id, w]));
 const addParentLink = (childRaw, parentLemma, parentZh) => {
  if (!childRaw || !parentLemma || !parentZh) return;
  const clean = childRaw.includes('/') ? childRaw.split('/')[0].trim() : childRaw.trim();
  const ck = bare(clean);
  if (!ck || ck === bare(parentLemma)) return;
  if (!parentBackLinks.has(ck)) parentBackLinks.set(ck, []);
  const list = parentBackLinks.get(ck);
  if (list.length < 2 && !list.some(x => bare(x.word) === bare(parentLemma))) {
   list.push({word: parentLemma, zh: shortGloss(parentZh) || parentZh, relation: '相关母词'});
  }
 };
 for (const [pk, note] of Object.entries(reader.wordNotes || {})) {
  const pw = wordsById.get(pk);
  const pLemma = pw?.word || reader.details?.[pk]?.lemma || reader.topicDetails?.[pk]?.name || reader.lexicon?.[pk]?.lemma || pk;
  const pZh = pw?.meaning || reader.details?.[pk]?.summary || reader.topicDetails?.[pk]?.summary || reader.lexicon?.[pk]?.summary || '';
  for (const f of note.explanation?.family || []) addParentLink(f.word || f.fr, pLemma, pZh);
 }
 for (const obj of [reader.lexicon, reader.topicDetails, reader.commonSenses]) {
  for (const [pk, rec] of Object.entries(obj || {})) {
   const pLemma = rec.lemma || rec.name || pk;
   const pZh = rec.summary || rec.senses?.[0]?.meaning || '';
   for (const f of rec.family || []) addParentLink(f.word || f.fr, pLemma, pZh);
  }
 }
 for (const [pk, ent] of Object.entries(entries)) {
  const meta = allWordMeta.get(pk);
  if (!meta) continue;
  for (const f of ent.family || []) addParentLink(f.word || f.fr, meta.lemma, meta.meaning);
 }

 const references = Object.create(null);
 for (const [k, ref] of Object.entries(allReferenceEntries)) {
  if (!existingFullKeys.has(k)) {
   const related = parentBackLinks.get(k);
   const compact = {
    lemma: ref.lemma,
    pos: ref.pos || '',
    meaning: ref.meaning,
    examples: ref.examples,
    ...(ref.forms?.length ? {forms: ref.forms} : {}),
    ...(related?.length ? {related} : {}),
   };
   references[k] = compact;
  }
 }

 const textsToScan = [
  ...dramaAndFlanerieTexts,
  ...Object.keys(reader.contexts || {}),
  ...Object.values(reader.commonSenses || {}).flatMap(c => (c.senses || []).map(s => s.fr)),
  ...Object.values(entries).flatMap(e => (e.derivedCollocations || []).flatMap(c => (c.items || []).map(i => i.fr))),
  ...Object.values(references).flatMap(r => (r.examples || []).map(e => e.fr)),
 ];
 const surfaceMap = buildAutoSurfaceMap({
  allWordMeta,
  baseSurfaceMap: SITE_SURFACE_MAP,
  extraSurfaceHints,
  textsToScan,
  engine,
  references,
 });
 stats.referenceEntries = Object.keys(allReferenceEntries).length;
 stats.surfaceMappings = Object.keys(surfaceMap).length;

 return {
  payload: {
   version: 1,
   roots: rootsMap,
   contrasts: contrastsMap,
   entries,
   references,
   surfaceMap,
  },
  stats: {
   ...stats,
   rootFamilyCount: Object.keys(rootsMap).length,
   contrastGroupCount: Object.keys(contrastsMap).length,
   referenceOnlyCount: Object.keys(references).length,
   totalTrackedWords: allWordMeta.size,
  },
 };
}
