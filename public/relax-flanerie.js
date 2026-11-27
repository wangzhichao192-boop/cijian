// 「法国文化漫游 · Flânerie」 — Bite-sized French subtext, Parisian trivia & cinema/chanson moments.
// Every French text supports instant inline word lookup without affecting review schedules.

export const SUBTEXT_CARDS = [
 {
  id: 'sub-1',
  fr: 'C’est pas mal du tout !',
  literal: '字面：一点也不差',
  realMeaning: '真实意思：其实超级棒、我很喜欢！',
  note: '法国人极少用夸张词猛夸，“pas mal” 加个 “du tout” 常常就是五星好评。',
  replyFr: 'Merci, ça me fait vraiment plaisir !',
  replyZh: '谢谢，听你这么说我真开心！'
 },
 {
  id: 'sub-2',
  fr: 'On se tient au courant !',
  literal: '字面：我们彼此通个气',
  realMeaning: '真实意思：大概率只是礼貌收尾，别傻等消息',
  note: '除非对方立刻拿出手机定时间，否则这句话通常约等于中文的“改天一起吃饭”。',
  replyFr: 'Oui, avec plaisir ! On se redit ça.',
  replyZh: '好呀，回头再聊！'
 },
 {
  id: 'sub-3',
  fr: 'C’est… très original.',
  literal: '字面：这非常别出心裁',
  realMeaning: '真实意思：我有点看不懂 / 实在夸不出口，但要保持礼貌',
  note: '关键在前面那半秒停顿！如果声音微微上扬带犹豫，90% 是在委婉吐槽。',
  replyFr: 'Haha, tu peux être honnête, je ne vais pas me vexer.',
  replyZh: '哈哈，你实话实说就行，我不会生气的。'
 },
 {
  id: 'sub-4',
  fr: 'J’arrive dans cinq minutes !',
  literal: '字面：我五分钟后就到',
  realMeaning: '真实意思：我刚准备穿鞋，至少还要十五分钟',
  note: '巴黎约会的经典“法式五分钟”，尤其是在换乘地铁或者等公交的路上。',
  replyFr: 'Pas de souci, je t’attends au café au coin de la rue.',
  replyZh: '没事，我在街角咖啡馆等你。'
 },
 {
  id: 'sub-5',
  fr: 'Ce n’est pas donné.',
  literal: '字面：这不是白送的',
  realMeaning: '真实意思：太贵了吧！',
  note: '逛巴黎玛黑区小店或看账单时的高频地道表达，比直说 “c’est trop cher” 更有法味。',
  replyFr: 'C’est vrai, mais la qualité a l’air solide.',
  replyZh: '确实不便宜，不过质量看着挺扎实。'
 },
 {
  id: 'sub-6',
  fr: 'Si tu veux…',
  literal: '字面：如果你愿意的话',
  realMeaning: '真实意思：我其实不太想去，但懒得跟你争了',
  note: '语气温柔上扬是真的随你；如果声音平平落下去，说明对方心里在默默叹气。',
  replyFr: 'Attends, tu préfères qu’on fasse autre chose ?',
  replyZh: '等等，你是不是更想换个安排？'
 },
 {
  id: 'sub-7',
  fr: 'Ça va, merci. Et toi ?',
  literal: '字面：挺好的谢谢，你呢？',
  realMeaning: '真实意思：标准问候开场白，对方并不是真想听你讲半小时烦恼',
  note: '在法语里 “Ça va ?” 既是问好也是回应，熟人之间可以吐吐槽，点头之交一般回个 “Ça va bien, et toi ?”。',
  replyFr: 'Ça va, un peu fatigué mais content d’être vendredi !',
  replyZh: '还行，有点累不过终于周五了！'
 },
 {
  id: 'sub-8',
  fr: 'Il fait un peu frais ce matin.',
  literal: '字面：今天早上有点凉爽',
  realMeaning: '真实意思：冻得直哆嗦，围巾没白带',
  note: '法语特别擅长“往轻了说”（la litote）：用 “un peu frais” 形容寒风刺骨，自带一种淡定幽默。',
  replyFr: 'Un peu frais ? Je ne sens plus mes doigts !',
  replyZh: '叫“有点凉”？我手指都快没知觉了！'
 }
];

