/**
 * Verified French–English Cognate Bridges, Faux-Amis (假朋友) Warnings,
 * Historical é/ê/â/î/ô ↔ s Sound-Shift Rules, and Productive Morpheme Breakdowns.
 */

export const stripAccents = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export const FAUX_AMIS = {
 actuellement: {en: 'actually', warning: '假朋友！法语 actuellement 是「目前、现阶段」（不是 actually）；「其实」要说 en fait。'},
 attendre: {en: 'attend', warning: '假朋友！法语 attendre 是「等待」（直接接宾语，不加 for）；「参加」要说 assister à 或 participer à。'},
 assister: {en: 'assist', warning: '假朋友！assister à 是「出席、旁观」；「协助、帮忙」常用 aider。'},
 avertir: {en: 'avert', warning: '假朋友！法语 avertir 是「警告、提前通知」，不是「避开」。'},
 blesser: {en: 'bless', warning: '假朋友！法语 blesser 是「弄伤、伤害」，跟英语 bless（祝福）意思完全相反！'},
 car: {en: 'car', warning: '假朋友！连词 car 是「因为」（书面语）；作名词 un car 指「长途大巴」，家用小轿车是 une voiture。'},
 chair: {en: 'chair', warning: '假朋友！法语 la chair 是「肉、果肉」（flesh）；「椅子」是 une chaise。'},
 chance: {en: 'chance', warning: '细微假朋友：法语 une chance 首要指「好运」（Bonne chance! 祝你好运），表「机会」常用 une occasion。'},
 coin: {en: 'coin', warning: '假朋友！法语 un coin 是「角落、街角、这一带」（corner）；「硬币」是 une pièce。'},
 collègue: {en: 'college', warning: '注意区分：un/une collègue 是「同事」（colleague），不是「大学」（université）。'},
 collège: {en: 'college', warning: '假朋友！法国的 le collège 是「初中」（11–15 岁），大学是 l’université。'},
 commander: {en: 'command', warning: '日常用法更柔和：commander 在餐厅或网购中就是「点餐、下单订购」，不必像英语 command 那么威严。'},
 conduire: {en: 'conduct', warning: '同源但日常义不同：法语 conduire 最高频意思是「开车、驾驶」，其次才是「带领、导致」。'},
 décevoir: {en: 'deceive', warning: '假朋友！法语 décevoir 是「令某人失望」（过去分词 déçu = 失望的），不是「欺骗」。'},
 déception: {en: 'deception', warning: '假朋友！法语 une déception 是「失望」，不是「骗局」。'},
 délai: {en: 'delay', warning: '假朋友！法语 un délai 是「期限、规定耗时」（deadline / timeframe）；「延误、迟到」是 un retard。'},
 demander: {en: 'demand', warning: '语气假朋友：法语 demander 非常中性礼貌，表示「询问、请求」，不像英语 demand 那么强硬。'},
 déranger: {en: 'derange', warning: '语气假朋友：法语 déranger 日常高频表示「打扰、弄乱」（Excusez-moi de vous déranger 打扰一下）。'},
 douceur: {en: 'dour', warning: '注意区分：la douceur 来自 doux，是「温柔、温和、甜点」，毫不冷峻。'},
 entrer: {en: 'enter', warning: '用法差异：英语 enter 直接接地点，法语 entrer 必须配介词 dans（entrer dans la pièce）。'},
 entretenir: {en: 'entertain', warning: '同源分化：英语 entertain 借自古法语 entretenir，但现代法语意思是「维护保养；与……交谈」，不是「娱乐」。'},
 envie: {en: 'envy', warning: '高频差异：法语 avoir envie de 日常就是「想要做某事、馋某物」，不带嫉妒贬义！'},
 éventuel: {en: 'eventual', warning: '假朋友！法语 éventuel 是「可能发生的、潜在的」（possible），不是「最终的」。'},
 éventuellement: {en: 'eventually', warning: '假朋友！法语 éventuellement 是「如果可能的话、也许」，「最终」是 finalement。'},
 expérience: {en: 'experience', warning: '一词两义：既指「经历、经验」，在理科语境中也指「科学实验」（experiment）。'},
 fabriquer: {en: 'fabricate', warning: '中性词！法语 fabriquer 就是「制造、生产」，没有英语 fabricate「捏造」的贬义。'},
 figure: {en: 'figure', warning: '法语 la figure 日常常指「脸庞」（se laver la figure 洗脸），而「数字」是 un chiffre。'},
 formidable: {en: 'formidable', warning: '褒贬反差！法语 formidable 口语就是「太棒了、了不起！」，纯夸奖词。'},
 fourni: {en: 'furnished', warning: 'fournir 是「提供、供应」（furnish），配齐家具常用 meublé。'},
 gentil: {en: 'gentle', warning: '法语 gentil(le) 最高频含义是「友善的、人真好、听话的」（kind / nice）。'},
 grand: {en: 'grand', warning: '法语 grand(e) 是最日常的「大、高大」（big / tall），不一定指宏伟壮观。'},
 grave: {en: 'grave', warning: '法语日常高频：Ce n’est pas grave =「没关系、不要紧」，意思是「严重的」（serious），不是坟墓。'},
 habit: {en: 'habit', warning: '假朋友！法语 un habit（常用复数 les habits）是「衣服」，「习惯」是 une habitude。'},
 ignorer: {en: 'ignore', warning: '语义偏重不同：法语 ignorer 首先常指「完全不知道」（= ne pas savoir），其次才是「故意无视」。'},
 journée: {en: 'journey', warning: '假朋友！法语 une journée 是「一整天」（来自 jour 天），不是「旅程」（un voyage）。'},
 large: {en: 'large', warning: '假朋友！法语 large 是「宽的、宽松的」（wide）；「大的」是 grand。'},
 lecture: {en: 'lecture', warning: '假朋友！法语 la lecture 是「阅读」（来自 lire）；大学讲座是 une conférence 或 un cours。'},
 librairie: {en: 'library', warning: '头号假朋友！法语 une librairie 是「买书的书店」；借书的「图书馆」是 une bibliothèque！'},
 location: {en: 'location', warning: '假朋友！法语 une location 是「租借、租赁」（来自 louer 租），不是「地理位置」。'},
 magasin: {en: 'magazine', warning: '假朋友！法语 un magasin 是「商店」；「杂志」拼作 un magazine（带 e）。'},
 monnaie: {en: 'money', warning: '假朋友！法语 la monnaie 是「零钱、找零、货币单位」；日常说「钱」用 l’argent。'},
 noter: {en: 'note', warning: '既可表示「记笔记、留意到」，在学校里也指老师「给作业打分」（une note = 分数）。'},
 occasion: {en: 'occasion', warning: '除了「机会、场合」，d’occasion 还是超高频的「二手的」！'},
 pain: {en: 'pain', warning: '假朋友！法语 le pain 是「面包」（不是疼痛！），「疼痛」是 la douleur。'},
 passer: {en: 'pass', warning: '经典陷阱！passer un examen 是「参加考试」（不是考过！）；「通过考试」要说 réussir un examen。'},
 patron: {en: 'patron', warning: '假朋友！法语 le patron 日常指「老板、店主」（boss），不是顾客。'},
 phrase: {en: 'phrase', warning: '假朋友！法语 une phrase 是完整的「句子」（sentence），而「短语」是 une expression / locution。'},
 pièce: {en: 'piece', warning: '一词多用：除了「一块/一件」，还极常指「房间（un trois-pièces 三室）」、「硬币」和「戏剧（une pièce de théâtre）」。'},
 préservatif: {en: 'preservative', warning: '著名假朋友！法语 un préservatif 是「安全套」，食品防腐剂是 un conservateur。'},
 prétendre: {en: 'pretend', warning: '假朋友！法语 prétendre 常指「声称、主张」（claim），不是「假装」（faire semblant）。'},
 prévenir: {en: 'prevent', warning: '同源偏义：法语 prévenir 口语最常用作「提前通知某人」，其次才在正式语境表「预防」。'},
 propre: {en: 'proper', warning: '位置变义：放名词后是「干净的」（une chambre propre），放名词前是「自己的」（ma propre chambre）。'},
 prune: {en: 'prune', warning: '法语 une prune 是新鲜的「李子」，西梅干叫 un pruneau。'},
 quitter: {en: 'quit', warning: '法语 quitter 是中性词「离开（某地/某人）」或「离职」，不一定带放弃含义。'},
 raisin: {en: 'raisin', warning: '法语 le raisin 是新鲜「葡萄」，葡萄干要加 sec → le raisin sec。'},
 réaliser: {en: 'realize', warning: '法语 réaliser 传统核心义是「实现、拍摄（电影）」，口语也可受英语影响表「意识到」。'},
 regarder: {en: 'regard', warning: '法语 regarder 是最日常的「看、观看」（watch / look at）；反身 ça ne me regarde pas =「这不关我事」。'},
 rester: {en: 'rest', warning: '头号假朋友！法语 rester 是「留下、停留、剩下」（stay / remain）；「休息」是 se reposer！'},
 résumé: {en: 'resume', warning: '法语 un résumé 是文章/电影的「摘要、梗概」，求职简历一般直接叫 un CV。'},
 sale: {en: 'sale', warning: '假朋友！法语 sale 是「脏的」（dirty）；「打折甩卖」是 les soldes。'},
 sensible: {en: 'sensible', warning: '经典假朋友！法语 sensible = 英语 sensitive（敏感的、易感动的）；「理智的」是 raisonnable。'},
 sortir: {en: 'sort', warning: '法语 sortir 是「出去、外出约会、拿出」，跟分类（trier）无关。'},
 supporter: {en: 'support', warning: '高频假朋友！法语 supporter 最常用「忍受、受得了」；「支持某人」请用 soutenir。'},
 sympathique: {en: 'sympathetic', warning: '假朋友！法语 sympathique（口语 sympa）是「人很好、亲切宜人」（nice），不是「同情的」。'},
 sympa: {en: 'sympathetic', warning: 'sympathique 的口语缩略：意思是「友好、讨人喜欢、不错」（nice），不是「同情的」。'},
 tissu: {en: 'tissue', warning: '假朋友！法语 un tissu 是「布料、织物」（fabric）；擦鼻子的纸巾是 un mouchoir。'},
 travailler: {en: 'travel', warning: '虽然词源相关，但现代法语 travailler 是「工作、学习」，「旅行」是 voyager。'},
};

