// Small, authored adventures. Time context comes only from the Shanghai clock.
const line=(fr,zh)=>({fr,zh});
const reply=(id,label,fr,zh)=>({id,label,...line(fr,zh)});
export const catGreetings={
 morning:line('Bonjour ! Tu arrives pour mon inspection du matin. Première question : pourquoi les humains quittent-ils un lit confortable ?','早上好！你赶上了我的晨间检查。第一个问题：人类为什么要离开舒服的床？'),
 day:line('Te voilà ! J’ai réservé une pause dans mon emploi du temps. Entre deux siestes, je suis très demandé.','你来了！我在日程里留了一段休息时间。两次午睡之间，我可是很抢手的。'),
 evening:line('Bonsoir ! Ma journée de travail est finie. Enfin, je vais passer du coussin de jour au coussin du soir.','晚上好！我的一天工作结束了。嗯，我要从白天的坐垫换到晚上的坐垫了。'),
 night:line('Tu es encore debout ? Moi aussi. Une chaussette a bougé dans le noir. Je mène l’enquête.','你还没睡？我也是。一只袜子在黑暗里动了。我正在调查。'),
 weekend:line('C’est le week-end ! J’ai annulé toutes mes réunions. Sauf celle avec toi. Elle se tient sur le canapé.','周末啦！我取消了所有会议。除了和你的这一场。会议地点在沙发上。')
};
export function catContext(date=new Date()){
 const parts=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Shanghai',hour:'numeric',hourCycle:'h23',weekday:'short'}).formatToParts(date);
 const get=t=>parts.find(p=>p.type===t)?.value,hour=Number(get('hour')),weekend=['Sat','Sun'].includes(get('weekday'));
 const key=hour<6?'night':hour<11?'morning':hour>=18?'evening':weekend?'weekend':'day';
 return {key,label:(weekend?'周末 · ':'')+(hour<6?'夜深了':hour<11?'早上好':hour<18?'白天的小休息':'晚上好'),...catGreetings[key]};
}
export const catAdventures={
 cake:{
 intro:line('Au fait, un gâteau a disparu. Il reste des miettes sur ma patte. Attention : ce sont des preuves, pas des aveux. Tu m’aides ?','对了，一个蛋糕失踪了。我的爪子上有些碎屑。注意：这是证据，不是认罪。帮我一下？'),
 replies:[reply('a','先检查盘子','Le plateau est vide. Très suspect. Quelqu’un a même léché la crème. Quelle précision !','盘子空了。非常可疑。居然有人把奶油也舔干净了。多么精细！'),reply('b','先盘问主管','Moi ? J’étais occupé à dormir. Bon, entre deux bouchées. Mais restons concentrés sur l’enquête.','我？我忙着睡觉。好吧，是在吃两口的间隙。但我们还是专心调查吧。')],
 question:line('La serveuse arrive. Elle cherche son gâteau. Vite, quelle est notre version des faits ?','服务员来了。她在找自己的蛋糕。快，我们要怎么解释这件事？'),
 endings:[reply('a','坦白，再一起补救','D’accord, j’avoue. On lui prépare une tartine ? Toi, tu cuisines ; moi, je surveille le beurre. De loin, promis.','好吧，我承认。我们给她做片吐司？你负责做，我负责看守黄油。保证远远地看。'),reply('b','说蛋糕去旅行了','Elle regarde ma moustache pleine de crème. Notre histoire ne tient pas. Je propose de payer en câlins. Tu négocies ?','她看着我沾满奶油的胡须。我们的说法站不住脚了。我提议用抱抱付款。你来谈判？')]
 },
 chair:{
 intro:line('J’ai reçu une plainte : je prends trop de place. J’ai donc créé un comité des chaises. Tu veux y siéger ?','我收到一份投诉，说我占的地方太多。于是我成立了椅子委员会。你要入席吗？'),
 replies:[reply('a','申请一个座位','Très bien. Remplis ce formulaire : nom, prénom, nombre de coussins. Pour la signature, une patte suffit.','很好。请填表：姓、名、坐垫数量。签名用一个爪印就行。'),reply('b','先检查你的座位','Cette chaise est essentielle à mon travail. Sans elle, où pourrais-je réfléchir les yeux fermés ?','这把椅子对我的工作至关重要。没有它，我要在哪里闭着眼睛思考？')],
 question:line('Le comité a un problème : toutes les chaises sont occupées par moi. Une solution, collègue ?','委员会遇到了一个问题：所有椅子都被我占了。同事，有解决办法吗？'),
 endings:[reply('a','一起挤一挤','Je retire une patte. Voilà ton bureau. Tu peux rester. Mais si tu te lèves, ton poste sera immédiatement repris.','我收回一只爪子。这就是你的办公桌。你可以留下。但你一起身，岗位就会立刻被收回。'),reply('b','用纸箱换椅子','Un carton ? Avec un toit ? Le comité approuve ! Tu récupères la chaise. Je déménage dans mon nouveau siège social.','纸箱？还有屋顶？委员会批准！椅子归你。我搬到新的总部去。')]
 },
 boat:{
 intro:line('J’ai plié un bateau en papier. Il attend dans une soucoupe. Il nous manque seulement un capitaine. Tu postules ?','我折了一艘纸船。它正在小碟子里等着。我们只缺一位船长。你要应聘吗？'),
 replies:[reply('a','船长到位！','Bienvenue à bord ! Notre destination : l’autre côté de la table. Attention, la cuillère forme un récif dangereux.','欢迎登船！目的地：桌子的另一端。注意，勺子构成了一处危险的暗礁。'),reply('b','你为什么不上船？','Je suis le phare. Je reste ici, bien au sec, et je te regarde avec des yeux brillants. Chacun son métier.','我是灯塔。我留在这里，保持干燥，用亮晶晶的眼睛看着你。各司其职。')],
 question:line('Une goutte tombe dans le bateau. Le voyage risque de finir avant le départ. Que fait-on ?','一滴水落进了船里。旅程可能还没出发就要结束了。怎么办？'),
 endings:[reply('a','赶紧靠岸','Tu sauves le bateau avec une serviette. Première expédition réussie : personne n’est mouillé. Surtout pas moi.','你用一张餐巾救起纸船。首次探险成功：没有谁湿身。尤其是我。'),reply('b','改成陆上探险','Excellente idée. On pousse le bateau sur la table. La mer est fermée aujourd’hui. Prochaine escale : le panier à pain !','好主意。我们推着船在桌上走。大海今天不营业。下一站：面包篮！')]
 }
};
export const catAdventure=episode=>catAdventures[({rain:'boat',light:'boat',home:'chair',time:'chair',quiet:'cake',friendship:'cake'})[episode.theme]||'cake'];
export const catDialogueLines=()=>[...Object.values(catGreetings),...Object.values(catAdventures).flatMap(s=>[s.intro,...s.replies,s.question,...s.endings])];
