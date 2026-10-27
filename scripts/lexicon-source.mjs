// Curated language knowledge, independent of personal learning evidence.
// Each tuple is a usage heading, a real construction, and an explanation.
const entries={};
function word(lemma,pos,ipa,summary,uses,forms,memory,family=[]){entries[lemma]={lemma,pos,ipa,summary,uses:uses.map(([title,pattern,explain])=>({title,pattern,explain})),forms:forms?forms.split('；'):[],memory,family:family.map(([word,zh,relation='关联词'])=>({word,zh,relation})),reviewed:'2026-10-20'};}
word('disposer','动词','dis.po.ze','摆放、安排；带 de 时表示有资源可用。',[
 ['摆放与布置','disposer + 物品 + 位置','强调按照某种位置或次序安排东西，宾语直接跟在动词后。'],
 ['有资源可供使用','disposer de + 时间／空间／工具／资金','重点是这些资源可以由你使用或支配；不是简单看见它们存在。'],
 ['愿意做某事','être disposé(e) à + 不定式','常用于表示愿意、乐意做某事；注意这里是 être + disposé。'],
 ['准备做某事','se disposer à + 不定式','表示准备、正要做某事；比日常的 se préparer à 更书面。']
],'je dispose；nous disposons；ils disposent；过去分词 disposé；规则 -er 动词','先想象“把东西安排好”。物品可以安排位置；时间和工具则是你手中可调配的资源。这个联系帮助记忆，但实际意思仍要看有没有 de。',[
 ['poser','放置','联想对照'],['disposition','布置；安排','同族关联'],['disponible','可用的；有空的','语义关联']]);
entries.disposer.etym={summary:'法语 disposer 来自拉丁语 disponere（分配、安排），词形受到法语 poser 的影响。dis + poser 可以用作联想；这里的 dis- 不能直接当成“不”。',url:'https://www.dictionnaire-academie.fr/article/A9D2723',label:'法兰西学院词典 · disposer'};
entries['disposer de']={...entries.disposer,lemma:'disposer de',summary:'有……可供使用或支配。',uses:entries.disposer.uses,base:'disposer',pos:'固定结构',ipa:'dis.po.ze də'};
word('partir','不及物动词','paʁ.tiʁ','离开一个地方，或开始出发。',[
 ['离开','partir de + 出发地','de 指离开的起点；离开某人则常用 quitter quelqu’un。'],
 ['前往','partir pour + 目的地','pour 指计划前往的地方；不能把所有“去”都机械替换成 partir。'],
 ['出发时间','partir à + 时间','说明何时离开；也可直接说 partir demain。'],
 ['从某处或某时开始','à partir de + 地点／时间','整体是“从……起”，不是一次正在发生的出发动作。']
],'je pars；tu pars；il / elle part；nous partons；vous partez；ils partent；复合过去时 être + parti(e)(s)','看到 part，先找它是不是句子的动作。如果有人“出发”，回到 partir；如果是蛋糕或一份东西，找名词 une part。',[
 ['départ','出发','同族关联'],['repartir','再次出发','派生词'],['part','一份；部分','历史与形式关联']]);
entries.partir.etym={summary:'历史上的 partir 有“分开、分成份”的意思，来源于拉丁语 partire。现代“离开”可以与“从原处分开”联系起来；今天表示分东西通常用 partager。',url:'https://www.cnrtl.fr/definition/partais',label:'CNRTL · partir 的历史义'};
word('part','阴性名词','paʁ','从整体中分出的一份、部分或份额。',[
 ['食物的一份','une part de + 食物','例如蛋糕切出来的一份。它说的是分量，不是离开的动作。'],
 ['应得或承担的份额','sa part de + 名词','可以是工作、责任或收益中属于某人的部分。'],
 ['参与','prendre part à + 活动','整个表达表示参加；part 在这里仍是名词。'],
 ['代表某人传达','de la part de + 人','常用于说明问候、信息或礼物是谁托人送来的。']
],'une part；des parts；不要与 il part（partir 的变位）混为一条','把一个蛋糕分成几份，每一份就是 une part。再把这个画面推广到责任或收益的一份。',[
 ['partie','一部分；一场比赛','关联词'],['partager','分享；分开','同族关联'],['participer','参加','关联词']]);
word('prendre','动词','pʁɑ̃dʁ','拿取，也常表示选用交通、食物或服务。',[
 ['拿、取','prendre + 物品','让某物进入手中或自己的使用范围。'],['乘坐','prendre le train / le bus','表示选择并使用某种交通工具。'],['吃、喝、用餐','prendre un café / le petit déjeuner','在点餐、饮食场景中很常用。'],['花时间、作决定','prendre son temps / prendre une décision','这些是常见搭配，不能只按“拿”逐字翻译。']
],'je prends；il prend；nous prenons；ils prennent；过去分词 pris','不要死记一个中文“拿”。把它分成拿东西、选择使用、固定搭配三个常见场景；每次连着宾语记。',[
 ['apprendre','学习','同族关联'],['comprendre','理解','同族关联'],['reprendre','重新拿起；继续','派生词']]);
word('faire','动词','fɛʁ','做、制造；也组成活动、天气和使役表达。',[
 ['做某事','faire + 活动／事情','描述正在做的事，不一定制造出实物。'],['活动与运动','faire du sport / faire une promenade','注意不同活动的固定冠词与搭配。'],['天气','il fait + 天气描述','这里 il 不指某个人。'],['让某事发生','faire + 不定式','表示让某人做、使某事发生；意思取决于后面的动作。']
],'je fais；tu fais；il fait；nous faisons；vous faites；ils font；过去分词 fait','把“做一件事”的场景与“天气如何”的场景分开，遇到 faire + 动词时再看是谁让谁做。',[
 ['refaire','重做','派生词'],['défaire','拆开；解开','派生词']]);
