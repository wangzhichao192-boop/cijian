/**
 * Curated French Synonym & Confusable Contrast Tables (相关词辨析).
 * Each group provides concise, decisive core distinctions so learners
 * grasp nuance instead of memorizing overlapping Chinese glosses.
 */

export const CONTRAST_GROUPS = [
 {
  id: 'inonder-noyer-submerger',
  title: '「淹没／填满」相关词辨析',
  items: [
   {fr: 'inonder', zh: '淹没；大量涌入', diff: '大量液体（或阳光、消息、商品）如波浪般涌入并覆盖'},
   {fr: 'noyer', zh: '淹死、溺水；淹没', diff: '强调完全浸入水中，常涉及窒息或情感吞没'},
   {fr: 'submerger', zh: '淹没、压倒', diff: '强调从上方完全没顶、数量或情绪大到无法招架'},
   {fr: 'remplir', zh: '填满、装满', diff: '中性词，只表示把容器/表格填满，不强调过量溢出'},
  ],
 },
 {
  id: 'entretenir-maintenir-garder',
  title: '「维护／保持／保存」相关词辨析',
  items: [
   {fr: 'entretenir', zh: '维护、维持；交谈', diff: '靠持续投入照料使事物不衰败（花园、关系、设备）'},
   {fr: 'maintenir', zh: '维持、坚持', diff: '强调顶住变化或压力，让原状态/决定不变'},
   {fr: 'garder', zh: '保留、看守', diff: '留在身边不放手、照看孩子或保守秘密'},
   {fr: 'conserver', zh: '保存、保鲜', diff: '防止变质或流失，常用于食物、档案、传统'},
  ],
 },
 {
  id: 'obtenir-recevoir-gagner',
  title: '「获得／收到／赢得」相关词辨析',
  items: [
   {fr: 'obtenir', zh: '获得、取得', diff: '常通过申请、努力或协商拿到结果（签证、许可、学位）'},
   {fr: 'recevoir', zh: '收到、接待', diff: '被动接收别人寄来或给予的东西（信件、礼物、客人）'},
   {fr: 'gagner', zh: '赢得、赚取', diff: '靠竞争获胜（比赛）或劳动挣钱（工资）'},
   {fr: 'remporter', zh: '夺得、赢得', diff: '偏书面，强调在竞赛中把奖项/胜利「带走」'},
  ],
 },
 {
  id: 'voir-regarder-apercevoir',
  title: '「看／看见／瞥见」相关词辨析',
  items: [
   {fr: 'voir', zh: '看见、见到', diff: '视觉结果，强调视线里出现了某物或某人'},
   {fr: 'regarder', zh: '注视、观看', diff: '有意识地把目光投向对象（看电影、看风景）'},
   {fr: 'apercevoir', zh: '瞥见、隐约看到', diff: '在远处或瞬间突然注意到；s’apercevoir de 表「意识到」'},
   {fr: 'observer', zh: '观察、遵守', diff: '细致、持续地查看细节，或遵守规则'},
  ],
 },
 {
  id: 'entendre-ecouter',
  title: '「听见／倾听」相关词辨析',
  items: [
   {fr: 'entendre', zh: '听见、听说', diff: '声音自然传进耳朵的结果（对应 voir）'},
   {fr: 'écouter', zh: '听、倾听', diff: '主动集中注意力去听（对应 regarder）'},
  ],
 },
 {
  id: 'savoir-connaitre',
  title: '「知道／认识」相关词辨析',
  items: [
   {fr: 'savoir', zh: '知道、会做', diff: '接事实/从句/不定式：知道某事或掌握技能（savoir nager）'},
   {fr: 'connaître', zh: '认识、熟悉', diff: '只接名词：认识某人、去过某地、熟悉某作品或领域'},
  ],
 },
 {
  id: 'porter-apporter-emporter-amener',
  title: '「带来／带走（人 vs 物）」相关词辨析',
  items: [
   {fr: 'apporter', zh: '带来（物）', diff: '带「能拿在手里的物品」到说话人这边'},
   {fr: 'emporter', zh: '带走（物）', diff: '把物品带离此地（à emporter = 打包带走）'},
   {fr: 'amener', zh: '带来（人/动物）', diff: '领「能自己走的人或动物」过来'},
   {fr: 'emmener', zh: '带走（人/动物）', diff: '把人或动物带离此地去别处'},
  ],
 },
 {
  id: 'partir-quitter-laisser-sortir',
  title: '「离开／出去／留下」相关词辨析',
  items: [
   {fr: 'partir', zh: '出发、离开', diff: '不及物动词，后面不直接加地点，常用 partir de / pour'},
   {fr: 'quitter', zh: '离开、辞去', diff: '及物动词，必须直接接宾语（quitter Paris / son travail）'},
   {fr: 'sortir', zh: '出去；拿出', diff: '强调从室内/封闭空间走到外面'},
   {fr: 'laisser', zh: '留下、让', diff: '把人或物留在原地，或允许某事发生'},
  ],
 },
 {
  id: 'rentrer-retourner-revenir-rendre',
  title: '「回／还」四兄弟辨析',
  items: [
   {fr: 'revenir', zh: '回来', diff: '回到「说话人现在所在的地方」'},
   {fr: 'retourner', zh: '回去', diff: '回到「说话人不在的那个地方」'},
   {fr: 'rentrer', zh: '回家、返校、归国', diff: '专指回到自己的家、校园或祖国'},
   {fr: 'rendre', zh: '归还；使变得', diff: '及物动词：把借的东西还给别人，或 rendre + 形容词'},
  ],
 },
 {
  id: 'trouver-chercher-decouvrir',
  title: '「找／找到／发现」相关词辨析',
  items: [
   {fr: 'chercher', zh: '寻找、去接', diff: '强调寻找的过程（还没找到），本身不含「for」直接接宾语'},
   {fr: 'trouver', zh: '找到；觉得', diff: '强调找到的结果，也常表主观评价（je trouve que…）'},
   {fr: 'retrouver', zh: '找回、重逢', diff: '重新找到丢失之物，或约好地点与人汇合'},
   {fr: 'découvrir', zh: '发现、揭开', diff: '第一次揭开未知事物（新地方、新秘密、新餐厅）'},
  ],
 },
 {
  id: 'dire-parler-raconter-expliquer',
  title: '「说／讲／叙述／解释」相关词辨析',
  items: [
   {fr: 'dire', zh: '说、告诉', diff: '强调说出的具体内容，常接宾语或 que 从句'},
   {fr: 'parler', zh: '说话、交谈', diff: '强调开口交流的行为或使用的语言（parler français / de）'},
   {fr: 'raconter', zh: '讲述、讲故事', diff: '按先后顺序把一件事或故事娓娓道来'},
   {fr: 'expliquer', zh: '解释、说明', diff: '把复杂原因或规则摊开讲清楚'},
  ],
 },
 {
  id: 'attendre-esperer-souhaiter',
  title: '「等待／希望／祝愿」相关词辨析',
  items: [
   {fr: 'attendre', zh: '等待（非参加！）', diff: '假朋友！不是英语 attend，直接接等待的人/车，无需 for'},
   {fr: 'espérer', zh: '希望、期盼', diff: '对未来抱有比较现实的期待，直陈式居多'},
   {fr: 'souhaiter', zh: '祝愿、想要', diff: '更礼貌客气地表达愿望或祝福（je vous souhaite…）'},
  ],
 },
 {
  id: 'demander-poser-interroger',
  title: '「问／要求」相关词辨析',
  items: [
   {fr: 'demander', zh: '请求；询问', diff: '中性礼貌，不像英语 demand 那么强硬；常接 quelque chose à qqn'},
   {fr: 'poser', zh: '提出（问题）', diff: '法语说「提问题」固定用 poser une question，不说 demander une question'},
   {fr: 'interroger', zh: '盘问、提问考核', diff: '较正式，老师课堂提问、记者采访或警方讯问'},
  ],
 },
 {
  id: 'commencer-debuter-reprendre',
  title: '「开始／重启」相关词辨析',
  items: [
   {fr: 'commencer', zh: '开始', diff: '最通用，可及物也可不及物（commencer à + inf.）'},
   {fr: 'débuter', zh: '首次登场、起步', diff: '多用于职业生涯、课程、活动刚刚起步，通常不及物'},
   {fr: 'reprendre', zh: '重新开始、恢复', diff: '中断之后接着再开始（reprendre le travail）'},
  ],
 },
 {
  id: 'finir-terminer-achever-cesser',
  title: '「结束／完成／停止」相关词辨析',
  items: [
   {fr: 'finir', zh: '结束、做完', diff: '日常最高频，强调到达终点（finir de + inf.）'},
   {fr: 'terminer', zh: '完成、终结', diff: '略正式，强调把一整个流程完整画上句号'},
   {fr: 'achever', zh: '彻底完成、收尾', diff: '书面语，强调最后冲刺收官，带「圆满收尾」感'},
   {fr: 'cesser', zh: '停止、中断', diff: '只指动作不再继续，不一定已经做完（cesser de pleuvoir）'},
  ],
 },
 {
  id: 'penser-croire-reflechir-imaginer',
  title: '「想／相信／思考／想象」相关词辨析',
  items: [
   {fr: 'penser', zh: '认为；想念', diff: 'penser que（认为）与 penser à（惦记、想到）都很常用'},
   {fr: 'croire', zh: '相信、以为', diff: '侧重主观信任或推测，语气比 penser 更带「信以为真」'},
   {fr: 'réfléchir', zh: '认真思考、反思', diff: '像光反射一样反复琢磨（réfléchir à un problème）'},
   {fr: 'imaginer', zh: '想象、设想', diff: '在脑海里构建出画面或假设情景'},
  ],
 },
 {
  id: 'habiter-vivre-loger',
  title: '「居住／生活」相关词辨析',
  items: [
   {fr: 'habiter', zh: '居住在（某地址）', diff: '专指住址所在（可直接接城市或用 à / dans）'},
   {fr: 'vivre', zh: '生活、活着', diff: '范围大得多，包括生活方式、生存状态和人生经历'},
   {fr: 'loger', zh: '暂住、寄宿', diff: '强调住宿安排或临时借住（loger chez un ami）'},
  ],
 },
 {
  id: 'acheter-payer-couter-depenser',
  title: '「买／付钱／花费」相关词辨析',
  items: [
   {fr: 'acheter', zh: '购买', diff: '强调交易动作本身：把东西买下来'},
   {fr: 'payer', zh: '付款、支付', diff: '强调掏钱结账（直接接商品或金额，不必加 for）'},
   {fr: 'coûter', zh: '值……钱、花费', diff: '主语通常是「商品/事情」（ça coûte 10 euros）'},
   {fr: 'dépenser', zh: '花掉、消费', diff: '主语是「人」，强调把钱/精力花出去消耗掉'},
  ],
 },
 {
  id: 'monter-augmenter-elever',
  title: '「上升／增加／提高」相关词辨析',
  items: [
   {fr: 'monter', zh: '上去、上涨', diff: '最贴近空间位移（上楼、上车），也可指温度/物价上升'},
   {fr: 'augmenter', zh: '增加、上涨', diff: '专指数量、价格、比例、工资的数值变大'},
   {fr: 'élever', zh: '抬高；抚养', diff: '把位置或水平往上抬，也专指抚养孩子或饲养动物'},
  ],
 },
 {
  id: 'descendre-baisser-diminuer-reduire',
  title: '「下降／降低／减少」相关词辨析',
  items: [
   {fr: 'descendre', zh: '下来、下车', diff: '空间位移向下（下楼、下车），也可指温度下降'},
   {fr: 'baisser', zh: '降低、调低', diff: '把声音、价格、头、视线往下压低'},
   {fr: 'diminuer', zh: '减少、减弱', diff: '数量或强度自然变小（可及物也可不及物）'},
   {fr: 'réduire', zh: '缩减、压低', diff: '主动有意识地把体积、成本或开支压缩到更小'},
  ],
 },
 {
  id: 'changer-modifier-transformer-remplacer',
  title: '「改变／修改／改造／替换」相关词辨析',
  items: [
   {fr: 'changer', zh: '改变；更换', diff: '最通用：changer de + 无冠词名词 表「换一个」'},
   {fr: 'modifier', zh: '修改、微调', diff: '保留主体框架，只调整局部细节（计划、设置、文本）'},
   {fr: 'transformer', zh: '彻底改造、转变', diff: '脱胎换骨地改变外观或性质（trans- + forme）'},
   {fr: 'remplacer', zh: '取代、顶替', diff: '用新的人或物坐到原来那个位置上（re- + place）'},
  ],
 },
 {
  id: 'perdre-manquer-rater-echouer',
  title: '「丢失／错过／失败」相关词辨析',
  items: [
   {fr: 'perdre', zh: '丢失、输掉、浪费', diff: '把原本拥有的东西弄丢，或在比赛里输掉'},
   {fr: 'manquer', zh: '缺少；错过；想念', diff: 'manquer de（缺），manquer le train（错过车），tu me manques（我想你）'},
   {fr: 'rater', zh: '搞砸、没赶上', diff: '口语高频，强调没成功或错过机会（rater son examen）'},
   {fr: 'échouer', zh: '失败、落榜', diff: '偏正式，强调努力后未达标（échouer à un examen）'},
  ],
 },
 {
  id: 'aider-soutenir-accompagner',
  title: '「帮助／支持／陪伴」相关词辨析',
  items: [
   {fr: 'aider', zh: '帮助、搭把手', diff: '最直接实用，帮别人完成具体任务（aider à + inf.）'},
   {fr: 'soutenir', zh: '支持、支撑', diff: '像从底下托住一样，偏重精神、经济或结构上的长期支撑'},
   {fr: 'accompagner', zh: '陪伴、护送', diff: '和某人一路同行或给主菜/歌声配搭'},
  ],
 },
 {
  id: 'craindre-redouter-inquieter',
  title: '「害怕／担忧」相关词辨析',
  items: [
   {fr: 'craindre', zh: '害怕、担心', diff: '较正式，对可能发生的坏结果感到畏惧'},
   {fr: 'redouter', zh: '深感担忧、惧怕', diff: '语气比 craindre 更重，常指预见到棘手局面'},
   {fr: 's’inquiéter', zh: '担心、焦虑', diff: '日常高频，强调心里放不下、坐立不安'},
  ],
 },
 {
  id: 'utiliser-employer-servir',
  title: '「使用／利用」相关词辨析',
  items: [
   {fr: 'utiliser', zh: '使用、利用', diff: '最通用清晰，适用于工具、软件、方法、资源'},
   {fr: 'employer', zh: '雇用；使用（词语）', diff: '多用于雇用员工，或书面语里「使用某个词/方法」'},
   {fr: 'se servir de', zh: '使用、借助', diff: '非常地道的日常表达，强调拿手头工具来办事'},
  ],
 },
 {
  id: 'essayer-tenter-gouter',
  title: '「尝试／品尝」相关词辨析',
  items: [
   {fr: 'essayer', zh: '尝试；试穿', diff: '日常首选：试一试方法（essayer de + inf.）或试穿衣服'},
   {fr: 'tenter', zh: '试图；诱惑', diff: '更带挑战或冒险色彩（tenter sa chance 碰运气）'},
   {fr: 'goûter', zh: '品尝', diff: '专门用于用舌头尝味道（食物、酒、菜肴）'},
  ],
 },
 {
  id: 'montrer-indiquer-presenter',
  title: '「展示／指出／介绍」相关词辨析',
  items: [
   {fr: 'montrer', zh: '展示、指给……看', diff: '直接把东西亮出来让人看见，或示范怎么做'},
   {fr: 'indiquer', zh: '指出、标明', diff: '提供明确信息、方向、时间或数据（如路标、指南）'},
   {fr: 'présenter', zh: '介绍、呈现', diff: '把人介绍给彼此，或在正式场合展示方案/证件'},
  ],
 },
 {
  id: 'connaitre-reconnaitre-ignorer',
  title: '「认出／不知道」相关词辨析',
  items: [
   {fr: 'reconnaître', zh: '认出；承认', diff: '再一次认出熟悉面孔，或坦承某个事实/错误'},
   {fr: 'ignorer', zh: '不知道；忽视', diff: '法语里首先常指「完全不知情」，其次才是「故意不理睬」'},
  ],
 },
 {
  id: 'bruit-son-voix-vacarme',
  title: '「声音／噪音／巨响」相关词辨析',
  items: [
   {fr: 'bruit', zh: '声音、声响、噪音', diff: '最日常，指物体发出的响动或令人心烦的杂音'},
   {fr: 'son', zh: '音色、声音信号', diff: '偏中性或声学/音乐层面（钢琴音色、电视音量）'},
   {fr: 'voix', zh: '人声、嗓音、选票', diff: '专指人发出的声音或投票表态'},
   {fr: 'vacarme', zh: '震耳喧哗、吵闹声', diff: '比 bruit 强烈得多，指震天响的吵闹或刺耳声浪'},
  ],
 },
 {
  id: 'temps-heure-moment-duree',
  title: '「时间／时刻／时长」相关词辨析',
  items: [
   {fr: 'temps', zh: '时间；天气；时态', diff: '抽象总概念（avoir le temps），也指天气和语法时态'},
   {fr: 'heure', zh: '小时；点钟', diff: '钟表上的具体时刻（quelle heure）或 60 分钟单位'},
   {fr: 'moment', zh: '时刻、片刻', diff: '某一小段具体时光（un bon moment / en ce moment）'},
   {fr: 'durée', zh: '持续时间、时长', diff: '强调从开始到结束有多久（电影时长、合同期限）'},
  ],
 },
 {
  id: 'endroit-lieu-place-espace',
  title: '「地方／场所／位置／空间」相关词辨析',
  items: [
   {fr: 'endroit', zh: '地方、处所', diff: '口语最亲切，指某个具体点位或好去处'},
   {fr: 'lieu', zh: '地点、场所', diff: '略正式，常用于固定搭配（avoir lieu 举行、sur les lieux 现场）'},
   {fr: 'place', zh: '广场；座位；空位', diff: '指城市广场、车/影院座位，或「腾出地方」'},
   {fr: 'espace', zh: '空间、间距；太空', diff: '强调三维容积或开阔余地（espace vert 绿地）'},
  ],
 },
 {
  id: 'voyage-trajet-parcours-chemin',
  title: '「旅行／路程／路线／道路」相关词辨析',
  items: [
   {fr: 'voyage', zh: '旅行、远行', diff: '整趟出门旅游或出差经历'},
   {fr: 'trajet', zh: '行程、通勤路程', diff: '专指从 A 点到 B 点的一段交通路程（通勤 30 分钟）'},
   {fr: 'parcours', zh: '路线；人生/学业履历', diff: '穿过的整条路径，常引申指个人成长或职业轨迹'},
   {fr: 'chemin', zh: '小路、去路、方向', diff: '乡间小径或「去某处的路」（en chemin 在路上）'},
  ],
 },
 {
  id: 'travail-emploi-metier-poste',
  title: '「工作／职业／手艺／岗位」相关词辨析',
  items: [
   {fr: 'travail', zh: '工作、劳动、作业', diff: '最宽泛：上班、具体任务、学生功课都算 travail'},
   {fr: 'emploi', zh: '受雇工作、就业岗位', diff: '偏经济与社保语境（chercher un emploi 找工作）'},
   {fr: 'métier', zh: '职业、行当、手艺', diff: '强调需要专业技能或长期从事的行业（医生、面包师）'},
   {fr: 'poste', zh: '职位、具体空缺（阳性）', diff: '公司组织架构里的某一个具体位置（un poste de…）'},
  ],
 },
 {
  id: 'prix-cout-tarif-frais',
  title: '「价格／成本／价目／费用」相关词辨析',
  items: [
   {fr: 'prix', zh: '价格；奖项', diff: '商品标价最常用，也指文学/电影奖项'},
   {fr: 'coût', zh: '成本、代价', diff: '偏经济与抽象评估（le coût de la vie 生活成本）'},
   {fr: 'tarif', zh: '价目表、统一费率', diff: '按档次制定的官方收费标准（学生票 tarif réduit）'},
   {fr: 'frais', zh: '开支、杂费（复数）', diff: '常复数使用，指配套花费（les frais d’entretien 维护费）'},
  ],
 },
 {
  id: 'an-annee-jour-journee',
  title: '「an/année · jour/journée」成对辨析',
  items: [
   {fr: 'jour', zh: '天（计数单位）', diff: '和数字、频率搭配，强调客观计数（trois jours / tous les jours）'},
   {fr: 'journée', zh: '一整天（过程体验）', diff: '强调白天这段时间的全过程与感受（bonne journée / toute la journée）'},
   {fr: 'an', zh: '年（年龄与计数）', diff: '和数字直接连用（vingt ans / deux ans）'},
   {fr: 'année', zh: '一整年（内容跨度）', diff: '强调这一年里的经历或特定年度（bonne année / année scolaire）'},
  ],
 },
 {
  id: 'nouveau-neuf-recent-moderne',
  title: '「新的／崭新的／近期的」相关词辨析',
  items: [
   {fr: 'nouveau', zh: '新的、又一个的', diff: '对你而言是新的/换了一个（即使东西本身是二手的）'},
   {fr: 'neuf', zh: '全新的、刚出厂的', diff: '物理上没用过、崭新出厂的（通常放在名词后）'},
   {fr: 'récent', zh: '最近的、不久前的', diff: '只强调发生时间离现在很近'},
   {fr: 'moderne', zh: '现代的、新潮的', diff: '强调风格、技术或观念符合当代标准'},
  ],
 },
 {
  id: 'vieux-ancien-age',
  title: '「老的／旧的／从前的」相关词辨析',
  items: [
   {fr: 'vieux', zh: '年老的、破旧的', diff: '最日常，形容年纪大、物品用久或多年老友'},
   {fr: 'ancien', zh: '从前的；古老的', diff: '在名词前表「前任/从前的」，在名词后表「古代的/古董」'},
   {fr: 'âgé', zh: '上了年纪的', diff: '礼貌客气地形容人年长（une personne âgée）'},
  ],
 },
 {
  id: 'bon-bien-meilleur-mieux',
  title: '「好 vs 更好（形容词 vs 副词）」辨析',
  items: [
   {fr: 'bon', zh: '好的、好吃的（形容词）', diff: '修饰名词，比较级是 meilleur'},
   {fr: 'bien', zh: '好地、很（副词）', diff: '修饰动词或形容词，比较级是 mieux'},
   {fr: 'meilleur', zh: '更好的（形容词）', diff: 'bon 的比较级，切忌说 plus bon'},
   {fr: 'mieux', zh: '更好地（副词）', diff: 'bien 的比较级，切忌说 plus bien'},
  ],
 },
 {
  id: 'bizarre-etrange-curieux-drole',
  title: '「奇怪／古怪／有趣」相关词辨析',
  items: [
   {fr: 'bizarre', zh: '古怪的、反常的', diff: '口语高频，带点「摸不着头脑、不大对劲」的直觉'},
   {fr: 'étrange', zh: '奇异的、陌生的', diff: '更有神秘、耐人寻味或文学氛围'},
   {fr: 'curieux', zh: '好奇的；稀奇的', diff: '放人后面是「有好奇心」，放事物前面常指「挺稀奇」'},
   {fr: 'drôle', zh: '好笑的；奇怪的', diff: '放名词后是「滑稽好笑」，un drôle de + 名词 却是「真怪」'},
  ],
 },
 {
  id: 'honnete-sincere-franc',
  title: '「诚实／真诚／直率」相关词辨析',
  items: [
   {fr: 'honnête', zh: '诚实的、正直的', diff: '强调做人守规矩、不欺骗、不占便宜；pour être honnête = 说实话'},
   {fr: 'sincère', zh: '真诚的、发自内心的', diff: '强调感情和态度真实不虚伪'},
   {fr: 'franc', zh: '坦率的、直爽的', diff: '说话直来直去、不绕弯子'},
  ],
 },
 {
  id: 'bonheur-joie-plaisir',
  title: '「幸福／喜悦／愉悦」相关词辨析',
  items: [
   {fr: 'bonheur', zh: '幸福、好运', diff: '深层而持久的满足状态，也指幸运'},
   {fr: 'joie', zh: '喜悦、欢欣', diff: '涌上心头的强烈开心情绪（joie de vivre 生活之乐）'},
   {fr: 'plaisir', zh: '愉快、乐趣', diff: '较轻松直接的享受与礼貌客套（avec plaisir 很乐意）'},
  ],
 },
 {
  id: 'souci-probleme-inquietude',
  title: '「烦恼／问题／焦虑」相关词辨析',
  items: [
   {fr: 'souci', zh: '烦恼、小麻烦、操心事', diff: '口语超常用：pas de souci = 没问题、别客气'},
   {fr: 'problème', zh: '问题、难题', diff: '客观需要解决的障碍或数学/技术题目'},
   {fr: 'inquiétude', zh: '担忧、不安', diff: '偏重内心的焦虑情绪本身'},
  ],
 },
 {
  id: 'classique-traditionnel-habituel',
  title: '「经典的／传统的／惯常的」相关词辨析',
  items: [
   {fr: 'classique', zh: '古典的、经典的、常规的', diff: '指古典音乐/文学、经久不衰的款式或标准做法'},
   {fr: 'traditionnel', zh: '传统的', diff: '强调代代相传的习俗、手艺或节庆做法'},
   {fr: 'habituel', zh: '平时的、习惯性的', diff: '只指某人或某地经常重复、习以为常'},
  ],
 },
 {
  id: 'original-unique-insolite',
  title: '「原创的／独特的／新奇的」相关词辨析',
  items: [
   {fr: 'original', zh: '原创的；别出心裁的', diff: '一是「原版的、最初的」，二是「很有创意、不落俗套」'},
   {fr: 'unique', zh: '唯一的、独一无二的', diff: '数量上只有一个，或珍贵到无可替代'},
   {fr: 'secret', zh: '秘密的、隐秘的', diff: '藏在暗处、只有少数人知晓的'},
  ],
 },
 {
  id: 'calme-tranquille-silencieux',
  title: '「平静／安宁／安静」相关词辨析',
  items: [
   {fr: 'calme', zh: '平静的、冷静的', diff: '既可形容没有风浪/喧闹，也常形容情绪沉着'},
   {fr: 'tranquille', zh: '安稳的、不受打扰的', diff: '强调心里踏实、没人来烦（laisse-moi tranquille）'},
   {fr: 'silencieux', zh: '无声的、沉默寡言的', diff: '强调几乎听不到任何声音'},
  ],
 },
 {
  id: 'cher-couteux-precieux',
  title: '「贵／昂贵／珍贵」相关词辨析',
  items: [
   {fr: 'cher', zh: '昂贵的；亲爱的', diff: '名词后表「价钱贵」，名词前表「亲爱的、心爱的」'},
   {fr: 'coûteux', zh: '耗资巨大的', diff: '偏书面，指需要投入大量钱财或成本'},
   {fr: 'précieux', zh: '珍贵的、宝贵的', diff: '强调本身价值高或情感意义重大（un temps précieux）'},
  ],
 },
 {
  id: 'vite-rapide-tot-bientot',
  title: '「快／早／很快」相关词辨析',
  items: [
   {fr: 'vite', zh: '快地（副词）', diff: '只作副词修饰动词（parler vite / viens vite）'},
   {fr: 'rapide', zh: '快的（形容词）', diff: '作形容词修饰名词（un train rapide），副词是 rapidement'},
   {fr: 'tôt', zh: '早（时间点早）', diff: '相对于规定时间或一天中的时刻很早（se lever tôt）'},
   {fr: 'bientôt', zh: '不久、很快', diff: '指从现在起过不了多久就会发生（à bientôt）'},
  ],
 },
 {
  id: 'librairie-bibliotheque',
  title: '「书店 vs 图书馆」经典假朋友辨析',
  items: [
   {fr: 'librairie', zh: '书店（买书）', diff: '假朋友！长得像 library，但其实是买书的书店'},
   {fr: 'bibliothèque', zh: '图书馆；书柜（借/藏书）', diff: '来自希腊语 biblion（书），才是借书看书的图书馆'},
  ],
 },
 {
  id: 'actuellement-en-fait-vraiment',
  title: '「目前 vs 实际上 vs 真的」假朋友辨析',
  items: [
   {fr: 'actuellement', zh: '目前、现阶段', diff: '假朋友！不等于英语 actually，而是「目前、当下」'},
   {fr: 'en fait', zh: '其实、事实上', diff: '这才是英语 actually 的真正对应表达'},
   {fr: 'vraiment', zh: '真正地、实在', diff: '强调真实程度或加强语气（vraiment bon = 真好吃）'},
  ],
 },
 {
  id: 'sensible-raisonnable',
  title: '「敏感 vs 理智」假朋友辨析',
  items: [
   {fr: 'sensible', zh: '敏感的、易受感动的', diff: '假朋友！等于英语 sensitive，不是 sensible'},
   {fr: 'raisonnable', zh: '合理的、懂事理智的', diff: '这才是英语 sensible 的对应词（来自 raison 理性）'},
  ],
 },
 {
  id: 'rester-se-reposer',
  title: '「留下 vs 休息」假朋友辨析',
  items: [
   {fr: 'rester', zh: '停留、留下、剩下', diff: '假朋友！不是英语 rest（休息），是「待在原地不动」'},
   {fr: 'se reposer', zh: '休息、歇一歇', diff: '这才是「休息」，字面是「把自己重新放下来」'},
  ],
 },
 {
  id: 'visiter-rendre-visite',
  title: '「参观地方 vs 拜访某人」辨析',
  items: [
   {fr: 'visiter', zh: '参观、游览（地点）', diff: '后面通常接地点、博物馆、城市，一般不直接接人'},
   {fr: 'rendre visite', zh: '拜访、看望（某人）', diff: '看望人要说 rendre visite à quelqu’un'},
  ],
 },
 {
  id: 'entrer-rentrer-revenir',
  title: '「进入 vs 回家」辨析',
  items: [
   {fr: 'entrer', zh: '进入（某室内/空间）', diff: '强调从外面跨进门里（entrer dans la salle）'},
   {fr: 'rentrer', zh: '回家、归来', diff: '虽然带 re-，但日常最高频含义是「回家/返校」'},
  ],
 },
 {
  id: 'odeur-parfum-arome',
  title: '「气味／香气／风味」相关词辨析',
  items: [
   {fr: 'odeur', zh: '气味（中性）', diff: '香的臭的都能用（une bonne / mauvaise odeur）'},
   {fr: 'parfum', zh: '香水、芳香；冰淇淋口味', diff: '好闻的香气、香水，在法国也指冰淇淋口味'},
  ],
 },
 {
  id: 'cacher-couvrir-ouvrir',
  title: '「藏／盖／开」动作辨析',
  items: [
   {fr: 'cacher', zh: '隐藏、藏起来', diff: '故意不让别人看见或知道（物品、秘密、情绪）'},
   {fr: 'couvrir', zh: '覆盖、盖上', diff: '用布、盖子、屋顶等把表面遮住（passage couvert 拱廊）'},
   {fr: 'ouvrir', zh: '打开、开张', diff: '与 couvrir 相对，让封闭的东西敞开'},
  ],
 },
 {
  id: 'recommencer-refaire-redire',
  title: '前缀 re-「再做一次」高频三词辨析',
  items: [
   {fr: 'recommencer', zh: '重新开始', diff: 're- + commencer：从头再来一遍（音乐、尝试、故事）'},
   {fr: 'refaire', zh: '重做、再做一次', diff: 're- + faire：把某个动作或菜肴重新做一遍'},
   {fr: 'redire', zh: '再说一遍、重复说', diff: 're- + dire：把说过的话再讲一次'},
  ],
 },
 {
  id: 'renverser-tomber-verser',
  title: '「打翻／倒／掉落」相关词辨析',
  items: [
   {fr: 'renverser', zh: '打翻、撞倒、颠倒', diff: '及物动词：不小心把液体/锅打翻，或把秩序颠倒过来'},
   {fr: 'verser', zh: '倾倒、注入；汇款', diff: '有意识地倒水、倒酒或转账汇款'},
   {fr: 'tomber', zh: '掉落、摔倒', diff: '不及物动词：物体或人自己掉下去'},
  ],
 },
 {
  id: 'empecher-gener-interdire',
  title: '「阻止／妨碍／禁止」相关词辨析',
  items: [
   {fr: 'empêcher', zh: '阻止、使无法进行', diff: '结果导向：直接把行动拦住，事情因此做不成（empêcher qn de faire）'},
   {fr: 'gêner', zh: '妨碍、打扰、让人别扭', diff: '程度较轻：造成不便或尴尬，但未必完全做不了'},
   {fr: 'interdire', zh: '禁止、明令不许', diff: '规则／权威导向：由法律、规定或权威下令不准做（interdire de fumer）'},
  ],
 },
 {
  id: 'toucher-recevoir-gagner',
  title: '「领工资／挣钱／收到」收入场景辨析',
  items: [
   {fr: 'toucher', zh: '领取、拿到（款项）', diff: '强调按期领到手里的钱款：toucher un salaire / une bourse / une prime'},
   {fr: 'gagner', zh: '挣得、赚取；赢得', diff: '强调靠劳动挣钱或凭竞赛/运气赢取：gagner sa vie / gagner 2000 euros'},
   {fr: 'recevoir', zh: '收到、接收（中性）', diff: '范围最广：信件、礼物、消息、汇款、招待客人都可用 recevoir'},
  ],
 },
];
