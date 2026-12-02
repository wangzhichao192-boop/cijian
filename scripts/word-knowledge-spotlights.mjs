/**
 * Hand-crafted gold-standard deep word spotlights (深度精解卡).
 * Provides morpheme decomposition, rich English bridges, vivid memory images,
 * derived noun/adj collocations, and one-line takeaways for flagship words.
 */

export const WORD_SPOTLIGHTS = {
 inonder: {
  breakdown: {
   formula: 'inonder ← 拉丁语 inundāre = in- + unda',
   latin: '拉丁语 inundāre（淹没、泛滥）',
   parts: [
    {piece: 'in-', meaning: '进入、向内', en: 'in-'},
    {piece: 'unda', meaning: '波浪、水波', en: 'wave / undulate'},
   ],
  },
  englishLinks: [
   {en: 'inundate', note: '完全同源：淹没、大量涌入（消息、订单、洪水）'},
   {en: 'inundation', note: '对应法语 inondation：洪水、水淹'},
   {en: 'undulate', note: '同根 unda（波浪）：波动、起伏（法语 onduler）'},
   {en: 'abundant', note: '同样来自拉丁语 unda！原意是「水波大量溢出」，引申为「丰富的」'},
  ],
  memoryImage: '水像波浪一样不断涌进房间；后来把「水」换成阳光、消息、订单、商品，就自然得到了 inonder 的全部引申义（如 inonder de lumière 洒满阳光、inonder de messages 消息刷屏）。',
  simpleTip: '记住 unda = 波浪：波浪往里（in-）涌就是 inonder（inundate），波浪多得往外溢（ab-）就是 abundant。',
  derivedCollocations: [
   {
    word: 'une inondation',
    pos: '阴性名词',
    intro: '直接来自 inonder，指洪水或大面积水淹：',
    items: [
     {fr: 'une zone inondable', zh: '易发洪涝区'},
     {fr: 'les dégâts des inondations', zh: '洪灾损失'},
     {fr: 'inonder le marché', zh: '（商品）充斥市场'},
     {fr: 'être inondé de soleil', zh: '洒满阳光'},
    ],
   },
  ],
 },
 entretenir: {
  breakdown: {
   formula: 'entretenir = entre- + tenir',
   latin: '拉丁语 inter-（在……之间）+ tenēre（握住、保持）',
   parts: [
    {piece: 'entre-', meaning: '在……之间、持续地', en: 'inter-'},
    {piece: 'tenir', meaning: '握住、保持', en: '-tain (retain)'},
   ],
  },
  englishLinks: [
   {en: 'entertain', note: '英语 entertain 正是借自古法语 entretenir，只是后来词义分化：法语保留「维护、交谈」，英语演变成「招待、娱乐」', falseFriend: true},
   {en: 'maintain', note: '同样共享 tenir 词根（main 手 + tenir 握住 → 维持）'},
  ],
  memoryImage: '想象你一直在中间托住、握住一样东西，不让它掉下去或衰败，于是自然有了「维护、保养、维系（关系/对话）」的含义。',
  simpleTip: 'tenir 是保持，entretenir 是通过持续不断的努力让某个事物或关系保持良好状态。',
  derivedCollocations: [
   {
    word: 'un entretien',
    pos: '阳性名词',
    intro: '继承了 entretenir 的两个核心含义——「保养维护」与「面对面交谈」：',
    items: [
     {fr: 'l’entretien du jardin', zh: '花园的维护打理'},
     {fr: 'les frais d’entretien', zh: '维护费用、物业保养费'},
     {fr: 'un entretien d’embauche', zh: '求职面试'},
     {fr: 'un entretien avec le professeur', zh: '与老师的会谈'},
    ],
   },
  ],
 },
 obtenir: {
  breakdown: {
   formula: 'obtenir = ob- + tenir',
   latin: '拉丁语 obtinēre = ob-（朝向、迎面）+ tenēre（握住）',
   parts: [
    {piece: 'ob-', meaning: '朝向、迎面伸手去够', en: 'ob-'},
    {piece: 'tenir', meaning: '握住、拿到手里', en: '-tain'},
   ],
  },
  englishLinks: [
   {en: 'obtain', note: '直接同源：ob- + -tain → 伸手握到手里，即「获得、取得」'},
  ],
  memoryImage: '朝着目标伸出手（ob-），稳稳握进掌心（tenir）——所以 obtenir 往往强调经过申请、努力或协商终于拿到（签证、许可、好成绩）。',
  simpleTip: 'ob-（朝向目标）+ tenir（握住）= 握到手 = obtain（获得）。',
  derivedCollocations: [
   {
    word: 'une obtention',
    pos: '阴性名词',
    intro: '正式场合表示「取得、获批」的名词形式：',
    items: [
     {fr: 'obtenir un visa', zh: '获得签证'},
     {fr: 'obtenir un diplôme', zh: '获得文凭'},
     {fr: 'obtenir une réponse', zh: '得到答复'},
     {fr: 'l’obtention du permis', zh: '拿到驾照／许可证'},
    ],
   },
  ],
 },
 maintenir: {
  breakdown: {
   formula: 'maintenir = main + tenir',
   latin: '拉丁语 manū tenēre（用手握住）',
   parts: [
    {piece: 'main', meaning: '手', en: 'manual'},
    {piece: 'tenir', meaning: '握住、保持', en: '-tain'},
   ],
  },
  englishLinks: [
   {en: 'maintain', note: '完全同源：main（手）+ -tain（握住）→ 维持、坚持'},
   {en: 'maintenance', note: '法语与英语拼写完全一致：保养、维修'},
  ],
  memoryImage: '两只手牢牢托住一个物体不让它滑落——哪怕外面有风浪，也把原来的秩序、温度或决定稳稳「维持」住。',
  simpleTip: 'main（手）+ tenir（握）= 用手稳稳托住 = maintain。',
 },
 retenir: {
  breakdown: {
   formula: 'retenir = re- + tenir',
   latin: '拉丁语 retinēre（往回拉住）',
   parts: [
    {piece: 're-', meaning: '往回、留在原处', en: 're-'},
    {piece: 'tenir', meaning: '握住、拉住', en: '-tain'},
   ],
  },
  englishLinks: [
   {en: 'retain', note: '直接同源：留住、保留、记住'},
   {en: 'retention', note: '同根名词：记忆保留、留存'},
  ],
  memoryImage: '把差点走掉的人拉回来（挽留），把差点溜走的知识点扣在脑子里（记住），把房间/座位提前留出来（预订）——全是「往回拉住不放」。',
  simpleTip: 're-（拉回）+ tenir（握住）= 拉住不让跑（挽留／记住／预订）。',
 },
 contenir: {
  breakdown: {
   formula: 'contenir = con- + tenir',
   latin: '拉丁语 continēre（合在一起握住）',
   parts: [
    {piece: 'con-', meaning: '一起、合拢', en: 'con-'},
    {piece: 'tenir', meaning: '握住、盛住', en: '-tain'},
   ],
  },
  englishLinks: [
   {en: 'contain', note: '直接同源：包含、装有、克制'},
   {en: 'content / container', note: '法语 contenu（内容）、conteneur（集装箱）同源'},
  ],
  memoryImage: '双手合拢（con-）把东西稳稳盛在里面（tenir）：容器里「装有」，心里「克制住」不让情绪溢出来。',
  simpleTip: 'con-（合拢）+ tenir（握住）= 兜在里面 = contain。',
 },
 soutenir: {
  breakdown: {
   formula: 'soutenir = sous- + tenir',
   latin: '拉丁语 sustinēre（从下面托住）',
   parts: [
    {piece: 'sou(s)-', meaning: '在下面、从底部', en: 'sub- / sus-'},
    {piece: 'tenir', meaning: '托住、保持', en: '-tain'},
   ],
  },
  englishLinks: [
   {en: 'sustain', note: '直接同源：支撑、维持、经受'},
   {en: 'sustainable', note: '可持续的（从下面一直托得住）'},
  ],
  memoryImage: '柱子从底下（sous-）顶住屋顶（tenir），朋友在低谷里从背后托你一把——这就是 soutenir（支撑、支持）。',
  simpleTip: 'sous-（从底下）+ tenir（托住）= 从底下撑住 = sustain。',
  derivedCollocations: [
   {
    word: 'un soutien',
    pos: '阳性名词',
    intro: '名词形式极其常用：',
    items: [
     {fr: 'un soutien moral', zh: '精神支持'},
     {fr: 'un cours de soutien', zh: '辅导班、补习课'},
     {fr: 'apporter son soutien à', zh: '向……提供支持'},
    ],
   },
  ],
 },
 detenir: {
  breakdown: {
   formula: 'détenir = dé- + tenir',
   latin: '拉丁语 dētinēre（扣留、据有）',
   parts: [
    {piece: 'dé-', meaning: '向下压住、扣住', en: 'de-'},
    {piece: 'tenir', meaning: '握住、掌控', en: '-tain'},
   ],
  },
  englishLinks: [
   {en: 'detain', note: '直接同源：拘留、扣留；法语还常用作「持有（纪录、钥匙、权力）」'},
   {en: 'detention', note: '对应法语 détention：拘留、持有'},
  ],
  memoryImage: '一只手把东西死死按住扣在自己手里：既可以是「握有冠军纪录/重要信息」，也可以是警方把人「拘留」不让走。',
  simpleTip: 'dé-（按住）+ tenir（握）= 扣在手里（持有／拘留）= detain。',
 },
 appartenir: {
  breakdown: {
   formula: 'appartenir = ap- + par- + tenir',
   latin: '拉丁语 ad-（朝向）+ per-（彻底）+ tenēre（握住）',
   parts: [
    {piece: 'ap-', meaning: '朝向、归于', en: 'ad-'},
    {piece: 'par-', meaning: '彻底地', en: 'per-'},
    {piece: 'tenir', meaning: '握住、牵连', en: '-tain'},
   ],
  },
  englishLinks: [
   {en: 'pertain', note: '同根：属于、与……有关'},
   {en: 'apartment', note: '注意区别！apartment 来自 part（部分/隔间），而 appartenir 来自 tenir'},
  ],
  memoryImage: '一根线把这件东西稳稳牵到（ap-）某人手里（tenir），所以它就「属于」这个人：Ce livre m’appartient。',
  simpleTip: '属于某人用 appartenir à qqn，主语永远是「东西」而不是「人」。',
 },
 "s'abstenir": {
  breakdown: {
   formula: 's’abstenir = se + abs- + tenir',
   latin: '拉丁语 abstinēre = abs-（离开）+ tenēre（拉住）',
   parts: [
    {piece: 's’ (se)', meaning: '自己', en: 'oneself'},
    {piece: 'abs-', meaning: '离开、远离', en: 'ab- / abs-'},
    {piece: 'tenir', meaning: '拉住', en: '-tain'},
   ],
  },
  englishLinks: [
   {en: 'abstain', note: '完全同源：戒除、克制、投票弃权'},
   {en: 'abstention', note: '法语与英语同形：弃权'},
  ],
  memoryImage: '看到诱惑或投票箱时，自己（se）把自己往远处（abs-）拉住（tenir）——克制不碰、放弃表态。',
  simpleTip: 'abs-（远离）+ tenir（拉住自己）= 拉自己远离诱惑 = abstain。',
 },
 comprendre: {
  breakdown: {
   formula: 'comprendre = com- + prendre',
   latin: '拉丁语 comprehendere = com-（一起、完全）+ prehendere（抓住）',
   parts: [
    {piece: 'com-', meaning: '全部、合拢在一起', en: 'com-'},
    {piece: 'prendre', meaning: '抓住、拿取', en: '-prehend'},
   ],
  },
  englishLinks: [
   {en: 'comprehend', note: '完全同源：用头脑把整件事一把「抓」明白'},
   {en: 'comprehension', note: '对应法语 compréhension（理解、听力/阅读理解）'},
  ],
  memoryImage: '听别人说完一段话，脑子伸出手把所有零散线索一把合拢抓住（com- + prendre）——「懂了！也把这些全包含在内了」。',
  simpleTip: '法语「理解」和「包含」都是 comprendre，因为本质都是「一把抓进怀里」。',
 },
 apprendre: {
  breakdown: {
   formula: 'apprendre = ap- + prendre',
   latin: '拉丁语 apprehendere = ad-（向内）+ prehendere（抓）',
   parts: [
    {piece: 'ap-', meaning: '向内、朝自己', en: 'ad- / ap-'},
    {piece: 'prendre', meaning: '抓取', en: '-prehend'},
   ],
  },
  englishLinks: [
   {en: 'apprentice', note: '学徒（法语 apprenti），就是正在把技能「抓进脑子」的人'},
   {en: 'apprehend', note: '同源：抓住；领会'},
  ],
  memoryImage: '把外面的知识、消息或手艺往自己怀里抓（apprendre = 学、得知）；如果加上 à qqn，就是帮对方抓进脑子（教别人）。',
  simpleTip: 'apprendre + 物 = 学/得知；apprendre à qqn à faire = 教某人做。',
 },
 surprendre: {
  breakdown: {
   formula: 'surprendre = sur- + prendre',
   latin: '拉丁语 super-（从上方）+ prehendere（抓住）',
   parts: [
    {piece: 'sur-', meaning: '从上方、突然盖下来', en: 'sur- / super-'},
    {piece: 'prendre', meaning: '抓住', en: '-prise'},
   ],
  },
  englishLinks: [
   {en: 'surprise', note: '英语 surprise 直接借自法语过去分词阴性形式 surprise！'},
  ],
  memoryImage: '趁你不备，从上面一把捉住你（sur- + prendre）——所以既有「使人吃惊」，也有「当场撞见、淋个正着（surpris par la pluie）」。',
  simpleTip: 'sur-（从天而降）+ prendre（捉住）= 措手不及 = surprise。',
 },
 entreprendre: {
  breakdown: {
   formula: 'entreprendre = entre- + prendre',
   latin: '拉丁语 inter- + prehendere（把任务接在手中）',
   parts: [
    {piece: 'entre-', meaning: '介入其中、着手', en: 'enter-'},
    {piece: 'prendre', meaning: '拿取、承担', en: '-prise'},
   ],
  },
  englishLinks: [
   {en: 'entrepreneur', note: '英语直接原样借用法语 entrepreneur（创业者、企业家）'},
   {en: 'enterprise', note: '对应法语 entreprise（企业、事业）'},
  ],
  memoryImage: '把一件有挑战的工程亲手接过来（prendre）并一头扎进去干（entre-）——这就是「着手开展、创业」。',
  simpleTip: 'entreprendre（着手干）→ entreprise（企业）→ entrepreneur（创业者），一条线全通。',
 },
 conduire: {
  breakdown: {
   formula: 'conduire = con- + duire',
   latin: '拉丁语 condūcere = con-（一起）+ dūcere（牵引）',
   parts: [
    {piece: 'con-', meaning: '一起、带着', en: 'con-'},
    {piece: 'duire', meaning: '引导、牵引', en: '-duce / -duct'},
   ],
  },
  englishLinks: [
   {en: 'conduct', note: '直接同源：引导、指挥、传导'},
   {en: 'conductor', note: '对应法语 conducteur（司机、导体）'},
  ],
  memoryImage: '手握方向盘带着车和人一起往前引路（con- + duire）：开着车是「驾驶」，带着事情一路走向某个结果就是「导致」。',
  simpleTip: '看到 -duire 就想英语 -duce/-duct：conduire=conduct，produire=produce，réduire=reduce。',
 },
 traduire: {
  breakdown: {
   formula: 'traduire = tra- + duire',
   latin: '拉丁语 trādūcere = trāns-（跨越）+ dūcere（引导）',
   parts: [
    {piece: 'tra-', meaning: '跨越、从这边到那边', en: 'trans-'},
    {piece: 'duire', meaning: '引导、带过去', en: '-duce'},
   ],
  },
  englishLinks: [
   {en: 'translate', note: '意思完全对应（同样是 trans- 跨越 + 搬过去）'},
   {en: 'traduction', note: '对应法语名词 une traduction（翻译）'},
  ],
  memoryImage: '把一句话牵着穿过语言边界（tra-），带到另一种语言那边去（duire），就是「翻译」。',
  simpleTip: 'tra-（跨过去）+ duire（牵引）= 把意思带到另一种语言。',
 },
 produire: {
  breakdown: {
   formula: 'produire = pro- + duire',
   latin: '拉丁语 prōdūcere = prō-（向前）+ dūcere（引出）',
   parts: [
    {piece: 'pro-', meaning: '向前、拿出来', en: 'pro-'},
    {piece: 'duire', meaning: '引导、拉出', en: '-duce'},
   ],
  },
  englishLinks: [
   {en: 'produce', note: '完全同源：生产、产生、出示'},
   {en: 'product / production', note: '对应法语 produit（产品）、production（生产）'},
  ],
  memoryImage: '把原本藏在幕后的东西往前引出来亮相（pro- + duire）：工厂「生产」，舞台上「演出（se produire）」，事件「发生（se produire）」。',
  simpleTip: 'produire = produce；注意反身 se produire 极常表示「发生」。',
 },
 reduire: {
  breakdown: {
   formula: 'réduire = ré- + duire',
   latin: '拉丁语 redūcere = re-（往回）+ dūcere（拉）',
   parts: [
    {piece: 'ré-', meaning: '往回、收缩', en: 're-'},
    {piece: 'duire', meaning: '拉、引', en: '-duce'},
   ],
  },
  englishLinks: [
   {en: 'reduce', note: '完全同源：减少、缩小、降价'},
   {en: 'reduction', note: '对应法语 une réduction（折扣、缩减）'},
  ],
  memoryImage: '把摊开的体积、价格或开支往回拉小（ré- + duire）——法语里买票看到 tarif réduit 就是「优惠折扣价」。',
  simpleTip: 'réduire = reduce；名词 réduction 是日常购物超高频词「打折」。',
 },
 decouvrir: {
  breakdown: {
   formula: 'découvrir = dé- + couvrir',
   latin: '拉丁语 dis-（揭开、去掉）+ cooperīre（覆盖）',
   parts: [
    {piece: 'dé-', meaning: '去掉、掀开（反动作）', en: 'dis-'},
    {piece: 'couvrir', meaning: '盖住、覆盖', en: 'cover'},
   ],
  },
  englishLinks: [
   {en: 'discover', note: '一字不差的结构镜像！dis- + cover = dé- + couvrir'},
   {en: 'discovery', note: '对应法语 une découverte（发现）'},
  ],
  memoryImage: '掀开（dé-）上面盖着的布（couvrir），底下藏着的新世界一下子露出来——这就是「发现」。',
  simpleTip: 'couvrir = cover，掀开盖子就是 découvrir = discover！',
 },
 permettre: {
  breakdown: {
   formula: 'permettre = per- + mettre',
   latin: '拉丁语 permittere = per-（穿过）+ mittere（放行）',
   parts: [
    {piece: 'per-', meaning: '穿过、通过', en: 'per-'},
    {piece: 'mettre', meaning: '放出、放行', en: '-mit'},
   ],
  },
  englishLinks: [
   {en: 'permit', note: '完全同源：允许、使能够'},
   {en: 'permission', note: '法语与英语拼写完全一致：许可'},
  ],
  memoryImage: '关卡抬起栏杆，让人或事顺利穿过（per- + mettre）——既指「允许」，也常指客观条件「使……成为可能（permettre de）」。',
  simpleTip: 'permettre à qqn de faire qqch = 允许/使某人能做某事。',
 },
 promettre: {
  breakdown: {
   formula: 'promettre = pro- + mettre',
   latin: '拉丁语 prōmittere = prō-（向前）+ mittere（放出）',
   parts: [
    {piece: 'pro-', meaning: '向前、提前', en: 'pro-'},
    {piece: 'mettre', meaning: '放出、摆出', en: '-mise / -mit'},
   ],
  },
  englishLinks: [
   {en: 'promise', note: '完全同源：法语名词 une promesse 就是英语 promise 的祖先'},
  ],
  memoryImage: '把自己的话提前（pro-）郑重放出去（mettre）摆在桌上——一旦说出口就得兑现，这就是「承诺」。',
  simpleTip: 'pro-（提前）+ mettre（放话）= promise（承诺）。',
 },
 transmettre: {
  breakdown: {
   formula: 'transmettre = trans- + mettre',
   latin: '拉丁语 trānsmittere = trāns-（跨越）+ mittere（发送）',
   parts: [
    {piece: 'trans-', meaning: '跨越、从一方到另一方', en: 'trans-'},
    {piece: 'mettre', meaning: '送出', en: '-mit'},
   ],
  },
  englishLinks: [
   {en: 'transmit', note: '完全同源：传递、转达、传输'},
   {en: 'transmission', note: '法语与英语同形：传承、传输'},
  ],
  memoryImage: '像接力赛传接力棒一样，跨越两人或两代人（trans-）把手里的东西送出去（mettre）：转达口信、传输信号、传承手艺。',
  simpleTip: 'trans-（跨人/跨代）+ mettre（送出）= transmit。',
 },
 prevenir: {
  breakdown: {
   formula: 'prévenir = pré- + venir',
   latin: '拉丁语 praevenīre = prae-（在前面）+ venīre（来）',
   parts: [
    {piece: 'pré-', meaning: '提前、抢先在前面', en: 'pre-'},
    {piece: 'venir', meaning: '来、到达', en: '-vene / -vent'},
   ],
  },
  englishLinks: [
   {en: 'prevent', note: '同源但偏重不同：英语主打「阻止」，法语日常最常用「提前通知/提醒」（Préviens-moi 提前告诉我）', falseFriend: true},
  ],
  memoryImage: '事情还没发生就提前（pré-）跑来（venir）给你打招呼：在口语里是「提前通知一声」，在医学/安全领域是「预防」。',
  simpleTip: '记住日常最常用意思：prévenir qqn = 提前通知某人（不只是 prevent 阻止）。',
 },
 'se souvenir': {
  breakdown: {
   formula: 'se souvenir = se + sou- + venir',
   latin: '拉丁语 subvenīre = sub-（从底下）+ venīre（上来）',
   parts: [
    {piece: 'se', meaning: '给自己', en: 'oneself'},
    {piece: 'sou-', meaning: '从底下、从心底', en: 'sub-'},
    {piece: 'venir', meaning: '来到、浮现', en: '-vene'},
   ],
  },
  englishLinks: [
   {en: 'souvenir', note: '英语直接原样借用法语名词 un souvenir（回忆；纪念品）！'},
  ],
  memoryImage: '一段往事从记忆深处（sou-）缓缓浮上来（venir）回到眼前——所以纪念品叫 souvenir，帮人把旅行记忆勾回来。',
  simpleTip: 'se souvenir DE qqch（一定配 de）= 记得某事；名词 un souvenir = 回忆/纪念品。',
 },
 apercevoir: {
  breakdown: {
   formula: 'apercevoir = a(p)- + per- + cevoir',
   latin: '拉丁语 ad- + percipere（彻底捕捉）',
   parts: [
    {piece: 'a-', meaning: '朝向、开始', en: 'ad-'},
    {piece: 'per-', meaning: '穿透、完全', en: 'per-'},
    {piece: 'cevoir', meaning: '捕捉、接收', en: '-ceive'},
   ],
  },
  englishLinks: [
   {en: 'perceive', note: '同词根 -cevoir ↔ -ceive（recevoir=receive，décevoir=deceive）'},
  ],
  memoryImage: '视线在人群或雾气里一扫，突然「捉到」了一个轮廓（apercevoir 瞥见）；如果反身 s’apercevoir de，就是脑子突然「捉到」真相（意识到）。',
  simpleTip: '看见用 apercevoir（直接接物），意识到用 s’apercevoir de（反身 + de）。',
 },
 recevoir: {
  breakdown: {
   formula: 'recevoir = re- + cevoir',
   latin: '拉丁语 recipere = re-（回来）+ capere（拿取）',
   parts: [
    {piece: 're-', meaning: '收回来', en: 're-'},
    {piece: 'cevoir', meaning: '拿取、承接', en: '-ceive'},
   ],
  },
  englishLinks: [
   {en: 'receive', note: '直接同源：-cevoir ↔ -ceive（收到、接待）'},
   {en: 'receipt / reception', note: '对应法语 reçu（收据）、réception（前台/接待）'},
  ],
  memoryImage: '别人寄来信件或敲响家门，你伸手接进来（recevoir）：收包裹、接消息、在家接待朋友都是它。',
  simpleTip: '看到 -cevoir 就直接连英语 -ceive：recevoir=receive，apercevoir=perceive，décevoir=deceive。',
 },
 decevoir: {
  breakdown: {
   formula: 'décevoir = dé- + cevoir',
   latin: '拉丁语 dēcipere（原意：诱捕、落空）',
   parts: [
    {piece: 'dé-', meaning: '偏离、落空', en: 'de-'},
    {piece: 'cevoir', meaning: '拿取、抓住', en: '-ceive'},
   ],
  },
  englishLinks: [
   {en: 'deceive', note: '同源假朋友！英语是「欺骗」，现代法语则是「令某人失望」（过去分词 déçu = 失望的）', falseFriend: true},
  ],
  memoryImage: '满怀期待伸手去抓，结果抓了个空（dé- + cevoir）——心里一下子落空，也就是「令人失望」。',
  simpleTip: '别按英语 deceive 翻译成欺骗！être déçu(e) = 感到失望。',
 },
 supporter: {
  breakdown: {
   formula: 'supporter = sup- + porter',
   latin: '拉丁语 supportāre = sub-（从底下）+ portāre（扛）',
   parts: [
    {piece: 'sup-', meaning: '从下方', en: 'sub-'},
    {piece: 'porter', meaning: '扛、承受', en: 'port'},
   ],
  },
  englishLinks: [
   {en: 'support', note: '高频假朋友！法语最常用意思是「忍受、受得了」（Je ne supporte pas le bruit 我受不了噪音），表达「支持某人」通常用 soutenir！', falseFriend: true},
  ],
  memoryImage: '想象肩膀底下死命扛着重担（sup- + porter）——扛得住就是「忍受」，扛不住就是 ne plus supporter。',
  simpleTip: '「支持」多用 soutenir；supporter 最常考「忍受、受不了」。',
 },
 expliquer: {
  breakdown: {
   formula: 'expliquer = ex- + pliquer',
   latin: '拉丁语 explicāre = ex-（展开）+ plicāre（折叠）',
   parts: [
    {piece: 'ex-', meaning: '向外、打开', en: 'ex-'},
    {piece: 'pliquer', meaning: '折叠（法语 plier 折）', en: '-ply / fold'},
   ],
  },
  englishLinks: [
   {en: 'explain / explicit', note: '同源：把折叠纠缠在一起的道理一层层「摊平展开」'},
   {en: 'complicate', note: '反义结构！com-（合）+ plicāre（折）= 折成一团 → 法语 compliquer（使复杂）'},
  ],
  memoryImage: '一张叠得皱巴巴的地图看不懂（compliqué 折成一团），你把它一层层向外摊平（ex- + plier），所有人一下子就看明白了（expliquer 解释）。',
  simpleTip: '折成一团 = compliqué（复杂），向外摊平 = expliquer（解释）！',
 },
 melomane: {
  breakdown: {
   formula: 'mélomane = mélo- + -mane',
   latin: '希腊语 mélos（旋律、音乐）+ manía（痴迷、狂热）',
   parts: [
    {piece: 'mélo-', meaning: '旋律、音乐', en: 'melody'},
    {piece: '-mane', meaning: '发烧友、痴迷……的人', en: '-maniac'},
   ],
  },
  englishLinks: [
   {en: 'melody', note: '共享词根 mélo-（旋律）'},
   {en: 'melomaniac', note: '直接同源：音乐发烧友、乐迷'},
  ],
  memoryImage: 'mélo（旋律 melody）+ mane（狂热粉）——听到肖邦前奏曲就眼睛发亮、连脚步都会跟着打拍子的「资深乐迷」。',
  simpleTip: '记住后缀 -mane =「……狂热爱好者」：mélomane（乐迷）、cinéphile/cinémane（影迷）。',
 },
 vacarme: {
  breakdown: {
   formula: 'vacarme ← 荷兰语 wacharme（唉呀不好了！）',
   latin: '15 世纪借自中古荷兰语感叹词 wacharme「哎呀惨了」',
   parts: [
    {piece: 'vacarme', meaning: '人群惊呼引发的一片嘈杂巨响', en: 'uproar / din'},
   ],
  },
  englishLinks: [
   {en: 'uproar / din', note: '意译对应：震耳欲聋的喧闹声、吵翻天的动静'},
  ],
  memoryImage: '楼上又是电钻又是砸墙，吵得楼下住户齐声喊「哎呀我的天（wacharme）！」——这就是形容震天噪音的 un vacarme（quel vacarme! 好吵啊！）。',
  simpleTip: '比 bruit（普通声音）强烈十倍：quel vacarme! = 吵翻天了！',
 },
 'sous-marin': {
  breakdown: {
   formula: 'sous-marin = sous + marin',
   latin: '拉丁语 subtus（在下面）+ marīnus（海的，来自 mare 海）',
   parts: [
    {piece: 'sous', meaning: '在……下面', en: 'sub-'},
    {piece: 'marin', meaning: '海洋的（法语 mer 海）', en: 'marine'},
   ],
  },
  englishLinks: [
   {en: 'submarine', note: '逐块完美镜像！sub- = sous（下面），marine = marin（海的）→ 潜艇'},
  ],
  memoryImage: '儒勒·凡尔纳《海底两万里》里的鹦鹉螺号，就潜行在大海（marin）底下（sous）——sous-marin  literalmente 就是 submarine！',
  simpleTip: '法语 sous- 常常对应英语 sub-：sous-marin = submarine，sous-titre = subtitle。',
 },
 invisible: {
  breakdown: {
   formula: 'invisible = in- + vis- + -ible',
   latin: '拉丁语 invisibilis = in-（不）+ vidēre（看）+ -ibilis（可……的）',
   parts: [
    {piece: 'in-', meaning: '否定：不、无', en: 'in-'},
    {piece: 'vis-', meaning: '看见（与 voir 同根）', en: 'vision / visible'},
    {piece: '-ible', meaning: '能够被……的', en: '-ible'},
   ],
  },
  englishLinks: [
   {en: 'invisible', note: '法语与英语拼写完全一模一样！'},
   {en: 'visible / vision', note: '同根词组，全部来自「看」'},
  ],
  memoryImage: 'in-（不能）+ vis（看见）+ -ible（可被）= 看不见的、隐形的——法语和英语连字母都不用换。',
  simpleTip: '法英同形词，记住法语里词根 vis-（vision / visite / visible）就是 voir（看）的书面词干。',
 },
 bonheur: {
  breakdown: {
   formula: 'bonheur = bon + heur',
   latin: '古法语 bon（好）+ eür（命运、征兆，来自拉丁语 augurium）',
   parts: [
    {piece: 'bon', meaning: '好的', en: 'good / bonus'},
    {piece: 'heur', meaning: '古法语「运气、吉兆」（注意不是 heure 小时！）', en: 'augury / luck'},
   ],
  },
  englishLinks: [
   {en: 'happiness / good fortune', note: '注意：bonheur 里的 heur 不是「小时」，而是古法语「好运」；反义词 malheur（不幸）同理'},
  ],
  memoryImage: '好兆头（bon + heur）降临 = bonheur（幸福、幸运）；坏兆头（mal + heur）= malheur（不幸）；加个 -eux 就变成形容词 heureux（幸福的）！',
  simpleTip: '一条线记四个词：bonheur（幸福）↔ malheur（不幸）→ heureux（开心的）↔ malheureux（难过的）。',
 },
 honnete: {
  breakdown: {
   formula: 'honnête ← 古法语 honeste（ê 上面的 ^ 藏着省掉的 s！）',
   latin: '拉丁语 honestus（体面的、诚实的，来自 honor 荣誉）',
   parts: [
    {piece: 'honn-', meaning: '荣誉、体面（同 honneur）', en: 'hon- (honest)'},
    {piece: 'ê', meaning: '长音符 ^ 纪念历史上脱落的字母 s → honest', en: '-est'},
   ],
  },
  englishLinks: [
   {en: 'honest', note: '把法语 ê 里的「帽子 ^」还原成 s，honnête 瞬间变回 honest！'},
  ],
  memoryImage: '法语的「小帽子 ^」常常等于一个藏起来的 s：forêt=forest，hôpital=hospital，honnête=honest！看到 ê 就悄悄补回 s。',
  simpleTip: 'ê = e + s 魔法规律：honnête → honest；口语常用 pour être honnête（老实说）。',
 },
 pate: {
  breakdown: {
   formula: 'pâte ← 古法语 paste（â 上的 ^ 藏着省掉的 s！）',
   latin: '晚期拉丁语 pasta（面团、糊状物）',
   parts: [
    {piece: 'pâ-', meaning: '把 â 还原成 as → past-', en: 'paste / pasta'},
   ],
  },
  englishLinks: [
   {en: 'paste / pastry / pasta', note: '把 â 里的帽子 ^ 还原成 s：pâte → paste！所以 les pâtes 是意大利面，pâtisserie 是糕点店（pastry）'},
  ],
  memoryImage: '记住 â = as：一块揉好的面团是 la pâte（paste），切成条煮着吃就是复数 les pâtes（pasta），烤成甜点的店叫 la pâtisserie（pastry）！',
  simpleTip: '单数 la pâte = 面团/馅饼皮；复数 les pâtes = 意面；别和 patte（爪子）搞混。',
 },
 foret: {
  breakdown: {
   formula: 'forêt ← 古法语 forest（ê 上的 ^ 藏着字母 s）',
   latin: '中世纪拉丁语 forestis（王室围场外的林地）',
   parts: [
    {piece: 'forê-', meaning: '把 ê 还原成 es → forest', en: 'forest'},
   ],
  },
  englishLinks: [
   {en: 'forest', note: '法语 ^ 还原 s 的教科书代表：forêt → forest'},
  ],
  memoryImage: '法语历史读音中，元音后面的 s 慢慢不发音消失了，文字就在元音头上戴一顶小帽子 ^ 做纪念：forest → forêt。',
  simpleTip: '同类一批秒记：forêt=forest，fête=feast，île=isle，hôpital=hospital，honnête=honest，pâte=paste。',
 },
 recommencer: {
  breakdown: {
   formula: 'recommencer = re- + commencer',
   latin: '前缀 re-（再次）+ commencer（开始）',
   parts: [
    {piece: 're-', meaning: '重新、再次', en: 're-'},
    {piece: 'commencer', meaning: '开始', en: 'commence'},
   ],
  },
  englishLinks: [
   {en: 'recommence / restart', note: '完全同源：re- + commence → 重新开始'},
  ],
  memoryImage: '音乐刚停下两秒，楼上的琴声又「再（re-）开始（commencer）」了——法语前缀 re- 像倒带键，装在无数动词前就能表示「再来一遍」。',
  simpleTip: 're- 家族顺手一串记：recommencer（重头开始）、refaire（重做）、redire（再说一遍）、revoir（再见）。',
 },
 renverser: {
  breakdown: {
   formula: 'renverser = re- + en- + verser',
   latin: '拉丁语 vertere（翻转、转向）',
   parts: [
    {piece: 're- / en-', meaning: '向后、彻底翻转', en: 're-'},
    {piece: 'verser', meaning: '翻转、倾倒', en: 'reverse / invert'},
   ],
  },
  englishLinks: [
   {en: 'reverse / overturn', note: '共享拉丁词根 vert-/vers-（翻转）：reverse、invert、version 都来自同一词根'},
  ],
  memoryImage: '塔丁姐妹烤苹果派时不小心把锅「翻倒（renverser）」了，干脆倒扣着烤——于是就有了经典的 tarte renversée（翻转苹果派）！',
  simpleTip: 'vers- = 转/翻：renverser（打翻、颠倒）、à l’envers（反着、倒过来）。',
 },
 calmement: {
  breakdown: {
   formula: 'calmement = calme + -ment',
   latin: '形容词 calme（平静的）+ 副词后缀 -ment（相当于英语 -ly）',
   parts: [
    {piece: 'calme', meaning: '平静的、冷静的', en: 'calm'},
    {piece: '-ment', meaning: '方式副词后缀（源自拉丁语 mente「以……心态」）', en: '-ly'},
   ],
  },
  englishLinks: [
   {en: 'calmly', note: '逐块对应：calme（calm）+ -ment（-ly）→ 平静地、冷静地'},
  ],
  memoryImage: '法语绝大多数方式副词都等于「阴性形容词 + -ment」，就像英语的「形容词 + -ly」：calme → calmement，vrai → vraiment，lent → lentement。',
  simpleTip: '遇到 -ment 结尾的副词，切掉 -ment 立刻看到原来的形容词！',
 },
 vraiment: {
  breakdown: {
   formula: 'vraiment = vrai + -ment',
   latin: '形容词 vrai（真实的，来自拉丁语 vērus）+ 副词后缀 -ment',
   parts: [
    {piece: 'vrai', meaning: '真实的、真的', en: 'very / verify'},
    {piece: '-ment', meaning: '方式副词后缀', en: '-ly'},
   ],
  },
  englishLinks: [
   {en: 'very / truly', note: '英语 very 其实就借自古法语 verai（真实的）！英语 verify（核实）也共享拉丁词根 vērus'},
  ],
  memoryImage: 'vrai（真实）+ -ment（……地）=「真正地、实在太……了」；日常回答「真的吗？」直接说 Vraiment ? 超级地道。',
  simpleTip: 'vrai（真）+ -ment = vraiment（真的、非常）；别写成 vraiement。',
 },
 emotion: {
  breakdown: {
   formula: 'émotion = é- + motion',
   latin: '拉丁语 ēmovēre = ex-（向外）+ movēre（移动、搅动）',
   parts: [
    {piece: 'é-', meaning: '向外、涌出', en: 'e- / ex-'},
    {piece: 'motion', meaning: '移动、触动', en: 'motion / move'},
   ],
  },
  englishLinks: [
   {en: 'emotion', note: '几乎完全同形（只多一个尖音符 é）：心被外界「搅动起来」就是情绪、感动'},
  ],
  memoryImage: '内心原本平静如水，外界一件事把它向外（é-）拨动（motion）起来，泛起波澜——这就是 une émotion。',
  simpleTip: '记住 é-（出）+ mot-（动）：émotion（感动/情绪）和 émouvoir（打动）一家人。',
 },
 classique: {
  breakdown: {
   formula: 'classique = classe + -ique',
   latin: '拉丁语 classicus（头等的、典范的）',
   parts: [
    {piece: 'class-', meaning: '等级、典范类别', en: 'class'},
    {piece: '-ique', meaning: '形容词后缀（对应英语 -ic）', en: '-ic'},
   ],
  },
  englishLinks: [
   {en: 'classic / classical', note: '后缀规则：法语 -ique 几乎总是直接对应英语 -ic / -ical（musique=music，magique=magic，classique=classic）'},
  ],
  memoryImage: '达到「头等典范（class-）」水平的作品，历经百年依然常听常新——la musique classique（古典音乐）、un classique（经典）。',
  simpleTip: '法语 -ique ↔ 英语 -ic 一键互换：classique、logique、pratique、typique、romantique。',
 },
 original: {
  breakdown: {
   formula: 'original = origine + -al',
   latin: '拉丁语 orīgō（源头、起源，来自 orīrī 升起）',
   parts: [
    {piece: 'origin-', meaning: '源头、最初', en: 'origin'},
    {piece: '-al', meaning: '形容词后缀', en: '-al'},
   ],
  },
  englishLinks: [
   {en: 'original', note: '法语与英语拼写一模一样！不过法语夸人/夸点子 original 时，多指「别出心裁、很有新意」'},
  ],
  memoryImage: '直接从源头（origine）冒出来的第一份创意，既可以是「原版、原作」，也可以夸一个想法「不落俗套、很有个性」。',
  simpleTip: '注意复数阳性是 originaux（-al → -aux 规律，如 journal → journaux）。',
 },
 apero: {
  breakdown: {
   formula: 'apéro ← apéritif（口语截短词）',
   latin: '拉丁语 aperīre（打开 → 餐前「打开胃口」）',
   parts: [
    {piece: 'apér-', meaning: '打开（胃口）', en: 'aperture / aperitif'},
    {piece: '-o', meaning: '法语口语爱用的截短昵称尾音', en: '(clipping)'},
   ],
  },
  englishLinks: [
   {en: 'aperitif', note: '英语 aperitif 借自法语 apéritif（开胃酒）；英语 aperture（光圈/开口）同源'},
  ],
  memoryImage: '下班傍晚六七点，朋友围坐喝杯小酒配橄榄坚果「把胃口打开」——法国人几乎从不说全称 apéritif，一律亲切叫它 l’apéro！',
  simpleTip: 'prendre l’apéro = 饭前小酌聊天，法国社交文化灵魂词。',
 },
 passage: {
  breakdown: {
   formula: 'passage = pass(er) + -age',
   latin: '动词 passer（经过、穿过）+ 名词后缀 -age',
   parts: [
    {piece: 'pass-', meaning: '通过、经过', en: 'pass'},
    {piece: '-age', meaning: '行为或场所名词后缀（-age 结尾多为阳性）', en: '-age'},
   ],
  },
  englishLinks: [
   {en: 'passage', note: '法语与英语拼写完全一样：走廊、通道；书的段落；经过'},
  ],
  memoryImage: '人来人往穿过去（passer）的地方（-age）就是 un passage——巴黎 19 世纪带玻璃顶的「拱廊街」就叫 les passages couverts。',
  simpleTip: '规律：-age 结尾的法语名词绝大多数是阳性（un passage，un voyage，un village；少数例外如 une page / une image / une plage）。',
 },
 descendre: {
  breakdown: {
   formula: 'descendre ← 拉丁语 dēscendere = dē- + scandere',
   latin: '拉丁语 dēscendere（向下攀走、下来）',
   parts: [
    {piece: 'de-', meaning: '向下、离开高处', en: 'de-'},
    {piece: '-scendre', meaning: '攀登、一步步跨（拉丁 scandere）', en: 'ascend / scale'},
   ],
  },
  englishLinks: [
   {en: 'descend', note: '完全同源：de-（向下）+ scend（攀）→ 走下来、下降'},
   {en: 'descendant', note: '顺着族谱往下走的人 → 后代、子孙（法语 un descendant）'},
   {en: 'ascend / escalator', note: '共享拉丁词根 scandere（攀登）：往上攀就是法语 ascenseur（电梯）、escalier（楼梯）、escalader（攀登）'},
  ],
  memoryImage: '拉丁语 scandere 是「一步步跨着攀爬」：往上跨（ad-）得到电梯 ascenseur，往下跨（de-）就是 descendre。法语把「下车」也说成 descendre du bus，就像早年坐马车要一步步踩踏板「走下来」。再把「人往下走」引申成温度、价格往下走，或手把箱子搬下来，全部义项就一脉打通。',
  simpleTip: '助动词铁律：自己往下走／下车（不及物）用 être（je suis descendu du train）；把东西搬下来（及物带直宾）改用 avoir（j’ai descendu les cartons）。',
  derivedCollocations: [
   {
    word: 'une descente',
    pos: '阴性名词',
    intro: 'descendre 的常用派生名词，指下坡路段、下降过程或下车：',
    items: [
     {fr: 'en descente', zh: '在下坡路段'},
     {fr: 'une descente rapide', zh: '迅速下降／俯冲'},
     {fr: 'la descente du train', zh: '下火车'},
     {fr: 'descendre du bus au prochain arrêt', zh: '下一站下公交车'},
    ],
   },
  ],
 },
 'empêcher': {
  breakdown: {
   formula: 'empêcher ← 拉丁语 impedicāre = in- + pedica',
   latin: '晚期拉丁语 impedicāre（用脚镣绊住）← pēs / pedis（脚）',
   parts: [
    {piece: 'em- (in-)', meaning: '套进、加在……上', en: 'im- / in-'},
    {piece: '-pêcher (pedica)', meaning: '脚镣、捕兽脚套（绝不是钓鱼 pêcher！）', en: 'impede / pedal'},
   ],
  },
  englishLinks: [
   {en: 'impede / impediment', note: '正宗同源亲兄弟！拉丁语 in- + ped-（绊住脚）→ 妨碍、阻碍（直接对应法语 empêcher / un empêchement）'},
   {en: 'pedal / pedestrian', note: '共享拉丁词根 pēs / ped-（脚）：脚踩的踏板、步行的行人'},
   {en: 'dispatch', note: '源自反义同根法语词 dépêcher（dé- 解开脚镣 → 赶快、迅速派出）！'},
  ],
  memoryImage: '先避开最大拼写陷阱：empêcher 跟「钓鱼 pêcher」（拉丁语 piscis 鱼）毫无关系！它真正的画面是给脚套上脚镣（in- + pedica）让人迈不开步——「阻止、妨碍」。把前缀 em- 换成相反的 dé-（解开），就立刻得到超高频反义亲兄弟 se dépêcher（解开脚镣 → 赶快）！',
  simpleTip: '一对亲兄弟打包背：empêcher = 套脚镣（阻止，必配 empêcher qn de faire）；se dépêcher = 解脚镣（赶快）！口语高频句：je ne peux pas m’empêcher de…（我忍不住……）。',
  derivedCollocations: [
   {
    word: 'un empêchement',
    pos: '阳性名词',
    intro: '法语请假、改约最地道的词——指突发阻碍或「临时有事」：',
    items: [
     {fr: 'avoir un empêchement', zh: '临时有事／抽不开身'},
     {fr: 'en cas d’empêchement', zh: '如因故不能出席'},
     {fr: 'empêcher quelqu’un de dormir', zh: '吵得某人睡不着'},
     {fr: 'ne pas pouvoir s’empêcher de rire', zh: '忍不住笑出声'},
    ],
   },
  ],
 },
 rendre: {
  breakdown: {
   formula: 'rendre ← 通俗拉丁语 *rendere（由 reddere 受 prendre 影响演变）',
   latin: '拉丁语 reddere = re-（回、还）+ dare（给、交出）',
   parts: [
    {piece: 're-', meaning: '交回、回报、反过来', en: 're-'},
    {piece: '-dre (dare)', meaning: '给、交付（鼻音 n 受 prendre 牵引加入）', en: 'render / data'},
   ],
  },
  englishLinks: [
   {en: 'render', note: '几乎一一对应！英语 render（render useless 使无用、3D render 渲染呈现、render a service 提供帮助）正是从法语 rendre 借去的'},
   {en: 'surrender', note: 'sur-（交出）+ render → 把自己交出去，即「投降」（对应法语 se rendre）'},
   {en: 'rendezvous', note: '直接借自法语命令式 rendez-vous（字面「把你们自己交到那里去」→ 约会、预约）'},
  ],
  memoryImage: '抓住两个核心画面就能通吃 90% 的高频用法：①「交回原处」→ 还书（rendre un livre）、找零（rendre la monnaie）、交卷（rendre sa copie）、帮忙（rendre service）；②「交出结果（= 英语 render）」→ 使人开心（rendre heureux）、呈现画面效果（un rendu）。',
  simpleTip: '避坑两条：①「使某人 + 形容词」用法语 rendre（rendre triste 让人难过），不能直译成 faire triste；② se rendre 后接地点是「前往」（se rendre à la gare），不接地点则是「投降」。',
  derivedCollocations: [
   {
    word: 'un rendu',
    pos: '阳性名词',
    intro: 'rendre 的过去分词名词化，指最终呈现出的效果、渲染图或汇报纪要：',
    items: [
     {fr: 'un compte rendu', zh: '会议纪要、报告、书评'},
     {fr: 'le rendu des couleurs', zh: '色彩呈现效果'},
     {fr: 'rendre la monnaie', zh: '找零钱'},
     {fr: 'rendre visite à quelqu’un', zh: '拜访／看望某人'},
    ],
   },
  ],
 },
 toucher: {
  breakdown: {
   formula: 'toucher ← 古法语 tochier（轻敲、触碰）',
   latin: '源自通俗拉丁语／拟声词根 *tokk-（轻轻一叩）',
   parts: [
    {piece: 'touch-', meaning: '轻敲、触及、落到身上', en: 'touch'},
    {piece: '-er', meaning: '第一组规则动词后缀', en: '(verb)'},
   ],
  },
  englishLinks: [
   {en: 'touch', note: '英语 touch 直接借自古法语 tochier！两门语言共享「触摸、打动、涉及」等绝大多数引申义'},
   {en: 'touché', note: '英语原样借用法语过去分词 touché——原是击剑喊「击中了！」，日常用来承认「被你说中了、一针见血」'},
   {en: 'retouch / untouchable', note: '分别对应法语 retoucher（修图、微调润色）和 intouchable（不可触碰的）'},
  ],
  memoryImage: '一根手指轻轻一碰（touch）：碰到物体表面是「触摸」，碰到人的心坎是「打动（être touché）」，手摸到钞票是「领取工资／补助（toucher un salaire）」，被风暴或停电碰到是「波及（être touché par）」。只要有「触到／落到身上」的感觉，就能顺理成章用 toucher。',
  simpleTip: '辨清加不加 à：toucher un salaire（不加 à）＝ 领工资；ne touche pas à ça（加 à）＝ 别乱动那样东西；toucher à sa fin ＝ 接近尾声。',
  derivedCollocations: [
   {
    word: 'une touche',
    pos: '阴性名词',
    intro: '从「手指轻按一下」引申出键盘按键、画作一笔、风格的一抹韵味：',
    items: [
     {fr: 'appuyer sur une touche', zh: '按一个按键'},
     {fr: 'une touche d’humour', zh: '一丝幽默感'},
     {fr: 'toucher un salaire', zh: '领工资'},
     {fr: 'toucher à sa fin', zh: '接近尾声'},
    ],
   },
  ],
 },
};