word('mettre','动词','mɛtʁ','放置；使某物或某人进入一个位置、状态。',[
 ['放入、放在','mettre + 物品 + 位置','先说放什么，再说放在哪里。'],['穿上、戴上','mettre + 衣物','强调穿戴这个动作；porter 常描述穿着的状态。'],['开始做','se mettre à + 不定式','从原来的状态转为开始做某事。'],['花费时间','mettre + 时长 + à + 不定式','说明完成动作花了多少时间。']
],'je mets；il met；nous mettons；ils mettent；过去分词 mis','想象“让东西进入一个位置或状态”：把书放进去、把外套穿上、让自己开始做事。',[
 ['remettre','放回；再交；推迟','派生词'],['permettre','允许','同族关联']]);
word('rendre','动词','ʁɑ̃dʁ','归还；也可表示使某人或某物变成某种状态。',[
 ['归还','rendre quelque chose à quelqu’un','东西回到原来的主人那里。'],['使变得','rendre + 宾语 + 形容词','形容词描述宾语变成的状态。'],['意识到','se rendre compte de / que','整组表示意识到，不能按“归还”解释。'],['帮忙','rendre service à quelqu’un','固定搭配，表示为某人提供帮助。']
],'je rends；il rend；nous rendons；ils rendent；过去分词 rendu','把“还回去”和“使变成”各记一个场景；se rendre compte 则作为整个表达记。',[
 ['rendu','归还的；呈现结果','形式关联'],['se rendre compte','意识到','固定表达']]);
word('tenir','动词','tə.niʁ','拿住、保持；也用于表示考虑和在意。',[
 ['握住、拿稳','tenir + 物品','比 prendre 更强调拿着不放的状态。'],['考虑到','tenir compte de + 名词','考虑某个限制、条件或事实。'],['重视、在意','tenir à + 人／事物','说明它对你有价值；不等于普通的拥有。'],['坚持、持续','tenir bon','固定表达：坚持住。']
],'je tiens；il tient；nous tenons；vous tenez；ils tiennent；过去分词 tenu','先想象手里“拿稳”。再分别记住 tenir compte de 的考虑、tenir à 的在意，介词不能省。',[
 ['retenir','留住；记住','派生词'],['maintenir','保持','同族关联']]);
word('passer','动词','pɑ.se','经过；度过；也可表示传递或顺路探访。',[
 ['经过、路过','passer devant / par + 地点','devant 是从前面经过；par 强调途经。'],['度过时间','passer + 时段 + 地点／方式','时间作为宾语，表示这段时间怎样度过。'],['传递','passer quelque chose à quelqu’un','把东西交给另一个人。'],['顺路去','passer chez quelqu’un','到某人家里或那里去一趟。']
],'je passe；nous passons；过去分词 passé；复合时态的助动词需按具体用法判断','一件事、一个人或一段时间“经过”某处，是有用的联想；但宾语和介词决定实际用法。',[
 ['passage','通道；经过','同族关联'],['passé','过去；经过的','形式与名词关联']]);
word('laisser','动词','lɛ.se','留下、让……保持；也表示允许别人做。',[
 ['留下东西','laisser + 物品 + 地点','人走开了，东西仍留在原处。'],['让别人做','laisser + 人 + 不定式','允许或不阻止对方做这个动作。'],['保留空间','laisser de la place à + 事物','为某事留出位置或余地。']
],'je laisse；nous laissons；过去分词 laissé','想象自己没有把东西带走，也没有把别人拦住：让它留下，让事情继续。',[
 ['délaisser','冷落；弃置','派生词']]);
word('trouver','动词','tʁu.ve','找到；也表示对某事作出评价。',[
 ['找到','trouver + 人／物','强调寻找的结果；chercher 强调寻找过程。'],['觉得','trouver + 宾语 + 形容词','表示对宾语的看法，如觉得一个时刻很愉快。'],['位于','se trouver + 地点','主语是位于那里的人或物。']
],'je trouve；nous trouvons；过去分词 trouvé','chercher 是在找，trouver 是找到了；再单独记“我觉得它怎么样”的评价结构。',[
 ['retrouver','重新找到；重逢','派生词'],['trouvaille','发现的好东西','同族关联']]);
word('rester','不及物动词','ʁɛs.te','留下、停留；继续保持某种状态；剩下。',[
 ['停留','rester à / chez / dans + 地点','没有离开这个地方。'],['保持','rester + 形容词','状态持续，没有变。'],['剩余','il reste + 数量／事物','说明还有什么剩下；il 是形式主语。']
],'je reste；ils restent；复合过去时 être + resté(e)(s)','把“人没走”“状态没变”“东西还剩下”看作三种不同的留下。',[
 ['le reste','剩余部分','同族关联']]);
word('porter','动词','pɔʁ.te','搬、带；穿戴；也用于名字和注意力。',[
 ['携带或搬运','porter + 物品','强调带着、承受重量。'],['穿戴','porter + 衣物／饰品','描述身上穿着什么；mettre 更常强调穿上的动作。'],['名字','porter un nom','表示以某个名字为名。']
],'je porte；nous portons；过去分词 porté','先想象一个东西由身体“承载”：手里拿着，身上穿着，都可以是 porter。',[
 ['apporter','带来','派生词'],['emporter','带走','派生词']]);
word('suivre','动词','sɥivʁ','跟随；沿着；听从；跟上课程或过程。',[
 ['跟随、沿着','suivre + 人／道路','直接接宾语；沿着路线往前走。'],['听从','suivre un conseil','按照建议去做。'],['上课、跟进','suivre un cours / une affaire','持续参与或了解过程。']
],'je suis；tu suis；il suit；nous suivons；vous suivez；ils suivent；过去分词 suivi','je suis 不一定是“我是”。后面是跟随的对象时，它可以来自 suivre；要看整个句子。',[
 ['suivant','下一个的；接下来的','形式关联'],['la suite','后续；接下来','同族关联']]);