/**
 * Historical French ^ (accent circonflexe) and initial é- ↔ English s- rules.
 * Helps learners unlock hundreds of French words instantly from English!
 */
export const CIRCUMFLEX_S_RULES = {
 forêt: {en: 'forest', rule: 'ê → es：长音符 ^ 藏着历史上脱落的字母 s，forêt 还原就是 forest！'},
 fête: {en: 'feast', rule: 'ê → es：fête 还原 s 就是英语 feast（节日、盛宴）。'},
 île: {en: 'isle / island', rule: 'î → is：île 还原 s 就是 isle（岛屿）。'},
 hôpital: {en: 'hospital', rule: 'ô → os：hôpital 还原 s 就是 hospital（医院）。'},
 hôtel: {en: 'hostel / hotel', rule: 'ô → os：hôtel 原拼写 hostel，与 host（主人）、hospital 同源。'},
 honnête: {en: 'honest', rule: 'ê → es：honnête 还原 s 瞬间变回 honest（诚实的）！'},
 pâte: {en: 'paste / pasta', rule: 'â → as：pâte 还原 s 就是 paste（面团、糊状物），复数 les pâtes = pasta！'},
 goût: {en: 'gusto', rule: 'û → us：goût 源自拉丁语 gustus，还原 s 可联想英语 gusto（兴致、风味）与 disgust（厌恶）。'},
 goûter: {en: 'gusto', rule: 'û → us：来自拉丁语 gustāre（品尝），对应英语 gusto。'},
 coût: {en: 'cost', rule: 'û → us/os：coût 还原 s 就是英语 cost（成本、代价）。'},
 coûter: {en: 'cost', rule: 'û → us/os：coûter 还原 s 就是英语 cost（花费）。'},
 côte: {en: 'coast', rule: 'ô → os：côte 还原 s 就是 coast（海岸、肋骨、坡道）。'},
 côté: {en: 'coast / side', rule: 'ô → os：与 côte（肋侧、岸边）同源，引申为「旁边、方面」。'},
 maître: {en: 'master', rule: 'î → is/as：maître 还原 s 就是 master（大师、主人、老师）。'},
 fenêtre: {en: 'defenestrate', rule: 'ê → es：源自拉丁语 fenestra（窗），保留在英语 defenestrate 和德语 Fenster 中。'},
 arrêt: {en: 'arrest', rule: 'ê → es：arrêt 还原 s 就是 arrest（停靠站、停止、判决）。'},
 arrêter: {en: 'arrest', rule: 'ê → es：arrêter 还原 s 就是 arrest（停下、拦住、逮捕）。'},
 intérêt: {en: 'interest', rule: 'ê → es：intérêt 还原 s 就是 interest（兴趣、利益、利息）。'},
 bête: {en: 'beast', rule: 'ê → es：bête 还原 s 就是 beast（野兽、动物；口语也指「傻的」）。'},
 vêtement: {en: 'vestment / vest', rule: 'ê → es：vêt- 还原 s 就是 vest-（衣物、背心）。'},
 prêter: {en: 'prest / lend', rule: 'ê → es：与 prêt（准备好的）同源，原指把钱物备好借出。'},
 château: {en: 'castle', rule: 'â → as：château 还原 s 就能一眼认出 castle（城堡）！'},
 tempête: {en: 'tempest', rule: 'ê → es：tempête 还原 s 就是 tempest（暴风雨）。'},
 enquête: {en: 'inquest', rule: 'ê → es：enquête 还原 s 对应英语 inquest / quest（调查、问卷）。'},
 conquête: {en: 'conquest', rule: 'ê → es：conquête 还原 s 就是 conquest（征服）。'},
 rôti: {en: 'roast', rule: 'ô → os：rôti 还原 s 就是 roast（烤肉）。'},
 état: {en: 'state', rule: '词首 é- → s-：古法语在 st-/sp-/sc- 前加 e 并脱落 s，état 还原就是 state！'},
 étude: {en: 'study', rule: '词首 é- → s-：étude 还原就是 study（学习、研究）。'},
 étudier: {en: 'study', rule: '词首 é- → s-：étudier 还原就是 study（学习、研读）。'},
 étudiant: {en: 'student', rule: '词首 é- → s-：étudiant 还原就是 student（大学生）。'},
 école: {en: 'school', rule: '词首 é- → s-：école 还原 s 对应 school（学校）。'},
 étoile: {en: 'star / stellar', rule: '词首 é- → s-：拉丁语 stella → 古法语 estoile → 现代 étoile（星星）。'},
 écrire: {en: 'scribe / script', rule: '词首 é- → s-：拉丁语 scrībere → 古法语 escrire → 现代 écrire（写）。'},
 étranger: {en: 'stranger', rule: '词首 é- → s-：étranger 还原就是 stranger（陌生人、外国人）。'},
 étrange: {en: 'strange', rule: '词首 é- → s-：étrange 还原就是 strange（奇异的）。'},
 établir: {en: 'establish', rule: '词首 é- → s-：établir 还原就是 establish（建立、确立）。'},
 établissement: {en: 'establishment', rule: '词首 é- → s-：établissement 还原就是 establishment（机构、院校）。'},
 éponge: {en: 'sponge', rule: '词首 é- → s-：éponge 还原就是 sponge（海绵）。'},
 échelle: {en: 'scale', rule: '词首 é- → s-：échelle 还原就是 scale（梯子、比例尺、规模）。'},
 épice: {en: 'spice', rule: '词首 é- → s-：épice 还原就是 spice（香料）。'},
 épicerie: {en: 'spice / grocery', rule: '词首 é- → s-：源自 épice（香料），指杂货店、食品小店。'},
 écharpe: {en: 'scarf', rule: '词首 é- → s-：écharpe 与英语 scarf 同源（围巾）。'},
 étage: {en: 'stage', rule: '词首 é- → s-：étage 还原就是 stage（楼层、阶段）。'},
 étape: {en: 'step', rule: '词首 é- → s-：étape 可联想到 step（阶段、赛段、一站）。'},
 esprit: {en: 'spirit', rule: '词首 es- → s-：esprit 去掉开头的 e 就是 spirit（精神、头脑）。'},
 espace: {en: 'space', rule: '词首 es- → s-：espace 去掉开头的 e 就是 space（空间）。'},
 estomac: {en: 'stomach', rule: '词首 es- → s-：estomac 去掉开头的 e 就是 stomach（胃）。'},
 escalier: {en: 'escalator / scale', rule: '词首 es- → s-：拉丁语 scāla（梯），同源英语 escalator（自动扶梯）。'},
 espèce: {en: 'species', rule: '词首 es- → s-：espèce 对应英语 species（种类、物种）。'},
};

