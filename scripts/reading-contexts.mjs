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

for (const sentence of [
 'Lundi soir, Léa rentre chez elle et voit un nouvel avis à l’entrée de son immeuble.',
 'Merci de prévenir les voisins qui ne peuvent pas lire cet avis. »',
 'Paul n’a pas vu l’avis : lundi soir, il est rentré très tard.',
 'La gardienne affiche un nouvel avis.',
 'Cette fois, Paul lit l’avis avant de rentrer chez lui.'
]) add(sentence, sentence.includes('l’avis') ? 'l’avis' : 'avis', {
 lemma:'avis',pos:'名词·阳性',meaning:'通知、公告；指楼里张贴的书面通知',
 reason:'afficher un avis 表示张贴通知。文中的第一张通知预告停水，后来新贴的通知告知供水恢复。'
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

// Verified vocabulary from the bicycle repair reading and its independent practice examples.
add('Ses freins ont un problème et elle ne sait pas les réparer.','freins',{wordId:'V1352',lemma:'frein',pos:'名词·阳性',meaning:'刹车、制动器'});
add('Jeudi, elle lit sur son téléphone qu’un atelier gratuit pour apprendre à réparer son vélo va avoir lieu samedi matin.','atelier',{wordId:'V1353',lemma:'atelier',pos:'名词·阳性',meaning:'工作坊（动手学习的活动）'});
add('Les outils sont à votre disposition, mais nous allons travailler ensemble. »','outils',{wordId:'V1354',lemma:'outil',pos:'名词·阳性',meaning:'工具'});
add('Ensuite, elle prend une pompe et apprend à gonfler les pneus.','gonfler',{wordId:'V1355',lemma:'gonfler',pos:'动词',meaning:'给……充气'});
add('Ensuite, elle prend une pompe et apprend à gonfler les pneus.','pneus',{wordId:'V1356',lemma:'pneu',pos:'名词·阳性',meaning:'轮胎'});
add('Amina explique encore une fois, mais laisse Inès essayer.','laisse',{wordId:'V0444',lemma:'laisser',pos:'动词',meaning:'让（某人做某事）'});
add('Le frein arrière ne fonctionne plus.','arrière',{lemma:'arrière',pos:'形容词',meaning:'后部的'});
add('La médiathèque propose un atelier d’écriture pour les adolescents.','d’écriture',{lemma:'écriture',pos:'名词·阴性',meaning:'写作（de 在元音前省音）'});
add('La médiathèque propose un atelier d’écriture pour les adolescents.','adolescents',{lemma:'adolescent',pos:'名词·阳性',meaning:'青少年（复数）'});
add('J’ai besoin d’un outil pour serrer cette vis.','serrer',{lemma:'serrer',pos:'动词',meaning:'拧紧'});
add('Avant la répétition, le technicien règle le volume des micros.','répétition',{lemma:'répétition',pos:'名词·阴性',meaning:'排练'});
add('Avant la répétition, le technicien règle le volume des micros.','volume',{lemma:'volume',pos:'名词·阳性',meaning:'音量'});
add('Avant la répétition, le technicien règle le volume des micros.','micros',{lemma:'micro',pos:'名词·阳性',meaning:'麦克风（复数）'});
add('Il faut gonfler le matelas avant de dormir dessus.','matelas',{lemma:'matelas',pos:'名词·阳性',meaning:'床垫，此处指气垫'});
add('Le garagiste a changé le pneu crevé de la voiture.','garagiste',{lemma:'garagiste',pos:'名词',meaning:'修车师傅'});
add('Le garagiste a changé le pneu crevé de la voiture.','crevé',{lemma:'crevé',pos:'形容词',meaning:'扎破的'});
// Reviewed senses in “Une partie dans le hall”.
add('Mais actuellement, la salle est fermée : on repeint les murs.','repeint',{lemma:'repeindre',pos:'动词',meaning:'重新粉刷；重画',reason:'repeint 是 repeindre 的直陈式现在时第三人称单数。这里说的是墙壁正在重新刷漆。'});
add('Nina remonte chez elle chercher une petite table pliante.','pliante',{lemma:'pliant',pos:'形容词',meaning:'可折叠的',reason:'pliante 与阴性单数名词 table 配合，表示桌子可以折起来。'});
add('La salle rouvre jeudi prochain, mais Monsieur Vidal a déjà une autre idée : « S’il fait beau, on joue dans la cour ! »','rouvre',{lemma:'rouvrir',wordId:'V1210',pos:'动词',meaning:'重新开放',reason:'rouvre 是现在时，配合 jeudi prochain 表示已确定的开门安排。'});
add('Pendant ce temps, Karim accroche un mot à la porte de la salle pour indiquer où ils jouent.','mot',{lemma:'mot',pos:'名词·阳性',meaning:'字条；简短的书面留言',reason:'un mot 在这里指整张写着地点的纸条。'});
add('Tous les jeudis, Nina et Karim se retrouvent dans la petite salle de leur immeuble pour jouer aux cartes.','jouer',{lemma:'jouer',pos:'动词',meaning:'玩',reason:'jouer aux cartes 表示打牌。aux 是 à + les 的缩合。'});

add('Mais actuellement, la salle est fermée : on repeint les murs.','actuellement',{lemma:'actuellement',wordId:'V1245',pos:'副词',meaning:'目前；现在',reason:'说的是活动室目前的状态，相当于英语 currently。'});
add('Mais actuellement, la salle est fermée : on repeint les murs.','murs',{lemma:'mur',pos:'名词·阳性',meaning:'墙（阳性）',reason:'les murs 是阳性名词 mur 的复数，指活动室的墙壁。'});
add('Nina a prévenu tout le monde, sauf Monsieur Vidal, qui n’a pas de téléphone portable.','prévenu',{lemma:'prévenir',pos:'动词',meaning:'通知；告知',reason:'a prévenu 是 prévenir 的复合过去时。后面直接跟被通知的人。'});
for (const fr of ['Il propose de jouer au fond du hall.','Une partie dans le hall']) add(fr,'hall',{lemma:'hall',pos:'名词·阳性',meaning:'门厅；大厅',reason:'指进到公寓楼以后经过的大厅。'});
add('Pendant ce temps, Karim accroche un mot à la porte de la salle pour indiquer où ils jouent.','indiquer',{lemma:'indiquer',pos:'动词',meaning:'指示；显示',reason:'indiquer où… 表示告诉别人在哪里。'});
add('Deux voisins sont venus après avoir lu le mot.','venus',{lemma:'venir',wordId:'V0839',pos:'动词',meaning:'来',reason:'sont venus 是 venir 的复合过去时，过去分词与阳性复数主语 deux voisins 配合。'});
add('Deux voisins sont venus après avoir lu le mot.','mot',{lemma:'mot',pos:'名词·阳性',meaning:'字条；简短的书面留言',reason:'le mot 指卡里姆先前挂在活动室门上的字条。'});

// Reviewed senses in “Le plan de Victor”.
add('La ville vient de mettre en service une navette électrique.','vient',{wordId:'V0839',lemma:'venir',pos:'动词',meaning:'刚刚……（venir de + 不定式：最近过去时）',reason:'venir de + 不定式表示“刚刚做完某事”，这里的 vient 不是“来”的实义。'});
add('La ville vient de mettre en service une navette électrique.','navette',{lemma:'navette',pos:'名词·阴性',meaning:'接驳车、短途往返小巴',reason:'指在固定路段之间往返运行的短途小巴。'});
add('Alice sort un plan en papier, mais Victor sourit : « Garde ton papier !','plan',{wordId:'V1492',lemma:'plan',pos:'名词·阳性',meaning:'平面图',reason:'un plan en papier 指纸质的城市或路线平面图。'});
add('À l’arrêt, Victor ouvre son téléphone pour consulter les horaires et essayer le paiement.','l’arrêt',{wordId:'V1403',lemma:'arrêt',pos:'名词·阳性',meaning:'车站、站点',reason:'à l’arrêt 指公交或接驳小巴的停靠站点。'});
add('Alice lit en riant : « Mémoire pleine !','Mémoire',{wordId:'V1598',lemma:'mémoire',pos:'名词·阴性',meaning:'内存',reason:'手机提示里的 mémoire 指设备存储空间（内存）。'});
add('Victor devient tout rouge : « Bon… je dois changer de téléphone. »','changer',{wordId:'V1592',lemma:'changer',pos:'动词',meaning:'换一部',reason:'changer de + 无冠词名词表示更换某样东西（换一部手机）。'});
add('Alice paie les deux billets et lui passe le plan.','paie',{wordId:'V1427',lemma:'payer',pos:'动词',meaning:'付钱',reason:'paie 是 payer 的直陈式现在时第三人称单数（也可拼作 paye）。'});
add('Alice paie les deux billets et lui passe le plan.','plan',{wordId:'V1492',lemma:'plan',pos:'名词·阳性',meaning:'平面图',reason:'指爱丽丝刚才拿出的纸质平面图。'});
add('Victor veut quand même faire le guide : « Ne t’inquiète pas, je sais lire un plan ! »','plan',{wordId:'V1492',lemma:'plan',pos:'名词·阳性',meaning:'平面图',reason:'lire un plan 指看懂平面图／地图。'});
add('Ils se hâtent de monter.','hâtent',{wordId:'V1393',lemma:'se hâter',pos:'动词·代词式',meaning:'赶紧',reason:'se hâtent 是代词式动词 se hâter 的第三人称复数现在时，后接 de + 不定式。'});
add('Comme il y a du bruit, Alice hausse la voix : « On va bien au musée ? »','hausse',{wordId:'V1377',lemma:'hausser',pos:'动词',meaning:'提高',reason:'hausse 是动词 hausser 的第三人称单数，hausser la voix 表示提高嗓门，不是名词“上涨”。'});
add('Victor tourne le plan, puis lit enfin la légende en bas.','plan',{wordId:'V1492',lemma:'plan',pos:'名词·阳性',meaning:'平面图',reason:'指维克多手里拿着的路线平面图。'});
add('Victor tourne le plan, puis lit enfin la légende en bas.','légende',{wordId:'V1399',lemma:'légende',pos:'名词·阴性',meaning:'图例',reason:'在地图或平面图底部解释线条和符号含义的说明叫 la légende。'});
add('Victor tourne le plan, puis lit enfin la légende en bas.','bas',{wordId:'V1083',lemma:'bas',pos:'名词·阳性',meaning:'下方、底部（en bas 在下面）',reason:'en bas 是固定方位表达，指平面图的下方／底部。'});
add('Elle fait le tour du vieux quartier et revient devant la gare ! »','tour',{wordId:'V1438',lemma:'tour',pos:'名词·阳性',meaning:'一圈',reason:'le tour（阳性）表示一圈，faire le tour de 表示绕……转一圈；注意与阴性 une tour（塔）区分。'});
add('Devant la gare, Alice descend et dit à son cousin : « Au moins, tu as vu les environs sans marcher, toi qui détestes ça ! »','détestes',{wordId:'V1498',lemma:'détester',pos:'动词',meaning:'讨厌',reason:'détestes 是 détester 的第二人称单数现在时，与前面的 toi qui 呼应。'});
add('Victor plie le plan : « Tu as gagné.','plan',{wordId:'V1492',lemma:'plan',pos:'名词·阳性',meaning:'平面图',reason:'把纸质平面图折起来。'});
add('La prochaine fois, je lis la légende avant de monter… et j’efface la moitié des photos de mon chat.','légende',{wordId:'V1399',lemma:'légende',pos:'名词·阴性',meaning:'图例',reason:'指地图／路线平面图上的图例。'});

// Reading 13. Meanings reviewed in their original context.
add("Dans la petite commune de Valmont, les intempéries ont réveillé tout le quartier.","commune",{"lemma": "une commune", "pos": "名词", "meaning": "市镇", "reason": "de Valmont 指出市镇名称。"});
add("Dans la petite commune de Valmont, les intempéries ont réveillé tout le quartier.","intempéries",{"lemma": "les intempéries", "pos": "复数名词", "meaning": "恶劣天气、风雨", "reason": "动词使用复数形式 ont réveillé。"});
add("Suite à de fortes précipitations, la rivière a débordé et a inondé la place.",["Suite", "à"],{"lemma": "suite à", "pos": "固定表达", "meaning": "由于、在……之后", "reason": "引出河水上涨的原因。"});
add("Suite à de fortes précipitations, la rivière a débordé et a inondé la place.","précipitations",{"lemma": "une précipitation", "pos": "名词", "meaning": "降水，此处指大量降雨", "reason": "de fortes précipitations 是常见搭配。"});
add("Suite à de fortes précipitations, la rivière a débordé et a inondé la place.","débordé",{"lemma": "déborder", "pos": "动词", "meaning": "漫出河岸", "reason": "此处用复合过去时，主语是河水。"});
add("Suite à de fortes précipitations, la rivière a débordé et a inondé la place.","inondé",{"lemma": "inonder", "pos": "动词", "meaning": "淹没", "reason": "直接接被淹的地方 la place。"});
add("Plusieurs foyers ont subi une coupure d’eau.","foyers",{"lemma": "un foyer", "pos": "名词", "meaning": "一户人家，复数指若干住户", "reason": "subir une coupure 指经历一次服务中断。"});
add("Plusieurs foyers ont subi une coupure d’eau.","coupure",{"lemma": "une coupure d’eau", "pos": "名词", "meaning": "停水", "reason": "coupure 是服务中断，d’eau 指中断的是供水。"});
add("À huit heures, la mairie a prévenu les habitants : un plombier travaillait déjà pour rétablir l’eau courante.","mairie",{"lemma": "une mairie", "pos": "名词", "meaning": "镇政府", "reason": "此处是发通知的市镇机构。"});
add("À huit heures, la mairie a prévenu les habitants : un plombier travaillait déjà pour rétablir l’eau courante.","prévenu",{"lemma": "prévenir", "pos": "动词", "meaning": "通知", "reason": "prévenir quelqu’un 直接接被通知的人。"});
add("À huit heures, la mairie a prévenu les habitants : un plombier travaillait déjà pour rétablir l’eau courante.","rétablir",{"lemma": "rétablir", "pos": "动词", "meaning": "恢复", "reason": "l’eau courante 指自来水，整段搭配即恢复自来水供应。"});
add("Une équipe de bénévoles est venue aider au nettoyage.","nettoyage",{"lemma": "un nettoyage", "pos": "名词", "meaning": "清理", "reason": "aider au nettoyage 是帮忙清理。"});
add("Le maire lui a prêté une chaise pliante pour qu’elle puisse se placer un peu plus haut.","prêté",{"lemma": "prêter", "pos": "动词", "meaning": "借给", "reason": "lui 指卡米耶，她收到借来的椅子。"});
add("Le maire lui a prêté une chaise pliante pour qu’elle puisse se placer un peu plus haut.","pliante",{"lemma": "pliant", "pos": "形容词", "meaning": "可折叠的", "reason": "此处和阴性单数 chaise 配合。"});
add("Il avait un gant de ménage dans la gueule.","gueule",{"lemma": "la gueule", "pos": "名词", "meaning": "动物的嘴", "reason": "dans la gueule 说明狗嘴里叼着东西。"});
add("Sur l’écran, le maire et son balai étaient flous.","flous",{"lemma": "flou", "pos": "形容词", "meaning": "模糊的", "reason": "同时形容镇长和扫帚，用阳性复数。"});
add("Pourtant, on voyait très bien le chien : lui, il s’était arrêté juste devant l’objectif.","l’objectif",{"lemma": "un objectif", "pos": "名词", "meaning": "相机镜头", "reason": "devant l’objectif 指在镜头正前方。"});
add("De retour chez elle, Camille a demandé l’avis de sa sœur.","l’avis",{"lemma": "un avis", "pos": "名词", "meaning": "意见、看法", "reason": "demander l’avis de quelqu’un 是问某人的看法。"});
add("« Tu veux un tirage de celle-ci ?","tirage",{"lemma": "un tirage", "pos": "名词", "meaning": "冲印或打印出来的照片", "reason": "指把手机里这张照片印成一份实体照片。"});
add("Le lendemain, Camille a affiché le tirage à la mairie.","tirage",{"lemma": "un tirage", "pos": "名词", "meaning": "洗印好的照片", "reason": "她把这张实体照片贴了起来。"});
add("Le lendemain, Camille a affiché le tirage à la mairie.","mairie",{"lemma": "une mairie", "pos": "名词", "meaning": "镇政府办公楼", "reason": "à la mairie 在这里说明贴照片的地点。"});
add("Le maire est venu voir la photo et a aussitôt demandé un deuxième tirage.","tirage",{"lemma": "un tirage", "pos": "名词", "meaning": "冲印照片", "reason": "un deuxième tirage 指同一张照片再印一份。"});
add("Samedi, Lina trouve un avis dans le hall de son immeuble : « Déjeuner dans la cour à midi.","avis",{"wordId":"V0066","lemma":"un avis","pos":"名词·阳性","meaning":"通知","reason":"贴在楼内门厅，告知居民聚餐安排。"});
add("Samedi, Lina trouve un avis dans le hall de son immeuble : « Déjeuner dans la cour à midi.","immeuble",{"wordId":"V0986","lemma":"un immeuble","pos":"名词·阳性","meaning":"公寓楼","reason":"这里说的是有门厅和院子的整栋楼。"});
add("Samedi, Lina trouve un avis dans le hall de son immeuble : « Déjeuner dans la cour à midi.","cour",{"wordId":"V1164","lemma":"une cour","pos":"名词·阴性","meaning":"院子","reason":"楼下举行露天聚餐的地方。"});
add("Nous disposons de deux grandes tables et d’une seule prise électrique. »",["disposons","de"],{"wordId":"V0955","lemma":"disposer de","pos":"固定结构","meaning":"有……可供使用","reason":"主语 nous 是可以使用这两张桌子的人。"});
add("Elle a hâte de déjeuner avec ses voisins : d’habitude, ils se disent seulement bonjour dans l’escalier.",["a","hâte","de"],{"wordId":"V0071","lemma":"avoir hâte de","pos":"固定结构","meaning":"迫不及待想……","reason":"后接不定式 déjeuner，表示期待一起吃饭。"});
add("Sur une des tables, un petit panneau indique : « Ces assiettes sont à votre disposition. »",["à","votre","disposition"],{"wordId":"V0957","lemma":"être à la disposition de","pos":"固定表达","meaning":"可供你们使用","reason":"盘子是可用的物品，votre 对应能用盘子的邻居们。"});
add("Prévenez-moi quand les voisins seront là. »","Prévenez-moi",{"wordId":"gloss:prévenir","lemma":"prévenir","pos":"动词","meaning":"通知","reason":"命令式 prévenez，moi 是被通知的人。"});
add("Chez elle, Lina fait bouillir l’eau, ajoute les légumes, puis baisse le feu.","bouillir",{"wordId":"V0097","lemma":"bouillir","pos":"动词","meaning":"沸腾","reason":"faire bouillir l’eau 是把水烧开。"});
add("La soupe mijote doucement.","mijote",{"wordId":"V0509","lemma":"mijoter","pos":"动词","meaning":"小火慢煮","reason":"baisse le feu 表示先调低火力，汤再慢慢炖。"});
add("Ça commence à agacer Lina.","agacer",{"wordId":"V1238","lemma":"agacer","pos":"动词","meaning":"让某人心烦","reason":"Lina 是觉得心烦的人，直接跟在动词后面。"});
add("Un voisin jette les épluchures à la poubelle et met deux bouteilles vides dans le bac à verre.","poubelle",{"wordId":"V1003","lemma":"une poubelle","pos":"名词·阴性","meaning":"垃圾桶","reason":"jeter à la poubelle 是扔进垃圾桶。"});
add("Un voisin jette les épluchures à la poubelle et met deux bouteilles vides dans le bac à verre.","bac",{"wordId":"V1001","lemma":"un bac","pos":"名词·阳性","meaning":"回收桶","reason":"bac à verre 里装空玻璃瓶。"});
add("Monsieur Moreau apporte un café sans sucre à Lina.",["sans","sucre"],{"wordId":"V0723","lemma":"sans sucre","pos":"固定表达","meaning":"不加糖","reason":"修饰咖啡，可以对照 sans sel 不加盐。"});