word('marcher','不及物动词','maʁ.ʃe','走路；机器运转；办法有效。',[
 ['步行','marcher + 时间／距离','描述走路这个动作。'],['运转','机器／设备 + marcher','表示能工作、没有出故障。'],['有效、行得通','ça marche','口语中既可表示办法有效，也可用于同意安排。']
],'je marche；nous marchons；过去分词 marché；复合过去时 avoir + marché','先看主语：人可以走路，机器可以运转，办法可以行得通。三者都强调事情在向前进行。',[
 ['la marche','步行；行进','同族关联'],['marché','市场；也可为过去分词','同形辨析']]);
word('marché','阳性名词','maʁ.ʃe','市场；也可指交易、合同或市场需求。',[
 ['买卖的场所','aller au marché','在市场采购；au 是 à + le。'],['经济市场','le marché de + 产品／领域','指某类商品或服务的供需范围。'],['交易、约定','conclure un marché','达成交易或协议。']
],'un marché；des marchés；j’ai marché 中的 marché 属于 marcher','市场里有人买卖；j’ai marché 则是“我走了路”。同拼写并不能证明是同一个词。',[
 ['marchand','商人；商业的','同族关联'],['marcher','走路；运转','同形辨析']]);
word('être','动词','ɛtʁ','是；处于某种状态或位置；也可作助动词。',[
 ['身份、性质','être + 名词／形容词','说主语是谁、是什么样。'],['位置','être + 地点','说人或物在哪里。'],['复合时态','être + 过去分词','部分动词与代词式动词用 être 作助动词。'],['被动','être + 过去分词','可表示主语承受动作；具体需区分状态与被动。']
],'je suis；tu es；il est；nous sommes；vous êtes；ils sont；过去分词 été','先判断 être 是独立表达状态，还是在帮助另一个动词构成时态；不要每次都硬译成“是”。',[
 ['suis','être 或 suivre 的变位','同形辨析'],['est','être 的变位；也可为东方','同形辨析']]);
word('avoir','动词','a.vwaʁ','有、拥有；用于年龄和许多身体感受；也可作助动词。',[
 ['拥有','avoir + 名词','主语拥有或具备某种事物。'],['身体感受','avoir faim / soif / froid / mal','法语常用“有饥饿、口渴、疼痛”的结构表达感受。'],['年龄','avoir + 数字 + ans','年龄用 avoir，不照搬中文的“是几岁”。'],['复合时态','avoir + 过去分词','这里 avoir 帮助另一个动作构成时态，不单独译“有”。']
],'j’ai；tu as；il a；nous avons；vous avez；ils ont；过去分词 eu','把“拥有东西”“身体处于某种感受”“帮助构成过去动作”分开看，尤其留意后面是不是过去分词。');
word('pouvoir','动词','pu.vwaʁ','能够；条件允许；可以获得许可。',[
 ['能力与条件','pouvoir + 不定式','说明有能力或客观条件做某事。'],['许可','pouvoir + 不定式','常见于询问可不可以做某事。'],['委婉建议','on pourrait + 不定式','pourrait 让建议更委婉，常译“我们可以考虑……”。']
],'je peux；il peut；nous pouvons；ils peuvent；过去分词 pu；条件式 je pourrais','同样是“能”，可能是能力，也可能是许可；结合场景判断，不要只背一个中文词。');
word('devoir','动词','də.vwaʁ','必须、应该；也可表示推测或欠某物。',[
 ['义务、必要','devoir + 不定式','强弱随语境变化，可译必须、需要或应该。'],['推测','devoir + 不定式','根据迹象推测“大概、想必”。'],['欠','devoir quelque chose à quelqu’un','金钱或恩情的对象直接作宾语。']
],'je dois；il doit；nous devons；ils doivent；过去分词 dû；条件式 devrait','看后面是不定式还是一笔钱，并结合情景判断“必须”还是“想必”。');
word('vouloir','动词','vu.lwaʁ','想要；希望；愿意。',[
 ['想要东西','vouloir + 名词','名词是想要的对象。'],['想做','vouloir + 不定式','后面直接放想做的动作。'],['礼貌请求','je voudrais + 名词／不定式','通常比 je veux 更委婉，适合点餐、提出请求。']
],'je veux；il veut；nous voulons；ils veulent；过去分词 voulu；条件式 voudrais','把愿望的对象分成“一个东西”和“一个动作”，后面结构就容易选。');
word('aller','不及物动词','a.le','去；状态如何；也用于最近将来时。',[
 ['去某处','aller à / en / chez + 地点','介词随城市、国家、人的住处变化。'],['近况','comment aller / ça va','问身体或生活近况，不是问去哪里。'],['即将、打算','aller + 不定式','变位的是 aller，后面的动作保留不定式。']
],'je vais；tu vas；il va；nous allons；vous allez；ils vont；être + allé(e)(s)','看 aller 后面是地点还是另一个动词：地点多为“去”，动词多为最近将来。');
word('venir','不及物动词','və.niʁ','来；来自；刚刚做过某事。',[
 ['来到','venir à / chez + 地点','相对说话人或参照地点靠近。'],['来自','venir de + 地点','de 后面是来源地点。'],['刚刚','venir de + 不定式','de 后面是动作，表示最近过去。']
],'je viens；il vient；nous venons；ils viennent；être + venu(e)(s)','venir de 后跟地点是“来自”，跟动词是“刚刚”。先辨认后面的词是什么。',[
 ['revenir','回来','派生词'],['devenir','变成','同族关联']]);
word('connaître','动词','kɔ.nɛtʁ','认识某人；熟悉地方、事物或领域。',[
 ['认识、熟悉','connaître + 人／地点／事物','宾语通常是一个名词对象。'],['经历、遭遇','connaître + 情况／变化','可说经历困难或取得发展，常见于较正式表达。']
],'je connais；il connaît；nous connaissons；ils connaissent；过去分词 connu','熟悉一个人或地方，用 connaître；知道怎样做通常看 savoir + 不定式。',[
 ['connu','已知的；著名的','过去分词及形容词'],['reconnaître','认出；承认','派生词'],['inconnu','未知的；陌生的','派生词']]);
