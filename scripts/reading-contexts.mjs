// Reviewed meanings for readings 08–10. Keys and offsets refer to exact sentences.
// These annotations describe language; they do not record learning or quiz results.
import {tokens,normalizeForm} from '../public/context.js';

export const readingContexts={};
function add(sentence,forms,entry){
 const wanted=Array.isArray(forms)?forms:[forms];
 for(const form of wanted){
  const matches=tokens(sentence).filter(t=>normalizeForm(t.text)===normalizeForm(form));
  if(!matches.length)throw Error('Missing reviewed token '+form+' in '+sentence);
  for(const token of matches)(readingContexts[sentence]??={})[token.start]={...entry};
 }
}
function one(sentence,form,occurrence,entry){
 const token=tokens(sentence).filter(t=>normalizeForm(t.text)===normalizeForm(form))[occurrence];
 if(!token)throw Error('Missing reviewed occurrence '+form+' in '+sentence);
 (readingContexts[sentence]??={})[token.start]={...entry};
}

add('Ses freins ont un problème et elle ne sait pas les réparer.','les',{
 lemma:'les',pos:'代词',meaning:'它们，指前面的自行车刹车',
 reason:'les 放在不定式 réparer 前作直接宾语：修理它们；不是名词前的定冠词。'
});
add('Jeudi, elle lit sur son téléphone qu’un atelier gratuit pour apprendre à réparer son vélo va avoir lieu samedi matin.','qu’un',{
 lemma:'que',pos:'连接词',meaning:'引出她在手机上读到的消息：将有一个免费工作坊',
 reason:'qu’ 是连接词 que 的省音，后面的 un 是冠词；它不指回 téléphone，也不是关系代词。'
});
add('Jeudi, elle lit sur son téléphone qu’un atelier gratuit pour apprendre à réparer son vélo va avoir lieu samedi matin.','va',{
 lemma:'aller',pos:'动词',meaning:'将要；与 avoir lieu 构成最近将来时',
 reason:'va avoir lieu 表示将要举行，va 在这里帮助表达将来，并不表示走到某处。'
});
add('Les outils sont à votre disposition, mais nous allons travailler ensemble. »',['sont','à','votre','disposition'],{
 lemma:'être à la disposition de',pos:'固定表达',meaning:'可供你们使用：这些工具可供你们使用',
 reason:'être à votre disposition 是 être à la disposition de vous 的自然表达；votre 表示使用者，并非物品归属或归还期限。'
});
add('Les outils sont à votre disposition, mais nous allons travailler ensemble. »','allons',{
 lemma:'aller',pos:'动词',meaning:'将要；nous allons travailler 表示我们将一起动手',
 reason:'allons 后接不定式 travailler，组成最近将来时，说明接下来的工作安排。'
});
add('Les outils sont à votre disposition, mais nous allons travailler ensemble. »','travailler',{
 lemma:'travailler',pos:'动词',meaning:'动手做、一起修理自行车',
 reason:'在维修工作坊中，travailler ensemble 指共同动手完成维修，不限于受雇上班。'
});
add('Elle comprend qu’elle va faire le travail avec eux.','qu’elle',{
 lemma:'que',pos:'连接词',meaning:'引出她明白的内容：她要和他们一起动手',
 reason:'qu’ 是连接词 que 的省音，elle 是后面从句的主语；这里没有被 que 替代的先行词。'
});
add('Elle comprend qu’elle va faire le travail avec eux.','va',{
 lemma:'aller',pos:'动词',meaning:'将要；va faire 表示她接下来要做',
 reason:'aller 的现在时后接不定式，组成最近将来时。'
});
add('Elle comprend qu’elle va faire le travail avec eux.','travail',{
 lemma:'travail',pos:'名词',meaning:'这里要动手完成的修车工作',
 reason:'le travail 指工作坊里的维修任务，不表示职位或职业。'
});
for(const sentence of ['Amina lui montre d’abord comment régler les freins.','Cette fois, Inès réussit à régler les freins.'])add(sentence,'régler',{
 lemma:'régler',pos:'动词',meaning:'调节、调整；这里指调节自行车刹车',
 reason:'régler les freins 是调整刹车的具体用法，区别于 régler un problème 解决问题。'
});
add('Elle ne réussit pas tout de suite.','réussit',{
 lemma:'réussir',pos:'动词',meaning:'成功；这里说她没有马上调好刹车',
 reason:'réussit 是 réussir 的现在时第三人称单数；本句没有补语，成功做什么从前文调刹车的任务理解。'
});
add('Cette fois, Inès réussit à régler les freins.','réussit',{
 lemma:'réussir',pos:'动词',meaning:'成功做到；她这一次成功调好了刹车',
 reason:'réussir à＋不定式表示成功做到某事；à régler 指明成功完成的动作。'
});
add('Cette fois, Inès réussit à régler les freins.','à',{
 lemma:'réussir à + infinitif',pos:'固定结构',meaning:'成功做到某事；后接 régler les freins',
 reason:'这里的 à 是 réussir à＋不定式结构中的介词，不表示地点或方向。'
});
add('Ensuite, elle prend une pompe et apprend à gonfler les pneus.','pompe',{
 lemma:'pompe',pos:'名词',meaning:'给自行车轮胎充气的打气筒',
 reason:'后面的 gonfler les pneus 说明用途；这里是充气用的泵，而非抽水设备。'
});
add('Le lundi suivant, elle prend son vélo pour aller en cours.','prend',{
 lemma:'prendre',pos:'动词',meaning:'骑上、使用自行车出行',
 reason:'prendre son vélo pour aller… 表示选择骑自行车去某处，不是把自行车拿在手里。'
});
add('Le lundi suivant, elle prend son vélo pour aller en cours.',['en','cours'],{
 lemma:'cours',pos:'名词',meaning:'去上课；aller en cours 作为整体理解',
 reason:'en cours 在 aller 后表示去参加课程，不是 être en cours 的正在进行。'
});

