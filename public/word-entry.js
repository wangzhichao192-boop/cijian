import {bare} from './context.js?v=20261129-comp1';

// Compounds written as one word need explicit classification unless tagged in the lexicon.
const closedCompounds = new Set([
 'autrefois','beaucoup','bientôt','bienvenue','bonhomme','bonjour','bonsoir',
 'contrepoids','gendarme','gratteciel','longtemps','madame','mademoiselle','malentendu',
 'milieu','monsieur','parachute','parapluie','parasol','paratonnerre',
 'passeport','portefeuille','portemanteau','pourboire','pourcentage','quelque',
 'surtout','tirebouchon','tournevis','vinaigre'
]);

export function showsWordOrigin(lemma, pos='') {
 if (/句子|整句|短语|表达|搭配|结构|复合词|合成词|谚语|\b(?:sentence|compound|phrase|idiom|proverb)\b/iu.test(pos)) return false;
 const head = bare(lemma).replace(/^(?:se |s')/u,'');
 return !/[\s'‐‑.!?…+/-]/u.test(head) && !closedCompounds.has(head);
}
