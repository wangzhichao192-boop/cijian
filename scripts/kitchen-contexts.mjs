import fs from 'node:fs';
import {makeContextEngine, normalizeForm, tokens} from '../public/context.js';

export function buildKitchenContexts(topicReadings, data, glossary, lexicon, curated) {
 const entries = fs.readFileSync(new URL('kitchen-word-glosses.tsv', import.meta.url), 'utf8')
  .split('\n').filter(line => line && !line.startsWith('#'))
  .map(line => {
   const [form, lemma, meaning] = line.split('|');
   if (!form || !lemma || !meaning) throw Error('Invalid kitchen gloss: ' + line);
   return {form: normalizeForm(form), lemma, meaning};
  }).sort((a, b) => b.form.length - a.form.length);
 const engine = makeContextEngine(data, glossary, lexicon, curated);
 const contexts = {};
 const used = new Set();
 for (const paragraphs of Object.values(topicReadings)) {
  for (const paragraph of paragraphs) {
   for (const {fr} of paragraph.sentences) {
    const parts = tokens(fr);
    const source = normalizeForm(fr);
    const matches = entries.flatMap(entry => {
     const spans = [];
     for (const start of parts.map(token => token.start)) {
      const end = start + entry.form.length;
      if (source.startsWith(entry.form, start) && parts.some(token => token.end === end)) {
       spans.push({...entry, start, end});
       used.add(entry.form);
      }
     }
     return spans;
    });
    contexts[fr] = parts.map(token => {
     const base = engine.resolve(fr, token.text, token.start);
     const match = matches.find(span => span.start <= token.start && span.end >= token.end);
     const result = {...base, start: token.start, end: token.end};
     if (match) {
      const {lemma, meaning, start, end} = match;
      const word = engine.find(lemma);
      Object.assign(result, {lemma, meaning, known: true, precise: true, ambiguous: false,
       wordId: word?.id ?? null, pos: word?.pos ?? '', reason: '', options: [],
       sense: null, elision: null,
       phrase: fr.slice(start, end).includes(' ') ? {lemma, meaning, text: fr.slice(start, end), start, end} : null});
     }
     if (!result.known || !/\p{Script=Han}/u.test(result.meaning)) {
      throw Error('Missing kitchen gloss for ' + token.text + ' in ' + fr);
     }
     return result;
    });
   }
  }
 }
 for (const entry of entries) if (!used.has(entry.form)) throw Error('Unused kitchen gloss: ' + entry.form);
 return contexts;
}
