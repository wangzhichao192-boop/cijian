import fs from 'node:fs';
import {bare, normalizeForm, tokens} from '../public/context.js';
import {showsWordOrigin} from '../public/word-entry.js';

const read = name => fs.readFileSync(new URL(name,import.meta.url),'utf8');
const sources = JSON.parse(read('expanded-word-sources.json'));
const explanations = JSON.parse(read('word-origin-explanations.json'));
const hand = new Map(read('word-family-notes.tsv').trim().split('\n').map(line=>{
 const [lemma,note,words,url] = line.split('|');
 if(!lemma||!note||!words)throw Error('Missing origin or family note for '+lemma);
 return [normalizeForm(lemma),{note,url,family:words.split('；').map(pair=>{
  const [word,zh] = pair.split('=');
  if(!word||!zh) throw Error('Invalid family note for '+lemma);
  return {word,zh};
 })}];
}));
const names = new Set(`djibouti lucas emma sami lina karim nora paul amina samir lucie nicolas victor shanghai oscar valentine chamfort maya tom`.split(' '));
const knownNoDerivation = {
 b:'大写 B 在这里是选项编号，按 A、B、C、D 顺序标记。', c:'C 在选项中是字母编号。', d:'D 在排序题中是事件编号。', n:'字母 n 也可出现在 n’ 的省音形式里，需要看后面有没有动词。',
 'aimer的条件式':'这个索引项指 aimer 的时态形式。条件式用 aimer- 加未完成过去时词尾，常用来委婉表达愿望。', sncf:'法国国营铁路公司的名称缩写，展开是 Société nationale des chemins de fer français。',
};
const grammatical = /^([dslnmtjc])'(.+)$/u;
const pronouns = {s:'se，代词式动词的代词',d:'de，在元音前省音',l:'le 或 la，在元音前省音',n:'ne，在元音前省音',m:'me，在元音前省音',t:'te，在元音前省音',j:'je，在元音前省音',c:'ce，在元音前省音'};
const categories = [['动词','verb'],['名词','noun'],['形容词','adj'],['副词','adv'],['介词','prep'],['连词','conj'],['数词','num'],['冠词','article'],['代词','pron'],['专名','name']];
const baseKind = r => categories.find(([label])=>r.pos?.includes(label))?.[1];

