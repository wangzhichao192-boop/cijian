/**
 * Accurate French Verb Conjugator (Présent 6 forms + Passé Composé auxiliary + Participe Passé).
 * Covers all regular -er/-ir/-re, spelling-change verbs, reflexive verbs (se/s'), and irregular families.
 */

const ETRE_VERBS = new Set([
 'aller', 'arriver', 'descendre', 'devenir', 'entrer', 'monter', 'mourir', 'naître',
 'partir', 'passer', 'rentrer', 'rester', 'retourner', 'revenir', 'sortir', 'tomber',
 'venir', 'intervenir', 'parvenir', 'survenir', 'redevenir', 'repartir', 'ressortir',
 'retomber', 'renaître', 'remonter', 'redescendre', 'décéder', 'apparaître',
]);

// Irregular verb definitions: [present6, pastParticiple, patternLabel]
const IRREGULAR = {
 être: [['suis', 'es', 'est', 'sommes', 'êtes', 'sont'], 'été', '不规则核心动词 être'],
 avoir: [['ai', 'as', 'a', 'avons', 'avez', 'ont'], 'eu', '不规则核心动词 avoir'],
 aller: [['vais', 'vas', 'va', 'allons', 'allez', 'vont'], 'allé', '不规则核心动词 aller（复合过去时用 être）'],
 faire: [['fais', 'fais', 'fait', 'faisons', 'faites', 'font'], 'fait', '遵循 faire 变位规律'],
 dire: [['dis', 'dis', 'dit', 'disons', 'dites', 'disent'], 'dit', '遵循 dire 变位规律'],
 pouvoir: [['peux', 'peux', 'peut', 'pouvons', 'pouvez', 'peuvent'], 'pu', '不规则情态动词 pouvoir'],
 vouloir: [['veux', 'veux', 'veut', 'voulons', 'voulez', 'veulent'], 'voulu', '不规则情态动词 vouloir'],
 devoir: [['dois', 'dois', 'doit', 'devons', 'devez', 'doivent'], 'dû', '不规则情态动词 devoir'],
 savoir: [['sais', 'sais', 'sait', 'savons', 'savez', 'savent'], 'su', '不规则动词 savoir'],
 falloir: [['—', '—', 'faut', '—', '—', '—'], 'fallu', '无人称动词（只用 il faut）'],
 pleuvoir: [['—', '—', 'pleut', '—', '—', '—'], 'plu', '无人称动词（只用 il pleut）'],
 valoir: [['vaux', 'vaux', 'vaut', 'valons', 'valez', 'valent'], 'valu', '遵循 valoir 变位规律'],
 voir: [['vois', 'vois', 'voit', 'voyons', 'voyez', 'voient'], 'vu', '遵循 voir 变位规律'],
 envoyer: [['envoie', 'envoies', 'envoie', 'envoyons', 'envoyez', 'envoient'], 'envoyé', '遵循 envoyer 变位规律（y/i 交替）'],
 recevoir: [['reçois', 'reçois', 'reçoit', 'recevons', 'recevez', 'reçoivent'], 'reçu', '遵循 -cevoir 变位规律（c/ç + oi/e 交替）'],
 boire: [['bois', 'bois', 'boit', 'buvons', 'buvez', 'boivent'], 'bu', '不规则动词 boire'],
 croire: [['crois', 'crois', 'croit', 'croyons', 'croyez', 'croient'], 'cru', '遵循 croire 变位规律'],
 lire: [['lis', 'lis', 'lit', 'lisons', 'lisez', 'lisent'], 'lu', '遵循 lire 变位规律'],
 écrire: [['écris', 'écris', 'écrit', 'écrivons', 'écrivez', 'écrivent'], 'écrit', '遵循 écrire / -scrire 变位规律'],
 prendre: [['prends', 'prends', 'prend', 'prenons', 'prenez', 'prennent'], 'pris', '遵循 prendre 变位规律'],
 mettre: [['mets', 'mets', 'met', 'mettons', 'mettez', 'mettent'], 'mis', '遵循 mettre 变位规律'],
 tenir: [['tiens', 'tiens', 'tient', 'tenons', 'tenez', 'tiennent'], 'tenu', '遵循 tenir 变位规律'],
 venir: [['viens', 'viens', 'vient', 'venons', 'venez', 'viennent'], 'venu', '遵循 venir 变位规律'],
 partir: [['pars', 'pars', 'part', 'partons', 'partez', 'partent'], 'parti', '遵循 partir 变位规律'],
 sortir: [['sors', 'sors', 'sort', 'sortons', 'sortez', 'sortent'], 'sorti', '遵循 sortir 变位规律'],
 dormir: [['dors', 'dors', 'dort', 'dormons', 'dormez', 'dorment'], 'dormi', '遵循 dormir 变位规律'],
 sentir: [['sens', 'sens', 'sent', 'sentons', 'sentez', 'sentent'], 'senti', '遵循 sentir 变位规律'],
 servir: [['sers', 'sers', 'sert', 'servons', 'servez', 'servent'], 'servi', '遵循 servir 变位规律'],
 mentir: [['mens', 'mens', 'ment', 'mentons', 'mentez', 'mentent'], 'menti', '遵循 mentir 变位规律'],
 ouvrir: [['ouvre', 'ouvres', 'ouvre', 'ouvrons', 'ouvrez', 'ouvrent'], 'ouvert', '遵循 ouvrir 变位规律（现在时同 -er 组）'],
 couvrir: [['couvre', 'couvres', 'couvre', 'couvrons', 'couvrez', 'couvrent'], 'couvert', '遵循 ouvrir/couvrir 变位规律'],
 offrir: [['offre', 'offres', 'offre', 'offrons', 'offrez', 'offrent'], 'offert', '遵循 ouvrir/offrir 变位规律'],
 souffrir: [['souffre', 'souffres', 'souffre', 'souffrons', 'souffrez', 'souffrent'], 'souffert', '遵循 ouvrir/souffrir 变位规律'],
 cueillir: [['cueille', 'cueilles', 'cueille', 'cueillons', 'cueillez', 'cueillent'], 'cueilli', '遵循 cueillir 变位规律（现在时同 -er 组）'],
 courir: [['cours', 'cours', 'court', 'courons', 'courez', 'courent'], 'couru', '遵循 courir 变位规律'],
 mourir: [['meurs', 'meurs', 'meurt', 'mourons', 'mourez', 'meurent'], 'mort', '不规则动词 mourir（复合过去时用 être）'],
 naître: [['nais', 'nais', 'naît', 'naissons', 'naissez', 'naissent'], 'né', '不规则动词 naître（复合过去时用 être）'],
 connaître: [['connais', 'connais', 'connaît', 'connaissons', 'connaissez', 'connaissent'], 'connu', '遵循 connaître / -aître 变位规律'],
 paraître: [['parais', 'parais', 'paraît', 'paraissons', 'paraissez', 'paraissent'], 'paru', '遵循 paraître / -aître 变位规律'],
 suivre: [['suis', 'suis', 'suit', 'suivons', 'suivez', 'suivent'], 'suivi', '遵循 suivre 变位规律'],
 vivre: [['vis', 'vis', 'vit', 'vivons', 'vivez', 'vivent'], 'vécu', '遵循 vivre 变位规律'],
 rire: [['ris', 'ris', 'rit', 'rions', 'riez', 'rient'], 'ri', '遵循 rire 变位规律'],
 plaire: [['plais', 'plais', 'plaît', 'plaisons', 'plaisez', 'plaisent'], 'plu', '遵循 plaire 变位规律'],
 taire: [['tais', 'tais', 'tait', 'taisons', 'taisez', 'taisent'], 'tu', '遵循 taire 变位规律'],
 fuir: [['fuis', 'fuis', 'fuit', 'fuyons', 'fuyez', 'fuient'], 'fui', '遵循 fuir 变位规律'],
 battre: [['bats', 'bats', 'bat', 'battons', 'battez', 'battent'], 'battu', '遵循 battre 变位规律'],
 rompre: [['romps', 'romps', 'rompt', 'rompons', 'rompez', 'rompent'], 'rompu', '遵循 rompre 变位规律'],
 vaincre: [['vaincs', 'vaincs', 'vainc', 'vainquons', 'vainquez', 'vainquent'], 'vaincu', '遵循 vaincre 变位规律'],
 coudre: [['couds', 'couds', 'coud', 'cousons', 'cousez', 'cousent'], 'cousu', '不规则动词 coudre'],
 moudre: [['mouds', 'mouds', 'moud', 'moulons', 'moulez', 'moulent'], 'moulu', '不规则动词 moudre'],
 résoudre: [['résous', 'résous', 'résout', 'résolvons', 'résolvez', 'résolvent'], 'résolu', '不规则动词 résoudre'],
 conclure: [['conclus', 'conclus', 'conclut', 'concluons', 'concluez', 'concluent'], 'conclu', '遵循 conclure 变位规律'],
 exclure: [['exclus', 'exclus', 'exclut', 'excluons', 'excluez', 'excluent'], 'exclu', '遵循 conclure/exclure 变位规律'],
 inclure: [['inclus', 'inclus', 'inclut', 'incluons', 'incluez', 'incluent'], 'inclus', '遵循 inclure 变位规律'],
 suffire: [['suffis', 'suffis', 'suffit', 'suffisons', 'suffisez', 'suffisent'], 'suffi', '遵循 suffire 变位规律'],
 nuire: [['nuis', 'nuis', 'nuit', 'nuisons', 'nuisez', 'nuisent'], 'nui', '遵循 -uire 变位规律（过去分词 nui）'],
 luire: [['luis', 'luis', 'luit', 'luisons', 'luisez', 'luisent'], 'lui', '遵循 -uire 变位规律（过去分词 lui）'],
 cuire: [['cuis', 'cuis', 'cuit', 'cuisons', 'cuisez', 'cuisent'], 'cuit', '遵循 -uire 变位规律'],
 conduire: [['conduis', 'conduis', 'conduit', 'conduisons', 'conduisez', 'conduisent'], 'conduit', '遵循 -duire 变位规律'],
 acquérir: [['acquiers', 'acquiers', 'acquiert', 'acquérons', 'acquérez', 'acquièrent'], 'acquis', '遵循 acquérir 变位规律'],
 asseoir: [['assieds', 'assieds', 'assied', 'asseyons', 'asseyez', 'asseyent'], 'assis', '不规则动词 asseoir（另有 assois 变体）'],
 haïr: [['hais', 'hais', 'hait', 'haïssons', 'haïssez', 'haïssent'], 'haï', '第二组变体（单数无分音符）'],
 bouillir: [['bous', 'bous', 'bout', 'bouillons', 'bouillez', 'bouillent'], 'bouilli', '不规则 -ir 动词 bouillir'],
 vêtir: [['vêts', 'vêts', 'vêt', 'vêtons', 'vêtez', 'vêtent'], 'vêtu', '不规则 -ir 动词 vêtir'],
};