add('La gardienne a affiché ce document : il va y avoir une coupure d’eau.','a',{
 lemma:'avoir',pos:'动词',meaning:'助动词；与 affiché 组成复合过去时',
 reason:'a affiché 表示管理员已经张贴了这份文件，a 不单独译成有。'
});
add('La gardienne a affiché ce document : il va y avoir une coupure d’eau.','va',{
 lemma:'aller',pos:'动词',meaning:'将要；il va y avoir 表示将会有',
 reason:'这是 il y a 的最近将来时表达，宣布接下来会发生停水。'
});
add('La gardienne a affiché ce document : il va y avoir une coupure d’eau.',['y','avoir'],{
 lemma:'il y a',pos:'存在句式',meaning:'将会有；这里说明楼里将要停水',
 reason:'il va y avoir 是 il y a 的最近将来时；y 在这个句式中不单独表示在那里。'
});
add('Après le café, il va travailler à la bibliothèque avec elle.','travailler',{
 lemma:'travailler',pos:'动词',meaning:'学习、用功；这里指去图书馆准备考试',
 reason:'后文 préparer leurs examens 明确活动是备考，travailler 的含义不限于受雇工作。'
});
add('Il n’y a toujours pas d’eau.','toujours',{
 lemma:'toujours',pos:'副词',meaning:'仍然、还是；这里表示还是没有水',
 reason:'toujours pas 表示原先没有的情况继续存在，不是总是有某种习惯。'
});
add('Léa téléphone à Paul pour le prévenir.','le',{
 lemma:'le',pos:'代词',meaning:'他，指 Paul',
 reason:'le 在不定式 prévenir 前作直接宾语；prévenir quelqu’un 表示通知某人。'
});
one('À une heure, la fuite est réparée et l’eau courante est revenue.','est',0,{
 lemma:'être',pos:'动词',meaning:'与 réparée 一起表示漏水处已经修好',
 reason:'est réparée 描写已经完成的修复结果；réparée 是阴性过去分词，与 la fuite 配合。'
});
one('À une heure, la fuite est réparée et l’eau courante est revenue.','est',1,{
 lemma:'être',pos:'动词',meaning:'助动词；与 revenue 构成复合过去时',
 reason:'revenir 用 être 作助动词；revenue 与阴性主语 l’eau courante 配合，表示供水已恢复。'
});

