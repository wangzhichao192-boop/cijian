// Shared by the publishing checks and the browser. Offsets always refer to exact source text.
export const normalizeForm=s=>s.normalize('NFC').toLocaleLowerCase('fr').replaceAll('’',"'");
export const bare=s=>normalizeForm(s).replace(/^(?:un |une |le |la |les |l')/,'').trim();
export function cleanComponentLemma(lemma=''){
 return bare(lemma).replace(/^\/\s*(?:un|une|le|la|les|l')\s+/u,'').split(/\s*\/\s*/)[0].trim();
}
export function resolvePhraseComponents(engine,sentence,phrase){
 if(!phrase?.text||phrase.text.includes('/')||phrase.lemma?.includes('/'))return [];
 const parts=tokens(phrase.text);
 if(parts.length<2)return [];
 const phraseNorm=bare(phrase.lemma||'').replace(/…|\.\.\./g,' ').replace(/\s+/g,' ').trim();
 const seen=new Set(),out=[];
 for(const t of parts){
  const piece=engine.resolve(sentence,t.text,phrase.start+t.start,{components:true});
  const lemma=cleanComponentLemma(piece.lemma||t.text);
  if(!lemma)continue;
  const norm=lemma.replace(/…|\.\.\./g,' ').replace(/\s+/g,' ').trim();
  if(norm===phraseNorm||seen.has(norm))continue;
  seen.add(norm);
  out.push(lemma===piece.lemma?piece:{...piece,lemma});
  if(out.length>=5)break;
 }
 return out;
}
export function targetStart(text,target){
 const source=normalizeForm(text),needle=normalizeForm(target);if(!needle)return -1;
 for(let at=source.indexOf(needle);at>=0;at=source.indexOf(needle,at+1)){
  if(!/\p{L}/u.test(source[at-1]||'')&&!/\p{L}/u.test(source[at+needle.length]||''))return at;
 }return -1;
}
export function tokens(text){return [...text.matchAll(/[A-Za-zÀ-ÖØ-öø-ÿŒœ]+(?:[-’'][A-Za-zÀ-ÖØ-öø-ÿŒœ]+)*(?:\((?:e|s|es)\))*/gu)].map(m=>({text:m[0],start:m.index,end:m.index+m[0].length}));}
export function sentences(text){
 const out=[];let start=0;
 for(const m of text.matchAll(/[.!?]+(?:\s*[»”"])?(?=\s|$)/gu)){
  const end=m.index+m[0].length,raw=text.slice(start,end),lead=raw.length-raw.trimStart().length;
  if(raw.trim())out.push({text:raw.trim(),start:start+lead,end});start=end;
 }
 if(text.slice(start).trim()){const raw=text.slice(start);out.push({text:raw.trim(),start:start+raw.length-raw.trimStart().length,end:text.length});}
 return out;
}
const forms={
 partir:['pars','part','partons','partez','partent','parti','partie','partis','parties'],
 suivre:['suis','suit','suivons','suivez','suivent','suivi','suivie','suivait'],
 être:['suis','es','est','sommes','êtes','sont','étais','était','étions','étaient','été','serai','serait','seront'],
 avoir:['ai','as','a','avons','avez','ont','avait','avais','avaient','eu','aura'],
 marcher:['marche','marches','marchons','marchez','marchent','marché'],
 disposer:['dispose','disposes','disposons','disposez','disposent','disposé'],
 prendre:['prends','prend','prenons','prenez','prennent','pris','prise'],
 faire:['fais','fait','faites','faisons','font','faisait','faisaient'],
 aller:['vais','vas','va','allons','allez','vont','allé','allée'],
 rendre:['rends','rend','rendons','rendez','rendent','rendu','rendue'],
 tenir:['tiens','tient','tenons','tenez','tiennent','tenu'],
 voir:['vois','voit','voyons','voyez','voient','vu','vue'],
 vouloir:['veux','veut','voulons','voulez','veulent','voulait','voulais','voudrais'],
 pouvoir:['peux','peut','pouvons','pouvez','peuvent','pouvait','pourrait'],
 devoir:['dois','doit','devons','devez','doivent','dû'],
 mettre:['mets','met','mettons','mettez','mettent','mis'],
 lire:['lis','lit','lisons','lisez','lisent','lu'],
 dire:['dis','dit','disons','dites','disent'],
 venir:['viens','vient','venons','venez','viennent','venu','venue'],
 connaître:['connais','connaît','connaissent','connaissait','connaissent','connu'],
 sourire:['souris','sourit','sourions','souriez','sourient'],
 courir:['cours','court','courons','courez','courent','couru'],
 sentir:['sens','sent','sentons','sentez','sentent','senti'],
 's’asseoir':['assois','assoit','asseyons','asseyez','assoient','assis','assise'],
 falloir:['faut','fallait','fallu'],
};
const phraseRules=[
 ['se rendre compte de',/\b(?:me |te |se |nous |vous |s['’])(?:rends?|rendons|rendez|rendent|rend\w*|est rendu|sont rendu)\s+compte(?:\s+(?:de|que)|\s+d['’])?/giu,'意识到；这里要把 se rendre compte 连起来理解'],
 ['tenir compte de',/\b(?:tiens?|tenons|tenez|tiennent|tenu|tenir)\s+compte\s+(?:de|des|du|d['’])/giu,'考虑到、顾及'],
 ['disposer de',/\b(?:dispos(?:e|es|ons|ez|ent|er|ait|aient|é))\s+(?:de\b|des\b|du\b|d['’])/giu,'有……可供使用／可支配'],
 ['prendre part à',/\b(?:prends?|prenons|prenez|prennent|pris|prendre)\s+part\s+(?:à|au|aux)(?=\s|$|[.,!?])/giu,'参加、参与'],
 ['avoir besoin de',/\b(?:ai|as|a|avons|avez|ont|avait|avoir|aur\w+)\s+besoin\s+(?:de\b|d['’])/giu,'需要……'],
 ['faire de la place',/\b(?:fais|fait|font|faire|faisons|faites)\s+de\s+la\s+place/giu,'腾出空间'],
 ['tomber en panne',/\b(?:tombe\w*|tombé)\s+en\s+panne/giu,'发生故障'],
 ['prendre son temps',/\b(?:prends?|prendre|prenons|prenez)\s+(?:son|ton|mon|notre|votre|leur)\s+temps/giu,'慢慢来、不着急'],
 ['avoir lieu',/\b(?:a|ont|avait|avoir|aura)\s+lieu/giu,'举行、发生'],
 ['venir de',/\b(?:viens?|venons|venez|viennent|venait|venir)\s+(?:de\s+|d['’])(?=[a-zà-ÿ]+(?:er|ir|re)\b)/giu,'刚刚做过……（后接不定式时）'],
 ['à la disposition de',/à\s+la\s+disposition\s+(?:de\b|du\b|des\b|d['’])/giu,'可供……使用／支配'],
 ['ne…plus',/\bne\b[^.!?;]*?\bplus\b|\bn['’][^.!?;]*?\bplus\b/giu,'不再……'],
 ['ne…pas',/\bne\b[^.!?;]*?\bpas\b|\bn['’][^.!?;]*?\bpas\b/giu,'不……'],
];
export function makeWordIndex(words){
 const byId=new Map(words.map(w=>[w.id,w])),byLemma=new Map();
 const filters={'动词':/动|verbe|^v\b/i,'名词':/名|^n\b/i,'代词':/代|pron/i,'介词':/介|prép/i,'形容词':/形容|adj/i,'副词':/副|adv/i,'限定词':/形容|限定|冠/i,'冠词':/冠|article/i,'连接词':/连|conj/i};
 for(const w of words){const key=bare(w.word);if(!byLemma.has(key))byLemma.set(key,[]);byLemma.get(key).push(w);}
 function find(lemma,pos){const list=byLemma.get(bare(lemma))||[];return filters[pos]?list.find(w=>filters[pos].test(w.pos)):list[0];}
 return {byId,byLemma,find};
}
export function makeContextEngine(data,glossary={},lexicon={},curated={},index=makeWordIndex(data.words)){
 const {byId,byLemma,find}=index;
 const formMap=new Map();for(const [lemma,list] of Object.entries(forms))for(const f of list){if(!formMap.has(f))formMap.set(f,[]);formMap.get(f).push(lemma);}
 const cardContexts=new Map();for(const c of data.cards){
  const at=targetStart(c.example,c.target);
  for(const text of new Set([c.example,...sentences(c.example).filter(s=>at>=s.start&&at<s.end).map(s=>s.text)])){
   if(!cardContexts.has(text))cardContexts.set(text,[]);cardContexts.get(text).push(c);
  }
 }
 const fixed=data.words.filter(w=>(bare(w.word).includes(' ')||bare(w.word).includes("'"))&&!/[+.…]/.test(w.word)).map(w=>({word:w,text:bare(w.word)})).sort((a,b)=>b.text.length-a.text.length);
 function resolve(sentence,token,start=sentence.indexOf(token),settings={}){
  const original=token,raw=normalizeForm(token),before=normalizeForm(sentence.slice(0,start)),after=normalizeForm(sentence.slice(start+token.length));
  // Elided clitics stay with the visible token; resolve the lexical part explicitly.
  const elision=raw.match(/^(l|d|j|t|m|s|n|c|qu)['’](.+)$/),surface=(elision?elision[2]:raw).replace(/\((?:e|s|es)\)/g,'');
  let lemma,meaning,pos,sense,reason,phrase,preferredWordId;
  if(!settings.components)for(const [name,re,zh] of phraseRules){re.lastIndex=0;for(const m of sentence.matchAll(re)){const tail=/['’]$/.test(m[0])?(sentence.slice(m.index+m[0].length).match(/^[A-Za-zÀ-ÿŒœ]+/)?.[0]||''):'';if(start>=m.index&&start+token.length<=m.index+m[0].length+tail.length){
   // Negation covers a discontinuous span: don't relabel its intervening verb as ne.
   if(name.startsWith('ne')&&!/^(?:ne|n'|pas|plus)/.test(raw))continue;
   phrase={lemma:name,text:m[0]+tail,meaning:zh,start:m.index,end:m.index+m[0].length+tail.length};break;
  }}if(phrase)break;}
  if(!phrase&&!settings.components){const normalized=normalizeForm(sentence);for(const f of fixed){let at=normalized.indexOf(f.text);while(at>=0){const end=at+f.text.length,left=normalized[at-1],right=normalized[end];if(start>=at&&start+token.length<=end&&!/[a-zà-ÿœ]/i.test(left||'')&&!/[a-zà-ÿœ]/i.test(right||'')){phrase={lemma:f.text,text:sentence.slice(at,end),meaning:f.word.meaning,start:at,end};break;}at=normalized.indexOf(f.text,at+1);}if(phrase)break;}}
  if(phrase){lemma=phrase.lemma;meaning=phrase.meaning;reason=phrase.lemma==='disposer de'?'动词原形是 disposer；这里带 de，说明有资源可供使用。':'这里使用整个表达 '+phrase.lemma+'，不是逐词相加的意思。';sense=lemma;}
  if(!lemma&&surface==='entrée'&&elision?.[1]==='l'){lemma='entrée';pos='名词';meaning='入口；入口处';sense='entrance';reason='l’entrée 是名词短语；这里不是 entrer 的动词形式。';}
  if(!lemma&&surface==='commande'&&/\b(?:je|tu|il|elle|on|emma)\s*$/.test(before)){lemma='commander';pos='动词';meaning='点餐；点一份饮品或食物';sense='order';reason='这里的 commande 是主语所做的动作，来自 commander；不是订单名词 commande。';}
  if(!lemma&&surface==='part'){if(/\b(?:une|la|sa|ta|ma|petite|dernière|chaque|leur)\s*$/.test(before)){lemma='part';pos='名词';meaning='一份；一部分';reason='这里说的是分出来的一份，属于阴性名词 une part。';}else {lemma='partir';pos='动词';meaning='离开；出发';reason='part 是 partir 的直陈式现在时第三人称单数。';}sense=lemma;}
  if(!lemma&&surface==='suis'){const followsObject=/^\s+(?:ce|cette|ces|le|la|les|un|une|mon|ma|mes|son|sa|ses)\s+(?:chemin|route|cours|conseil|guide|personne|ami|amie|professeur)/.test(after);lemma=followsObject?'suivre':'être';pos='动词';meaning=followsObject?'沿着；跟随':'是；处于某种状态';reason='suis 在这里是 '+lemma+' 的直陈式现在时第一人称单数。';sense=lemma;}
  if(!lemma&&surface==='marché'){const verb=/(?<!\p{L})(?:ai|as|a|avons|avez|ont|avait|avais|avaient|ayant)(?:\s+(?:déjà|beaucoup|bien|longtemps|encore|souvent|vite|trop|peu)){0,4}\s*$/u.test(before);lemma=verb?'marcher':'marché';pos=verb?'动词':'名词';meaning=verb?'走路':'市场';reason=verb?'前面有 avoir 助动词；marché 是 marcher 的过去分词。':'这里指可以买卖东西的市场：le marché。';sense=lemma;}
  if(!lemma&&/^dispos(?:e|es|ons|ez|ent|er|ait|aient|é)$/.test(surface)){lemma='disposer';pos='动词';meaning='摆放；布置；安排';sense='arrange';reason='这里未使用 disposer de，先按直接安排或摆放的结构理解。';}
  if(!lemma&&surface==='est'){
   const direction=elision?.[1]==='l'||/(?:l'|à l'|vers l'|plein )$/.test(before);
   lemma=direction?'est':'être';pos=direction?'名词':'动词';
   meaning=direction?'东；东方':'是；处于；作助动词';
   sense=direction?'direction':'être';
   reason=direction?'这里是方向名词 l’est。':'这里的 est 来自动词 être。';
  }
  if(!lemma&&surface==='frais'){if(/\b(?:les|des|ces|aux|de)\s*$/.test(before)&&/(?:\s+(?:de|d'|sont|supplémentaires)|[.,!?]|$)/.test(after)){lemma='frais';pos='名词';meaning='费用；开支（复数）';sense='cost';}else{lemma='frais';pos='形容词';meaning=/\b(?:faire|fait|faisait)\s*$/.test(before)?'凉爽的':'新鲜的；清凉的';sense='adjective';}}
  if(!lemma&&surface==='en'){lemma='en';pos=/\b(?:y|ou|pouvez|veux|peut|peux|je|tu|il|elle|on|nous|vous|ils|elles|n')\s*$/.test(before)||/^(?:\s+(?:ai|as|a|ont|laisser|prendre|reste|faut|veux|veut))/.test(after)?'代词':'介词';meaning=pos==='代词'?'代替前面提到的事物或数量中的一部分':'在……中；以……方式／材料';sense=pos;}
  if(!lemma&&['que','qu'].includes(surface)||!lemma&&elision?.[1]==='qu'){
   lemma='que';const content=/\b(?:dit|disent|dire|pense|pensent|sait|sais|savent|savoir|compte|répond|explique|crois|croit|espère|veux|veut|voulais|voudrais)\s*$/.test(before);
   if(/(?:plus|moins|aussi)[^.!?,;:]*$/.test(before)){pos='连接词';meaning='比较结构中的“比／和……一样”';reason='与前面的比较词一起理解，不是关系代词。';}
   else if(/est-ce\s*$/.test(before)){pos='连接词';meaning='est-ce que 疑问结构的一部分';reason='这组表达帮助构成一般疑问句，不逐词翻译。';}
   else if(content){pos='连接词';meaning='引出所说、所想或意识到的事实';reason='que 后面接一个完整事实，作为前面表达的内容。';}
   else{pos='代词';meaning='指回前面的事物，在后面的从句里作宾语';reason='把前面的事物代回从句，就能找到这里 que 的作用。';}
   if(elision?.[1]==='qu')reason+=' qu’ 是 que 的省音，后面的 '+surface+' 是从句里的主语。';sense=pos;
  }
  if(!lemma&&['le','la','les'].includes(surface)){
   lemma=surface;const pronoun=/^\s+(?:ai|as|a|avons|avez|ont|avait|avais|trouve\w*|garde\w*|rendre|rend\w*|prend\w*|vois|voit|met\w*|laisse\w*|fais|fait|regarde\w*|sais|connais\w*)\b/.test(after);
   pos=pronoun?'代词':'冠词';meaning=pronoun?'代替前面提到的人或物，作为动作的直接宾语':'定冠词：指明所说的是哪个人或事物';reason=pronoun?'这里后面接动词，先从前文找它代替什么。':'这里与后面的名词组成名词短语。';sense=pos;
  }
  if(!lemma&&surface==='leur'){lemma='leur';const pronoun=/^\s+(?:a|ont|avait|explique\w*|propose\w*|donne\w*|demande\w*|conseille\w*|répond\w*|dit|dire|offre\w*)\b/.test(after);pos=pronoun?'代词':'限定词';meaning=pronoun?'给他们／她们；对他们／她们':'他们／她们的';reason=pronoun?'leur 放在动词前，替代 à + 人。':'leur 在这里限定后面的名词，表示所属关系。';sense=pos;}
  if(!lemma&&['déjeuner','goûter'].includes(surface)){lemma=surface;const noun=/\b(?:le|un|son|mon|ton|petit|du|au|ce)\s*$/.test(before);pos=noun?'名词':'动词';meaning=surface==='déjeuner'?(noun?'午餐；petit déjeuner 表示早餐':'吃午饭'):(noun?'下午点心':'品尝');reason=noun?'这里在名词短语中。':'这里表达一个动作；不定式通常直接接在 de、pour 等后面。';sense=pos;}
  if(!lemma&&['un','une'].includes(surface)){lemma=surface;pos='冠词';meaning='一个；这里用于引入尚未特指的事物';if(!after.trim()||/^[.,!?»]/.test(after.trim())){pos='代词';meaning='其中一个／一份（具体对象从前文找）';}reason=pos==='冠词'?'和后面的名词连起来理解，不必每次都强调数量“一”。':'这里省略了已经说过的名词，保留数量一。';sense=pos;}
  if(!lemma&&['tout','tous','toute','toutes'].includes(surface)){lemma='tout';const everyone=/^\s+le\s+monde\b/.test(after);pos=everyone?'代词':/^\s+(?:le|la|les|ce|cette|ces)\b/.test(after)?'限定词':'代词';meaning=everyone?'所有人；大家':'全部；所有；具体所指从本句找';reason=everyone?'tout le monde 作为整体，谓语通常使用第三人称单数。':'要把 tout 与它指代或限定的内容联系起来。';sense=pos;}
  if(!lemma&&['si'].includes(surface)||!lemma&&elision?.[1]==='s'&&['ils','il'].includes(surface)){
   lemma='si';pos='连接词';const indirect=/\b(?:demande\w*|regarde\w*|vérifie\w*|savoir|sais)[^.!?]*$/.test(before);meaning=indirect?'是否':'如果；只要';reason=indirect?'这里引出想询问或检查的内容，不是在提出条件。':'这里引出后面的条件。';sense=indirect?'whether':'if';
  }
  if(!lemma&&['français','française','françaises'].includes(surface)){lemma='français';pos=/\b(?:en|le|du|parle\w*|apprend\w*)\s*$/.test(before)?'名词':'形容词';meaning=pos==='名词'?'法语':'法国的；法语的';reason=pos==='名词'?'这里说的是使用或学习的语言。':'这里在描述前面的事物。';sense=pos==='名词'?'language':'adjective';}
  if(!lemma&&/^voisin(?:e|s|es)?$/.test(surface)){lemma='voisin';pos=/\b(?:un|une|le|la|les|son|sa|ses|mon|ma|mes|autre|des|deux|leur|leurs)\s*$/.test(before)?'名词':'形容词';meaning=pos==='名词'?'邻居':'相邻的；邻近的';reason=pos==='名词'?'这里指一个人：邻居。':'这里修饰前面的名词，表示位置相邻。';sense=pos;}
  if(!lemma&&surface==='ensemble'){lemma='ensemble';pos=/\b(?:un|l'|cet|le)\s*$/.test(before)?'名词':'副词';meaning=pos==='名词'?'整体；一组事物':'一起；共同';sense=pos;}
  if(!lemma&&surface==='imprévu'){lemma='imprévu';pos=elision?.[1]==='l'||/\b(?:un|le|à l')\s*$/.test(before)?'名词':'形容词';meaning=pos==='名词'?'意料之外的事；意外情况':'未预料到的';sense=pos;}
  if(!lemma&&['cours','lit','porte','bois','aide','place','ferme','reste','souris','été'].includes(surface)){
   const nominal=elision?.[1]==='l'&&!/\b(?:je|tu|il|elle|on|nous|vous|ils|elles)\s*$/.test(before)||/\b(?:un|une|le|la|les|des|du|au|son|sa|ses|mon|ma|mes|ton|ta|tes|leur|leurs|ce|cette|ces|cet|en)\s*$/.test(before)||surface==='cours'&&/\b(?:ai|as|a|avons|avez|ont)\s*$/.test(before);
   const pairs={cours:['courir','跑；奔跑','课程；课'],lit:['lire','阅读','床'],porte:['porter','携带；穿着','门'],bois:['boire','喝','木材；树林'],aide:['aider','帮助','帮助；助手'],place:['placer','摆放；安置','位置；空间'],ferme:['fermer','关上','农场'],reste:['rester','留下；剩下','剩余部分'],souris:['sourire','微笑','老鼠'],été:['être','构成复合时态的过去分词 été','夏天']};
   const pair=pairs[surface];if(nominal){lemma=surface;pos='名词';meaning=pair[2];reason='这里处在名词短语中，不能按同形的动词形式解释。';}else{lemma=pair[0];pos='动词';meaning=pair[1];reason='这里是 '+lemma+' 的动词形式。';}sense=pos;
  }
  if(!lemma&&surface==='poste'){
   const postal=/\bla\s*$/.test(before);
   lemma='poste';pos='名词';sense=postal?'postal':'job';
   meaning=postal?'邮政；邮局':'职位；岗位';
   preferredWordId=data.words.find(w=>normalizeForm(w.word)===(postal?'la poste':'un poste'))?.id;
   reason=postal?'这里是阴性 la poste，指邮政或邮局。':'这里是阳性 poste，指职位或岗位。';
  }
  if(!lemma){const g=glossary[surface]||glossary[raw];const explicit=g?.meaning?.includes('｜')?g.meaning.split('｜')[0]:null;
   lemma=g?.lemma||(formMap.get(surface)||[])[0]||explicit||surface;const word=g?.wordId?byId.get(g.wordId):find(lemma);
   if(explicit&&explicit.includes('：'))lemma=surface;
   const multiWord=word&&!word.word.includes('/')&&/[\s…]|\.\.\./.test(bare(word.word));
   if(word&&!formMap.has(surface)&&!explicit&&!(settings.components&&multiWord))lemma=bare(word.word);
   if(settings.components&&!lemma.includes('/')&&/[\s…]|\.\.\./.test(bare(lemma))){
    const stripped=bare(lemma).replace(/^(?:se |s')/,'');
    lemma=/[\s…]|\.\.\./.test(stripped)?surface:stripped;
   }
   if(word&&word.word.includes('/'))preferredWordId=word.id;
   meaning=g?.meaning?.split('｜').slice(1).join('｜')||g?.meaning||word?.meaning;
   pos=word?.pos||g?.pos;
  }
  // Authored quiz definitions identify the target sense, never a user's score.
  let cardWordId=null;
  if(!settings.components)for(const c of cardContexts.get(sentence)||[]){const at=targetStart(sentence,c.target);if(at>=0&&start<at+c.target.length&&start+token.length>at){const w=byId.get(c.wordId);cardWordId=w.id;lemma=bare(w.word);pos=w.pos;meaning=c.answer;sense='card:'+c.id;reason='这里采用这条例句明确对应的用法。';break;}}
  if(!phrase&&!cardWordId){
   let exact;
   if(lemma==='mettre')exact=/^\s+(?:une?|la|le|mon|ma|son|sa)\s+(?:veste|manteau|pull|robe|chemise|chaussures?)(?!\p{L})/u.test(after)?'穿上；戴上':/(?<!\p{L})(?:se|me|te)\s*$/u.test(before)&&/^\s+à(?!\p{L})/u.test(after)?'开始做……':'放；放入／放在';
   if(lemma==='prendre')exact=/(?<!\p{L})(?:train|bus|métro|avion)(?!\p{L})/u.test(after)?'乘坐；搭乘':/petit déjeuner/u.test(after)?'吃早饭':/(?<!\p{L})(?:café|thé|repas|chocolat)(?!\p{L})/u.test(after)?'喝／吃；点用':/photo/u.test(after)?'拍照':'拿；取';
   if(lemma==='faire')exact=/^\s+(?:frais|doux|beau|chaud|froid|mauvais)(?!\p{L})/u.test(after)?'天气……（天气表达的一部分）':/^\s+(?:du|de la)\s+sport(?!\p{L})/u.test(after)?'运动；做体育活动':/promenade/u.test(after)?'散步':undefined;
   if(lemma==='trouver')exact=/^\s+(?:ce moment|l['’]idée|cette idée|cela|ça)(?!\p{L})/u.test(after)||/^\s+(?:délicieux|agréable|amusant|intéressant|bon|bonne)(?!\p{L})/u.test(after)?'觉得；认为……怎么样':'找到；发现';
   if(lemma==='rester')exact=/(?<!\p{L})il\s*$/u.test(before)?'剩下；还有':/^\s+(?:libre|noir|calme|ouvert|fermé)(?!\p{L})/u.test(after)?'继续保持某种状态':'留下；停留';
   if(lemma==='passer')exact=/(?<!\p{L})(?:temps|journée|soirée|heure|minutes?|matinée|semaine|week-end)(?!\p{L})/u.test(after)?'度过；花费时间':'经过；途经';
   if(lemma==='porter')exact=/(?<!\p{L})(?:veste|manteau|pull|robe|chemise|lunettes|pantalon|chapeau)(?!\p{L})/u.test(after)?'穿着；戴着':'携带；搬运';
   if(lemma==='rendre')exact=/(?<!\p{L})(?:heureux|heureuse|malade|possible|difficile|facile|triste)(?!\p{L})/u.test(after)?'使……变得……':'归还；还给';
   if(lemma==='carte')exact=/(?<!\p{L})(?:chemin|gare|route|touristes?)(?!\p{L})/u.test(normalizeForm(sentence))?'地图':/(?<!\p{L})(?:restaurant|serveur|gâteau|menu|plat)(?!\p{L})/u.test(normalizeForm(sentence))?'菜单':/réduction/u.test(after)?'优惠卡':/bancaire/u.test(after)?'银行卡':undefined;
   if(lemma==='place'&&pos!=='动词')exact=/(?<!\p{L})(?:séance|étudiants?|salle|trente|quarante)(?!\p{L})/u.test(normalizeForm(sentence))?'座位':/(?<!\p{L})(?:faire|laisser|peu|beaucoup)(?!\p{L})/u.test(before)?'空间；余地':'位置；放东西的地方';
   if(['disponible','libre'].includes(lemma))exact=/(?<!\p{L})(?:places?|salle|ressources|livres|argent)(?!\p{L})/u.test(normalizeForm(sentence))?(lemma==='libre'?'空着的；未被占用的':'可供使用的；可用的'):'有空的；时间上方便的';
   if(lemma==='propre')exact=/(?<!\p{L})(?:mon|ma|mes|son|sa|ses|ton|ta|tes|notre|votre|leur)\s*$/u.test(before)?'自己的；本人特有的':'干净的';
   if(lemma==='avoir')exact=/^\s+(?:faim|soif|froid|chaud|peur|sommeil|raison|tort|envie)(?!\p{L})/u.test(after)?'表示身体或心理感受（与后面的词一起理解）':/^\s+cours(?!\p{L})/u.test(after)?'有课':/^\s+(?:(?:déjà|beaucoup|bien|encore|pas|jamais|toujours|enfin|vite|trop|peu|aussi|vraiment|presque)\s+)*(?!pitié(?!\p{L}))(?:[a-zà-ÿœ]+(?:é|ée|és|ées)|eu|été|pris|prise|mis|mise|fait|faite|dit|dite|vu|vue|lu|lue|pu|dû|su|voulu|suivi|senti|tenu|ouvert|ouverte|offert|découvert|appris|compris|écrit|connu|perdu|rendu|vendu|attendu|entendu|répondu|subi|fini|choisi|réussi|servi|dormi|ri|bu|cru|reçu|vécu|couru)(?!\p{L})/u.test(after)?'助动词，帮助构成复合时态；这里不单独译成“有”':'有；拥有';
   if(lemma==='être')exact=/^\s+(?:(?:déjà|encore|pas|jamais|toujours|enfin|vite|trop|aussi|vraiment|bien)\s+)*(?:allé|venu|revenu|devenu|entré|rentré|sorti|resté|arrivé|parti|tombé|né|mort|monté|descendu|retourné)e?s?(?!\p{L})/u.test(after)||elision?.[1]==='s'?'助动词，帮助构成复合时态':'是；处于某种状态或位置';
   if(exact){meaning=exact;sense='usage:'+lemma;}
  }
  let word=cardWordId?byId.get(cardWordId):preferredWordId?byId.get(preferredWordId):find(lemma,pos);if(sense==='language')word=(byLemma.get('français')||[]).find(w=>/名/.test(w.pos)&&/法语/.test(w.meaning));
  const knowledge=lexicon[bare(lemma)]||lexicon[lemma];
  meaning=meaning||knowledge?.summary;
  const options=(byLemma.get(bare(lemma))||[]).map(w=>({id:w.id,word:w.word,pos:w.pos,meaning:w.meaning}));
  const ambiguous=!reason&&!sense&&options.length>1;
  const displayLemma=cleanComponentLemma(lemma)||lemma;
  const morph=surface!==bare(lemma)&&surface!==displayLemma&&!phrase?'句中形式 '+original+' → '+displayLemma:'';
  const override=curated[sentence]?.[start];if(override&&(!settings.components||!/[\s…]|\.\.\./.test(bare(override.lemma||'')))){lemma=override.lemma;meaning=override.meaning;pos=override.pos;reason=override.reason;phrase=null;word=override.wordId?byId.get(override.wordId):find(lemma,pos);sense='curated:'+lemma;}
  return {token:original,lemma,meaning:meaning||'这个形式还没有可靠释义。',pos:pos||knowledge?.pos||word?.pos||'',wordId:word?.id||null,sense:sense||null,precise:!!sense,reason:reason||morph,phrase,elision:elision?elision[1]+"’ 是省音形式":null,ambiguous,options,known:!!meaning};
 }
 return {resolve,find,byId,byLemma,aliases(lemma){return [...formMap].filter(([,list])=>list.some(x=>bare(x)===bare(lemma))).map(([form])=>form).join(' ');}};
}