// Compound verb families sharing an irregular stem: [suffix, baseKey, labelOverride?]
const COMPOUND_FAMILIES = [
 ['tenir', 'tenir', '完全遵循 tenir 的变位规律'],
 ['venir', 'venir', '完全遵循 venir 的变位规律'],
 ['prendre', 'prendre', '完全遵循 prendre 的变位规律'],
 ['mettre', 'mettre', '完全遵循 mettre 的变位规律'],
 ['faire', 'faire', '遵循 faire 的变位规律'],
 ['dire', 'dire', '遵循 dire 变位规律（部分派生词 vous 为 -disez）'],
 ['écrire', 'écrire', '遵循 écrire 的变位规律'],
 ['duire', 'conduire', '遵循 -duire 变位规律'],
 ['cuire', 'cuire', '遵循 -uire 变位规律'],
 ['struire', 'conduire', '遵循 -uire / construire 变位规律'],
 ['cevoir', 'recevoir', '遵循 -cevoir 变位规律（c/ç + oi/e 交替）'],
 ['couvrir', 'couvrir', '遵循 ouvrir / couvrir 变位规律'],
 ['ouvrir', 'ouvrir', '遵循 ouvrir 变位规律'],
 ['offrir', 'offrir', '遵循 ouvrir / offrir 变位规律'],
 ['souffrir', 'souffrir', '遵循 ouvrir / souffrir 变位规律'],
 ['cueillir', 'cueillir', '遵循 cueillir 变位规律'],
 ['partir', 'partir', '遵循 partir 变位规律'],
 ['sortir', 'sortir', '遵循 sortir 变位规律'],
 ['dormir', 'dormir', '遵循 dormir 变位规律'],
 ['sentir', 'sentir', '遵循 sentir 变位规律'],
 ['servir', 'servir', '遵循 servir 变位规律'],
 ['mentir', 'mentir', '遵循 mentir 变位规律'],
 ['courir', 'courir', '遵循 courir 变位规律'],
 ['naître', 'naître', '遵循 naître 变位规律'],
 ['connaître', 'connaître', '遵循 connaître 变位规律'],
 ['paraître', 'paraître', '遵循 paraître 变位规律'],
 ['suivre', 'suivre', '遵循 suivre 变位规律'],
 ['vivre', 'vivre', '遵循 vivre 变位规律'],
 ['rire', 'rire', '遵循 rire 变位规律'],
 ['plaire', 'plaire', '遵循 plaire 变位规律'],
 ['battre', 'battre', '遵循 battre 变位规律'],
 ['rompre', 'rompre', '遵循 rompre 变位规律'],
 ['vaincre', 'vaincre', '遵循 vaincre 变位规律'],
 ['lire', 'lire', '遵循 lire 变位规律'],
 ['voir', 'voir', '遵循 voir 变位规律'],
 ['envoyer', 'envoyer', '遵循 envoyer 变位规律'],
 ['quérir', 'acquérir', '遵循 acquérir 变位规律'],
 ['vêtir', 'vêtir', '遵循 vêtir 变位规律'],
 ['fuir', 'fuir', '遵循 fuir 变位规律'],
];

