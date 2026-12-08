import fs from 'node:fs';
import {bare, cleanComponentLemma, normalizeForm, tokens} from '../public/context.js';
import {conjugateFrenchVerb} from './french-conjugator.mjs';

const EXTRA_DIR = new URL('./site-extra-batches/', import.meta.url);
const EXTRA_TSV = new URL('./site-extra-words.tsv', import.meta.url);

export function loadExtraReferenceEntries() {
 const extraReferences = Object.create(null);
 const extraSurfaceHints = new Map();

 const addItem = item => {
  if (!item?.lemma || !item?.meaning || !item?.fr || !item?.zh) return;
  const key = bare(item.key || item.lemma);
  if (!key || !/[\p{L}]/u.test(key)) return;
  const cleanLemma = item.lemma.trim();
  const forms = [...new Set((item.forms || []).map(f => String(f || '').trim()).filter(Boolean))];
  if (!extraReferences[key]) {
   extraReferences[key] = {
    lemma: cleanLemma,
    pos: item.pos || '',
    meaning: item.meaning.trim(),
    examples: [{fr: item.fr.trim(), zh: item.zh.trim(), ...(item.form ? {form: item.form.trim()} : {})}],
    ...(forms.length ? {forms} : {}),
   };
  } else if (forms.length) {
   extraReferences[key].forms = [...new Set([...(extraReferences[key].forms || []), ...forms])];
  }
  const hint = {lemma: bare(cleanLemma), pos: item.pos || '', meaning: item.meaning.trim()};
  const addHint = raw => {
   if (!raw) return;
   const norm = normalizeForm(String(raw).trim());
   const stripped = bare(norm);
   if (norm && !extraSurfaceHints.has(norm)) extraSurfaceHints.set(norm, hint);
   if (stripped && !extraSurfaceHints.has(stripped)) extraSurfaceHints.set(stripped, hint);
  };
  if (item.origKey) addHint(item.origKey);
  for (const a of item.aliases || []) addHint(a);
  for (const f of forms) addHint(f);
  if (item.form) addHint(item.form);
 };

 const loadTsv = url => {
  for (const line of fs.readFileSync(url, 'utf8').split('\n')) {
   if (!line.trim() || line.startsWith('#')) continue;
   const [key, lemma, pos, meaning, fr, zh, form, formsStr = ''] = line.split('\t');
   const forms = formsStr ? formsStr.split('|').map(s => s.trim()).filter(Boolean) : [];
   addItem({key, lemma, pos, meaning, fr, zh, form, forms});
  }
 };

 if (fs.existsSync(EXTRA_TSV)) loadTsv(EXTRA_TSV);
 if (fs.existsSync(EXTRA_DIR)) {
  const files = fs.readdirSync(EXTRA_DIR)
   .filter(f => f.endsWith('.json') || f.endsWith('.tsv'))
   .sort();
  for (const file of files) {
   const url = new URL(file, EXTRA_DIR);
   if (file.endsWith('.tsv')) { loadTsv(url); continue; }
   const rows = JSON.parse(fs.readFileSync(url, 'utf8'));
   if (Array.isArray(rows)) for (const item of rows) addItem(item);
  }
 }
 return {extraReferences, extraSurfaceHints};
}