word('reconnaître','动词','ʁə.kɔ.nɛtʁ','认出；承认；认可。',[
 ['辨认出来','reconnaître + 人／地方／声音','把眼前线索与记忆联系，认出是谁或是什么。'],['承认事实','reconnaître que + 句子','承认某件事属实，不是重新认识。'],['认可价值','reconnaître + 能力／价值','表示认可、承认其价值或地位。']
],'je reconnais；il reconnaît；nous reconnaissons；过去分词 reconnu','认识了，不等于每次都认得出：connaître 是熟悉，reconnaître 是辨认或认可。',[
 ['connaître','认识；熟悉','构词关联'],['reconnu','被认出的；获得认可的','形式关联']]);
word('disponible','形容词','dis.pɔ.nibl','人有空；东西可供使用；资源可获得。',[
 ['人有空','être disponible + 时间／pour + 事','能腾出时间，不等于任何时候都闲着。'],['资源可用','places / salle / argent disponibles','表示资源可以使用或获得。']
],'阴阳性同形 disponible；复数 disponibles','把日程里空出的时间和房间里空出的座位并排想象：都可以被安排使用。',[
 ['disposer de','有资源可供使用','语义关联'],['disponibilité','空闲；可用性','派生词']]);
word('proposer','动词','pʁɔ.po.ze','提出建议；向别人提供一个选择。',[
 ['提出事物','proposer + 方案／活动／东西','把一个选项摆到别人面前，供其考虑。'],['建议某人做','proposer à quelqu’un de + 不定式','à 后是接受建议的人，de 后是建议的动作。'],['主动提出自己做','proposer de + 不定式','结合主语判断是谁准备去做。']
],'je propose；nous proposons；过去分词 proposé','可以联想“把一个方案放到对方面前”。这是理解联想；proposer 与 disposer 的实际搭配不同。',[
 ['proposition','提议；建议','同族关联'],['poser','放置','联想对照'],['disposer','安排；支配','易混对照']]);
word('prêter','动词','pʁɛ.te','把东西借给别人，之后收回。',[
 ['借出','prêter quelque chose à quelqu’un','东西从主语这里到借用者那里。'],['注意','prêter attention à','固定搭配，表示注意。']
],'je prête；nous prêtons；过去分词 prêté','站在物主这一边看是 prêter，站在借用者一边看是 emprunter。',[
 ['emprunter','借入','方向对照'],['prêt','贷款；借出','同族关联']]);
word('emprunter','动词','ɑ̃.pʁœ̃.te','借入；也可表示走某条道路。',[
 ['借东西','emprunter quelque chose à quelqu’un','东西来到主语手中，之后要归还。'],['走某条路线','emprunter une route / un chemin','选择并使用这条路，不表示把道路借回家。']
],'j’emprunte；nous empruntons；过去分词 emprunté','借东西时先问“东西是进我手里，还是从我手里出去”：进来是 emprunter。',[
 ['prêter','借出','方向对照'],['emprunt','借用；借款','同族关联']]);
word('place','阴性名词','plas','位置、座位、空间；也指广场。',[
 ['位置或座位','une place pour quelqu’un / quelque chose','可放东西或坐人的位置；数量通常可数。'],['空间','de la place','谈可利用的空间，常与 faire、laisser、avoir 搭配。'],['广场','la place + 名称','城市中的公共广场。'],['代替','à la place de','整体表示替代某人或某物。']
],'une place；des places；de la place 表示空间','同一个“位置”可以是座位、空处，也可以是一片广场；de la place 不要硬译成“一些座位”。',[
 ['placer','放置；安排位置','同族关联'],['sur place','在现场；就地','固定表达']]);
word('carte','阴性名词','kaʁt','卡片、地图、菜单；由场景决定。',[
 ['地图','chercher son chemin sur une carte','看路线时指地图。'],['菜单','la carte du restaurant','点餐时的菜单；à la carte 指单点。'],['证件或卡','carte de réduction / carte bancaire','后面的补充说明卡的用途。']
],'une carte；des cartes','先看手里的是什么：找路、点餐、刷卡是三个不同场景，不把“卡”强套到全部用法。',[
 ['carton','硬纸板；纸箱','关联词'],['carte de réduction','优惠卡','固定搭配']]);
word('livre','名词／动词同形','livʁ','常见名词指书；还可能是重量单位或 livrer 的变位。',[
 ['书','un livre / des livres','表示书籍时为阳性。'],['磅','une livre de + 商品','重量单位用阴性 une livre。'],['交付、配送','il / elle livre','这是 livrer 的变位，不能按名词“书”解释。']
],'书：un livre；重量：une livre；动词原形 livrer','冠词和句子位置能提供线索：一本书 un livre，一磅东西 une livre，他送货 il livre。',[
 ['livrer','交付；配送','同形辨析'],['librairie','书店','关联词'],['bibliothèque','图书馆；书架','场景关联']]);