add('La semaine dernière, Léa et Samir ont proposé une petite exposition de photos à l’université.','dernière',{
 lemma:'dernier',pos:'形容词',meaning:'上一个的；la semaine dernière 表示上周',
 reason:'这里以现在为参照，指刚过去的一周，不能译成最后一周。'
});
add('Leur idée est simple : montrer les endroits de l’université où les étudiants aiment passer du temps.','où',{
 lemma:'où',pos:'关系副词',meaning:'在这些地方；引出说明 endroits 的从句',
 reason:'où 指回前面的大学里的地点，说明学生喜欢在那里待着，不是在提问哪里。'
});
add('Une photo de la cour leur plaît à tous les deux : on y voit trois étudiants qui jouent aux cartes après les cours.','leur',{
 lemma:'leur',pos:'代词',meaning:'使他们两人喜欢；leur 指 Léa 和 Samir',
 reason:'plaire à quelqu’un 的间接宾语可用 leur 替代；leur 在动词 plaît 前，不是名词前的他们的。'
});
add('Une photo de la cour leur plaît à tous les deux : on y voit trois étudiants qui jouent aux cartes après les cours.','plaît',{
 lemma:'plaire',pos:'动词',meaning:'使人喜欢；这张照片使他们两人都喜欢',
 reason:'主语是单数 une photo，所以用 plaît；喜欢这张照片的人由间接宾语 leur 表示。'
});
add('Une photo de la cour leur plaît à tous les deux : on y voit trois étudiants qui jouent aux cartes après les cours.','y',{
 lemma:'y',pos:'代词',meaning:'在这张照片上',
 reason:'on y voit 中的 y 指在刚提到的照片画面上，可以看到三个打牌的学生。'
});
add('Une photo de la cour leur plaît à tous les deux : on y voit trois étudiants qui jouent aux cartes après les cours.','cartes',{
 lemma:'carte',pos:'名词',meaning:'纸牌；jouer aux cartes 表示打牌',
 reason:'这里的 carte 是游戏用的纸牌，复数 cartes 与 jouer aux 搭配。'
});
add('La dernière fois, beaucoup d’étudiants ne connaissaient pas les lieux sur les images.','dernière',{
 lemma:'dernier',pos:'形容词',meaning:'上一次的；la dernière fois 表示上一次',
 reason:'上下文比较上次活动和这次活动，dernière 虽在名词前，仍表示上一次。'
});
add('Il y aura aussi le nom de la personne qui a pris chaque photo.',['y','aura'],{
 lemma:'il y a',pos:'存在句式',meaning:'还将列出、还将有；这里指还会列出拍摄者姓名',
 reason:'il y aura 是 il y a 的简单将来时；y 不单独表示在那里。'
});
add('La dernière photo montre la bibliothèque le soir.','dernière',{
 lemma:'dernier',pos:'形容词',meaning:'最后一张的；指六张照片中最后一张',
 reason:'这里是在一组六张照片内按顺序说明最后一张，与上周、上一次的时间参照不同。'
});
add('La dernière photo montre la bibliothèque le soir.','montre',{
 lemma:'montrer',pos:'动词',meaning:'展示、呈现；照片上展示夜晚的图书馆',
 reason:'montre 是 montrer 的现在时第三人称单数；主语为 la dernière photo。'
});
one('Chaque étudiant peut écrire le nom de sa photo préférée sur un papier et le mettre dans la boîte.','le',1,{
 lemma:'le',pos:'代词',meaning:'它，指写好照片名称的那张纸',
 reason:'le 在 mettre 前作直接宾语，指前面的 un papier；第一个 le nom 中的 le 才是冠词。'
});
add('Les deux amis vont préparer la prochaine exposition avec les images qui plaisent le plus.','vont',{
 lemma:'aller',pos:'动词',meaning:'将要；vont préparer 表示将要筹备',
 reason:'vont 后接不定式 préparer，组成最近将来时，说明接下来的展览安排。'
});
add('Les deux amis vont préparer la prochaine exposition avec les images qui plaisent le plus.','plaisent',{
 lemma:'plaire',pos:'动词',meaning:'使人喜欢、受欢迎；这里指最受大家喜欢的照片',
 reason:'qui 指回复数 les images，所以 plaire 用现在时第三人称复数 plaisent；喜欢者由投票的语境理解。'
});
add('Les deux amis vont préparer la prochaine exposition avec les images qui plaisent le plus.',['le','plus'],{
 lemma:'le plus',pos:'副词短语',meaning:'最、最多；这里表示最受喜欢',
 reason:'le plus 修饰动词 plaisent 的程度；le 在这里不引出名词。'
});
for(const question of ['Comment la situation change-t-elle à la fin de l’histoire ?','Comment la situation change-t-elle à la fin de l’histoire ?（故事结尾时，情况发生了什么变化？）'])add(question,'change-t-elle',{
 lemma:'changer',pos:'动词',meaning:'变化；这里问故事结尾时情况发生了什么变化',
 reason:'change 是 changer 的现在时第三人称单数；change-t-elle 为主谓倒装，t 只用于连接发音，elle 指 la situation。'
});