export function buildCompleteWordNotes(index, reader, guides) {
 const rows = new Map(index.map(row=>[bare(row.lemma),row]));
 const notes = {};
 const unusedExplanations = new Set(Object.keys(explanations));
 const excludedExplanations = new Set();
 const noOrigin = [], missing = [];
 const related = (word, relation, zh='', en='') => {
  const row=rows.get(bare(word));
  return {word:row?.lemma||word,zh:row?.summary||zh,...(!row&&!zh&&en?{en}:{}),relation};
 };
 const expressions = new Map();
 for(const [lemma,g] of Object.entries(guides)) for(const part of g.components||[]) {
  const word=bare(part.word);
  if(!expressions.has(word))expressions.set(word,[]);
  expressions.get(word).push(related(lemma,'含这个词的表达'));
 }
 for(const row of index) {
  const key=bare(row.lemma), topic=reader.topicDetails[key], own=reader.wordLexicon[row.id], curated=reader.lexicon[key];
  const authored=hand.get(normalizeForm(row.lemma))||hand.get(key), guide=guides[key];
  const explanationKey = explanations[row.id] ? row.id : key;
  const explanation = explanations[explanationKey];
  if (!showsWordOrigin(row.lemma,row.pos)) {
   if (explanation) excludedExplanations.add(explanationKey);
   continue;
  }
  if (explanation) {
   if (!unusedExplanations.delete(explanationKey) || !explanation.origin || !explanation.memory ||
       !explanation.references?.length || !explanation.family?.every(item=>item.word&&item.zh&&item.relation&&item.note)) {
    throw Error('Invalid or ambiguous origin explanation for '+row.lemma);
   }
  }
  const direct=sources[key]||[];
  const kind=baseKind(row)||baseKind(own||{})||baseKind(reader.details[key]?.meanings.find(r=>r.pos)||{});
  const match=kind?direct.filter(r=>r.pos===kind||kind==='article'&&r.pos==='det'):direct;
  const relevant=match.length?match:direct.length===1?direct:[];
  const baseForm=key.match(grammatical);
  const named=names.has(key)||kind==='name';
  let composition='';
  const extra=[];
  if(baseForm&&rows.has(baseForm[2])) {
   composition='可以按 '+pronouns[baseForm[1]]+' ＋ '+baseForm[2]+' 来记。';
   extra.push(related(baseForm[2],'原形或组成词'));
  } else if(guide?.components?.length) {
   composition='把 '+guide.components.map(f=>f.word).join('、')+' 和代词式形式一起记。';
  }
  const histories=relevant.filter(r=>r.root||r.source||r.parts||r.bases?.length).filter((r,i,all)=>all.findIndex(x=>JSON.stringify([x.root,x.parts,x.source,x.bases])===JSON.stringify([r.root,r.parts,r.source,r.bases]))===i).slice(0,3);
  const sameOrigin=histories.length<=1;
  const lexFamily=sameOrigin?relevant.flatMap(r=>[
   ...(r.bases||[]).map(word=>related(word,'词形的原形')),
   ...(r.parts||[]).filter(w=>!w.startsWith('-')&&!w.endsWith('-')).map(word=>related(word,'组成词')),
   ...(r.family||[]).map(([word,zh,en])=>related(word,tokens(word).length>1?'相关表达':'构词相关',zh,en))
  ]):[];
  const origin=explanation?.origin||authored?.note||topic?.origin||(topic?.label==='身体部位'?topic.explanation:'')||curated?.etym?.summary||composition||knownNoDerivation[key]||
   (named?'这是文本中的专名。先把拼写和阅读里的人物或地点对应起来。':'');
  const seen=new Set([key]);
  const family=[...(authored?.family||[]),...(topic?.family||[]),...(curated?.family||[]),...extra,...(guide?.family||[]),...lexFamily,...(expressions.get(key)||[])]
   .filter(f=>{
    const term=bare(f.word||f.fr);
    if(seen.has(term))return false;
    seen.add(term);
    return true;
   }).slice(0,6);
  const historical=Boolean(histories.length||guide?.origin);
  if(!origin&&!historical) {
   if(!direct.length&&!sources[key.replace(/-/g,' ')]&&!guide?.parts?.length) missing.push(row.lemma);
   noOrigin.push(row.lemma);
  }
  const sample=(topic?.senses||[])[0]||(own?.examples||[])[0]||reader.details[key]?.contexts?.[0]||(topic?.examples||[])[0]||(curated?.examples||[])[0];
  notes[row.id||key]={...((origin||guide?.parts?.length)?{note:origin}:{}),
   ...(histories.length&&!authored?{histories}:{}),...(family.length?{family}:{}),...(sample?{sample:{fr:sample.fr,zh:sample.zh,meaning:sample.meaning||row.summary}}:{}),
   ...(named?{named:true}:{}),...(direct.length?{dictionary:true}:{}),...(authored?.url?{sourceUrl:authored.url}:{}),
   ...(authored?.note||knownNoDerivation[key]?{authoredOrigin:authored?.note||knownNoDerivation[key]}:{}),
   ...(authored?.family?.length?{authoredFamily:authored.family}:{}),...(explanation?{explanation}:{})};
 }
 if(missing.length)throw Error('词源或构词资料待补 '+missing.join(' | '));
 if(noOrigin.length)throw Error('待补解释 '+noOrigin.join(' | '));
 const unmatchedExplanations = [...unusedExplanations].filter(key=>!excludedExplanations.has(key));
 if(unmatchedExplanations.length)throw Error('Origin explanations without entries: '+unmatchedExplanations.join(' | '));
 const wordNoteEntries = Object.keys(notes).length;
 const explainedOrigins = Object.values(notes).filter(note=>note.explanation).length;
 return {notes,coverage:{wordNoteEntries,originUnresolved:noOrigin.length,
  explainedOrigins,editorialOriginsPending:wordNoteEntries-explainedOrigins}};
}