word('frais','形容词／复数名词','fʁɛ','新鲜的、凉爽的；复数名词还表示费用。',[
 ['食物新鲜','produits / légumes frais','与食物放在一起，强调新鲜。'],['天气凉爽','il fait frais','温度有点凉，通常没有 froid 那么冷。'],['费用','les frais de + 项目','名词用复数，如旅费、手续费。']
],'形容词 frais / fraîche；阳性复数 frais；阴性复数 fraîches；费用通常 les frais','食物、天气、账单分别对应三个意思；先找场景，再看词性。');
word('en','代词／介词','','可以替代 de 引出的内容，也可以表示地点、时间、材料等关系。',[
 ['代替 de 引出的内容','en + 动词','所代替的内容需从前文找，常不单独翻译。'],['数量的一部分','en + 动词 + 数量','数量常保留，例如拿一本、还有几个。'],['介词','en + 地点／材料／时间等','和代词用法分别理解，不能共享一个固定中文意思。']
],'代词通常放在变位动词前；不定式结构的位置需结合句子判断','先问 en 有没有在替代前面说过的东西。如果后面直接接材料、交通方式或地点，则常是介词。');
word('y','代词','i','代替前面提到的地点，或某些 à 引出的事物。',[
 ['在那里／到那里','y + 动词','从上文找它指的地方。'],['代替 à + 事物','y + 动词','例如想某件事时，可替代相应的事物补语。'],['存在','il y a','作为整体理解为“有”。']
],'通常位于变位动词前；il y a 是固定结构','在阅读里遇到 y，先回上一句找地点。不是每个 y 都有必要硬译成一个中文词。');
word('mal','副词／阳性名词','mal','不好、错误地；也表示疼痛或坏处。',[
 ['做得不好','mal + 动词／修饰动作','与 bien 对照，描述方式。'],['疼痛','avoir mal à + 身体部位','身体部位常用定冠词，à 与 le、les 缩合。'],['坏处、伤害','le mal / faire du mal à','名词用法与动作方式分开。']
],'mal 的比较级常见 pis 或更常见的特定结构；不要混同 mauvais 的形容词用法','生病时问“哪里痛”要连着 avoir mal à 记；不是把每个 mal 都译成“不好”。');
word('plus','副词','ply / plys','更多；更……；在否定中表示不再。',[
 ['比较','plus + 形容词 + que','表示更……；比较结构整体理解。'],['数量更多','plus de + 名词','de 后面跟比较的数量对象。'],['不再','ne … plus','与否定结构一起看；口语可省 ne，但意思不能反过来。']
],'读音随否定、数量、联诵和语流而变，不能统一读一个音','先找 ne / n’，再判断是“更多”还是“不再”；是否读 s 也不能只看拼写决定。');
word('tout','限定词／代词／副词','tu','全部、每个；也可表示很、完全。',[
 ['全部事物','tout / tout le monde','tout le monde 是“所有人”，动词通常用第三人称单数。'],['限定名词','tout le / toute la / tous les / toutes les','根据所修饰名词的性数变化。'],['程度','tout + 形容词','可表示完全、很；形式变化有具体语法条件。']
],'tout；toute；tous；toutes；代词 tous 常读 /tus/','先分清它是在说“全部什么”，还是在加强一个形容词；不要靠一个中文“都”解决所有句子。');
word('temps','阳性名词','tɑ̃','时间；天气；也可指语法时态。',[
 ['时间','avoir / prendre / passer du temps','宾语与动词一起理解。'],['天气','quel temps / le temps','在天气话题中不译成时间。'],['同时','en même temps','固定表达：同时。']
],'un temps；des temps；单复数拼写均以 s 结尾','先看是在谈日程还是谈天空，分别对应时间与天气。',[
 ['temporel','时间的','同族关联'],['longtemps','长时间','构词关联']]);
word('fois','阴性名词','fwa','次、回；表示事件发生的次数。',[
 ['次数','une fois / deux fois','计量一件事发生几次。'],['这一次','cette fois','强调本次与上次不同。'],['同时','à la fois','表示同一时间或兼具两种情况。']
],'une fois；des fois；单复数拼写相同','把一次动作当作一个点，fois 数的是这些点，不是一段持续时间。');
word('rien','不定代词','ʁjɛ̃','没有什么；任何东西，具体取决于结构。',[
 ['什么都不','ne … rien','否定动作的对象。'],['什么也不做','sans rien faire','sans 已经表示没有，不再加 ne。'],['没有关系','ce n’est rien','语境中可用于安慰或淡化事情。']
],'ne … rien；rien de + 形容词，如 rien de précis','rien 说的是“没有东西或事情”，personne 说的是“没有人”，不要混用。');
word('personne','名词／不定代词','pɛʁ.sɔn','一个人；否定结构中表示没有人。',[
 ['一个人','une personne','名词，语法上是阴性，不限定实际性别。'],['没有人','personne ne + 动词 / ne … personne','否定代词；不能再按“一个人”理解。']
],'名词 une personne / des personnes；否定代词 personne','有冠词时先想“一个人”；与 ne 配合时，可能是“没有人”。');
word('propre','形容词','pʁɔpʁ','干净的；放在所属名词前常表示自己的。',[
 ['干净','un livre propre','通常放在名词后，表示清洁。'],['自己的','son propre livre','放在名词前，强调属于本人。']
],'阴阳性同形 propre；复数 propres','词的位置会改变重点：书很干净，与这是他自己的书，是两件不同的事。');
word('libre','形容词','libʁ','有空；空着可用；自由的。',[
 ['人有空','être libre + 时间','没有其他安排，可以参加活动。'],['位置空着','une place libre','没有被占用。'],['自由选择','libre de + 不定式','有选择或行动的自由。']
],'libre；复数 libres','把“没有被占住”作为联想：时间、座位、选择都可以是 libre；免费则通常是 gratuit。',[
 ['gratuit','免费的','易混辨析'],['liberté','自由','同族关联']]);
word('gratuit','形容词','ɡʁa.tɥi','免费；也可表示没有根据或不必要的。',[
 ['不收费','un service / un livre gratuit','价格为零，与空闲、有空不同。'],['没有根据','une affirmation gratuite','较抽象用法，指缺乏根据的断言。']
],'gratuit / gratuite；gratuits / gratuites','free 在英语里可能指自由或免费；法语要分 libre 与 gratuit。');
word('garder','动词','ɡaʁ.de','保留；看管；保持。',[
 ['留下不丢掉','garder + 物品','继续保存它，不把它扔掉或送走。'],['照看','garder + 人／动物','负责看管照料。'],['保持状态','garder + 名词','例如保持冷静或联系，要记具体搭配。']
],'je garde；nous gardons；过去分词 gardé','主语主动把东西留住，或负责看着它；laisser 则常是让它留在原处。');
word('apporter','动词','a.pɔʁ.te','带来物品；提供帮助、变化等。',[
 ['带来','apporter quelque chose à quelqu’un','把物品带到目的地或某人那里。'],['带来帮助或变化','apporter + aide / changement 等','抽象事物也可以被“带来”。']
],'j’apporte；nous apportons；过去分词 apporté','站在到达的一端看物品：带来是 apporter，带走是 emporter。人则常需要 amener / emmener。',[
 ['porter','携带','构词关联'],['emporter','带走','方向对照'],['amener','带人来','对象对照']]);
