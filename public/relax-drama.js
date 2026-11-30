// Mini French Radio Drama · Episode 01: 《Le voisin du cinquième》 (A2–B1)
// Supports synced scrolling subtitles, dual endings, click-to-seek, warm-up expressions, and inline word lookup.

export function resolveDramaLineId(lines, t) {
 if (!Array.isArray(lines) || !lines.length || !Number.isFinite(t)) return null;
 if (t < lines[0].start) return null;
 const exact = lines.find(l => t >= l.start && t < l.end);
 if (exact) return exact.id;
 let latest = null;
 for (const l of lines) {
  if (t >= l.start) latest = l.id;
  else break;
 }
 return latest;
}

export const DRAMA_EPISODES = [
 {
  id: 'ep01-voisin',
  number: 'EP 01',
  title: 'Le voisin du cinquième',
  titleZh: '五楼的邻居',
  level: 'A2–B1',
  durationLabel: '第一幕 1 分 08 秒 · 双结局各 47 秒',
  premise: '晚上十点半，巴黎老式公寓四楼。头顶传来奇怪的敲击声、歌剧哼唱和一阵锅盖哐当声——楼上那位从不在电梯里说话的神秘先生，到底在忙什么？',
  cast: [
   {id: 'camille', name: 'Camille', role: '四楼住户 · 爱脑补', color: '#1F513F'},
   {id: 'leo', name: 'Léo', role: '来串门的朋友 · 好奇心爆棚', color: '#2E5B7C'},
   {id: 'bernard', name: 'M. Bernard', role: '五楼神秘邻居 · 退休老先生', color: '#8A5630'}
  ],
  warmups: [
   {fr: 'qu’est-ce qu’il fabrique ?', zh: '他在搞什么名堂？', tip: '口语里比 qu’est-ce qu’il fait 更带好奇和吐槽感'},
   {fr: 'n’importe quoi', zh: '瞎说 / 胡扯', tip: '朋友之间互相打趣、拆台时最高频的一句'},
   {fr: 'ça sent le beurre chaud', zh: '闻起来有热黄油味', tip: 'sentir + 名词，表示“闻起来像……”'},
   {fr: 'un chat mélomane', zh: '爱听音乐的小猫', tip: 'mélomane 是“乐迷、古典音乐爱好者”'}
  ],
  audio: {
   status: 'ready',
   sampleSrc: null,
   part1Src: 'audio/drama-ep01-part1.mp3',
   endingASrc: 'audio/drama-ep01-ending-a.mp3',
   endingBSrc: 'audio/drama-ep01-ending-b.mp3'
  },
  // Part 1: Opening scene (67.99s — exact measured master timestamps)
  part1: [
   {id: 'p1-0', speaker: 'sfx', text: '雨夜窗外隐约的车声、温暖轻快的爵士钢琴，接着天花板传来「咚、咚、咚」的节奏声', fr: '', zh: '', start: 0.45, end: 3.75, sample: true},
   {id: 'p1-1', speaker: 'camille', fr: 'Chut ! Attends, Léo… tu entends ça ?', zh: '嘘！等等，Léo……你听见了吗？', start: 4.05, end: 6.69, sample: true},
   {id: 'p1-2', speaker: 'leo', fr: 'Quoi donc ? Le bruit au-dessus de nos têtes ?', zh: '什么呀？咱们头顶上那个动静？', start: 7.27, end: 9.999, sample: true},
   {id: 'p1-3', speaker: 'camille', fr: 'Oui ! Tous les soirs, vers vingt-deux heures trente, ça recommence. On dirait qu’il déplace un éléphant !', zh: '对！每天晚上十点半左右又开始了。听起来简直像在搬一头大象！', start: 10.579, end: 20.389, sample: true},
   {id: 'p1-4', speaker: 'sfx', text: '天花板突然飘来几句跑调却兴高采烈的意大利歌剧哼唱，紧接着「哐当」一声金属锅盖落地旋转', fr: '', zh: '', start: 20.889, end: 25.739, sample: true},
   {id: 'p1-5', speaker: 'leo', fr: 'Oh là là… Et maintenant il chante de l’opéra ? Mais qu’est-ce qu’il fabrique là-haut ?', zh: '天哪……现在他还唱上歌剧了？他在楼上到底搞什么名堂呢？', start: 26.189, end: 31.481, sample: true},
   {id: 'p1-6', speaker: 'camille', fr: 'C’est Monsieur Bernard, le voisin du cinquième. Dans l’ascenseur, il ne dit jamais un mot. Juste un petit signe de tête, très mystérieux.', zh: '那是五楼的 Bernard 先生。在电梯里他从来不说一句话，就轻轻点一下头，神秘得很。', start: 32.101, end: 43.656},
   {id: 'p1-7', speaker: 'leo', fr: 'Tu imagines ? Peut-être qu’il construit une machine secrète dans son salon !', zh: '你想想？说不定他在客厅里造什么秘密机器呢！', start: 44.236, end: 48.235},
   {id: 'p1-8', speaker: 'camille', fr: 'N’importe quoi… Attends, il y a une odeur bizarre dans le couloir. Ça sent le beurre chaud et… la pomme ?', zh: '瞎说……等等，走廊里飘进来一股奇特的香味。闻着像热黄油，还有……苹果？', start: 48.815, end: 59.045},
   {id: 'p1-9', speaker: 'leo', fr: 'Allez, viens ! On monte voir. S’il a besoin d’aide, on est là.', zh: '走吧，去看看！万一他需要帮忙呢，咱们正好在。', start: 59.625, end: 62.389},
   {id: 'p1-10', speaker: 'sfx', text: '两人轻手轻脚走上嘎吱作响的木楼梯，停在五楼 5B 门前', fr: '', zh: '', start: 62.789, end: 66.189}
  ],
  choicePrompt: '你站在五楼 5B 门前，接下来怎么选？',
  endings: [
   {
    id: 'A',
    label: '礼貌敲门，直接打个招呼',
    labelFr: 'Frapper poliment à la porte',
    badge: '结局 A · 深夜甜点派',
    lines: [
     {id: 'ea-0', speaker: 'sfx', text: '轻轻敲门三下，门锁咔哒打开，一股浓郁的焦糖苹果香扑面而来', fr: '', zh: '', start: 0.45, end: 3.45},
     {id: 'ea-1', speaker: 'bernard', fr: 'Bonsoir ! Oh, excusez-moi pour le bruit… Je suis plein de farine, je sais.', zh: '晚上好！哎呀，真抱歉吵到你们了……我知道，我现在满身都是面粉。', start: 3.8, end: 9.24},
     {id: 'ea-2', speaker: 'camille', fr: 'Monsieur Bernard ? Tout va bien ? On a entendu un grand boum tout à l’heure.', zh: 'Bernard 先生？您没事吧？我们刚才听见“哐当”好大一声。', start: 9.82, end: 16.18},
     {id: 'ea-3', speaker: 'bernard', fr: 'C’était mon moule à tarte ! Ma petite-fille arrive à Paris demain matin. J’essaie de retrouver la tarte Tatin de ma grand-mère.', zh: '是我的派盘掉了！我小孙女明天一早来巴黎，我想复刻出我奶奶当年的翻烤苹果塔。', start: 16.76, end: 25.566},
     {id: 'ea-4', speaker: 'leo', fr: 'Et l’opéra alors ? C’était pour faire lever la pâte ?', zh: '那刚才的歌剧呢？是放给面团发酵听的吗？', start: 26.146, end: 28.754},
     {id: 'ea-5', speaker: 'bernard', fr: 'Haha, presque ! Sans musique, on rate toujours le caramel. Tenez, entrez donc goûter une part, elle sort tout juste du four !', zh: '哈哈，差不多！没有音乐，焦糖准会熬砸。来来来，进屋尝一块吧，刚出炉还热乎呢！', start: 29.334, end: 38.313},
     {id: 'ea-6', speaker: 'camille', fr: 'Comme quoi, Léo… les voisins mystérieux cachent parfois le meilleur dessert de l’immeuble.', zh: '你看吧，Léo……神秘邻居家里藏着的，有时候可是整栋楼最好吃的甜点。', start: 38.893, end: 45.384}
    ]
   },
   {
    id: 'B',
    label: '先贴着门缝听两秒再说',
    labelFr: 'Écouter deux secondes derrière la porte',
    badge: '结局 B · 歌剧与逃跑小猫',
    lines: [
     {id: 'eb-0', speaker: 'sfx', text: '门突然从里面“咔哒”拉开，一团毛茸茸的橘白小猫嗖地钻进 Léo 怀里，发出响亮一声「喵呜！」', fr: '', zh: '', start: 0.45, end: 3.65},
     {id: 'eb-1', speaker: 'leo', fr: 'Aïe ! Mais… salut toi ! D’où tu sors, petite boule de poils ?', zh: '哎哟！哇……你好呀小家伙！你这团小毛球从哪儿冒出来的？', start: 3.95, end: 8.68},
     {id: 'eb-2', speaker: 'bernard', fr: 'Chopin ! Reviens ici tout de suite ! Oh, bonsoir… merci de l’avoir attrapé !', zh: '肖邦！快给我回来！啊，晚上好……太感谢你们帮我抓住它了！', start: 9.26, end: 16.021},
     {id: 'eb-3', speaker: 'camille', fr: 'Il s’appelle Chopin ? C’est lui qui faisait tout ce vacarme ?', zh: '它叫肖邦？刚才闹出那么大动静的，原来是它呀？', start: 16.601, end: 23.295},
     {id: 'eb-4', speaker: 'bernard', fr: 'Oui ! Dès que je mets de l’opéra, il saute sur la table de la cuisine et il renverse mes casseroles. Il préfère la musique classique au silence.', zh: '可不是嘛！只要我一放歌剧，它就往厨房餐桌上跳，把我的锅全碰翻了。比起安静，它就爱听古典乐。', start: 23.875, end: 33.797},
     {id: 'eb-5', speaker: 'leo', fr: 'Bon, au moins on sait que ce n’est pas un éléphant au cinquième… juste un chat mélomane.', zh: '行吧，至少现在确认了，五楼养的不是大象……是一只热爱音乐的小猫。', start: 34.377, end: 39.898},
     {id: 'eb-6', speaker: 'bernard', fr: 'Si vous voulez un thé pour vous remettre de vos émotions, Chopin vous invite volontiers !', zh: '要是你们想喝杯茶压压惊，肖邦非常乐意请客哦！', start: 40.478, end: 45.486}
    ]
   }
  ]
 }
];
