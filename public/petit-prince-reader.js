// Reading notes written for the atlas. Each pair is a French introduction and its Chinese rendering.
const PrinceNotes = [
  ['Pose un dessin sur une table et laisse deux personnes le regarder. Combien de choses différentes peuvent-elles y voir ? Le narrateur commence son histoire à six ans, avec un crayon et un public très sûr de lui.','把一张画放在桌上，让两个人看。他们能看出多少种不同的东西？故事从叙述者六岁时开始。他手里有一支铅笔，眼前是一群对自己的眼光很有把握的观众。'],
  ['Un moteur en panne, un peu d’eau, des kilomètres de sable. Dans la liste des urgences du pilote, il manque quelque chose : le mouton d’un garçon qu’il ne connaît pas encore.','坏掉的发动机，一点水，绵延的沙地。飞行员列的急事清单上还漏了一件：给一个尚未相识的孩子画一只羊。'],
  ['Le garçon examine l’avion. Le pilote examine le garçon. Chacun espère apprendre quelque chose de l’autre, mais ils ne cherchent pas du tout la même réponse.','孩子打量飞机。飞行员打量孩子。两个人都想从对方那里打听到些什么，心里的问题却大不相同。'],
  ['Imagine une fiche où il faut présenter un ami. Tu peux y mettre son âge, ou le bruit de son rire. Quelle case aimerais-tu remplir en premier ?','想象你要填一张介绍朋友的卡片。你可以写他的年龄，也可以描摹他的笑声。你想先填哪一栏？'],
  ['Le matin, deux petites plantes se ressemblent. Quelques années plus tard, l’une peut prendre toute la place. Sur une planète minuscule, le jardinage demande surtout de bons yeux.','两株幼芽在晨光里长得很像。几年后，其中一株却可能占满整片土地。在一颗极小的星球上，园丁首先得有好眼力。'],
  ['Prends une chaise et attends le soir. Sur Terre, cela peut durer des heures. Ailleurs, le petit prince connaît une façon beaucoup plus simple de retrouver la lumière qu’il aime.','搬来一把椅子，等天黑吧。在地球上，这可能得等好几个小时。在别处，小王子有个更简单的办法，可以再见一眼他喜欢的光。'],
  ['Une main serre un outil. Une voix pose une question sur les fleurs. Au début, les deux gestes semblent appartenir à deux histoires différentes. Écoute le moment où ils se rencontrent.','一只手握紧工具，一个声音问起了花。一开始，这两件事像是分属两个故事。留心听，它们何时交汇。'],
  ['Une fleur prend son temps pour paraître au soleil. Le petit prince sait très bien lui apporter de l’eau. Comprendre ce qu’elle attend vraiment de lui, voilà une tâche plus délicate.','一朵花从容地打扮，准备在阳光下亮相。小王子很会给她浇水。要明白她心里究竟期待什么，却是件更微妙的事。'],
  ['Le jour où l’on part, les gestes les plus ordinaires changent de poids. Arroser une fleur dure quelques secondes. Trouver une phrase pour lui dire au revoir peut prendre toute une matinée.','出发那天，最平常的动作也有了分量。给花浇水只要几秒，可是要找一句合适的告别，有时得花一整个早晨。'],
  ['Il y a un trône, un manteau et enfin un visiteur. Pour ce roi, c’est presque une foule. Observe le travail qu’il se donne pour que le monde obéisse à chacune de ses paroles.','有王座，有长袍，终于还来了一位访客。对这位国王而言，这差不多算是人山人海了。看看他费了多少心思，才让世界听从他的每句话。'],
  ['Tout le monde aime qu’on l’écoute. Sur cette planète, le maître des lieux préfère un autre bruit. Une conversation entière peut-elle tenir entre deux applaudissements ?','人人都喜欢有人听自己说话。这颗星球的主人却更爱听另一种声音。两阵掌声之间，容得下一次真正的交谈吗？'],
  ['Le petit prince arrive avec une question très simple. La réponse appelle une autre question, puis encore une autre. Trace leur chemin du doigt : où te ramène-t-il ?','小王子带着一个很简单的问题到来。回答引出了下一个问题，然后又是一个。用手指画出这条路，看看它把你带回哪里。'],
  ['Un homme lève à peine la tête quand on entre. Une erreur dans son addition serait un désastre. Demande-toi à quel moment il regarde vraiment ce qu’il compte.','有人进来时，一个男人几乎没有抬头。加法里出一点差错，对他简直是场灾难。你可以留心，他到底何时真正看过被自己清点的东西。'],
  ['Ici, le jour finit avant qu’une conversation ait le temps de commencer. Le geste du travailleur est toujours le même. C’est le rythme de la planète qui a changé.','在这里，一场谈话还来不及开始，白天就结束了。工作的人始终重复着同样的动作，改变的是星球的节奏。'],
  ['Le livre est immense. Le bureau aussi. Pour savoir ce qu’il y a de l’autre côté de la fenêtre, le savant doit pourtant attendre la visite de quelqu’un.','书很大，书桌也是。可是想知道窗外有些什么，这位学者却得等某个人前来拜访。'],
  ['Après les petits mondes que l’on pouvait presque parcourir à pied en une minute, voici la Terre. Le narrateur change d’échelle. Essaie de sentir sa taille avant de retenir ses chiffres.','此前那些小世界，走上一分钟几乎就能逛遍。现在轮到地球了，叙述的尺度也随之一变。先体会它有多辽阔，数字可以往后放放。'],
  ['Arriver sur la Terre ne veut pas dire arriver au milieu des hommes. Le sable est presque vide. Puis une présence très fine commence à parler.','抵达地球，跟走进人群，原来是两回事。沙地上几乎什么也没有。随后，一个细细的身影开口了。'],
  ['Une fleur a vu passer quelques hommes. C’est assez, pense-t-elle, pour expliquer comment ils vivent. Essaie de regarder notre espèce depuis la hauteur de sa tige.','一朵花看见过几个人经过。她觉得，这就足以解释人类怎样生活了。试着从她茎秆的高度来打量我们。'],
  ['Essaie de lire ce chapitre à deux voix. La seconde répète la première avec une fidélité parfaite. Pourquoi cela donne-t-il pourtant si peu l’impression d’une conversation ?','试着用两个声音来读这一章。第二个声音把第一个复述得分毫不差。可为什么听起来一点也不像交谈？'],
  ['Parfois, ce qui nous fait de la peine est précisément ce que nous trouvons beau. Un jardin suffit ici à changer le sens d’un mot que le petit prince croyait bien comprendre.','有时，让人难过的恰好是自己觉得美的东西。在这里，一座花园就足以改变一个词的意义。小王子原本以为自己早已懂得它。'],
  ['Le blé est là avant leur rencontre. Il sera encore là après. Pour saisir ce qui change entre ces deux moments, il faut prêter l’oreille à un renard.','麦子在他们相遇之前就在那儿，分别之后也依旧在那里。要明白这中间究竟改变了什么，得听一只狐狸慢慢说。'],
  ['Un train passe, puis un autre repart dans le sens inverse. Depuis le bord des voies, il est facile de voir la vitesse. Il est plus difficile de savoir ce que chacun cherche.','一列火车驶过，另一列又朝相反方向开去。站在轨道边，很容易看出它们有多快。车上的人各自在寻找什么，却难说得多。'],
  ['Un marchand propose de gagner du temps. Le petit prince accepte un instant de faire le calcul. Puis il imagine ce qu’il ferait de ces minutes, une par une.','一位商人声称可以省下时间。小王子暂且陪他算了算，随后想象着，自己会怎样一分一分地度过这些时间。'],
  ['Quand la gourde se vide, le désert change de visage. Deux voyageurs avancent dans la nuit. Ce que l’un entend dans le silence aide l’autre à continuer.','水壶渐渐空了，沙漠也换了面目。两位旅人在夜色里前行。一个人在寂静里听见的东西，给了另一个人继续走下去的力量。'],
  ['Pour boire, il faut encore tirer sur la corde. Écoute le bruit qui accompagne cet effort. Il entre dans le souvenir de l’eau aussi sûrement que sa fraîcheur.','要喝到水，还得拉起绳子。听听用力时响起的声音。日后想起这口水，那声音会和清凉的滋味一起回来。'],
  ['Le pilote aperçoit son ami de loin. Il entend une phrase, puis un silence là où il attendait une réponse. Reste un instant à sa place, avant de t’approcher avec lui.','飞行员从远处看见了他的朋友。他听到一句话，本以为会听到回答，接着却是一阵沉默。先在他的位置上站一会儿，再跟他一起走近。'],
  ['La dernière page laisse de la place à celui qui la lit. Regarde bien le paysage. Cette fois, le narrateur compte sur les yeux de quelqu’un d’autre.','最后一页给读者留了一个位置。仔细看看那片风景吧。这一次，叙述者盼望着有另一个人替他看一眼。']
];
const PrinceLocalBook = (() => {
  const key='cijian.petit-prince.local-text.v1';
  const romans='I II III IV V VI VII VIII IX X XI XII XIII XIV XV XVI XVII XVIII XIX XX XXI XXII XXIII XXIV XXV XXVI XXVII'.split(' ');
  const valid=b=>Array.isArray(b)&&b.length===27&&b.every(ps=>Array.isArray(ps)&&ps.length>0&&ps.every(p=>typeof p==='string'));
  function read(){try{const b=JSON.parse(localStorage.getItem(key));return valid(b)?b:null;}catch{return null;}}
  function parse(text,html){
    let lines;
    if(html){
      const template=document.createElement('template');template.innerHTML=text;
      lines=[...template.content.querySelectorAll('h1,h2,h3,p')].map(el=>el.textContent);
    }else lines=text.split(/\r?\n|\r/);
    const groups=Array.from({length:27},()=>[]);let active=-1,part=[];
    const save=()=>{if(active>=0&&part.join(' ').length>groups[active].join(' ').length)groups[active]=part;};
    for(const raw of lines){
      const line=raw.replace(/\s+/g,' ').trim();if(!line)continue;
      if(active===26&&/^à propos de cette édition/i.test(line))break;
      const head=line.toUpperCase().replace(/\.$/,'').trim();
      const match=head.match(/^(?:CHAPITRE\s+)?([IVX]+|\d{1,2})$/);
      let index=-1;
      if(head==='PREMIER CHAPITRE'||head==='CHAPITRE PREMIER')index=0;
      else if(match)index=/^\d/.test(match[1])?Number(match[1])-1:romans.indexOf(match[1]);
      if(index>=0&&index<27){save();active=index;part=[];}else if(active>=0)part.push(line);
    }
    save();if(!valid(groups)||groups.some(ps=>ps.join(' ').length<70))throw Error('请选含全书 27 章的法语 TXT 或 HTML，章标题需单独成行（如 Chapitre II）。');
    return groups;
  }
  async function loadFile(file){
    if(!/\.(txt|html?)$/i.test(file.name))throw Error('请选择 .txt、.html 或 .htm 文件。');
    if(file.size>8e6)throw Error('文本超过 8 MB，请选择纯文字版本。');
    const bytes=await file.arrayBuffer();let text;
    try{text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);}catch{text=new TextDecoder('windows-1252').decode(bytes);}
    const book=parse(text,/\.html?$/i.test(file.name));let persisted=true;
    try{localStorage.setItem(key,JSON.stringify(book));}catch{persisted=false;}
    return {book,persisted};
  }
  function clear(){try{localStorage.removeItem(key);}catch{}}
  return {read,loadFile,clear};
})();