word('conseiller','动词','kɔ̃.sɛ.je','向某人提出建议。',[
 ['建议某人做','conseiller à quelqu’un de + 不定式','à 后是人，de 后是建议的动作。'],['推荐事物','conseiller quelque chose à quelqu’un','把一项选择推荐给对方。']
],'je conseille；nous conseillons；过去分词 conseillé','把建议的接受者和建议的动作分开：给谁建议，用 à；建议做什么，用 de。',[
 ['conseil','建议','同族关联'],['conseiller','顾问','同形名词']]);
word('demander','动词','də.mɑ̃.de','询问；请求；索取。',[
 ['询问信息','demander + 信息 + à quelqu’un','问时间、姓名、原因等。'],['请某人做','demander à quelqu’un de + 不定式','是请求而不是命令的固定强度，语气依上下文而变。'],['索要东西','demander quelque chose','表达想得到某物。']
],'je demande；nous demandons；过去分词 demandé','先看想得到的是答案、物品还是别人的行动，分别理解问、要、请。');
word('manquer','动词','mɑ̃.ke','缺少；错过；在思念结构中主语与中文不同。',[
 ['缺少某物','manquer de + 名词','主语缺少后面的东西。'],['错过','manquer + 交通／机会','没有赶上或把握住。'],['让某人想念','quelqu’un manque à quelqu’un','法语主语是被想念的人：tu me manques 是我想你。']
],'je manque；nous manquons；过去分词 manqué','思念结构里先找 à 所指的人：那个人感到缺少主语。不要按中文顺序照搬。');
word('voir','动词','vwaʁ','看见；见面；理解或察觉。',[
 ['看见','voir + 人／物','强调视觉结果；regarder 强调把目光投向。'],['看见动作','voir + 人／物 + 不定式','能表达看到某人或某物正在做什么。'],['见面','voir quelqu’un','可以表示去见某人，不一定只是远远看见。']
],'je vois；il voit；nous voyons；ils voient；过去分词 vu','regarder 是看这个动作，voir 是看见；听觉中的 écouter / entendre 有相似的学习对照。',[
 ['regarder','看；注视','过程对照'],['revoir','再见到；复习','派生词']]);
word('regarder','动词','ʁə.ɡaʁ.de','看、注视；也可表示与某人有关。',[
 ['主动观看','regarder + 人／物／节目','宾语直接接在后面，通常不加 à。'],['查看','regarder + 信息／文件','把目光或注意力放到内容上。'],['与某人有关','cela regarde quelqu’un','具体表达中可表示事情涉及某人。']
],'je regarde；nous regardons；过去分词 regardé','想象把目光投过去，是主动看的动作；看没看见则另看 voir。',[
 ['voir','看见','结果对照'],['regard','目光','同族关联']]);
word('sentir','动词','sɑ̃.tiʁ','闻到、感觉到；也可表示散发气味。',[
 ['感觉或闻到','sentir + 感受／气味','主语感知后面的事物。'],['散发味道','物品 + sentir + 气味','主语本身有某种气味。'],['自我感受','se sentir + 形容词','描述身体或心理状态。']
],'je sens；il sent；nous sentons；ils sentent；过去分词 senti','先看是谁在感知，还是东西在散发味道；se sentir 则把注意力转回自己的状态。');
word('sortir','动词','sɔʁ.tiʁ','出去；也可把东西拿出去。',[
 ['出门、出去','sortir de + 地点','主语自己从一个地方出来。'],['拿出去','sortir + 物品','物品是直接宾语。'],['出去玩','sortir avec + 人','可表示与人出去，某些语境也表示交往。']
],'je sors；il sort；nous sortons；ils sortent；过去分词 sorti；不及物常用 être，带直接宾语时用 avoir','先问是“人自己出去”，还是“人把东西拿出去”，这会影响结构和助动词。');
word('rentrer','动词','ʁɑ̃.tʁe','回去、回家；也可把东西收进去。',[
 ['回家或返回','rentrer chez soi / à la maison','强调回到原来的地方。'],['收进来','rentrer + 物品','使东西进入室内或原处。']
],'je rentre；nous rentrons；过去分词 rentré；无直接宾语时常用 être','回家是自己返回；收东西进来则有直接宾语。',[
 ['entrer','进入','关联词'],['retour','返回','语义关联']]);
word('arriver','不及物动词','a.ʁi.ve','到达；发生；终于做到。',[
 ['到达','arriver à / en / chez + 地点','介词随地点类型变化。'],['发生','quelque chose arrive','事情发生，不一定有人到达。'],['成功做到','arriver à + 不定式','à 后面是动作，表示设法做到。']
],'j’arrive；nous arrivons；être + arrivé(e)(s)','arriver à 后跟地点是到达，跟动词则常是做到。',[
 ['arrivée','到达','同族关联']]);
word('préparer','动词','pʁe.pa.ʁe','准备东西或活动；让自己作好准备。',[
 ['准备事物','préparer + 食物／活动／材料','宾语是准备的对象。'],['自己准备','se préparer à + 名词／不定式','主语为接下来的事情作准备。']
],'je prépare；nous préparons；过去分词 préparé','准备一份东西与让自己准备好，分别看 préparer 与 se préparer。',[
 ['préparation','准备；制备','同族关联'],['prêt','准备好的','状态对照']]);