/**
 * Curated high-yield French → English cognate bridges where spelling shifted
 * beyond naive suffix swaps (e.g. Latin roots visible in everyday English).
 */
export const CURATED_ENGLISH_BRIDGES = {
 eau: [{en: 'aquatic / aquarium', note: '拉丁语 aqua 演化成法语 eau，英语学术词保留了 aqu-（水）'}],
 nuit: [{en: 'nocturnal / night', note: '拉丁语 nox/noctis → 法语 nuit，英语保留 nocturnal（夜间的）'}],
 jour: [{en: 'journal / adjourn', note: '英语 journal（日志）正来自法语 jour（一天）'}],
 cœur: [{en: 'cordial / courage', note: '拉丁语 cor（心）→ 法语 cœur，英语 cordial（诚挚的）、courage（勇气）同根'}],
 main: [{en: 'manual / manicure', note: '拉丁语 manus（手）→ 法语 main，英语 manual（手工的）同根'}],
 pied: [{en: 'pedal / pedestrian', note: '拉丁语 pēs/pedis（脚）→ 法语 pied，英语 pedal（踏板）同根'}],
 tête: [{en: 'test / tête-à-tête', note: '源自拉丁语 testa（瓦罐→头骨），英语借用短语 tête-à-tête（面对面密谈）'}],
 œil: [{en: 'ocular / binoculars', note: '拉丁语 oculus（眼）→ 法语 œil，英语 ocular（视觉的）同根'}],
 dent: [{en: 'dental / dentist', note: '拉丁语 dēns/dentis（牙）→ 法语 dent，英语 dental 直接同根'}],
 voix: [{en: 'voice / vocal', note: '拉丁语 vōx（声音）→ 法语 voix，英语 voice 与 vocal 同根'}],
 nom: [{en: 'name / nominal', note: '拉丁语 nōmen（名字）→ 法语 nom，英语 nominal、nominate 同根'}],
 temps: [{en: 'temporary / tempo', note: '拉丁语 tempus（时间）→ 法语 temps，英语 temporary（暂时的）同根'}],
 lieu: [{en: 'in lieu of / local', note: '英语法律/书面短语 in lieu of（代替）直接借自法语 au lieu de！'}],
 mer: [{en: 'marine / mermaid', note: '拉丁语 mare（海）→ 法语 mer，英语 marine（海洋的）同根'}],
 terre: [{en: 'terrain / territory', note: '拉丁语 terra（土地）→ 法语 terre，英语 terrain、territory、Mediterranean 同根'}],
 feu: [{en: 'focus / fuel', note: '拉丁语 focus 原指「壁炉、火塘」→ 法语 feu（火），英语 fuel 也来自同源炉火词'}],
 lune: [{en: 'lunar', note: '拉丁语 lūna（月亮）→ 法语 lune，英语 lunar（月球的）直接同根'}],
 soleil: [{en: 'solar', note: '拉丁语 sōl（太阳）→ 法语 soleil，英语 solar（太阳的）同根'}],
 hiver: [{en: 'hibernate', note: '拉丁语 hībernus（冬季的）→ 法语 hiver，英语 hibernate（冬眠）同根'}],
 printemps: [{en: 'prime + tempo', note: '字面是「第一段时光（premier temps）」→ 春天'}],
 ami: [{en: 'amicable / amiable', note: '拉丁语 amīcus（朋友）→ 法语 ami，英语 amicable（友好的）同根'}],
 aimer: [{en: 'amateur / amiable', note: '拉丁语 amāre（爱）→ 法语 aimer；英语 amateur 原意正是「热爱某事的人」！'}],
 frère: [{en: 'fraternal', note: '拉丁语 frāter（兄弟）→ 法语 frère，英语 fraternal（兄弟般的）同根'}],
 mère: [{en: 'maternal / mother', note: '拉丁语 māter（母亲）→ 法语 mère，英语 maternal 同根'}],
 père: [{en: 'paternal / father', note: '拉丁语 pater（父亲）→ 法语 père，英语 paternal 同根'}],
 fils: [{en: 'filial', note: '拉丁语 fīlius（儿子）→ 法语 fils，英语 filial（子女的）同根'}],
 roi: [{en: 'royal / regal', note: '拉丁语 rēx（王）→ 法语 roi，英语 royal 直接借自古法语'}],
 loi: [{en: 'legal / loyal', note: '拉丁语 lēx（法）→ 法语 loi，英语 loyal、legal 同源'}],
 paix: [{en: 'peace / pacific', note: '拉丁语 pāx（和平）→ 法语 paix，英语 peace、Pacific（太平洋）同根'}],
 guerre: [{en: 'guerrilla / war', note: '来自日耳曼语 *werra，法语演化为 guerre，英语演化为 war！'}],
 livre: [{en: 'library / libre', note: '拉丁语 liber（树皮→书）→ 法语 livre（书）；注意「书店」是 librairie'}],
 mot: [{en: 'motto / bon mot', note: '英语 motto（座右铭）与 bon mot（妙语）同源自拉丁语 muttum'}],
 fleur: [{en: 'flower / floral', note: '英语 flower 借自古法语 flor，与现代法语 fleur 同源'}],
 arbre: [{en: 'arbor / arboretum', note: '拉丁语 arbor（树）→ 法语 arbre，英语 arboretum（植物园）同根'}],
 pain: [{en: 'companion / pantry', note: '英语 companion = com-（一起）+ panis（面包）= 一起分面包吃的人！'}],
 vin: [{en: 'wine / vine / vintage', note: '拉丁语 vīnum → 法语 vin，英语 vine、vintage、vinegar（vin + aigre 酸酒）全同源'}],
 lait: [{en: 'lactose / latte', note: '拉丁语 lac/lactis（奶）→ 法语 lait，英语 lactose（乳糖）同根'}],
 sel: [{en: 'salt / salary', note: '拉丁语 sāl（盐）→ 法语 sel；英语 salary（薪水）原本就是古罗马士兵的「盐饷」！'}],
 chien: [{en: 'canine', note: '拉丁语 canis（狗）→ 法语 chien，英语 canine（犬科的）同根'}],
 cheval: [{en: 'cavalry / chivalry', note: '拉丁语 caballus（马）→ 法语 cheval，英语 cavalry（骑兵）、chivalry（骑士精神）同根'}],
 oiseau: [{en: 'aviation', note: '拉丁语 avis（鸟）→ 法语 oiseau，英语 aviation（航空）同根'}],
 maison: [{en: 'mansion / maisonette', note: '拉丁语 mānsiō（停留住处）→ 法语 maison，英语 mansion 同源'}],
 porte: [{en: 'portal / porch', note: '拉丁语 porta（大门）→ 法语 porte，英语 portal、airport 同根'}],
 mur: [{en: 'mural', note: '拉丁语 mūrus（墙）→ 法语 mur，英语 mural（壁画）直接同根'}],
 chambre: [{en: 'chamber', note: '英语 chamber 直接借自古法语 chambre（房间）'}],
 jardin: [{en: 'garden', note: '与英语 garden 同源自古日耳曼语 *gardô（围起来的园子）'}],
 pont: [{en: 'pontoon', note: '拉丁语 pōns（桥）→ 法语 pont，英语 pontoon（浮桥）同根'}],
 argent: [{en: 'Argentina / argent', note: '拉丁语 argentum（白银→钱）→ 法语 argent，阿根廷（Argentina）国名原意正是「白银之国」'}],
 prix: [{en: 'price / prize', note: '拉丁语 pretium（价值）→ 法语 prix，英语 price 与 prize 都是它的后代'}],
 santé: [{en: 'sanity / sanitary', note: '拉丁语 sānitās（健康）→ 法语 santé，英语 sanitary（卫生的）同根'}],
 malade: [{en: 'malady', note: '拉丁语 male habitus（状态不好）→ 法语 malade，英语 malady（疾病）同源'}],
 corps: [{en: 'corps / corpse / corporal', note: '拉丁语 corpus（身体）→ 法语 corps，英语 corporation、corps 同根'}],
 sang: [{en: 'sanguine', note: '拉丁语 sanguis（血）→ 法语 sang，英语 sanguine（红润乐观的）同根'}],
 vie: [{en: 'vital / vitamin', note: '拉丁语 vīta（生命）→ 法语 vie，英语 vital（至关重要的）、vitamin（维他命）同根'}],
 mort: [{en: 'mortal / mortgage', note: '拉丁语 mors/mortis（死）→ 法语 mort，英语 mortal 同根'}],
 sommeil: [{en: 'insomnia', note: '拉丁语 somnus（睡眠）→ 法语 sommeil，英语 insomnia（失眠）同根'}],
 faim: [{en: 'famine', note: '拉丁语 famēs（饥饿）→ 法语 faim，英语 famine（饥荒）同根'}],
 froid: [{en: 'frigid / fridge', note: '拉丁语 frīgidus（冷）→ 法语 froid，英语 frigid、refrigerator 同根'}],
 chaud: [{en: 'cauldron / scald', note: '拉丁语 calidus（热）→ 法语 chaud，英语 calorie（热量）同源'}],
 dur: [{en: 'durable / endure', note: '拉丁语 dūrus（坚硬、持久）→ 法语 dur，英语 durable（耐用的）、endure（忍受）同根'}],
 fort: [{en: 'fort / fortress / effort', note: '拉丁语 fortis（强壮）→ 法语 fort，英语 fort、effort、comfort 全同根'}],
 faible: [{en: 'feeble', note: '英语 feeble（虚弱的）直接借自古法语 feble → 现代 faible'}],
 jeune: [{en: 'juvenile / junior', note: '拉丁语 juvenis（年轻）→ 法语 jeune，英语 juvenile、junior 同根'}],
 vieux: [{en: 'veteran', note: '拉丁语 vetus（老旧）→ 法语 vieux，英语 veteran（老兵/老手）同根'}],
 nouveau: [{en: 'novel / renovate', note: '拉丁语 novus（新）→ 法语 nouveau，英语 novel（新奇的）、innovation 同根'}],
 beau: [{en: 'beauty / belle', note: '拉丁语 bellus（美）→ 法语 beau/belle，英语 beauty 直接来自古法语 beauté'}],
 vrai: [{en: 'very / verify', note: '拉丁语 vērus（真实）→ 法语 vrai；英语 very 原本意思正是「真正地」'}],
 faux: [{en: 'false', note: '拉丁语 falsus → 法语 faux/fausse，英语 false 同源'}],
 clair: [{en: 'clear / clarify', note: '拉丁语 clārus（明亮清晰）→ 法语 clair，英语 clear、clarify 同源'}],
 blanc: [{en: 'blank / blanch', note: '英语 blank（空白）直接借自法语 blanc（白色）'}],
 vert: [{en: 'verdant', note: '拉丁语 viridis（绿）→ 法语 vert，英语 verdant（翠绿的）同根'}],
 plein: [{en: 'plenty / replenish', note: '拉丁语 plēnus（满）→ 法语 plein，英语 plenty、complete 同根'}],
 vide: [{en: 'void / devoid', note: '英语 void（空虚、无效）与法语 vide（空的）直接同源'}],
 seul: [{en: 'solo / solitary', note: '拉丁语 sōlus（独自）→ 法语 seul，英语 solo、solitude 同根'}],
 libre: [{en: 'liberty / liberal', note: '拉丁语 līber（自由）→ 法语 libre，英语 liberty 直接同根'}],
 sûr: [{en: 'sure / assure', note: '拉丁语 sēcūrus（无忧、稳妥）→ 法语 sûr，英语 sure 直接借自古法语'}],
 haut: [{en: 'altitude / haughty', note: '拉丁语 altus（高）→ 法语 haut，英语 altitude（海拔）、haute couture 同根'}],
 bas: [{en: 'base / bass', note: '拉丁语 bassus（低矮）→ 法语 bas，英语 base、bass（低音）同源'}],
 court: [{en: 'curt / curtail', note: '拉丁语 curtus（短）→ 法语 court，英语 curt（简短的）同根'}],
 léger: [{en: 'levity / alleviate', note: '拉丁语 levis（轻）→ 法语 léger，英语 levitate、alleviate 同根'}],
 proche: [{en: 'approach / proximity', note: '拉丁语 prope（近）→ 法语 proche，英语 approach（靠近）直接同源'}],
 croire: [{en: 'credit / credible', note: '拉丁语 crēdere（相信）→ 法语 croire，英语 credit、incredible 全同根'}],
 boire: [{en: 'beverage / imbibe', note: '拉丁语 bibere（喝）→ 法语 boire，英语 beverage（饮料）借自古法语 bevrage'}],
 dormir: [{en: 'dormitory / dormant', note: '拉丁语 dormīre（睡）→ 法语 dormir，英语 dormitory（宿舍）直接同根'}],
 courir: [{en: 'current / courier / course', note: '拉丁语 currere（跑、流）→ 法语 courir，英语 current、curriculum、courier 全同根'}],
 mourir: [{en: 'mortal / morbid', note: '拉丁语 morī（死）→ 法语 mourir，英语 mortal 同根'}],
 naître: [{en: 'natal / native / nature', note: '拉丁语 nāscī（出生）→ 法语 naître，英语 native、nature、Renaissance（文艺复兴=再生）全同根'}],
 rire: [{en: 'ridicule / deride', note: '拉丁语 rīdēre（笑）→ 法语 rire，英语 ridiculous（可笑的）同根'}],
 chanter: [{en: 'chant / enchant', note: '拉丁语 cantāre（唱）→ 法语 chanter，英语 chant、enchant（迷住）同源'}],
 gagner: [{en: 'gain', note: '英语 gain（获得、增益）直接借自古法语 gaignier → 现代 gagner'}],
 vendre: [{en: 'vendor / vending', note: '拉丁语 vēndere（卖）→ 法语 vendre，英语 vendor（摊贩）、vending machine 同根'}],
 donner: [{en: 'donate / donor', note: '拉丁语 dōnāre（给予）→ 法语 donner，英语 donate（捐赠）同根'}],
 voler: [{en: 'volatile / volley', note: '拉丁语 volāre（飞）→ 法语 voler（飞；偷），英语 volatile（易挥发/易飞走的）同根'}],
 nager: [{en: 'navigate', note: '拉丁语 nāvigāre（航行）→ 法语 nager（游泳），英语 navigate 同根'}],
 monter: [{en: 'mount / mountain', note: '拉丁语 mōns（山）→ 法语 monter（登上），英语 mount、amount 同源'}],
 jeter: [{en: 'jet / project / reject', note: '拉丁语 jactāre（投掷）→ 法语 jeter，英语 jet（喷射）、reject（扔回=拒绝）同根'}],
 laver: [{en: 'lavatory / laundry', note: '拉丁语 lavāre（洗）→ 法语 laver，英语 lavatory（盥洗室）、lava 同根'}],
 chercher: [{en: 'search / research', note: '英语 search 直接借自古法语 cerchier → 现代 chercher（原意「转圈寻找」）！'}],
 garder: [{en: 'guard / regard', note: '英语 guard 与法语 garder 同源（守卫、看管、保留）'}],
 ouvrir: [{en: 'overture / overt', note: '法语 ouvrir（打开）→ 过去分词 ouvert，对应英语 overt（公开的）、overture（序曲）'}],
 fermer: [{en: 'firm', note: '拉丁语 firmāre（固定、关牢）→ 法语 fermer（关上），英语 firm（稳固）同根'}],
 couper: [{en: 'coupon', note: '英语 coupon（优惠券）就借自法语 couper（剪、切）——原指从报纸上「剪下来」的小票！'}],
 pousser: [{en: 'push / pulse', note: '拉丁语 pulsāre（推、击）→ 法语 pousser，英语 push 直接借自古法语 pousser'}],
 oublier: [{en: 'oblivion / oblivious', note: '拉丁语 oblīvīscī（遗忘）→ 法语 oublier，英语 oblivion（遗忘）同根'}],
 penser: [{en: 'pensive / compensate', note: '拉丁语 pēnsāre（称重→斟酌思考）→ 法语 penser，英语 pensive（沉思的）同根'}],
 choisir: [{en: 'choose / choice', note: '与英语 choose 同源自日耳曼语词根，法语名词 un choix 对应 choice'}],
 savoir: [{en: 'savvy / sage', note: '拉丁语 sapere（品尝→有见识）→ 法语 savoir，英语 savvy（懂行的）直接同源'}],
 voir: [{en: 'vision / video / visible', note: '拉丁语 vidēre（看）→ 法语 voir，英语 video、vision、visit 全同根'}],
 pouvoir: [{en: 'power / potent', note: '英语 power 直接借自古法语 poeir → 现代 pouvoir'}],
 vouloir: [{en: 'volition / voluntary', note: '拉丁语 velle（想要）→ 法语 vouloir，英语 voluntary（自愿的）同根'}],
 devoir: [{en: 'debt / duty / due', note: '拉丁语 dēbēre（欠、应当）→ 法语 devoir，英语 debt、due（源自过去分词 dû）同根'}],
 plaire: [{en: 'please / pleasure', note: '拉丁语 placēre（使愉快）→ 法语 plaire，英语 please 直接借自法语 s’il vous plaît！'}],
 valoir: [{en: 'value / valid', note: '拉丁语 valēre（有力量、有价值）→ 法语 valoir，英语 value、valid 同根'}],
 lire: [{en: 'lecture / legible / collect', note: '拉丁语 legere（挑选→阅读）→ 法语 lire，英语 legible（字迹清晰的）、lecture 同根'}],
 dire: [{en: 'dictate / dictionary / predict', note: '拉丁语 dīcere（说）→ 法语 dire，英语 dictionary、dictate、predict 全同根'}],
 parler: [{en: 'parlor / parliament', note: '英语 parliament（议会）字面正是「大家坐在一起 parler（说话辩论）的地方」！'}],
 envoyer: [{en: 'envoy', note: 'en- + voie（路）= 送上路 → 寄出、派去；英语 envoy（特使）直接借自法语'}],
 cacher: [{en: 'cache', note: '计算机术语 cache（高速缓存）直接借自法语 cacher（隐藏、藏匿处）！'}],
 caramel: [{en: 'caramel', note: '英语 caramel 直接借自法语 caramel（焦糖）'}],
 olive: [{en: 'olive', note: '法语与英语拼写完全一致：橄榄'},],
 bizarre: [{en: 'bizarre', note: '英语 bizarre 直接借自法语 bizarre（古怪的、反常的）'}],
 vexer: [{en: 'vex', note: '拉丁语 vexāre（搅扰、惹恼）→ 法语 vexer（冒犯、使生气），英语 vex 直接同源'}],
 éléphant: [{en: 'elephant', note: '只差两个尖音符 é：法语 éléphant = 英语 elephant'}],
 rouler: [{en: 'roll', note: '拉丁语 rotula（小轮子）→ 法语 rouler（滚动、行驶），英语 roll 直接借自古法语'}],
 roulant: [{en: 'rolling', note: 'rouler 的现在分词形容词：escalier roulant = 自动扶梯（滚动的楼梯）'}],
 volontiers: [{en: 'voluntary / willingly', note: '来自拉丁语 voluntārius（自愿的），与 vouloir（想）同源，口语表「很乐意、非常愿意」'}],
 souci: [{en: 'care / worry (sans souci)', note: '来自拉丁语 sollicitus（焦虑的，同源英语 solicitous）；pas de souci = 没问题'}],
 métier: [{en: 'mystery (guild) / craft', note: '源自拉丁语 ministerium（职务、行业）→ 古法语 mestier → 现代 métier（职业、手艺）'}],
 poil: [{en: 'pile (carpet) / depilatory', note: '拉丁语 pilus（毛发）→ 法语 poil（动物毛/体毛）；注意人的头发通常用 cheveux'}],
 foncé: [{en: 'deep / dark (color)', note: '来自 fond（底部、深处）——颜色沉到「深底」里，就是「深色的」（bleu foncé 深蓝）'}],
 autrefois: [{en: 'autre + fois (formerly)', note: '直拆：autre（另一）+ fois（次/时代）= 从前、昔日（d’autrefois = 昔日的）'}],
};

