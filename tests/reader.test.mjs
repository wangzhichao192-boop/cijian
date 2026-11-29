import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {makeContextEngine,resolvePhraseComponents,tokens,sentences} from '../public/context.js';
const data=JSON.parse(fs.readFileSync(new URL('../public/data.json',import.meta.url)));
const reader=JSON.parse(fs.readFileSync(new URL('../public/reader-data.json',import.meta.url)));
const engine=makeContextEngine(data,reader.glossary,reader.lexicon);
function at(fr,token,last=false){const occurrences=tokens(fr).filter(t=>t.text===token);const start=occurrences.at(last?-1:0)?.start??(last?fr.lastIndexOf(token):fr.indexOf(token));return engine.resolve(fr,token,start);}
test('homographs resolve by the actual occurrence, not a global spelling entry',()=>{
 const postal=at('Je vais à la poste.','poste'),job=at('Elle cherche un poste.','poste');
 assert.match(postal.meaning,/邮/);assert.match(job.meaning,/职位/);
 assert.equal(data.words.find(w=>w.id===postal.wordId)?.word,'la poste');
 assert.equal(data.words.find(w=>w.id===job.wordId)?.word,'un poste');
 const fr='Il prend une part de gâteau, puis part.';
 assert.equal(at(fr,'part').lemma,'part');assert.equal(at(fr,'part',true).lemma,'partir');
 assert.equal(at('Emma part demain.','part').lemma,'partir');
 assert.equal(at('Je suis fatigué.','suis').lemma,'être');assert.equal(at('Je suis ce chemin.','suis').lemma,'suivre');
 assert.equal(at('À midi, il avait déjà beaucoup marché.','marché').lemma,'marcher');
 assert.equal(at('Il a regardé le marché.','marché').lemma,'marché');
 assert.equal(at('Le marché est ouvert.','marché').lemma,'marché');
 assert.equal(at('Lina a cours vendredi.','cours').lemma,'cours');
 assert.equal(at('Je cours après le bus.','cours').lemma,'courir');
 assert.equal(at('Mon lit avait un autre programme.','lit').lemma,'lit');
 assert.equal(at('Elle lit son livre.','lit').lemma,'lire');
 assert.equal(at('La porte est ouverte.','porte').lemma,'porte');
 assert.equal(at('Elle porte une veste.','porte').lemma,'porter');
 assert.equal(at('Elle le garde.','le').pos,'代词');
 assert.equal(at('Le livre est ici.','Le').pos,'冠词');
 assert.equal(at('Elle leur répond.','leur').pos,'代词');
 assert.equal(at('Leur maison est ici.','Leur').pos,'限定词');
});
test('prepositions, elisions and fixed expressions preserve their identity',()=>{
 assert.equal(at('Ils disposent d’une salle de trente places.','disposent').lemma,'disposer de');
 assert.equal(at('Ils disposent d’une salle de trente places.','d’une').lemma,'disposer de');
 assert.equal(at('Lina dispose les chaises.','dispose').lemma,'disposer');
 assert.notEqual(at('La disposition est pratique.','disposition').lemma,'disposer');
 assert.equal(at('Elle prend part au débat.','part').lemma,'prendre part à');
 assert.equal(at('Elle se rend compte que le livre est là.','rend').lemma,'se rendre compte de');
 assert.notEqual(at('Il vient de Paris.','vient').lemma,'venir de');
 assert.equal(at('Je viens de manger.','viens').lemma,'venir de');
 assert.equal(at('Ils vont vers l’est.','l’est').meaning,'东；东方');
});
test('all articles have exact, reviewed sentence translations, with no silent realignment',()=>{
 for(const a of data.articles){assert.equal(reader.articles[a.id].length,a.paragraphs.length);
  a.paragraphs.forEach((p,i)=>{const help=reader.articles[a.id][i];assert.equal(help.text,p);assert.deepEqual(help.sentences.map(s=>s.fr),sentences(p).map(s=>s.text));for(const s of help.sentences)assert.ok(s.zh.length>0);});
 }
});
test('published annotations point to exact text and never contain fabricated personal evidence',()=>{
 const ids=new Set(data.words.map(w=>w.id));
 for(const [fr,rs]of Object.entries(reader.contexts)){assert.equal(rs.length,tokens(fr).length);for(const r of rs){assert.equal(fr.slice(r.start,r.end),r.token);if(r.wordId)assert.ok(ids.has(r.wordId));assert.ok(r.known,fr+' / '+r.token);assert.equal(r.correct,undefined);assert.equal(r.learned,undefined);}}
});
test('curated entries contain specific usages and memory explanations, outside learning history',()=>{
 assert.equal(Object.keys(reader.lexicon).length,reader.coverage.detailedEntries);
 const memories=new Set();for(const k of Object.values(reader.lexicon)){assert.ok(k.summary);assert.ok(k.uses.length);assert.ok(k.memory.length>15);memories.add(k.memory);for(const u of k.uses){assert.ok(u.pattern&&u.explain);}if(k.etym)assert.match(k.etym.url,/^https:\/\//);}
 assert.ok(memories.size>70);assert.ok(reader.lexicon.disposer.etym);assert.ok(reader.lexicon.part.uses.length>1);
});

test('reading 02 keeps noun, verb and relative-pronoun evidence distinct',()=>{
 assert.equal(at('À la gare, Sami l’attend devant l’entrée.','l’entrée').wordId,'V1120');
 assert.equal(at('Emma commande un chocolat chaud.','commande').wordId,'V0159');
 assert.equal(at('Une heure plus tard, ils arrivent dans une petite ville qu’ils ne connaissent pas encore.','qu’ils').wordId,'V0666');
});
test('reading completion follows the learning event and merged questions do not duplicate it',()=>{
 const article=data.articles.find(a=>a.id==='r02'),event=data.learningEvents.find(e=>e.id==='R002');
 assert.equal(article.status,'已完成阅读');assert.equal(event.pending,false);
 assert.ok(event.wordIds.includes('V0738'));assert.ok(event.wordIds.includes('V1126'));
 assert.ok(!data.learningEvents.some(e=>e.id==='D005'));
 const cinema=data.articles.find(a=>a.id==='r04'),cinemaEvent=data.learningEvents.find(e=>e.id==='R004');
 assert.equal(cinema.status,cinemaEvent.pending?'待学习':'已完成阅读');
});


test('new readings distinguish contextual senses without inventing learning',()=>{
 const checked=makeContextEngine(data,reader.glossary,reader.lexicon,reader.curated);
 const lookup=(fr,token)=>{const t=tokens(fr).find(t=>t.text===token);return checked.resolve(fr,token,t.start);};
 const fr='Une photo de la cour leur plaît à tous les deux : on y voit trois étudiants qui jouent aux cartes après les cours.';
 assert.equal(lookup(fr,'leur').pos,'代词');assert.equal(lookup(fr,'leur').wordId,'V0461');assert.match(lookup(fr,'cartes').meaning,/纸牌/);
 assert.match(lookup('Amina lui montre d’abord comment régler les freins.','régler').meaning,/调节/);
 assert.equal(lookup('Ses freins ont un problème et elle ne sait pas les réparer.','les').pos,'代词');
 assert.match(lookup('Ensuite, elle prend une pompe et apprend à gonfler les pneus.','pompe').meaning,/打气筒/);
 for(const id of ['r08','r09','r10']){
  const a=data.articles.find(a=>a.id===id);
  const event=data.learningEvents.find(e=>e.id===a.eventId);
  assert.ok(event);
  assert.equal(a.status,event.pending?'待学习':'已完成阅读');
  assert.equal(a.kind,'我的阅读');
  assert.equal(a.questions.length,6);
 }
});

test('phrase components resolve individual words instead of repeating quiz targets or phrases',()=>{
 const checked=makeContextEngine(data,reader.glossary,reader.lexicon,reader.curated);
 const compsFor=(fr,token)=>{
  const t=tokens(fr).find(x=>x.text===token);
  const r=checked.resolve(fr,t.text,t.start);
  assert.ok(r.phrase,`Expected phrase for ${token} in ${fr}`);
  return resolvePhraseComponents(checked,fr,r.phrase);
 };
 const moyen=compsFor('Quel moyen de transport utilises-tu pour venir à l’université ?','moyen');
 assert.deepEqual(moyen.map(c=>c.lemma),['moyen','de','transport']);
 assert.deepEqual(moyen.map(c=>c.wordId),['V1360','V0203','V0875']);
 assert.deepEqual(compsFor('Le trafic est interrompu suite à une panne.','suite').map(c=>c.lemma),['suite','à']);
 assert.deepEqual(compsFor('Dans ce récit, le personnage cherche à se guérir d\'une maladie inconnue.','guérir').map(c=>c.lemma),['se','guérir']);
 assert.deepEqual(compsFor('Le repas n\'est pas encore prêt.','n\'est').map(c=>c.lemma),['être','pas']);
 assert.deepEqual(compsFor('La situation s’améliore peu à peu.','peu').map(c=>c.lemma),['peu','à']);
 assert.deepEqual(compsFor('Il reste près de la casserole et mélange de temps en temps.','temps').map(c=>c.lemma),['de','temps','en']);
 const apresMidi=compsFor('Je reviens cet après-midi.','après-midi');
 assert.deepEqual(apresMidi.map(c=>c.lemma),['cet','après-midi']);
 assert.equal(apresMidi[1].wordId,'V0044');
 for(const dir of ['../public/sentence-help','../public/article-help']){
  const folder=new URL(dir+'/',import.meta.url);
  for(const file of fs.readdirSync(folder).filter(f=>f.endsWith('.json'))){
   const obj=JSON.parse(fs.readFileSync(new URL(file,folder),'utf8'));
   const entries=dir.includes('sentence-help')
    ?Object.entries(obj).map(([fr,v])=>[fr,v.components,v.records])
    :Object.entries(obj.components||{}).map(([fr,c])=>[fr,c,obj.contexts?.[fr]]);
   for(const [fr,comps,records] of entries){
    if(!comps)continue;
    for(const [span,pieces] of Object.entries(comps)){
     const rec=(records||[]).find(r=>r.phrase&&`${r.phrase.start}:${r.phrase.end}`===span);
     const phraseNorm=(rec?.phrase?.lemma||'').toLowerCase().replace(/…|\.\.\./g,' ').replace(/\s+/g,' ').trim();
     const lemmas=pieces.map(p=>p.lemma);
     assert.equal(new Set(lemmas.map(l=>l.toLowerCase())).size,lemmas.length,`duplicate components in ${fr} (${span}): ${lemmas.join(', ')}`);
     for(const l of lemmas){
      assert.notEqual(l.toLowerCase(),phraseNorm,`self-referential component in ${fr} (${span}): ${l}`);
      assert.ok(!/[\s…/]|\.\.\./.test(l),`non-component lemma in ${fr} (${span}): ${l}`);
     }
    }
   }
  }
 }
});