word('prêt','形容词','pʁɛ','准备好的；阳性名词 un prêt 则是借款。',[
 ['准备好','être prêt(e) à + 不定式','形容词根据主语性数变化。'],['借款','un prêt','名词与形容词分开判断。']
],'prêt / prête；prêts / prêtes；不要与 près（附近）混淆','准备好是 prêt，附近是 près；听起来接近，拼写与句子结构能帮助区分。');
word('près','副词','pʁɛ','近，在附近；通常通过 de 引出参照点。',[
 ['靠近','près de + 地点／人','表示距离不远。'],['大约将近','près de + 数量','表示接近某个数量。']
],'près de；不随阴阳性和单复数变化','先记完整的 près de；不要与 prêt（准备好的）或 après（之后）混写。');
word('lors de','介词短语','','在某次事件发生时。',[
 ['事件发生之际','lors de + 名词性事件','用一次活动或事件作为时间背景。'],['与 pendant 比较','lors de / pendant','pendant 更容易突出持续的一段时间；两者可有交叉，不能机械规定互斥。']
],'lors de + 名词；lorsque 后接句子','把镜头放到某次活动发生的时刻：lors de。若重点是持续多久，再看 pendant。');
word('pendant','介词','pɑ̃.dɑ̃','在……期间；持续……时间。',[
 ['持续时段','pendant + 时长','说明动作持续了多久。'],['事件期间','pendant + 活动／阶段','把动作放在某段时间里。']
],'pendant + 名词／时长；pendant que + 句子','想象一段有长度的时间，动作在这段时间中进行。',[
 ['lors de','某次事件发生时','时间侧重对照'],['depuis','从过去持续到参照时刻','时间对照']]);
word('depuis','介词／副词','də.pɥi','时间上从过去某个起点持续；也可表示空间起点。',[
 ['起点','depuis + 日期／事件','说明持续状态从哪里开始。'],['持续多久','depuis + 时长','常与仍在持续的状态搭配，不能一概译成“以后”。'],['空间起点','depuis + 地点','表示从某位置发出动作或观察；不要把地点译为时间。正式表达也常用de，不能一概说depuis更自然。']
],'depuis + 时间／地点；过去叙事中也可相对过去参照时刻','先判断后面是时间还是地点。时间义找持续的参照时刻，空间义找动作或观察的位置；pendant主要说明时长。');
word('boîte','阴性名词','bwat','盒子、箱子；口语中也可指公司或夜店。',[
 ['容器','une boîte de + 内容','说装着什么，或某类盒子。'],['用途','une boîte à + 用途／物品','常用于说明盒子的用途，如信箱、工具箱。'],['口语拓展','une boîte','根据语境可指公司；夜生活中也可能指夜店。']
],'une boîte；des boîtes','先想一个容器，再看 de 说内容、à 说用途的常见搭配；具体固定名称仍需逐个核对。');
word('compte','阳性名词','kɔ̃t','计算、账户；也出现在考虑和意识到的固定表达里。',[
 ['账户','un compte','可指银行或网站账户，取决于补充说明。'],['考虑','tenir compte de','整个表达表示顾及某事。'],['意识到','se rendre compte de / que','整个表达表示认识到一个事实。']
],'un compte；des comptes；compter 是动词','tenir compte 是把条件纳入考虑，se rendre compte 是意识到事实；不要只因都有 compte 就混为一义。',[
 ['compter','数；计算；打算','同族关联'],['tenir compte de','考虑到','固定表达'],['se rendre compte','意识到','固定表达']]);
word('se rendre compte','代词式表达','','意识到、发觉某件事。',[
 ['接事物','se rendre compte de + 名词','de 引出意识到的事情。'],['接事实','se rendre compte que + 句子','que 后面把事实说完整。']
],'je me rends compte；elle se rend compte；ils se sont rendu compte','不是考虑一个条件，而是原本没发现、现在认识到一个事实；与 tenir compte de 对照记。');
word('tenir compte de','固定表达','','考虑到、顾及某个事实或条件。',[
 ['顾及限制','tenir compte de + 名词','作决定时把这个条件纳入考虑。'],['与意识到区分','tenir compte de / se rendre compte de','前者偏考虑因素，后者偏发现事实。']
],'je tiens compte de；elle tient compte de；ils tiennent compte de','想象作决定前把价格、人数、时间放到桌面上一起考虑。');
word('besoin','阳性名词','bə.zwɛ̃','需要；需求。',[
 ['需要事物','avoir besoin de + 名词','de 后是需要的东西。'],['需要做事','avoir besoin de + 不定式','de 后是需要进行的动作。'],['不需要','ne pas avoir besoin de','否定的是整个“需要”。']
],'un besoin；des besoins；avoir besoin de','不要只记一个 besoin；把 avoir besoin de 当作可直接套用的结构。');
word('finir','动词','fi.niʁ','完成、结束；也可表示最终做了某事。',[
 ['完成东西','finir + 工作／食物','直接宾语是完成或吃完的对象。'],['完成动作','finir de + 不定式','停止并完成这个动作。'],['最后终于','finir par + 不定式','强调过程之后最终发生的结果。']
],'je finis；il finit；nous finissons；ils finissent；过去分词 fini','finir de 是做完，finir par 是最终做了；介词只差一点，关系却不同。',[
 ['fin','结束','同族关联'],['finalement','最后；结果','语义关联']]);
word('commencer','动词','kɔ.mɑ̃.se','开始；通过某一步着手。',[
 ['开始动作','commencer à + 不定式','动作开始发生。'],['从某事着手','commencer par + 名词／不定式','说明第一步先做什么。']
],'je commence；nous commençons；过去分词 commencé','à 后是开始发生的动作，par 后是首先采取的步骤。');
word('découvrir','动词','de.ku.vʁiʁ','发现、初次接触；也可表示揭开覆盖物。',[
 ['发现','découvrir + 人／物／地方','原先不知道或没接触过，现在发现。'],['揭开','découvrir + 被遮盖的物体','去掉遮盖这一具体用法也存在。']
],'je découvre；nous découvrons；ils découvrent；过去分词 découvert','可把“原先遮住、现在看到”用作理解联想，但不是每次发现都真的有一块盖布。',[
 ['couvrir','覆盖','构词对照'],['découverte','发现','同族关联']]);
word('réveiller','动词','ʁe.vɛ.je','叫醒；唤起；代词式表示自己醒来。',[
 ['叫醒别人','réveiller quelqu’un','宾语是被叫醒的人。'],['自己醒来','se réveiller','主语自己从睡眠中醒来。']
],'je réveille；je me réveille；过去分词 réveillé','先问“叫醒谁”：叫醒别人有宾语，自己醒来有 se。起床则是 se lever。',[
 ['réveil','闹钟；醒来','同族关联'],['se lever','起床；站起','相邻动作对照']]);