/**
 * Productive French prefixes for automatic morphological breakdown
 * (only fired when the remainder is a real verified French stem!).
 */
export const PREFIX_RULES = [
 {prefix: 'entre', display: 'entre-', meaning: '在……之间、互相、持续', en: 'inter- / enter-'},
 {prefix: 'contre', display: 'contre-', meaning: '反对、对着、反向', en: 'counter-'},
 {prefix: 'inter', display: 'inter-', meaning: '在……之间、相互', en: 'inter-'},
 {prefix: 'trans', display: 'trans-', meaning: '跨越、转换、穿过', en: 'trans-'},
 {prefix: 'sous-', display: 'sous-', meaning: '在……下面、次级', en: 'sub-'},
 {prefix: 'sous', display: 'sous-', meaning: '在……下面、从底下', en: 'sub-'},
 {prefix: 'sur', display: 'sur-', meaning: '在……之上、过度、突然', en: 'super- / over-'},
 {prefix: 'auto', display: 'auto-', meaning: '自己、自动', en: 'auto-'},
 {prefix: 'télé', display: 'télé-', meaning: '远距离', en: 'tele-'},
 {prefix: 'multi', display: 'multi-', meaning: '多、多重', en: 'multi-'},
 {prefix: 'anti', display: 'anti-', meaning: '反、抗、防止', en: 'anti-'},
 {prefix: 'pré', display: 'pré-', meaning: '提前、在……之前', en: 'pre-'},
 {prefix: 'dés', display: 'dés-', meaning: '否定、去掉、反动作', en: 'dis- / de-'},
 {prefix: 'dé', display: 'dé-', meaning: '去掉、反向、向下', en: 'de- / dis-'},
 {prefix: 'dis', display: 'dis-', meaning: '分开、否定', en: 'dis-'},
 {prefix: 'mal', display: 'mal-', meaning: '坏的、不当的', en: 'mal- / mis-'},
 {prefix: 'mé', display: 'mé-', meaning: '错误地、否定', en: 'mis-'},
 {prefix: 'in', display: 'in-', meaning: '否定「不、无」或「向内」', en: 'in-'},
 {prefix: 'im', display: 'im-', meaning: '否定「不、无」或「向内」（在 b/p/m 前）', en: 'im-'},
 {prefix: 'il', display: 'il-', meaning: '否定「不」（在 l 前）', en: 'il-'},
 {prefix: 'ir', display: 'ir-', meaning: '否定「不」（在 r 前）', en: 'ir-'},
 {prefix: 'con', display: 'con-', meaning: '一起、共同、完全', en: 'con-'},
 {prefix: 'com', display: 'com-', meaning: '一起、共同（在 b/p/m 前）', en: 'com-'},
 {prefix: 'pro', display: 'pro-', meaning: '向前、提前', en: 'pro-'},
 {prefix: 'ré', display: 'ré-', meaning: '再次、重新、往回', en: 're-'},
 {prefix: 're', display: 're-', meaning: '再次、重新、回来', en: 're-'},
 {prefix: 'en', display: 'en-', meaning: '进入、使变成、带走', en: 'en- / in-'},
 {prefix: 'em', display: 'em-', meaning: '进入、使变成（在 b/p/m 前）', en: 'em-'},
 {prefix: 'ex', display: 'ex-', meaning: '向外、出来', en: 'ex-'},
 {prefix: 'co', display: 'co-', meaning: '共同、合作', en: 'co-'},
];

