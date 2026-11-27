import {bare, normalizeForm, tokens} from '../public/context.js';

const article = /^(?:un|une|le|la|les|des)\s+/i;
const subject = /^(?:je|tu|il|elle|on|nous|vous|ils|elles)\s+/i;

export function addLookupForms(glossary, wordLexicon, words) {
 const candidates = new Map();
 for (const word of words) {
  const entry = wordLexicon[word.id];
  const lemma = bare(word.word);
  if (tokens(lemma).length !== 1) continue;
  for (const form of entry.forms.flatMap(form=>form.split(/\s*[／/]\s*/))) {
   const value = form.replace(subject, '').replace(article, '').replace(/^(?:me|te|se|nous|vous)\s+/i, '');
   const pieces = tokens(value);
   if (pieces.length !== 1 || pieces[0].text !== value) continue;
   const key = normalizeForm(value).replace(/^(?:j|m|t|s)'/, '').replace(/\((?:e|s|es)\)/g, '');
   if (!candidates.has(key)) candidates.set(key, new Map());
   candidates.get(key).set(lemma, {lemma, wordId: word.id, pos: word.pos, meaning: word.meaning});
  }
 }
 for (const word of words) {
  const key=bare(word.word);
  if (tokens(key).length===1 && glossary[key] && !glossary[key].pos) {
   glossary[key] = {...glossary[key], lemma: glossary[key].lemma||key, pos:word.pos};
  }
 }
 for (const [form, entries] of candidates) {
  if (entries.size === 1 && !glossary[form]) glossary[form] = entries.values().next().value;
 }
}

// Link common written variants only when every candidate agrees on its entry.
export function addNominalForms(glossary) {
 const candidates = new Map();
 const put = (form, entry) => {
  if (!candidates.has(form)) candidates.set(form, []);
  candidates.get(form).push(entry);
 };
 for (const [form, entry] of Object.entries(glossary)) {
  if (!/^[\p{L}-]+$/u.test(form) || !/^(名|形容)/.test(entry.pos||'')) continue;
  if (/eau$/.test(form)) put(form+'x', entry);
  else if (!/(?:[sxz]|au)$/.test(form)) put(form+'s', entry);
 }
 for (const [form, entries] of candidates) {
  if (entries.length===1 && !glossary[form]) glossary[form]=entries[0];
 }
}