// Reviewed distinctions in completed reading05, 2026-10-25.
add("Il reste encore plusieurs livres, mais ce ne sont plus tous les mêmes.","ce",{"lemma": "ce", "pos": "代词", "meaning": "这些／那些，指前面提到的书", "reason": "ce是中性指示代词，作主语，本身不变；ce ne sont plus tous les mêmes意为已经不全是原来的那些书了。"});
add("Nora affiche une annonce : « Ces livres sont gratuits.","Ces",{"lemma": "ce", "pos": "限定词", "meaning": "这些，修饰复数livres", "reason": "ces是ce的复数限定词形式；与ce sont中的中性代词分开。"});
add("Nora affiche une annonce : « Ces livres sont gratuits.","gratuits",{"lemma": "gratuit", "pos": "形容词", "meaning": "免费的", "reason": "gratuit阳性复数gratuits与livres配合；阴性gratuite，阳性词尾t不读。"});
add("Nora affiche une annonce : « Ces livres sont gratuits.","annonce",{"lemma": "annonce", "pos": "名词", "meaning": "通知、告示", "reason": "une annonce是名词；afficher une annonce张贴告示。"});
add("Ils décident de laisser la boîte sur la table et de regarder chaque samedi si tout est en bon état.","état",{"lemma": "état", "wordId": "V1284", "pos": "名词", "meaning": "状态、状况", "reason": "en bon état状况良好；不是État国家义。"});
add("Elle demande à Nora si elle peut aussi laisser des livres en anglais.","en",{"lemma": "en", "pos": "介词", "meaning": "用英语，指书的语言", "reason": "en anglais是介词短语，不是代指数量的en。"});
add("Elle se rend compte que ce livre n’est pas à elle.","elle",{"lemma": "elle", "pos": "代词", "meaning": "她（介词à后的重读形式）", "reason": "elle的重读形式仍是elle；à elle表示属于她，阴性主语和重读形式同形。"});
add("Nora lui répond : « Oui, s’ils sont propres. »","lui",{"lemma": "lui", "pos": "代词", "meaning": "对她，指问问题的女邻居", "reason": "répondre à quelqu’un；lui是动词前间接宾语，既可指他也可指她，不是重读形式。"});