/**
 * Productive French suffixes for automatic morphological breakdown.
 */
export const SUFFIX_RULES = [
 {suffix: 'issement', display: '-issement', meaning: '动作或状态名词后缀（对应 -ir 动词，阳性）', en: '-ishment / -ing'},
 {suffix: 'ation', display: '-ation', meaning: '动作或结果名词后缀（阴性，几乎全与英语同形）', en: '-ation'},
 {suffix: 'ition', display: '-ition', meaning: '动作或状态名词后缀（阴性，与英语同形）', en: '-ition'},
 {suffix: 'tion', display: '-tion', meaning: '抽象名词后缀（阴性，对应英语 -tion）', en: '-tion'},
 {suffix: 'sion', display: '-sion', meaning: '抽象名词后缀（阴性，对应英语 -sion）', en: '-sion'},
 {suffix: 'ement', display: '-ement', meaning: '动作结果名词（阳性）或方式副词后缀', en: '-ment / -ly'},
 {suffix: 'ment', display: '-ment', meaning: '方式副词后缀（对应英语 -ly）或名词后缀', en: '-ly / -ment'},
 {suffix: 'able', display: '-able', meaning: '形容词后缀：能够被……的、值得……的', en: '-able'},
 {suffix: 'ible', display: '-ible', meaning: '形容词后缀：能够被……的', en: '-ible'},
 {suffix: 'ique', display: '-ique', meaning: '形容词/名词后缀（直接对应英语 -ic / -ical）', en: '-ic / -ical'},
 {suffix: 'iste', display: '-iste', meaning: '从事某职业或信奉某理念的人（直接对应英语 -ist）', en: '-ist'},
 {suffix: 'isme', display: '-isme', meaning: '主义、学说、现象（直接对应英语 -ism）', en: '-ism'},
 {suffix: 'ité', display: '-ité', meaning: '抽象性质名词后缀（阴性，对应英语 -ity）', en: '-ity'},
 {suffix: 'té', display: '-té', meaning: '抽象性质名词后缀（阴性，对应英语 -ty）', en: '-ty'},
 {suffix: 'ance', display: '-ance', meaning: '抽象状态/行为名词后缀（阴性，对应英语 -ance）', en: '-ance'},
 {suffix: 'ence', display: '-ence', meaning: '抽象状态/性质名词后缀（阴性，对应英语 -ence）', en: '-ence'},
 {suffix: 'teur', display: '-teur', meaning: '动作执行者或器具（阳性，对应英语 -tor）', en: '-tor / -ter'},
 {suffix: 'trice', display: '-trice', meaning: '女性动作执行者（阴性，对应英语 -trix/-tress）', en: '-tor (f.)'},
 {suffix: 'eur', display: '-eur', meaning: '做某事的人/机器（阳性）或抽象性质（阴性）', en: '-er / -or'},
 {suffix: 'euse', display: '-euse', meaning: '女性从业者或形容词阴性（对应阳性 -eur/-eux）', en: '-er / -ous'},
 {suffix: 'eux', display: '-eux', meaning: '形容词后缀：充满……的（对应英语 -ous）', en: '-ous'},
 {suffix: 'aire', display: '-aire', meaning: '形容词/名词后缀（对应英语 -ary）', en: '-ary'},
 {suffix: 'oire', display: '-oire', meaning: '场所/器具名词或形容词（对应英语 -ory）', en: '-ory'},
 {suffix: 'erie', display: '-erie', meaning: '商店、工坊或某类事物总称（阴性，如 boulangerie）', en: '-ery / shop'},
 {suffix: 'age', display: '-age', meaning: '行为、集合或场所名词（绝大多数为阳性）', en: '-age'},
 {suffix: 'ette', display: '-ette', meaning: '指小爱称后缀（阴性，如 fourchette / serviette）', en: '-ette'},
 {suffix: 'ure', display: '-ure', meaning: '结果或状态名词后缀（多为阴性，对应英语 -ure）', en: '-ure'},
 {suffix: 'al', display: '-al', meaning: '形容词后缀：与……有关的（复数 -aux）', en: '-al'},
 {suffix: 'el', display: '-el', meaning: '形容词后缀（对应英语 -al）', en: '-al'},
 {suffix: 'if', display: '-if', meaning: '形容词后缀：具有……倾向的（对应英语 -ive）', en: '-ive'},
 {suffix: 'ive', display: '-ive', meaning: '形容词阴性后缀（对应英语 -ive）', en: '-ive'},
];