const IRREGULAR_EXTRA = {
 pleuve: 'pleuvoir', pleuvait: 'pleuvoir', pleuvra: 'pleuvoir', plu: 'pleuvoir',
 faille: 'falloir', faudra: 'falloir', faudrait: 'falloir',
 vaille: 'valoir', vaut: 'valoir', valait: 'valoir', vaudra: 'valoir', valu: 'valoir',
 sache: 'savoir', saches: 'savoir', sachent: 'savoir', sachons: 'savoir', sachez: 'savoir', sachant: 'savoir', saura: 'savoir', saurait: 'savoir', su: 'savoir',
 puisse: 'pouvoir', puisses: 'pouvoir', puissent: 'pouvoir', puissions: 'pouvoir', puissiez: 'pouvoir', pouvant: 'pouvoir', pourrai: 'pouvoir', pourras: 'pouvoir', pourra: 'pouvoir', pourrons: 'pouvoir', pourrez: 'pouvoir', pourront: 'pouvoir', pourrais: 'pouvoir', pourrait: 'pouvoir', pourrions: 'pouvoir', pourriez: 'pouvoir', pourraient: 'pouvoir', pu: 'pouvoir',
 veuille: 'vouloir', veuilles: 'vouloir', veuillent: 'vouloir', veuillez: 'vouloir', voudrai: 'vouloir', voudras: 'vouloir', voudra: 'vouloir', voudrons: 'vouloir', voudrez: 'vouloir', voudront: 'vouloir', voudrais: 'vouloir', voudrait: 'vouloir', voudrions: 'vouloir', voudriez: 'vouloir', voudraient: 'vouloir', voulant: 'vouloir',
 aille: 'aller', ailles: 'aller', aillent: 'aller', irai: 'aller', iras: 'aller', ira: 'aller', irons: 'aller', irez: 'aller', iront: 'aller', irais: 'aller', irait: 'aller', irions: 'aller', iriez: 'aller', iraient: 'aller', allant: 'aller',
 fasse: 'faire', fasses: 'faire', fassent: 'faire', fassions: 'faire', fassiez: 'faire', fera: 'faire', ferai: 'faire', feras: 'faire', ferons: 'faire', ferez: 'faire', feront: 'faire', ferais: 'faire', ferait: 'faire', ferions: 'faire', feriez: 'faire', feraient: 'faire', faisant: 'faire',
 sois: 'être', soit: 'être', soyons: 'être', soyez: 'être', soient: 'être', étant: 'être', sera: 'être', seras: 'être', serons: 'être', serez: 'être', serais: 'être', seraient: 'être', fus: 'être', fut: 'être', furent: 'être',
 aie: 'avoir', aies: 'avoir', ait: 'avoir', ayons: 'avoir', ayez: 'avoir', aient: 'avoir', ayant: 'avoir', aurai: 'avoir', auras: 'avoir', aura: 'avoir', aurons: 'avoir', aurez: 'avoir', auront: 'avoir', aurais: 'avoir', aurait: 'avoir', aurions: 'avoir', auriez: 'avoir', auraient: 'avoir', eus: 'avoir', eut: 'avoir', eurent: 'avoir',
 voir: 'voir', voie: 'voir', voies: 'voir', voient: 'voir', voyant: 'voir', verra: 'voir', verrai: 'voir', verras: 'voir', verrons: 'voir', verrez: 'voir', verront: 'voir', verrait: 'voir', verrais: 'voir', verraient: 'voir',
 revoir: 'revoir', revoie: 'revoir', revoies: 'revoir', revoient: 'revoir', revoyant: 'revoir', reverrai: 'revoir', reverras: 'revoir', reverra: 'revoir', reverrons: 'revoir', reverrez: 'revoir', reverront: 'revoir', reverrais: 'revoir', reverrait: 'revoir', revu: 'revoir', revue: 'revoir', revus: 'revoir', revues: 'revoir',
 vienne: 'venir', viennes: 'venir', viennent: 'venir', viendrai: 'venir', viendras: 'venir', viendra: 'venir', viendrons: 'venir', viendrez: 'venir', viendront: 'venir', viendrais: 'venir', viendrait: 'venir', viendrions: 'venir', viendriez: 'venir', viendraient: 'venir', venant: 'venir',
 revienne: 'revenir', reviennes: 'revenir', reviennent: 'revenir', reviendrai: 'revenir', reviendras: 'revenir', reviendra: 'revenir', reviendrons: 'revenir', reviendrez: 'revenir', reviendront: 'revenir', reviendrais: 'revenir', reviendrait: 'revenir', reviendraient: 'revenir', revenant: 'revenir', revenu: 'revenir', revenue: 'revenir', revenus: 'revenir', revenues: 'revenir',
 "puisqu'il": 'puisque', "puisqu'elle": 'puisque', "puisqu'on": 'puisque', "puisqu'ils": 'puisque', "puisqu'elles": 'puisque',
 tienne: 'tenir', tiennes: 'tenir', tiennent: 'tenir', tiendra: 'tenir', tiendrait: 'tenir', tenant: 'tenir',
 prenne: 'prendre', prennes: 'prendre', prennent: 'prendre', prenant: 'prendre',
 croie: 'croire', croies: 'croire', croient: 'croire', croyant: 'croire', cru: 'croire', crue: 'croire',
 boive: 'boire', boives: 'boire', boivent: 'boire', buvant: 'boire', bu: 'boire', bue: 'boire',
 meure: 'mourir', meures: 'mourir', meurent: 'mourir', mourant: 'mourir', mourra: 'mourir',
 naisse: 'naître', naissent: 'naître', naissant: 'naître', né: 'naître', née: 'naître', nés: 'naître', nées: 'naître',
 vive: 'vivre', vives: 'vivre', vivent: 'vivre', vivant: 'vivre', vécu: 'vivre', vécue: 'vivre',
 survécu: 'survivre', survit: 'survivre', survivent: 'survivre',
 rire: 'rire', riant: 'rire', rient: 'rire',
 suivre: 'suivre', suivant: 'suivre',
 lire: 'lire', lisant: 'lire',
 écrire: 'écrire', écrivant: 'écrire',
 conduire: 'conduire', conduisant: 'conduire',
 ouvrir: 'ouvrir', ouvrant: 'ouvrir', ouvert: 'ouvrir', ouverte: 'ouvrir', ouverts: 'ouvrir', ouvertes: 'ouvrir',
 offrir: 'offrir', offrant: 'offrir', offert: 'offrir', offerte: 'offrir',
 couvrir: 'couvrir', couvrant: 'couvrir', couvert: 'couvrir', couverte: 'couvrir',
 découvrir: 'découvrir', découvrant: 'découvrir', découvert: 'découvrir', découverte: 'découvrir',
 souffrir: 'souffrir', souffrant: 'souffrir', souffert: 'souffrir',
 recevoir: 'recevoir', recevant: 'recevoir', recevrai: 'recevoir', recevras: 'recevoir', recevra: 'recevoir', recevrons: 'recevoir', recevrez: 'recevoir', recevront: 'recevoir', recevrais: 'recevoir', recevrait: 'recevoir', recevrions: 'recevoir', recevriez: 'recevoir', recevraient: 'recevoir', reçu: 'recevoir', reçue: 'recevoir', reçus: 'recevoir', reçues: 'recevoir',
 devoir: 'devoir', devant: 'devoir', devrai: 'devoir', devras: 'devoir', devra: 'devoir', devrons: 'devoir', devrez: 'devoir', devront: 'devoir', devrais: 'devoir', devrait: 'devoir', devrions: 'devoir', devriez: 'devoir', devraient: 'devoir', doive: 'devoir', doives: 'devoir', doivent: 'devoir', due: 'devoir', dus: 'devoir', dues: 'devoir',
 convainc: 'convaincre', convaincs: 'convaincre', convainquons: 'convaincre', convainquez: 'convaincre', convainquent: 'convaincre', convaincu: 'convaincre', convaincue: 'convaincre', convaincus: 'convaincre', convaincues: 'convaincre',
 vainc: 'vaincre', vaincs: 'vaincre', vaincu: 'vaincre', vaincue: 'vaincre',
 redevenir: 'redevenir', redeviens: 'redevenir', redevient: 'redevenir', redevenons: 'redevenir', redevenez: 'redevenir', redeviennent: 'redevenir', redevenu: 'redevenir', redevenue: 'redevenir',
 envoyer: 'envoyer', enverra: 'envoyer', enverrai: 'envoyer', envoyant: 'envoyer',
 courir: 'courir', courra: 'courir', courant: 'courir',
 accueillir: 'accueillir', accueillera: 'accueillir', accueillant: 'accueillir',
 asseoir: 'asseoir', assis: 'asseoir', assise: 'asseoir', assises: 'asseoir',
};

