import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {conjugateFrenchVerb} from '../scripts/french-conjugator.mjs';
import {bare, normalizeForm, tokens, makeContextEngine} from '../public/context.js';
import {createWordPages} from '../public/word-pages.js';
import {escapeHtml} from '../public/core.js';
import {DRAMA_EPISODES} from '../public/relax-drama.js';
import {CINEMA_CHANSON, PARIS_TRIVIA, SUBTEXT_CARDS} from '../public/relax-flanerie.js';

const data = JSON.parse(fs.readFileSync(new URL('../public/data.json', import.meta.url), 'utf8'));
const reader = JSON.parse(fs.readFileSync(new URL('../public/reader-help.json', import.meta.url), 'utf8'));
const wk = JSON.parse(fs.readFileSync(new URL('../public/word-knowledge.json', import.meta.url), 'utf8'));
const engine = makeContextEngine(data, reader.glossary, reader.lexicon, reader.curated);

test('french-conjugator accurately conjugates regular, stem-changing, reflexive and irregular verbs', () => {
 const cases = [
  ['entretenir', ['entretiens', 'entretiens', 'entretient', 'entretenons', 'entretenez', 'entretiennent'], 'entretenu', 'avoir'],
  ['obtenir', ['obtiens', 'obtiens', 'obtient', 'obtenons', 'obtenez', 'obtiennent'], 'obtenu', 'avoir'],
  ["s'abstenir", ['m’abstiens', 't’abstiens', 's’abstient', 'nous abstenons', 'vous abstenez', 's’abstiennent'], 'abstenu', 'être'],
  ['inonder', ['inonde', 'inondes', 'inonde', 'inondons', 'inondez', 'inondent'], 'inondé', 'avoir'],
  ['noyer', ['noie', 'noies', 'noie', 'noyons', 'noyez', 'noient'], 'noyé', 'avoir'],
  ['submerger', ['submerge', 'submerges', 'submerge', 'submergeons', 'submergez', 'submergent'], 'submergé', 'avoir'],
  ['protéger', ['protège', 'protèges', 'protège', 'protégeons', 'protégez', 'protègent'], 'protégé', 'avoir'],
  ['réserver', ['réserve', 'réserves', 'réserve', 'réservons', 'réservez', 'réservent'], 'réservé', 'avoir'],
  ['détester', ['déteste', 'détestes', 'déteste', 'détestons', 'détestez', 'détestent'], 'détesté', 'avoir'],
  ['rester', ['reste', 'restes', 'reste', 'restons', 'restez', 'restent'], 'resté', 'être'],
  ['inscrire', ['inscris', 'inscris', 'inscrit', 'inscrivons', 'inscrivez', 'inscrivent'], 'inscrit', 'avoir'],
  ['préférer', ['préfère', 'préfères', 'préfère', 'préférons', 'préférez', 'préfèrent'], 'préféré', 'avoir'],
  ['comprendre', ['comprends', 'comprends', 'comprend', 'comprenons', 'comprenez', 'comprennent'], 'compris', 'avoir'],
  ['produire', ['produis', 'produis', 'produit', 'produisons', 'produisez', 'produisent'], 'produit', 'avoir'],
  ['permettre', ['permets', 'permets', 'permet', 'permettons', 'permettez', 'permettent'], 'permis', 'avoir'],
  ['se souvenir', ['me souviens', 'te souviens', 'se souvient', 'nous souvenons', 'vous souvenez', 'se souviennent'], 'souvenu', 'être'],
  ['apercevoir', ['aperçois', 'aperçois', 'aperçoit', 'apercevons', 'apercevez', 'aperçoivent'], 'aperçu', 'avoir'],
 ];
 for (const [inf, present, pp, aux] of cases) {
  const c = conjugateFrenchVerb(inf);
  assert.ok(c, `missing conjugation for ${inf}`);
  assert.deepEqual(c.present, present, `${inf} present`);
  assert.equal(c.pastParticiple, pp, `${inf} pastParticiple`);
  assert.equal(c.auxiliary, aux, `${inf} auxiliary`);
 }
});