export const PARIS_TRIVIA = [
 {
  id: 'city-1',
  kicker: 'MÉTRO · 11 号线',
  title: 'Arts et Métiers · 藏在地底的铜皮潜艇',
  fr: 'En descendant sur le quai de la ligne 11 à Arts et Métiers, on a l’impression d’entrer dans le sous-marin de Jules Verne.',
  zh: '走下巴黎地铁 11 号线 Arts et Métiers 站台，会瞬间以为自己闯进了儒勒·凡尔纳的鹦鹉螺号潜艇。',
  detail: '整座站台被铆钉红铜板和圆形舷窗包裹，天花板还挂着巨型齿轮——由比利时漫画家 François Schuiten 设计，呼应地面上的法国国立工艺博物馆。'
 },
 {
  id: 'city-2',
  kicker: 'LA SEINE · 四百年风景',
  title: 'Les bouquinistes · 塞纳河畔的墨绿旧书箱',
  fr: 'Le long de la Seine, des centaines de boîtes vert foncé s’ouvrent chaque matin comme une immense bibliothèque à ciel ouvert.',
  zh: '沿着塞纳河岸，几百只墨绿色铁箱每天清晨掀开盖子，就像一座巨大的露天图书馆。',
  detail: '这些旧书箱统一漆成经典“巴黎绿”（vert wagon），书商不用交租金，但必须每周至少开门四天、保持外观整洁，如今已是世界非物质文化遗产。'
 },
 {
  id: 'city-3',
  kicker: 'SAVOIR-VIVRE · 社交暗号',
  title: '进门先说 Bonjour，比微笑更重要',
  fr: 'En France, entrer dans une boulangerie sans dire « Bonjour » ressemble presque à couper la parole à quelqu’un.',
  zh: '在法国，走进面包店不先说一句 “Bonjour”，几乎等同于粗鲁地打断别人说话。',
  detail: '哪怕你只是买一根 1.2 欧元的法棍、哪怕店里排着长队，先跟店主对上眼神道一声 Bonjour，整场对话的气氛就会立刻温柔下来。'
 },
 {
  id: 'city-4',
  kicker: 'ARCHITECTURE · 雨天避难所',
  title: 'Les passages couverts · 十九世纪的玻璃穹顶拱廊',
  fr: 'Quand il pleut à Paris, on peut traverser tout un quartier à l’abri sous les verrières des anciens passages couverts.',
  zh: '巴黎下雨的时候，可以钻进古老的玻璃顶拱廊街，一滴雨不淋地穿过整片街区。',
  detail: '比如 Galerie Vivienne 和 Passage Jouffroy，马赛克花砖、老式书店和茶馆挤在柔和天光下，是现代购物中心的曾祖父。'
 },
 {
  id: 'city-5',
  kicker: 'VIE QUOTIDIENNE · 傍晚六点半',
  title: 'L’apéro · 比正餐更松弛的黄金一小时',
  fr: 'En fin de journée, on se retrouve pour l’apéro : un verre, quelques olives et le plaisir de refaire le monde sans regarder sa montre.',
  zh: '傍晚收工后大家约一场餐前酒：一杯饮品、几颗橄榄，不看表地天南海北乱聊。',
  detail: 'Apéro 是 apéritif 的缩写。有时候聊得太开心，桌上顺手添点奶酪、法棍和火腿，就自然演变成 “apéro dînatoire”（直接吃成晚饭）。'
 },
 {
  id: 'city-6',
  kicker: 'MÉTRO · 地下迷宫',
  title: 'Châtelet – Les Halles · 永远多走五分钟的换乘宇宙',
  fr: 'À Châtelet – Les Halles, il vaut mieux suivre les panneaux calmement : le quai suivant se trouve parfois au bout d’un long tapis roulant.',
  zh: '在 Châtelet – Les Halles 换乘最好稳住心态跟着牌子走：下一条线的站台，可能藏在一条漫长的自动人行道尽头。',
  detail: '它是欧洲最大的地下轨道交通枢纽，汇聚 5 条地铁和 3 条 RER 快线，巴黎人常开玩笑说“在 Châtelet 换乘能凑够半天微信步数”。'
 }
];

export const CINEMA_CHANSON = [
 {
  id: 'art-1',
  kind: '电影台词',
  work: 'Le Fabuleux Destin d’Amélie Poulain（天使爱美丽 · 2001）',
  fr: 'Sans toi, les émotions d’aujourd’hui ne seraient que la peau morte des émotions d’autrefois.',
  zh: '没有你，良辰美景更与何人说（直译：今日的情感只是往日情感褪下的空壳）。',
  note: '玻璃人老画家对艾米丽说的话。“ne… que” 表“仅仅是”，把诗意讲得又轻又准。'
 },
 {
  id: 'art-2',
  kind: '香颂切片',
  work: 'Joe Dassin · Les Champs-Élysées（1969）',
  fr: 'Au soleil, sous la pluie, à midi ou à minuit, il y a tout ce que vous voulez aux Champs-Élysées.',
  zh: '晴天也好，下雨也罢，无论正午还是午夜，香榭丽舍大街应有尽有。',
  note: '节奏明快得像在塞纳河边踩着步点散步，几乎每个学法语的人都能哼出这句副歌。'
 },
 {
  id: 'art-3',
  kind: '文学经典',
  work: 'Antoine de Saint-Exupéry · Le Petit Prince（小王子 · 1943）',
  fr: 'On ne voit bien qu’avec le cœur. L’essentiel est invisible pour les yeux.',
  zh: '只有用心才能看清。真正重要的东西，用眼睛是看不见的。',
  note: '狐狸送给小王子的秘密。词汇全是 A1–A2 基础词，组合起来却有穿透时间的力量。'
 },
 {
  id: 'art-4',
  kind: '香颂切片',
  work: 'Édith Piaf · La Vie en rose（玫瑰人生 · 1947）',
  fr: 'Quand il me prend dans ses bras, il me parle tout bas, je vois la vie en rose.',
  zh: '当他把我拥入怀中，在我耳边轻声细语，我眼里整个世界都成了玫瑰色。',
  note: '“voir la vie en rose” 早已融入日常法语，用来形容“看世界充满希望、满眼幸福”。'
 },
 {
  id: 'art-5',
  kind: '电影台词',
  work: 'Intouchables（触不可及 · 2011）',
  fr: 'Pas de bras, pas de chocolat.',
  zh: '没胳膊，没巧克力。（法国经典黑色幽默双关梗）',
  note: '片中 Driss 用这句法国人人都懂的老笑话打破沉重气氛，用来调侃“条件不够就别想拿奖励”，也是法语幽默直率感的缩影。'
 },
 {
  id: 'art-6',
  kind: '香颂切片',
  work: 'Zaz · Je veux（2010）',
  fr: 'Je veux d’l’amour, d’la joie, de la bonne humeur, ce n’est pas votre argent qui f’ra mon bonheur.',
  zh: '我想要爱、喜悦和好心情，你们的金钱换不来我的幸福。',
  note: '注意口语吞音 “d’l’amour / f’ra”——真实法国街头唱歌和聊天时，非重读的 e 常常轻快省掉！'
 }
];
