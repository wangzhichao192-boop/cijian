export const RELEASE_DATE='2026-10-22';
const line=(fr,zh)=>({fr,zh});
const choice=(id,label,fr,zh,effect)=>({id,label,...line(fr,zh),effect});
const episode=(id,title,theme,fr,zh,choices,second)=>({id,title,theme,intro:line(fr,zh),choices,second});
export const shopEpisodes=[
 episode('rain','雨天的窗边','rain','Il pleut. La fenêtre est ouverte, et un livre est posé sur la table.','下雨了。窗户开着，桌上放着一本书。',[
 choice('close','关上窗户','Tu fermes la fenêtre. Moka vient regarder les gouttes sur la vitre.','你关上窗户。Moka 过来看玻璃上的雨滴。',{window:'closed',cat:'window'}),
 choice('move','把书移远一些','Tu poses le livre sur le comptoir. Une petite lettre apparaît sous le livre.','你把书放到柜台上。书下露出一封小信。',{book:'counter',letter:'visible'})],
 {intro:line('Un coin de lettre dépasse sous le livre. La pluie continue.','书下露出一角信纸。雨还在下。'),choices:[choice('read','读读那封信','La lettre dit : « Merci pour le café de l’autre jour. » La table est sèche, et la lettre est à l’abri.','信上写着：“谢谢你前几天的咖啡。”桌子干了，信也不会淋雨。',{letter:'open',window:'closed'}),choice('watch','陪猫看一会儿雨','Tu restes près de Moka. Vous regardez la pluie sans rien dire.','你待在 Moka 身边。你们什么也没说，一起看雨。',{cat:'window',window:'closed'})]}),
 episode('drink','今天喝什么','quiet','La bouilloire est chaude. Tu peux préparer une boisson et choisir ta place.','水壶热着。你可以准备一杯饮品，再挑一个座位。',[
 choice('coffee','做一杯咖啡','Tu prépares un café. Une petite tasse t’attend sur la table.','你做了一杯咖啡。桌上的小杯子等着你。',{drink:'coffee'}),
 choice('tea','泡一杯茶','Tu prépares un thé. La vapeur monte doucement au-dessus de la tasse.','你泡了一杯茶。热气从杯口缓缓升起。',{drink:'tea'})],
 {intro:line('Ta boisson est prête. Où veux-tu t’installer ?','饮品准备好了。你想坐在哪里？'),choices:[choice('window','坐到窗边','Tu poses ta tasse près de la fenêtre. La rue peut attendre.','你把杯子放在窗边。街上的事情可以先等等。',{seat:'window'}),choice('lamp','坐到灯下','Tu poses ta tasse sous la lampe. Tu ouvres le livre à la première page.','你把杯子放在灯下，翻开书的第一页。',{seat:'lamp',lamp:'on',book:'open'})]}),
 episode('chair','猫占了座位','home','Moka dort sur ta chaise. À côté du comptoir, il y a une boîte vide.','Moka 睡在你的椅子上。柜台旁有一个空纸箱。',[
 choice('beside','坐在它旁边','Tu prends une autre chaise. Moka ouvre un œil, puis se rendort.','你搬来另一把椅子。Moka 睁开一只眼，又睡着了。',{cat:'chair',seat:'beside'}),
 choice('box','给它放一个纸箱','Tu poses la boîte par terre. Moka entre dedans immédiatement.','你把纸箱放在地上。Moka 立刻钻了进去。',{cat:'box',box:'visible'})],
 {intro:line('Moka semble très satisfait. Il te regarde un instant.','Moka 看起来很满意。它看了你一会儿。'),choices:[choice('pet','摸摸猫','Moka se laisse caresser. Pour une fois, il n’a rien à ajouter.','Moka 让你摸了摸。这一次，它没什么要补充的。',{catMood:'happy'}),choice('quiet','让它继续睡','Tu parles moins fort. Moka reprend son travail : dormir.','你放低声音。Moka 继续自己的工作：睡觉。',{catMood:'sleep'})]}),
 episode('notebook','留言本上的回信','friendship','Dans le carnet, quelqu’un a écrit : « Je suis nouveau dans le quartier. »','留言本里有人写道：“我刚搬来这个街区。”',[
 choice('welcome','留一句欢迎','Tu écris : « Bienvenue ! Ici, il y a toujours une place. »','你写道：“欢迎！这里总有一个位置。”',{message:'welcome'}),
 choice('recommend','推荐窗边的座位','Tu écris : « La table près de la fenêtre est ma préférée. »','你写道：“我最喜欢窗边的那张桌子。”',{message:'window'})],
 {intro:line('Il reste un peu de place au bas de la page.','这一页下方还剩一点空间。'),choices:[choice('flower','画一朵小花','Tu dessines une fleur sous ton message. Le carnet reste ouvert pour le prochain visiteur.','你在留言下画了一朵花。留言本摊开，等下一位客人。',{drawing:'flower'}),choice('cat','画一只猫','Tu dessines deux oreilles et une moustache. Moka examine ton dessin.','你画了两只耳朵和猫胡须。Moka 端详着你的画。',{drawing:'cat'})]}),
 episode('book','书里的纸条','time','Un livre est resté ouvert. Un petit papier dépasse entre deux pages.','一本书摊开着。两页之间露出一角纸条。',[
 choice('paper','取出纸条','Sur le papier, tu lis : « Prends ton temps. » Quelqu’un a dessiné une petite tasse.','纸上写着：“慢慢来。”旁边有人画了一只小杯子。',{letter:'open',book:'open'}),
 choice('page','翻到下一页','Entre les pages, tu trouves une fleur séchée. Elle est presque transparente.','翻开书页，你发现一朵干花，花瓣几乎透明了。',{book:'flower'})],
 {intro:line('Tu peux laisser une petite trace pour la prochaine personne.','你也可以给下一位读者留下一点小痕迹。'),choices:[choice('leave','把纸条留给下一位','Tu remets le papier entre les pages. Cette petite pause continuera avec quelqu’un d’autre.','你把纸条夹回书里。这片刻的休息，会在另一个人那里继续。',{book:'closed',letter:'hidden'}),choice('write','添一句明天见','Tu ajoutes : « À demain, peut-être. » Puis tu refermes doucement le livre.','你添上一句：“也许明天见。”然后轻轻合上书。',{book:'closed',message:'tomorrow'})]}),
 episode('decor','给小店换个样子','light','Le comptoir est un peu vide. Une plante et une petite lampe attendent près de la porte.','柜台有点空。一盆植物和一盏小灯放在门边。',[
 choice('flower','把植物摆到窗边','Tu poses la plante près de la fenêtre. Ses feuilles prennent la lumière.','你把植物放到窗边。叶子接住了光。',{plant:'window'}),
 choice('counter','把植物摆到柜台','Tu poses la plante sur le comptoir. Elle accueille les visiteurs.','你把植物放在柜台上。它迎接着来访的人。',{plant:'counter'})],
 {intro:line('Il ne manque plus qu’un peu de lumière et de couleur.','还差一点光和颜色。'),choices:[choice('lamp','点亮小灯','Tu allumes la lampe. La boutique devient plus douce. Ta décoration restera ici.','你点亮小灯。小店变得更温柔了。你的布置会留在这里。',{lamp:'on',cloth:'cream'}),choice('cloth','换一块绿色桌布','Tu choisis une nappe verte. Moka vient vérifier ce changement important.','你选了一块绿色桌布。Moka 过来检查这项重大变化。',{cloth:'green',cat:'counter'})]}),
 episode('closing','打烊前五分钟','quiet','La rue devient calme. Il reste une tasse sur la table et la lampe est encore allumée.','街上渐渐安静了。桌上还有一只杯子，灯还亮着。',[
 choice('cup','收好杯子','Tu ranges la dernière tasse. Moka descend de sa chaise et s’étire.','你收好最后一只杯子。Moka 从椅子上下来，伸了个懒腰。',{cup:'away',cat:'floor'}),
 choice('sign','翻转门牌','Tu retournes la pancarte. La boutique est fermée pour ce soir.','你翻过门牌。小店今晚打烊了。',{sign:'closed'})],
 {intro:line('Tout est prêt. Il est temps de laisser la boutique se reposer.','一切准备好了。该让小店休息了。'),choices:[choice('light','留一盏小灯','Tu laisses une petite lumière. Demain, la boutique t’attendra tranquillement.','你留下一盏小灯。明天，小店会安静地等你。',{lamp:'on',night:'yes',sign:'closed'}),choice('dark','和猫一起关灯','Tu éteins la lampe. Moka se roule en boule. Bonne nuit, la boutique.','你关了灯。Moka 蜷成一团。晚安，小店。',{lamp:'off',night:'yes',catMood:'sleep',sign:'closed'})]})
];
const cat=(id,theme,fr,zh,a,ar,az,b,br,bz)=>({id,theme,...line(fr,zh),replies:[{id:'a',label:a,...line(ar,az)},{id:'b',label:b,...line(br,bz)}]});
export const catEpisodes=[
 cat('cat-01','rain','Il pleut. J’ai demandé au soleil de revenir. Il n’a pas encore répondu.','下雨了。我叫太阳回来，它还没回复。','再等等？','Je peux attendre. Sur le coussin.','我可以等。在坐垫上等。','我陪你','D’accord. Mais garde-moi une place au sec.','好。不过记得给我留个干燥的位置。'),
 cat('cat-02','quiet','J’ai travaillé toute la matinée. J’ai surveillé une mouche.','我工作了一上午。我一直盯着一只苍蝇。','抓到了吗？','Non. Elle travaille encore.','没有。它还在上班。','辛苦了，主管','Merci. Maintenant, trois heures de repos.','谢谢。现在，休息三个小时。'),
 cat('cat-03','home','J’ai trouvé une boîte. Elle est vide. Quelle chance !','我发现了一个箱子。是空的。太幸运了！','里面舒服吗？','Il manque seulement une deuxième boîte.','只差第二个箱子了。','这是送你的','Je le savais. Tout est pour moi, ici.','我就知道。这里一切都是给我的。'),
 cat('cat-04','friendship','Un client m’a dit bonjour. Enfin quelqu’un de poli.','一位客人向我问好。终于来了个有礼貌的人。','你好，Moka','Bonjour. Tu peux entrer.','你好。你可以进来了。','你有回礼吗？','Bien sûr. J’ai ouvert un œil.','当然。我睁开了一只眼。'),
 cat('cat-05','time','J’ai dormi sur un livre. Je connais maintenant toute la couverture.','我睡在一本书上。现在我熟悉整个封面了。','书讲什么？','Un chat très intelligent, probablement.','大概是一只很聪明的猫吧。','翻一页看看','Après la sieste. La littérature peut attendre.','午睡以后吧。文学可以等等。'),
 cat('cat-06','light','Le soleil a changé de place. Il ne consulte jamais mon agenda.','太阳换位置了。它从来不看我的日程表。','追过去吧','Encore un déplacement professionnel.','又要出一次公差。','这里也暖和','Tu as raison. Je vais tester cette chaise.','你说得对。我来试试这把椅子。'),
 cat('cat-07','quiet','La boutique ferme. Je reste : je suis le service de nuit.','小店打烊了。我留下，我负责夜班。','你负责什么？','Les rêves. Et le canapé.','梦。还有沙发。','晚安，主管','Bonne nuit. Demain, même heure, même coussin.','晚安。明天，同一时间，同一个坐垫。'),
 cat('cat-08','rain','Une goutte est tombée sur mon nez. Je demande une explication.','一滴雨落在我鼻子上。我需要一个解释。','窗户没关好','Je m’en doutais. Une erreur humaine.','我就怀疑是这样。人类的失误。','给你擦擦','Merci. Le dossier est clos.','谢谢。这件事结案了。'),
 cat('cat-09','quiet','Ton café sent bon. Moi, je préfère l’odeur du pain chaud.','你的咖啡闻着真香。我更喜欢热面包的气味。','你也饿了？','Non. Je fais une étude des odeurs.','没有。我在研究气味。','刚刚烤好的','Je vais surveiller le panier de très près.','我会非常密切地看守面包篮。'),
 cat('cat-10','home','Cette chaise était libre il y a une minute. Puis je suis arrivé.','一分钟前，这把椅子还是空的。然后我来了。','我坐哪里？','Il y a le sol. Très solide.','有地板呀。非常结实。','一起坐？','D’accord. Mais doucement.','好吧。不过轻一点。'),
 cat('cat-11','friendship','J’ai un ami dans la rue. Il me ressemble beaucoup dans la vitre.','街上有个朋友。玻璃里的它长得很像我。','是你的倒影','Nous avons les mêmes goûts.','我们的品位相同。','和它打招呼吧','Il me regarde. Quelle présence !','它看着我。多有存在感！'),
 cat('cat-12','time','J’ai une liste de choses à faire. Elle est sous moi.','我有一张待办清单。它被我压在身下。','写了什么？','Je ne sais plus. Ne bougeons rien.','我忘了。先别动。','先歇会儿','Enfin une proposition sérieuse.','终于有个正经提议了。'),
 cat('cat-13','light','La lampe est allumée. Le petit soleil du soir est arrivé.','灯亮了。晚上的小太阳来了。','暖和吗？','Assez pour rester encore un peu.','暖和得足够再待一会儿。','给你留着','Très bien. Je garde la table.','很好。我守着桌子。'),
 cat('cat-14','quiet','Aujourd’hui, j’écoute le silence. Il raconte des choses intéressantes.','今天我听安静。它讲的事情很有趣。','比如什么？','Chut. Voilà la meilleure partie.','嘘。最精彩的部分来了。','一起听','Oui. Pas besoin de parler.','嗯。不需要说话。'),
 cat('cat-15','rain','J’aime la pluie quand elle reste de l’autre côté de la fenêtre.','我喜欢雨，前提是它待在窗户另一边。','要求挺合理','Merci. Je suis un chat raisonnable.','谢谢。我是只讲道理的猫。','还有别的条件？','Un coussin. Nous sommes presque prêts.','一个坐垫。这样就差不多了。'),
 cat('cat-16','quiet','Le serveur a fait tomber une cuillère. J’ai organisé une inspection.','服务员掉了一只勺子。我安排了一次检查。','结果如何？','La cuillère va bien. Le serveur aussi.','勺子很好。服务员也很好。','好认真','Quelqu’un doit s’occuper des détails.','总得有人关心细节。'),
 cat('cat-17','home','J’ai apporté une feuille dans la boutique. La décoration avait besoin de moi.','我叼了一片叶子进店里。布置需要我。','放在哪里？','Au milieu. C’est une œuvre importante.','正中间。这是件重要作品。','很有秋天的感觉','Oui. Je travaille avec les saisons.','嗯。我与季节合作。'),
 cat('cat-18','friendship','Tu es là. Je te gardais une place. Enfin, une petite place.','你来了。我给你留了个位置。嗯，一个小位置。','谢谢你','De rien. Ne déplace pas ma patte.','不客气。别挪我的爪子。','够坐就好','Tu comprends très bien le confort.','你很懂舒适这件事。'),
 cat('cat-19','time','J’ai regardé la pendule. Elle tourne même quand personne ne la regarde.','我看了钟。没人看时，它也在转。','很敬业','Oui. Elle mérite une pause.','对。它值得休息一下。','你也一样','Je suis déjà prêt.','我已经准备好了。'),
 cat('cat-20','light','Il y a une ombre sur le mur. Elle me suit partout.','墙上有个影子。它到处跟着我。','是你的影子','Alors elle peut porter mes affaires.','那它可以帮我拿东西。','看它的耳朵','Excellentes oreilles. Très bon modèle.','很棒的耳朵。模特很优秀。'),
 cat('cat-21','quiet','On m’a demandé de sourire pour une photo. J’ai bâillé.','有人让我拍照时微笑。我打了个哈欠。','也很好看','Je sais. C’est naturel.','我知道。很自然。','再拍一张？','Une seule. Puis la sieste.','只能一张。然后午睡。'),
 cat('cat-22','rain','Le parapluie sèche près de la porte. Je surveille les dernières gouttes.','雨伞在门边晾着。我盯着最后几滴水。','辛苦啦','Le sol doit rester digne de mes pattes.','地板得配得上我的爪子。','雨停了吗？','Je vais demander à la fenêtre.','我去问问窗户。'),
 cat('cat-23','quiet','Quelqu’un a commandé un café sans sucre. Moi, j’ai demandé une journée sans bruit.','有人点了不加糖的咖啡。我点了没有噪声的一天。','马上安排','Excellent service. Je reviendrai ici.','服务很好。我还会再来。','鸟叫也不行？','Les oiseaux ont une autorisation spéciale.','鸟有特别许可。'),
 cat('cat-24','home','La porte est ouverte. Je réfléchis encore à la direction.','门开着。我还在考虑方向。','出去走走？','Peut-être. Après une courte réunion avec moi-même.','也许。等我先和自己开个短会。','留下也可以','Voilà une option très confortable.','这是个非常舒服的选项。'),
 cat('cat-25','friendship','Une dame m’a appelé monsieur. La boutique progresse.','一位女士叫我“先生”。小店在进步。','您好，先生','Bonjour. Une table pour une personne ?','您好。一位的桌子吗？','主管升职了？','Le titre change. Le coussin reste.','头衔会变。坐垫不变。'),
 cat('cat-26','time','J’ai attendu cinq minutes devant le bol. Personne n’a remarqué mon courage.','我在碗前等了五分钟。没人注意到我的勇气。','我注意到了','Merci. Voilà enfin un témoin.','谢谢。终于有个见证人了。','刚刚才吃过','Nous n’avons pas la même notion du temps.','我们对时间的理解不同。'),
 cat('cat-27','light','Une petite lumière passe sous la porte. Même la lumière veut entrer.','一束小小的光从门下透进来。连光也想进来。','让它进来','D’accord. Elle ne prend pas beaucoup de place.','好吧。它不太占地方。','给它一个座位','Le tapis fera très bien l’affaire.','地毯就很合适。'),
 cat('cat-28','quiet','La boutique est calme. J’entends presque le pain refroidir.','小店很安静。我几乎能听见面包变凉。','这也听得见？','Il faut de très bonnes oreilles.','这需要非常好的耳朵。','那就轻一点','Merci. Le pain apprécie.','谢谢。面包会感激你的。'),
 cat('cat-29','home','J’ai changé de coussin. Un peu d’aventure, de temps en temps.','我换了个坐垫。偶尔也需要一点冒险。','旅途如何？','Trois pas. Aucun regret.','三步路。毫无遗憾。','想念旧的吗？','Je lui rendrai visite cet après-midi.','我下午会去拜访它。'),
 cat('cat-30','friendship','Si tu restes un peu, je peux faire semblant de ne pas être content.','如果你再待一会儿，我可以假装没那么开心。','那我再坐坐','Très bien. Je ne ronronne pas. Tu n’entends rien.','很好。我没有呼噜。你什么也没听见。','今天先走啦','À bientôt. La chaise sera peut-être libre.','下次见。那把椅子也许会空着。')
];
export function originalLines(){return [...shopEpisodes.flatMap(s=>[s.intro,...s.choices,s.second.intro,...s.second.choices]),...catEpisodes.flatMap(c=>[c,...c.replies])];}