export function buildAutoSurfaceMap({allWordMeta, baseSurfaceMap, extraSurfaceHints, textsToScan, engine, references}) {
 const formToMeta = new Map();
 const addForm = (rawForm, key, meta) => {
  const f = normalizeForm(rawForm || '');
  if (!f || f.length < 2 || formToMeta.has(f)) return;
  formToMeta.set(f, {key, lemma: meta.lemma, pos: meta.pos || '', meaning: meta.meaning || ''});
 };

 // Register canonical words & inflections (prefer personal / non-phrase lemmas first)
 const ordered = [...allWordMeta.entries()].sort((a, b) => Number(a[0].includes(' ')) - Number(b[0].includes(' ')) || a[0].length - b[0].length);
 for (const [k, meta] of ordered) {
  addForm(k, k, meta);
  const clean = k.replace(/^(?:se |s')/, '');
  addForm(clean, k, meta);
  if (/\s/.test(clean)) continue;
  for (const suf of ['s', 'x', 'e', 'es']) addForm(clean + suf, k, meta);
  if (clean.endsWith('al')) {
   addForm(clean.slice(0, -2) + 'aux', k, meta);
   addForm(clean + 'e', k, meta);
   addForm(clean + 'es', k, meta);
  }
  if (clean.endsWith('eau') || clean.endsWith('eu') || clean.endsWith('ou')) addForm(clean + 'x', k, meta);
  if (clean.endsWith('eux')) {
   addForm(clean.slice(0, -1) + 'se', k, meta);
   addForm(clean.slice(0, -1) + 'ses', k, meta);
  }
  if (clean.endsWith('if')) {
   addForm(clean.slice(0, -1) + 've', k, meta);
   addForm(clean.slice(0, -1) + 'ves', k, meta);
  }
  if (clean.endsWith('el') || clean.endsWith('il')) {
   addForm(clean + 'le', k, meta);
   addForm(clean + 'les', k, meta);
  }
  if (clean.endsWith('ien') || clean.endsWith('on') || clean.endsWith('en')) {
   addForm(clean + 'ne', k, meta);
   addForm(clean + 'nes', k, meta);
  }
  if (clean.endsWith('et')) {
   addForm(clean + 'te', k, meta);
   addForm(clean + 'tes', k, meta);
   addForm(clean.slice(0, -2) + 'ète', k, meta);
   addForm(clean.slice(0, -2) + 'ètes', k, meta);
  }
  if (clean.endsWith('er') && !/动|verbe|\bv\./i.test(meta.pos || '')) {
   addForm(clean.slice(0, -2) + 'ère', k, meta);
   addForm(clean.slice(0, -2) + 'ères', k, meta);
  }
  if (clean.endsWith('eur')) {
   addForm(clean.slice(0, -1) + 'se', k, meta);
   addForm(clean.slice(0, -1) + 'ses', k, meta);
   addForm(clean.slice(0, -3) + 'rice', k, meta);
   addForm(clean.slice(0, -3) + 'rices', k, meta);
  }
  if (clean.endsWith('c')) {
   addForm(clean + 'he', k, meta);
   addForm(clean + 'hes', k, meta);
   addForm(clean.slice(0, -1) + 'que', k, meta);
   addForm(clean.slice(0, -1) + 'ques', k, meta);
  }
  if (clean.endsWith('f')) {
   addForm(clean.slice(0, -1) + 've', k, meta);
   addForm(clean.slice(0, -1) + 'ves', k, meta);
  }
  if (clean.endsWith('g')) {
   addForm(clean + 'ue', k, meta);
   addForm(clean + 'ues', k, meta);
  }
  if (clean.endsWith('s')) {
   addForm(clean + 'se', k, meta);
   addForm(clean + 'ses', k, meta);
  }
  if (/动|verbe|\bv\./i.test(meta.pos || '') || /(?:er|ir|re|oir)$/.test(clean)) {
   const conj = conjugateFrenchVerb(k) || conjugateFrenchVerb(clean);
   if (conj) {
    for (const f of conj.present || []) {
     const stripped = f.replace(/^(?:me |te |se |nous |vous |m[’']|t[’']|s[’'])/i, '');
     addForm(f, k, meta);
     addForm(stripped, k, meta);
    }
    if (conj.pastParticiple) {
     for (const s of ['', 'e', 's', 'es']) addForm(conj.pastParticiple + s, k, meta);
    }
    const nous = (conj.present?.[3] || '').replace(/^(?:nous |se |s[’'])/i, '');
    if (nous.endsWith('ons')) {
     const stem = nous.slice(0, -3);
     for (const end of ['ais', 'ait', 'ions', 'iez', 'aient', 'ant']) addForm(stem + end, k, meta);
     if (stem.endsWith('e')) {
      // -ger verbs: mangeons -> mang- for ions/iez
      const gstem = stem.slice(0, -1);
      for (const end of ['ions', 'iez']) addForm(gstem + end, k, meta);
     }
    }
    const ils = (conj.present?.[5] || '').replace(/^(?:se |s[’'])/i, '');
    if (ils.endsWith('ent')) {
     const sstem = ils.slice(0, -3);
     for (const end of ['e', 'es', 'ent']) addForm(sstem + end, k, meta);
    }
    // Future & conditional regular stems
    let fstem = clean.endsWith('re') ? clean.slice(0, -1) : clean;
    if (clean.endsWith('yer')) fstem = clean.slice(0, -3) + 'ier';
    else if (clean.endsWith('eler') && !['geler', 'modeler', 'peler'].includes(clean)) fstem = clean.slice(0, -2) + 'ler';
    else if (clean.endsWith('eter') && !['acheter'].includes(clean)) fstem = clean.slice(0, -2) + 'ter';
    for (const end of ['ai', 'as', 'a', 'ons', 'ez', 'ont', 'ais', 'ait', 'ions', 'iez', 'aient']) addForm(fstem + end, k, meta);
    // Passé simple literary common 3rd person forms
    if (clean.endsWith('er')) {
     const pstem = clean.slice(0, -2);
     for (const end of ['a', 'èrent', 'ai', 'as', 'âmes', 'âtes']) addForm(pstem + end, k, meta);
    } else if (clean.endsWith('ir')) {
     const pstem = clean.slice(0, -2);
     for (const end of ['it', 'irent', 'is']) addForm(pstem + end, k, meta);
    }
   }
  }
 }

 // Also register irregular overrides
 for (const [form, target] of Object.entries(IRREGULAR_EXTRA)) {
  const meta = allWordMeta.get(target);
  if (meta) formToMeta.set(normalizeForm(form), {key: target, lemma: meta.lemma, pos: meta.pos || '', meaning: meta.meaning || ''});
 }

 const mergedSurfaceMap = {...baseSurfaceMap};
 // Register explicit hints from batches (for normalized origKey / aliases / forms)
 for (const [form, hint] of extraSurfaceHints.entries()) {
  if (mergedSurfaceMap[form] || references[form]) continue;
  const targetKey = bare(hint.lemma);
  const meta = allWordMeta.get(targetKey);
  if (meta) {
   mergedSurfaceMap[form] = {
    lemma: meta.lemma,
    pos: meta.pos || hint.pos || '',
    meaning: meta.meaning || hint.meaning || '',
   };
  }
 }

 // Scan all site texts and emit surfaceMap entries for any unresolved token whose stem/inflection is known
 for (const txt of textsToScan) {
  if (!txt || typeof txt !== 'string') continue;
  for (const t of tokens(txt)) {
   const norm = normalizeForm(t.text);
   if (!norm || mergedSurfaceMap[norm] || references[bare(norm)]) continue;
   const elided = norm.match(/^(?:l|d|j|t|m|s|n|c|qu|jusqu)['’](.+)$/);
   const surface = elided ? elided[1] : norm;
   if (mergedSurfaceMap[surface] || references[bare(surface)]) continue;
   const r = engine.resolve(txt, t.text, t.start, {components: true});
   if (r.known) continue;
   const clitic = surface.replace(/(?:-(?:t-)?(?:je|tu|il|elle|on|nous|vous|ils|elles|le|la|les|moi|toi|lui|leur|en|y|ci|là))+$/, '');
   const hit = formToMeta.get(norm) || formToMeta.get(surface) || (clitic !== surface ? formToMeta.get(clitic) : null) || extraSurfaceHints.get(norm) || extraSurfaceHints.get(surface);
   if (hit) {
    const targetKey = bare(hit.lemma);
    const keyToStore = elided ? surface : norm;
    if (!mergedSurfaceMap[keyToStore] && !references[bare(keyToStore)]) {
     mergedSurfaceMap[keyToStore] = {
      lemma: hit.lemma,
      pos: hit.pos || '',
      meaning: hit.meaning || '',
      ...(cleanComponentLemma(keyToStore) !== targetKey ? {reason: `句中形式 ${t.text} → ${hit.lemma}`} : {}),
     };
    }
   }
  }
 }

 return mergedSurfaceMap;
}