word('se réveiller','代词式动词','sə ʁe.vɛ.je','醒来，不一定已经起床。',[
 ['睡醒','se réveiller + 时间','从睡眠转为清醒。'],['与起床区分','se réveiller / se lever','醒了可以继续躺着；离开床铺用 se lever。']
],'je me réveille；elle se réveille；être + réveillé(e)(s)','先睁眼醒来，再掀被起床：这是两件可以先后发生的事。',[
 ['réveiller','叫醒别人','代词式对照'],['se lever','起床','相邻动作']]);
word('peu','副词','pø','少；数量或程度不高。',[
 ['数量少','peu de + 名词','通常突出不多、不够多的感觉。'],['一点','un peu de + 名词','提供少量，语气通常更积极。'],['程度','un peu + 形容词','表示有一点某种状态。']
],'peu de；un peu de；peu à peu 表示渐渐','peu de 和 un peu de 的语气不完全一样：几乎没多少，与有一点，可以传达不同重点。');
word('encore','副词','ɑ̃.kɔʁ','还、仍然；再一次；更多。',[
 ['状态持续','encore + 状态／动作','仍然如此，还没有结束。'],['再来一次','encore + 动作','重复发生一次。'],['更多','encore + 数量／东西','希望追加一些。']
],'pas encore 表示还没有；ne … plus 表示不再','pas encore 是事情尚未发生，ne … plus 是以前发生或存在、现在结束；时间方向不同。');
word('avant','介词／副词','a.vɑ̃','在……之前。',[
 ['时间在前','avant + 时间／事件','把事件放到参照点之前。'],['动作之前','avant de + 不定式','后面是不定式动作。'],['独立使用','avant','可以表示以前、此前。']
],'avant de + 不定式；avant que + 从句的结构另看','先认后面接名词还是动词；“做某事之前”不要漏掉 de。');
word('après','介词／副词','a.pʁɛ','在……之后；随后。',[
 ['时间在后','après + 时间／事件','以一个事件作为时间参照。'],['完成动作之后','après avoir / être + 过去分词','用过去不定式表示前一个动作已经完成。'],['随后','après','独立使用时可指之后。']
],'après + 名词；après avoir / être + 过去分词','après avoir pris 不是两个先后独立的谓语，而是“吃／拿完以后”的时间说明。');
word('comme','连接词／介词','kɔm','像；作为；也可在句首说明原因。',[
 ['相似','comme + 名词／句子','说明像什么。'],['身份或功能','comme + 身份','表示作为某种身份。'],['原因','comme + 原因从句','尤其在句首，可相当于因为、既然。']
],'不随性数变化','看到 comme 别马上译成“像”：如果后面解释原因，整句可能是“因为……所以……”。');
word('que','连接词／关系代词','','连接完整句子；也可指代前面的宾语。',[
 ['引出内容','动词 + que + 句子','把想法、话语或事实接到后面。'],['关系从句宾语','名词 + que + 主语 + 动词','que 指回前面的名词，在从句里承担宾语。'],['比较','plus / moins … que','整体组成比较。']
],'元音前常省音 qu’；不要把所有 que 都译成“那”','看 que 后面是不是已有主语。如果有，que 可能在替代从句的宾语；比较结构则整体看。');
word('qui','关系代词／疑问代词','ki','谁；关系从句中可指回前面的主语。',[
 ['询问人','qui + 问句','询问是谁。'],['关系从句主语','名词 + qui + 动词','qui 指回前面的名词，并在从句里作主语。']
],'关系代词 qui 可指人或物；不只表示“谁”','qui 后直接跟动词时，先试着把前面的名词代进去，看看是谁在做动作。');
word('dont','关系代词','dɔ̃','替代与 de 有关的成分，把两个意思连接起来。',[
 ['动词或表达需要 de','名词 + dont + 从句','需回到从句里的动词或表达，找它原本的 de 关系。'],['所属关系','名词 + dont + 所属名词','常可译成“其……的”，但不能一律只背这个译法。']
],'dont 一般不再与被替代的 de 重复使用','找回原来的 de：谈到某事、需要某物、某人的东西，关系找对后整句才容易理解。');
word('un','不定冠词／数词','œ̃','一个；用来引入尚未特指的阳性单数名词。',[
 ['引入新事物','un + 阳性单数名词','不是每次都要强调数量“一”。'],['数量一','un','在计数或对比数量时强调一个。']
],'阳性 un；阴性 une；复数 des','先看是在数东西，还是第一次提到某个东西；汉语常把后者的“一个”省去。');
entries.disponible.etym={summary:'来自中世纪拉丁语 disponibilis，核心意思是“可以支配、使用的”。后来也用于人的时间与活动安排：有空、可以投入某件事。它与 disposer de 可一起理解，但不能写成现代法语里直接拆词相加。',url:'https://www.cnrtl.fr/etymologie/disponible',label:'CNRTL · disponible'};
entries['connaître'].etym={summary:'来自拉丁语 cognoscere，包含认识、获知的意思。可以把 connaître 与其形式 connu、派生关联词 reconnaître 放在一起记，但现代用法的区别仍要分别学习。',url:'https://www.dictionnaire-academie.fr/article/A9C3636',label:'法兰西学院词典 · connaître'};
entries['découvrir'].etym={summary:'来自晚期拉丁语 discooperire，与揭开、使显露有关。今天既可揭开覆盖物，也可发现此前不知道的事物；“让原先隐藏的东西显现”可以作为理解联想。',url:'https://www.dictionnaire-academie.fr/article/A9D0628',label:'法兰西学院词典 · découvrir'};
entries.livre.etym={summary:'表示“书”的阳性 livre 来自拉丁语 liber。学习时把 un livre（书）与 une livre（重量单位）分开记；同一拼写不保证词性、性别和意义相同。',url:'https://www.dictionnaire-academie.fr/article/A9L1074',label:'法兰西学院词典 · livre（书）'};
export default entries;