const DOUBLE_L_T_VERBS = new Set([
 'appeler', 'rappeler', 'épeler', 'jeter', 'rejeter', 'projeter', 'feuilleter', 'renouveler',
]);

function startsWithVowelOrH(s) {
 return /^[aeiouyàâäéèêëîïôöùûüœæh]/i.test(s);
}

function addReflexive(forms) {
 const pron = ['me', 'te', 'se', 'nous', 'vous', 'se'];
 return forms.map((f, i) => {
  if (f === '—') return '—';
  const p = pron[i];
  if (i <= 2 || i === 5) {
   return startsWithVowelOrH(f) ? `${p[0]}’${f}` : `${p} ${f}`;
  }
  return `${p} ${f}`;
 });
}

export function conjugateFrenchVerb(rawLemma) {
 const clean = String(rawLemma || '').trim().toLowerCase().replace(/’/g, "'");
 if (!clean || /\s/.test(clean.replace(/^(?:se |s')/, ''))) return null;
 const reflexive = /^(?:se |s')/.test(clean);
 const inf = clean.replace(/^(?:se |s')/, '');
 if (!/(?:er|ir|re|oir)$/.test(inf) || inf.length < 3) return null;

 // Reject common non-verb nouns ending in -er/-ir/-re/-oir if caller didn't filter by POS
 const aux = reflexive || ETRE_VERBS.has(inf) ? 'être' : 'avoir';

 // 1. Direct irregular lookup
 if (IRREGULAR[inf]) {
  const [pres, pp, pat] = IRREGULAR[inf];
  return {
   infinitive: rawLemma.trim(),
   pattern: reflexive ? `代词式动词 · ${pat}（复合过去时用 être）` : pat,
   present: reflexive ? addReflexive(pres) : pres,
   pastParticiple: pp,
   auxiliary: aux,
  };
 }

 // 2. Special -aindre / -eindre / -oindre verbs (craindre, peindre, joindre, atteindre, éteindre, plaindre, rejoindre...)
 if (/(?:aindre|eindre|oindre)$/.test(inf)) {
  const stem = inf.slice(0, -3); // crain / pein / join
  const gStem = stem.slice(0, -1) + 'gn'; // craign / peign / joign
  const pres = [stem + 's', stem + 's', stem + 't', gStem + 'ons', gStem + 'ez', gStem + 'ent'];
  return {
   infinitive: rawLemma.trim(),
   pattern: '第三组 -indre 动词（单数去 d，复数变 -gn-）',
   present: reflexive ? addReflexive(pres) : pres,
   pastParticiple: stem + 't',
   auxiliary: aux,
  };
 }

 // 2b. -scrire verbs (inscrire, prescrire, transcrire, souscrire, proscrire)
 if (inf.endsWith('scrire')) {
  const pre = inf.slice(0, -6);
  const pres = [pre + 'scris', pre + 'scris', pre + 'scrit', pre + 'scrivons', pre + 'scrivez', pre + 'scrivent'];
  return {
   infinitive: rawLemma.trim(),
   pattern: reflexive ? '代词式动词 · 遵循 écrire / -scrire 变位规律（复合过去时用 être）' : '遵循 écrire / -scrire 变位规律',
   present: reflexive ? addReflexive(pres) : pres,
   pastParticiple: pre + 'scrit',
   auxiliary: aux,
  };
 }

 // 3. Compound irregular families (entretenir, obtenir, comprendre, produire, permettre, découvrir, prévoir, etc.)
 for (const [suffix, baseKey, label] of COMPOUND_FAMILIES) {
  if (inf.endsWith(suffix) && inf.length > suffix.length) {
   const prefix = inf.slice(0, -suffix.length);
   const [basePres, basePp] = IRREGULAR[baseKey];
   // Handle prefix + base: e.g. 'conduire' suffix='duire' -> baseStem in basePres starts with 'con' so strip baseKey's own prefix!
   const baseDrop = baseKey.slice(0, baseKey.length - suffix.length);
   const mapped = basePres.map((f, idx) => {
    const tail = baseDrop && f.startsWith(baseDrop) ? f.slice(baseDrop.length) : f;
    let form = prefix + tail;
    // Exception: interdire / prédire / contredire / médire use -disez (not -dites), whereas redire keeps redites!
    if (suffix === 'dire' && idx === 4 && inf !== 'redire') form = prefix + 'disez';
    return form;
   });
   const ppTail = baseDrop && basePp.startsWith(baseDrop) ? basePp.slice(baseDrop.length) : basePp;
   let pp = prefix + ppTail;
   // Special fix: prévoir/pourvoir pp is prévu/pourvu (prefix + vu works!); écrire->inscrire (baseDrop='é' -> 'crit' -> inscrit!)
   if (suffix === 'scrire') pp = prefix + 'scrit';
   // Special fix: -cevoir (apercevoir, concevoir, décevoir, percevoir): baseKey='recevoir', baseDrop='re'
   // basePres starts with 're' -> tail='çois'/'cevons' -> prefix + tail = 'aperçois' / 'apercevons', pp='aperçu' ✓
   return {
    infinitive: rawLemma.trim(),
    pattern: reflexive ? `代词式动词 · ${label}（复合过去时用 être）` : label,
    present: reflexive ? addReflexive(mapped) : mapped,
    pastParticiple: pp,
    auxiliary: aux,
   };
  }
 }

 // 4. Regular -re verbs (vendre, attendre, entendre, rendre, descendre, répondre, perdre, défendre, tendre, pendre...)
 if (inf.endsWith('re')) {
  const stem = inf.slice(0, -2);
  const third = /[dt]$/.test(stem) ? stem : stem + 't';
  const pres = [stem + 's', stem + 's', third, stem + 'ons', stem + 'ez', stem + 'ent'];
  return {
   infinitive: rawLemma.trim(),
   pattern: reflexive ? '第三组规则 -re 代词式动词（复合过去时用 être）' : '第三组规则 -re 动词（同 vendre / attendre）',
   present: reflexive ? addReflexive(pres) : pres,
   pastParticiple: stem + 'u',
   auxiliary: aux,
  };
 }

 // 5. Regular 2nd-group -ir verbs (finir, choisir, réussir, remplir, grandir, réfléchir, agir, bâtir...)
 if (inf.endsWith('ir')) {
  const stem = inf.slice(0, -2);
  const pres = [stem + 'is', stem + 'is', stem + 'it', stem + 'issons', stem + 'issez', stem + 'issent'];
  return {
   infinitive: rawLemma.trim(),
   pattern: reflexive ? '第二组规则 -ir 代词式动词（复数加 -iss-）' : '第二组规则 -ir 动词（同 finir，复数加 -iss-）',
   present: reflexive ? addReflexive(pres) : pres,
   pastParticiple: stem + 'i',
   auxiliary: aux,
  };
 }

 // 6. 1st-group -er verbs (including -ger, -cer, -yer, -eler/-eter, e_er, é_er!)
 if (inf.endsWith('er')) {
  const stem = inf.slice(0, -2);
  let sStem = stem; // je/tu/il/ils stem
  let nousForm = stem + 'ons';
  const notes = [];

  if (inf.endsWith('ger')) {
   nousForm = stem + 'eons';
   notes.push('-ger 动词（nous 形保留 e：-geons）');
  } else if (inf.endsWith('cer')) {
   nousForm = stem.slice(0, -1) + 'çons';
   notes.push('-cer 动词（nous 形 c 变 ç：-çons）');
  }

  if (/(?:oyer|uyer)$/.test(inf)) {
   sStem = stem.slice(0, -1) + 'i';
   notes.push('y → i 交替');
  } else if (inf.endsWith('ayer')) {
   sStem = stem.slice(0, -1) + 'i';
   notes.push('y 可变 i 或保留 y');
  } else if (DOUBLE_L_T_VERBS.has(inf)) {
   sStem = stem + stem.slice(-1);
   notes.push('单数及第三人称复数双写 ' + stem.slice(-1));
  } else if (/é(?:[bcdfgpvt][lr]|[bcdfghjklmnpqrstvwxz])$/.test(stem) && !/é$/.test(stem)) {
   // e.g. préférer -> préfère, protéger -> protège, régler -> règle, céder -> cède, espérer -> espère, répéter -> répète (NOT réserver/détester!)
   const idx = stem.lastIndexOf('é');
   sStem = stem.slice(0, idx) + 'è' + stem.slice(idx + 1);
   notes.push('é → è 交替');
  } else if (/(?:^|[^aeiouyàâäéèêëîïôöùûü])e[bcdfghjklmnpqrstvwxz]$/.test(stem)) {
   // e mute + single consonant (lever, mener, acheter, peser, geler, semer, promener, enlever, achever — NOT rester/fermer!)
   const idx = stem.lastIndexOf('e');
   sStem = stem.slice(0, idx) + 'è' + stem.slice(idx + 1);
   notes.push('e → è 交替');
  }

  const pat = notes.length ? `第一组 -er 动词（${notes.join('；')}）` : '第一组规则 -er 动词';
  const pres = [sStem + 'e', sStem + 'es', sStem + 'e', nousForm, stem + 'ez', sStem + 'ent'];
  return {
   infinitive: rawLemma.trim(),
   pattern: reflexive ? `代词式动词 · ${pat}（复合过去时用 être）` : pat,
   present: reflexive ? addReflexive(pres) : pres,
   pastParticiple: stem + 'é',
   auxiliary: aux,
  };
 }

 return null;
}