/**
 * Generate verified candidate English cognates from high-precision Latin/Greek
 * French spelling rules, strictly filtered against real English words so zero
 * fake or misleading matches appear.
 */
export function inferVerifiedEnglishCognates(rawLemma, englishWordSet, pos = '') {
 if (/专名|人名|地名|name/i.test(pos || '')) return [];
 const clean = rawLemma.replace(/^(?:se |s['’]|un |une |le |la |les |l['’])/i, '').trim();
 if (!clean || /[\s'-]/.test(clean) || clean.length < 5) return [];
 const lower = clean.toLowerCase();
 const ascii = stripAccents(lower);
 const found = [];
 const seen = new Set();

 const tryAdd = (en, note) => {
  if (!en || en.length < 5 || seen.has(en)) return;
  if (!englishWordSet.has(en)) return;
  seen.add(en);
  found.push({en, note});
 };

 // 1. Identical spelling (6+ chars after stripping accents, high confidence)
 if (ascii.length >= 6 && englishWordSet.has(ascii)) {
  const note = ascii === lower
   ? '法语与英语拼写完全一致，可直接迁移记忆'
   : `去掉重音符号后与英语 ${ascii} 同形同源`;
  tryAdd(ascii, note);
 }

 // 2. High-precision Latin/Greek suffix conversions ONLY (never blind -er/-ir stripping)
 const transforms = [
  [/ique$/, 'ic', '后缀对应：法语 -ique ↔ 英语 -ic'],
  [/ique$/, 'ical', '后缀对应：法语 -ique ↔ 英语 -ical'],
  [/ité$/, 'ity', '后缀对应：法语 -ité ↔ 英语 -ity'],
  [/té$/, 'ty', '后缀对应：法语 -té ↔ 英语 -ty'],
  [/eux$/, 'ous', '后缀对应：法语 -eux ↔ 英语 -ous'],
  [/euse$/, 'ous', '后缀对应：法语 -euse ↔ 英语 -ous'],
  [/iste$/, 'ist', '后缀对应：法语 -iste ↔ 英语 -ist'],
  [/isme$/, 'ism', '后缀对应：法语 -isme ↔ 英语 -ism'],
  [/aire$/, 'ary', '后缀对应：法语 -aire ↔ 英语 -ary'],
  [/oire$/, 'ory', '后缀对应：法语 -oire ↔ 英语 -ory'],
  [/eur$/, 'or', '后缀对应：法语 -eur ↔ 英语 -or'],
  [/if$/, 'ive', '后缀对应：法语 -if ↔ 英语 -ive'],
  [/el$/, 'al', '后缀对应：法语 -el ↔ 英语 -al'],
  [/elle$/, 'al', '后缀对应：法语 -elle ↔ 英语 -al'],
  [/ien$/, 'ian', '后缀对应：法语 -ien ↔ 英语 -ian'],
  [/iser$/, 'ize', '动词后缀：法语 -iser ↔ 英语 -ize'],
  [/ifier$/, 'ify', '动词后缀：法语 -ifier ↔ 英语 -ify'],
  [/ation$/, 'ation', '后缀对应：法英 -ation 同形同源'],
  [/ment$/, 'ly', '副词对应：法语 -ment ↔ 英语 -ly'],
 ];

 for (const [re, rep, note] of transforms) {
  if (found.length) break;
  if (!re.test(ascii)) continue;
  const cand = ascii.replace(re, rep);
  if (cand.length < 5) continue;
  if (cand.slice(0, 4) !== ascii.slice(0, 4)) continue;
  tryAdd(cand, note);
 }

 return found.slice(0, 1);
}

/**
 * Automatic morpheme breakdown when a word isn't in WORD_SPOTLIGHTS.
 * Only produces a split when the stripped base actually exists in `knownFrenchStems`
 * so we NEVER emit bogus splits.
 */
export function inferMorphemeBreakdown(rawLemma, pos, knownFrenchStems) {
 const clean = rawLemma.replace(/^(?:un |une |le |la |les |l['’])/i, '').trim();
 const isReflexive = /^(?:se |s['’])/i.test(clean);
 const core = clean.replace(/^(?:se |s['’])/i, '').trim();
 const lower = core.toLowerCase();
 if (!lower || /[\s']/.test(lower) || lower.length < 5) return null;

 // Hyphenated compounds (e.g. sous-marin, petite-fille, vingt-deux, après-midi)
 if (lower.includes('-')) {
  const segs = lower.split('-').filter(Boolean);
  if (segs.length >= 2 && segs.every(s => s.length >= 2)) {
   const parts = segs.map(s => {
    const info = knownFrenchStems.get(s) || knownFrenchStems.get(stripAccents(s));
    return {
     piece: s,
     meaning: info?.zh || (s === 'sous' ? '在……下面' : s === 'après' ? '在……之后' : s === 'avant' ? '在……之前' : '组成成分'),
     ...(info?.en ? {en: info.en} : {}),
    };
   });
   if (parts.some(p => p.meaning !== '组成成分')) {
    return {
     formula: `${clean} = ${segs.join(' + ')}`,
     parts,
    };
   }
  }
  return null;
 }

 // 1. Try Prefix + real French word (e.g. recommencer = re- + commencer, refaire = re- + faire)
 for (const rule of PREFIX_RULES) {
  if (!lower.startsWith(rule.prefix)) continue;
  const rest = lower.slice(rule.prefix.length);
  if (rest.length < 4) continue;
  const baseInfo = knownFrenchStems.get(rest);
  if (!baseInfo) continue;
  // Avoid mismatching unrelated words where prefix coincides with unrelated stem (e.g., "re" + "st...")
  if (rule.prefix === 're' && /^(?:st|nd|sp|cl|gl|tr|gr)/.test(rest) && !['reprendre', 'retrouver', 'retracer', 'regrouper', 'retransmettre'].includes(lower)) continue;
  if (rule.prefix === 'en' && !['entourer', 'enfermer', 'emmener', 'emporter', 'enrichir', 'encourager', 'endormir', 'enlever', 'ensoleillé', 'entraîner'].includes(lower)) continue;
  if (rule.prefix === 'in' && /^(?:st|sp|tr|cl|fl|gr|cr)/.test(rest) && !baseInfo.isAdj) continue;
  if (rule.prefix === 'co' && rest.length < 5) continue;
  const parts = [];
  if (isReflexive) parts.push({piece: 'se / s’', meaning: '反身代词：自己／相互', en: 'oneself'});
  parts.push({piece: rule.display, meaning: rule.meaning, en: rule.en});
  parts.push({piece: rest, meaning: baseInfo.zh, ...(baseInfo.en ? {en: baseInfo.en} : {})});
  return {
   formula: `${clean} = ${isReflexive ? 'se + ' : ''}${rule.display} + ${rest}`,
   parts,
  };
 }

 // 2. Try real French stem + Suffix (e.g. calmement = calme + -ment, inondation = inonder + -ation)
 for (const rule of SUFFIX_RULES) {
  if (!lower.endsWith(rule.suffix)) continue;
  const stem = lower.slice(0, -rule.suffix.length);
  // Require at least 4-char stem for shorter suffixes to avoid false splits like secteur -> sec + -teur
  const minStem = rule.suffix.length <= 4 ? 4 : 3;
  if (stem.length < minStem) continue;
  // Probe likely base words for stem
  const candidates = [
   stem,
   stem + 'e',
   stem + 'er',
   stem + 'ir',
   stem + 're',
   stem.endsWith('t') ? stem + 'er' : null,
   stem.endsWith('s') ? stem.slice(0, -1) + 'dre' : null,
  ].filter(Boolean);
  let matchedBase = null;
  let matchedKey = null;
  for (const c of candidates) {
   if (c === lower) continue;
   const info = knownFrenchStems.get(c);
   if (info) {
    matchedBase = info;
    matchedKey = c;
    break;
   }
  }
  if (!matchedBase) continue;
  // Guard against adverb -ment on nouns that happen to share stem (e.g. moment, appartement)
  if (rule.suffix === 'ment' && /名/.test(pos || '') && matchedKey.endsWith('e') && !lower.endsWith('ement')) continue;
  const parts = [
   {piece: matchedKey, meaning: matchedBase.zh, ...(matchedBase.en ? {en: matchedBase.en} : {})},
   {piece: rule.display, meaning: rule.meaning, en: rule.en},
  ];
  return {
   formula: `${clean} = ${matchedKey} + ${rule.display}`,
   parts,
  };
 }

 return null;
}