test('flagship exemplars inonder, entretenir and obtenir match gold-standard structure', () => {
 const inonder = wk.entries.inonder;
 assert.ok(inonder?.breakdown?.formula.includes('in-') && inonder.breakdown.formula.includes('unda'));
 assert.ok(inonder.englishLinks.some(e => e.en === 'inundate'));
 assert.ok(inonder.englishLinks.some(e => e.en === 'abundant'));
 assert.equal(inonder.rootFamilyId, 'und-onde');
 assert.equal(inonder.contrastId, 'inonder-noyer-submerger');
 assert.ok(inonder.memoryImage && inonder.conjugation?.pastParticiple === 'inondé');

 const entretenir = wk.entries.entretenir;
 assert.equal(entretenir.breakdown.formula, 'entretenir = entre- + tenir');
 assert.ok(entretenir.englishLinks.some(e => e.en === 'entertain' && e.falseFriend));
 assert.ok(entretenir.englishLinks.some(e => e.en === 'maintain'));
 assert.equal(entretenir.rootFamilyId, 'ten-tain');
 assert.equal(wk.roots['ten-tain'].members.length, 10);
 assert.equal(entretenir.contrastId, 'entretenir-maintenir-garder');
 assert.equal(entretenir.derivedCollocations[0].word, 'un entretien');
 assert.equal(entretenir.conjugation.present[5], 'entretiennent');
 assert.equal(entretenir.conjugation.pastParticiple, 'entretenu');

 const obtenir = wk.entries.obtenir;
 assert.equal(obtenir.breakdown.formula, 'obtenir = ob- + tenir');
 assert.ok(obtenir.englishLinks.some(e => e.en === 'obtain'));
 assert.equal(obtenir.rootFamilyId, 'ten-tain');
 assert.equal(obtenir.contrastId, 'obtenir-recevoir-gagner');
});