// The source edition separates paragraphs with blank lines and dialogue with hyphens.
const PrinceOnlineBook = (() => {
  const revision = '21309b5ccfab8ead56e767b11be36f7c3fa95cf2';
  const project = 'jwackito/littleprince_dataset';
  const file = 'french/lepetitprince.txt';
  const source = 'https://github.com/' + project + '/blob/' + revision + '/' + file;
  const cacheKey = 'cijian.petit-prince.edition.v1.' + revision;
  const urls = [
    'https://cdn.jsdelivr.net/gh/' + project + '@' + revision + '/' + file,
    'https://raw.githubusercontent.com/' + project + '/' + revision + '/' + file,
  ];
  const headings = 'I II III IV V VI VII VIII IX X XI XII XIII XIV XV XVI XVII XVIII XIX XX XXI XXII XXIII XXIV XXV XXVI XXVII'.split(' ');
  function parse(raw) {
    const chapters = [];
    let chapter;
    for (const block of raw.replace(/\r/g, '').split(/\n[ \t]*\n/)) {
      let lines = [];
      const finishParagraph = () => {
        if (lines.length && chapter) chapter.push(lines.join(' '));
        lines = [];
      };
      for (const line of block.split('\n').map(s => s.trim())) {
        if (!line || /^_{3,}$/.test(line) || line === 'FIN') continue;
        const heading = /^CHAPITRE ([IVX]+)$/.exec(line);
        if (heading) {
          finishParagraph();
          if (heading[1] !== headings[chapters.length]) throw Error('Unexpected chapter heading');
          chapter = [];
          chapters.push(chapter);
        } else if (chapter) {
          if (/^[-–—]\s/.test(line)) finishParagraph();
          lines.push(line);
        }
      }
      finishParagraph();
    }
    if (chapters.length !== headings.length || chapters.some(ps => ps.join(' ').length < 300))
      throw Error('Incomplete French edition');
    return chapters;
  }
  function cached() {
    try {
      const raw = localStorage.getItem(cacheKey);
      return raw ? parse(raw) : null;
    } catch { return null; }
  }
  async function load() {
    for (const url of urls) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 6500);
      try {
        const response = await fetch(url, {signal:controller.signal, credentials:'omit', referrerPolicy:'no-referrer'});
        if (!response.ok) continue;
        const raw = await response.text();
        const book = parse(raw);
        try { localStorage.setItem(cacheKey, raw); } catch {}
        return book;
      } catch {
        // A reader can still use the other host when the first one is unavailable.
      } finally { clearTimeout(timer); }
    }
    throw Error('法语原文暂时未能载入。');
  }
  return {source, cached, load};
})();
