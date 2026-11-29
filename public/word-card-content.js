import {bare, normalizeForm, targetStart, tokens} from './context.js?v=20261129-comp1';

const uniqueExamples = examples => [...new Map(
 examples.filter(example=>example?.fr).map(example=>[example.fr,example])
).values()];

function exampleFor(pattern, examples, preferTranslation) {
 const fixed = pattern.split('+',1)[0].replace(/^être /u,'').replace(/\s+(?:quelqu[’']un|quelque chose)$/u,'');
 const alternatives = fixed.split(/[/／]/u).map(part=>part.trim()).filter(part=>
  !/[+()…\p{Script=Han}]/u.test(part)&&tokens(part).length>1
 );
 return examples.find(example=>preferTranslation(example)&&alternatives.some(part=>targetStart(example.fr,part)>=0))
  ||examples.find(example=>alternatives.some(part=>targetStart(example.fr,part)>=0));
}

// An authored sense or contextual gloss takes precedence over a literal
// construction match. Separate examples remain available under the sense card.
export function makeWordUsage({topic,k,entry,examples,summary,hasTranslation}) {
 const contexts=entry?.contexts||[];
 const patterns=topic?.uses||[];
 const pool=uniqueExamples([...examples,...contexts]);
 let uses=[];
 if(topic?.senses?.length) {
  uses=topic.senses.map(s=>({title:s.meaning,pattern:s.pattern,detail:s.when,example:s}));
 } else {
  uses=(k?.uses||[]).map(u=>({
   title:u.title,pattern:u.pattern,detail:u.explain,example:exampleFor(u.pattern,pool,hasTranslation)||exampleFor(u.pattern,patterns,hasTranslation)
  }));
  if(!uses.length&&contexts.length&&!topic?.uses?.length) {
   uses=contexts.map(e=>({title:e.meaning,example:e}));
  }
  if(!uses.length) uses=[{title:summary,pattern:patterns[0]?.fr,detail:patterns[0]?.zh,example:pool.find(hasTranslation)||pool[0]}];
 }
 const exact=new Set(uses.map(u=>u.example?.fr));
 const other=pool.filter(e=>!exact.has(e.fr));
 return {uses,other,patterns:patterns.filter(p=>!exact.has(p.fr)&&!uses.some(u=>u.pattern===p.fr))};
}

export function splitWordFamily(family, components) {
 const partKeys=new Set(components.map(f=>bare(f.word||f.fr)));
 const groups={family:[],forms:[],related:[],components:[...components]};
 for(const word of family) {
  const key=bare(word.word||word.fr);
  if(partKeys.has(key)){
   if(word.relation==='组成词')groups.components[groups.components.findIndex(f=>bare(f.word||f.fr)===key)]=word;
   continue;
  }
  const relation=word.relation||word.zh?.split('；').at(1)||'';
  if(/^(?:组成词(?:的原形)?|(?:历史)?构词成分|历史组成词|缩合组成成分)$/u.test(relation))groups.components.push(word);
  else if(/^(?:(?:动词)?原形(?:动词|的代词式)?|(?:[^词]+)?词形|省音.*|(?:过去|现在)?分词.*|代词式(?:用法)?|形式关联|名词化(?:用法)?|比较级|最高级|(?:阴性|阳性|复数|完整)(?:对应)?形式)$/u.test(relation))groups.forms.push(word);
  else if(/派生|衍生|^(?:复合词|合成词|含词复合名词|同族|同根|同源|同词族|同词源|(?:历史|拉丁语?|英语|远源|间接|意大利语)同(?:族|源)|(?:共同|同一|同)拉丁词族|(?:历史)?构词(?:基础|基底|基词|来源|关联)|(?:基础|基底)(?:词|动词|名词|形容词))|同源$/u.test(relation))groups.family.push(word);
  else groups.related.push(word);
 }
 return groups;
}

export function redundantText(first, second) {
 const clean = value => normalizeForm((value||'').trim()).replace(/[。！!？?；;：:]+$/u,'');
 return clean(first)===clean(second);
}