test('100% of Radio Drama and Flanerie tokens resolve cleanly with complete explanations', () => {
 const texts = [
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

 const knownFull = new Set([
  ...data.words.map(w => bare(w.word)),
  ...Object.keys(reader.details || {}),
  ...Object.keys(reader.topicDetails || {}),
  ...Object.keys(reader.lexicon || {}),
  ...Object.keys(wk.references || {}),
 ]);

 for (const txt of texts) {
  for (const t of tokens(txt)) {
   const norm = normalizeForm(t.text);
   const mapped = wk.surfaceMap[norm];
   if (mapped) {
    assert.ok(mapped.lemma && mapped.meaning, norm);
    assert.ok(knownFull.has(bare(mapped.lemma)), `surfaceMap target missing full entry: ${mapped.lemma}`);
    continue;
   }
   const r = engine.resolve(txt, t.text, t.start);
   assert.ok(r.known, `unresolved token "${t.text}" in "${txt}"`);
  }
 }
});

test('every clickable word in all Root Families and Contrast Groups resolves to a full entry', () => {
 const knownFull = new Set([
  ...data.words.map(w => bare(w.word)),
  ...Object.keys(reader.details || {}),
  ...Object.keys(reader.topicDetails || {}),
  ...Object.keys(reader.lexicon || {}),
  ...Object.keys(wk.references || {}),
 ]);

 for (const fam of Object.values(wk.roots)) {
  for (const m of fam.members) {
   assert.ok(knownFull.has(bare(m.fr)), `Root family ${fam.id} member missing full entry: ${m.fr}`);
  }
 }
 for (const grp of Object.values(wk.contrasts)) {
  for (const it of grp.items) {
   assert.ok(knownFull.has(bare(it.fr)), `Contrast group ${grp.id} member missing full entry: ${it.fr}`);
  }
 }
});

test('upgraded knowledge achieves broad verified coverage without enrolling reference words into study data', () => {
 const entries = Object.values(wk.entries);
 const withBreakdown = entries.filter(e => e.breakdown).length;
 const withEnglish = entries.filter(e => e.englishLinks?.length).length;
 const withConjugation = entries.filter(e => e.conjugation).length;
 assert.ok(withBreakdown >= 700, `expected >=700 breakdowns, got ${withBreakdown}`);
 assert.ok(withEnglish >= 1350, `expected >=1350 verified English links, got ${withEnglish}`);
 assert.ok(withConjugation >= 500, `expected >=500 verb conjugations, got ${withConjugation}`);
 assert.ok(Object.keys(wk.roots).length >= 100);
 assert.ok(Object.keys(wk.contrasts).length >= 50);

 // Reference-only isolation: reference words are NOT in personal studied words
 const personalKeys = new Set(data.words.filter(w => !w.referenceOnly).map(w => bare(w.word)));
 for (const refKey of Object.keys(wk.references)) {
  assert.ok(!personalKeys.has(refKey), `reference-only word leaked into personal vocabulary: ${refKey}`);
 }
});

test('wordPages renders rich breakdown, English cognates, contrast, family table and conjugation cleanly', () => {
 const pages = createWordPages({
  data,
  bundle: {...reader, knowledge: wk},
  engine,
  text: escapeHtml,
  audio: () => '',
 });

 for (const lemma of ['inonder', 'entretenir', 'obtenir', 'mélomane', 'honnête', 'pâte', 'actuellement', 'vacarme', 'sous-marin']) {
  const rendered = pages.render({lemma});
  assert.ok(rendered.meaning, `missing meaning for ${lemma}`);
  assert.match(rendered.html, /word-detail-tabs/, `missing tabs for ${lemma}`);
 }

 const ent = pages.render({lemma: 'entretenir'}).html;
 assert.match(ent, /entretenir = entre- \+ tenir/);
 assert.match(ent, /假朋友 Faux-ami/);
 assert.match(ent, /tenir \/ -tain 词族/);
 assert.match(ent, /un entretien/);
 assert.match(ent, /l’entretien du jardin/);
 assert.match(ent, /ils entretiennent/);
 assert.match(ent, /entretenu/);

 const ino = pages.render({lemma: 'inonder'}).html;
 assert.match(ino, /inundate/);
 assert.match(ino, /abundant/);
 assert.match(ino, /submerger/);
 assert.match(ino, /noyer/);
 assert.match(ino, /水像波浪一样/);
});

test('all new reference words are optional enroll-on-demand in study-data without auto-enrolling', async () => {
 const {withStudyCatalog, studiedWordIds, validateBackup, studyEnrollment, studyKey} = await import('../public/core.js');
 const study = JSON.parse(fs.readFileSync(new URL('../public/study-data.json', import.meta.url), 'utf8'));
 const merged = withStudyCatalog(data, study);
 const baseStudied = studiedWordIds(merged.words, []);

 for (const lemma of ['onde', 'entretenir', 'maintenir', 'mélomane', 'noyer', 'submerger', 'vacarme', 'pâte', 'honnête']) {
  const id = studyKey(lemma);
  const w = merged.words.find(x => x.id === id);
  const c = merged.cards.find(x => x.wordId === id);
  assert.ok(w && w.referenceOnly && w.studyCatalog, `missing studyCatalog entry for ${lemma}`);
  assert.ok(c && c.example && c.translation && c.distractors.length === 3, `missing quiz card for ${lemma}`);
  assert.equal(baseStudied.has(id), false, `${lemma} must NOT auto-enroll before user clicks 加入学习`);

  const ev = studyEnrollment({wordId: id, lemma, meaning: w.meaning}, {id: 'enr:' + lemma, sessionId: 'study:' + lemma, at: '2026-11-28T14:00:00.000Z'});
  const checked = validateBackup({version: 1, events: [ev], favorites: []}, merged.cards, merged.words, study.history);
  assert.equal(checked.events.length, 1, `enrollment event failed validation for ${lemma}`);
  assert.equal(studiedWordIds(merged.words, checked.events).has(id), true, `${lemma} must join studied words after enrollment`);
 }
});

test('2026-12-02 gold-standard exemplars (descendre, empêcher, rendre, toucher) render full multi-sense dictionary and AI-grade etymology', () => {
 const pages = createWordPages({
  data,
  bundle: {...reader, knowledge: wk},
  engine,
  text: escapeHtml,
  audio: () => '',
 });

 for (const [lemma, minSenses, expectedPattern] of [
  ['descendre', 5, /scandere|être.*avoir/s],
  ['empêcher', 3, /pedica.*se dépêcher/s],
  ['rendre', 6, /render.*surrender/s],
  ['toucher', 5, /touché.*toucher un salaire/s],
 ]) {
  const cs = reader.commonSenses?.[lemma];
  assert.ok(cs?.connection && cs.senses.length >= minSenses, `incomplete commonSenses for ${lemma}`);
  const entry = wk.entries[lemma];
  assert.ok(entry?.breakdown?.parts?.length >= 2 && entry.englishLinks?.length >= 3 && entry.memoryImage && entry.simpleTip && entry.rootFamilyId && entry.conjugation, `incomplete spotlight for ${lemma}`);
  const html = pages.render({lemma}).html;
  assert.match(html, /word-sense-bridge/, `missing sense bridge for ${lemma}`);
  assert.match(html, expectedPattern, `missing deep etymology details for ${lemma}`);
 }
});

