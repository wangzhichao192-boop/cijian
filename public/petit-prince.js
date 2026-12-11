(() => {
  'use strict';
  const {routes, chapters, voices, scenes, edition} = PrinceAtlas;
  const $ = id => document.getElementById(id);
  const roman = n => {
    const tens = 'X'.repeat(Math.floor(n / 10));
    return tens + ['','I','II','III','IV','V','VI','VII','VIII','IX'][n % 10];
  };
  const prefix = 'cijian.petit-prince.bookmark.v1';
  let bookmark = 0;
  try { bookmark = Number(localStorage.getItem(prefix)); } catch {}
  if (!Number.isInteger(bookmark) || bookmark < 1 || bookmark > chapters.length) bookmark = 0;
  const dialog = $('reader');
  let chapter = 0;
  const plates = [
    {file:'desert',fr:'Le Sahara',zh:'沙漠里的黄昏',alt:'暮色中的沙丘，一架飞机停在蜿蜒的脚印旁。'},
    {file:'rose',fr:'La rose',zh:'星球上的玫瑰',alt:'星空下，一朵红玫瑰从透明玻璃罩里伸向微光。'},
    {file:'orbits',fr:'Les astéroïdes',zh:'群星之间',alt:'小行星沿金色轨迹散落在夜空，一盏路灯亮着。'},
    {file:'wheat',fr:'Les blés',zh:'麦田里的风',alt:'一只橘色狐狸坐在金黄麦穗间回望。'}
  ];
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  const focusButton = $('focus-view');
  let quietView = false;
  try { quietView = localStorage.getItem('cijian.petit-prince.focus.v1') === '1'; } catch {}
  function applyReadingView() {
    dialog.classList.toggle('quiet-folio', quietView);
    focusButton.setAttribute('aria-pressed', String(quietView));
  }
  applyReadingView();
  focusButton.addEventListener('click', () => {
    quietView = !quietView;
    applyReadingView();
    if(dialog.open)renderChapterPage();
    try { localStorage.setItem('cijian.petit-prince.focus.v1', quietView ? '1' : '0'); } catch {}
  });
  function presentPlate(n, routeIndex, previous) {
    const plate = n===2 && !continuous && !personalBook
      ? {file:'night',fr:'Le Sahara',zh:'撒哈拉',alt:'深蓝色的夜空下，沙丘上停着一架飞机。'}
      : n===8 && !continuous && !personalBook
      ? {file:'closed',fr:'Une pousse',zh:'一株新芽',alt:'靛蓝色的黎明中，一颗花苞紧紧合着。'}
      : plates[n >= 24 ? 0 : routeIndex];
    const figure = $('folio-plate');
    const picture = $('plate-image');
    if (figure.dataset.scene !== plate.file) {
      figure.dataset.scene = plate.file;
      picture.src = 'petit-prince-plate-' + plate.file + '.webp';
      picture.alt = plate.alt;
      $('plate-fr').textContent = plate.fr;
      $('plate-zh').textContent = plate.zh;
    }
    const glint = dialog.querySelector('.paper-glint');
    const motes = figure.querySelector('.plate-atmosphere');
    figure.querySelectorAll('.star-flight').forEach(el=>el.remove());
    if (typeof glint.animate !== 'function') return;
    for (const el of [glint, motes]) el.getAnimations().forEach(animation => animation.cancel());
    if (quietView || motionPreference.matches || previous === n) return;
    if (previous) {
      const flight = document.createElement('span');
      flight.className = 'star-flight';
      flight.setAttribute('aria-hidden', 'true');
      figure.append(flight);
      const crossing = flight.animate([
        {opacity:0,transform:'translate(0,0) rotate(-24deg) scaleX(.15)'},
        {opacity:.78,offset:.3},
        {opacity:0,transform:'translate(150px,-66px) rotate(-24deg) scaleX(1.25)'}
      ], {duration:860,easing:'ease-out'});
      crossing.onfinish = crossing.oncancel = () => flight.remove();
      const direction = n > previous ? 1 : -1;
      glint.animate([
        {transform:'translateX('+(-85*direction)+'%)', opacity:0},
        {opacity:.74, offset:.35},
        {transform:'translateX('+(85*direction)+'%)', opacity:0}
      ], {duration:570, easing:'ease-out'});
    }
    const drift = {
      desert:['translate(-12px, 3px)', 'translate(20px, -4px)'],
      rose:['translate(2px,-12px) rotate(-5deg)', 'translate(-12px,19px) rotate(7deg)'],
      orbits:['translate(-12px,8px)', 'translate(10px,-7px)'],
      wheat:['translate(-12px,6px) rotate(-3deg)', 'translate(13px,-8px) rotate(4deg)']
    }[plate.file] || ['translateY(4px)','translateY(-8px)'];
    motes.animate([{opacity:0,transform:drift[0]}, {opacity:.84,offset:.4}, {opacity:0,transform:drift[1]}],
      {duration:2500, easing:'ease-in-out'});
  }
  let scenePosition = 0;
  let continuous = false;
  let availableScenes = null;
  let stopDrawing = () => {};
  let dustFrame = 0;
  let dustCanvas;
  const pageMode = $('tableau-mode');
  function recall(key) {
    try { return localStorage.getItem('cijian.petit-prince.tableaux.v1.' + key); } catch { return null; }
  }
  function remember(key, value) {
    try { localStorage.setItem('cijian.petit-prince.tableaux.v1.' + key, String(value)); } catch {}
  }
  let currentScene = 0;
  let personalBook = PrinceLocalBook.read();
  let onlineBook;
  let editionRequest;
  let editionError = false;
  let opener = null;
  let returnHash = '#atlas';
  function updateStart() {
    $('start').href = '#chapitre-' + (bookmark || 1);
    $('start').innerHTML = (bookmark ? '接着读 · 第 ' + bookmark + ' 章' : '从第一章读起') + ' <span>→</span>';
  }
  const routeList = $('route-list');
  // Four small original astronomical plates, rendered on a constant coordinate grid.
  function drawPlate(canvas, index) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.width = 400; canvas.height = 170;
    ctx.scale(2,2);
    let seed = 713 + index;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    function path(points, ink = '#605c4a', width = .8, close = false) {
      ctx.beginPath(); ctx.moveTo(...points[0]); points.slice(1).forEach(p => ctx.lineTo(...p));
      if (close) ctx.closePath();
      ctx.strokeStyle = ink; ctx.lineWidth = width; ctx.stroke();
    }
    function ellipse(x,y,a,b,color,fill=false,angle=0) {
      ctx.beginPath();ctx.ellipse(x,y,a,b,angle,0,2*Math.PI);
      if(fill){ctx.fillStyle=color;ctx.fill();}else{ctx.strokeStyle=color;ctx.lineWidth=.7;ctx.stroke();}
    }
    function star(x,y,size) {
      path([[x-size,y],[x+size,y]],'#aa7542'); path([[x,y-size*1.45],[x,y+size*1.45]],'#aa7542');
    }
    for (let i=0;i<36;i++) ellipse(18+random()*164,6+random()*67,.45,.45,'#a29b82',true);
    if(index===0) {
      ellipse(118,29,13,13,'#c19354',true);
      for(let i=0;i<9;i++){
        const pts=[];for(let x=11;x<=189;x+=3){const h=Math.sin(x/29+i*.12)*5+Math.sin(x/42+.3)*7;pts.push([x,52+h+i*1.8]);}path(pts,i===0?'#544b3c':'#a28a65',i===0?1.15:.45);
      }
      star(51,19,3);star(154,25,2);
    } else if(index===1) {
      ellipse(99,49,31,25,'#c1ad7f',true,-.21);
      ctx.save();ctx.beginPath();ctx.ellipse(99,49,31,25,-.21,0,Math.PI*2);ctx.clip();
      for(let i=0;i<140;i++){let x=62+random()*76,y=25+random()*54;path([[x,y],[x+1+random()*3,y-1]],'#766f52',.35+random()*.5);}ctx.restore();
      ellipse(99,49,31,25,'#68634a',false,-.21);
      path([[101,25],[101,17],[99,13]],'#646844',1.2);path([[101,21],[105,18],[105,20],[101,22]],'#727753');
      ellipse(99,13,4,3,'#a9573f',true,-.4);ellipse(96.5,12,2.4,2,'#b86f48',true);
      for(let i=0;i<2;i++)ellipse(99,49,53+i*4,11+i*2,'#a18d69',false,-.34);
      star(149,17,3);star(56,30,2);
    } else if(index===2) {
      ellipse(98,44,64,22,'#8d856c',false,-.24);ellipse(98,44,48,18,'#b3a789',false,.30);
      [[42,52,7],[62,31,4],[89,23,9],[114,48,5],[135,62,7],[154,31,5]].forEach(([x,y,r],i)=>{
        ellipse(x,y,r,r,i%2?'#9b7956':'#6b7764',true);for(let j=1;j<r*1.6;j+=2){const d=j-r;const w=Math.sqrt(Math.max(0,r*r-d*d));path([[x-w,y+d],[x+w,y+d]],'#ddd1ad',.4);}
      });star(165,12,2.5);
    } else {
      ctx.save();ctx.translate(99,43);ctx.rotate(-.28);
      ellipse(0,0,30,30,'#7c8978',true);
      for(let i=1;i<5;i++)ellipse(0,0,6*i,30,'#d1c9aa');
      for(let y=-20;y<=20;y+=10){const w=Math.sqrt(900-y*y);ellipse(0,y,w,3.5,'#c8c0a4');}
      ellipse(0,0,30,30,'#536050');ctx.restore();
      ellipse(98,44,56,12,'#9b7b4e',false,-.3);star(145,16,3);star(49,54,2);
    }
  }
  routes.forEach(([fr,zh,first,last],i) => {
    const button = document.createElement('button');
    button.className='route'; button.type='button'; button.setAttribute('aria-controls','chapters');
    button.innerHTML='<canvas aria-hidden="true"></canvas><span class="range">CH. '+roman(first)+' — '+roman(last)+'</span><b>'+zh+'</b><i lang="fr">'+fr+'</i><span class="arrow" aria-hidden="true">↘</span>';
    button.addEventListener('click',() => selectRoute(i));
    routeList.append(button); drawPlate(button.querySelector('canvas'),i);
  });
  function selectRoute(i) {
    const [fr,,first,last,help]=routes[i];
    [...routeList.children].forEach((b,n)=>b.setAttribute('aria-pressed',String(i===n)));
    $('group-range').textContent='Chapitres '+roman(first)+' — '+roman(last);
    $('group-title').textContent=fr;$('group-title').lang='fr';$('group-help').textContent=help;
    $('chapters').innerHTML=chapters.slice(first-1,last).map(([title,zh],k)=>{
      const n=first+k;return '<li><a href="#chapitre-'+n+'"><span class="roman">'+roman(n)+'</span><span class="fr-title" lang="fr">'+title+'</span><span class="zh-title">'+zh+'</span><span aria-hidden="true">↗</span></a></li>';
    }).join('');
  }
  function openReader(n) {
    if(!Number.isInteger(n)||n<1||n>chapters.length)return;
    const [title,zh,question,hint]=chapters[n-1];
    const previous=dialog.open?chapter:0;
    if(!dialog.open){opener=document.activeElement;dialog.showModal();}
    chapter=n;bookmark=n;
    const saved = Number(recall(n));
    const count = PrinceTableaux.chapters[n]?.length || 0;
    scenePosition = Number.isInteger(saved) && saved >= 0 && saved < count ? saved : 0;
    continuous = n===2 ? false : recall('continuous') === '1';
    try{localStorage.setItem(prefix,String(n));}catch{}
    const routeIndex=routes.findIndex(r=>r[2]<=n&&r[3]>=n);
    updateStart();selectRoute(routeIndex);
    presentPlate(n,routeIndex,previous);
    $('reader-label').textContent='Chapitre '+roman(n);
    $('reader-zh').textContent=zh;
    $('reader-heading').textContent=title;$('reader-heading').lang='fr';$('hint-fr').textContent=question;$('hint-zh').textContent=hint;
    $('reader-hint').hidden=true;$('hint-toggle').setAttribute('aria-expanded','false');$('hint-toggle').textContent='章节旁注 ＋';
    const url=edition+'#_Toc'+(214655239+n);
    $('original').href=url;$('reader-page').textContent=roman(n)+'　/　XXVII';
    $('reader-page').setAttribute('aria-label','第 '+n+' 章，共 27 章');
    $('prev').disabled=n===1;$('next').disabled=n===chapters.length;
    $('import-box').open=false;$('import-status').textContent='';
    showChapter();
    $('chapter-surface').scrollTop=0;
  }
  function showChapter() {
    if (onlineBook === undefined && !personalBook) onlineBook = PrinceOnlineBook.cached();
    renderChapterPage();
    if (personalBook || onlineBook || editionRequest || editionError) return;
    editionRequest = PrinceOnlineBook.load().then(book => {
      onlineBook = book;
    }).catch(() => {
      editionError = true;
    }).finally(() => {
      editionRequest = null;
      if (dialog.open && !personalBook) renderChapterPage();
    });
  }
  function cancelEffects() {
    stopDrawing();
    cancelAnimationFrame(dustFrame);
    dustCanvas?.remove();
    dustCanvas = null;
    $('word-note').hidden = true;
    for (const ghost of dialog.querySelectorAll('.plate-ghost')) ghost.remove();
  }
  function updateTableauPlate(motif) {
    const figure = $('folio-plate'), pic = $('plate-image');
    const closed = motif==='seed' || motif==='bud';
    const file = chapter===2 ? (motif==='dunes' ? 'night' : 'desert') : closed ? 'closed' : 'open';
    const url = 'petit-prince-plate-' + file + '.webp';
    if (pic.getAttribute('src') !== url) {
      if (file!=='night' && file!=='closed' && pic.complete && pic.naturalWidth && !quietView && !motionPreference.matches && typeof pic.animate==='function') {
        const prior=document.createElement('img');
        prior.src=pic.src; prior.alt=''; prior.className='plate-ghost';
        figure.insertBefore(prior,pic.nextSibling);
        const fade=prior.animate([{opacity:1},{opacity:0}],{duration:650,easing:'ease-in-out',fill:'forwards'});
        fade.onfinish=()=>prior.remove();
      }
      pic.src=url;
    }
    figure.dataset.scene=file;
    figure.dataset.motif=motif;
    pic.alt=file==='night' ? '暮色沉在沙丘上，机翼在左侧伸入画面。' : chapter===2 ? plates[0].alt : closed ? '夜色中，一株玫瑰的花萼合拢。' : '同一株玫瑰在晨光里绽开红色花瓣。';
    $('plate-fr').textContent=chapter===2 ? 'Le Sahara' : 'La rose'; $('plate-zh').textContent=chapter===2 ? '撒哈拉' : '小王子的星球';
  }
  function showDust(rect) {
    if (!rect || motionPreference.matches || quietView) return;
    const box=dialog.getBoundingClientRect(), ink=$('margin-drawing').getBoundingClientRect();
    const layer=document.createElement('canvas'), ctx=layer.getContext('2d');
    if (!ctx) return;
    const top=$('chapter-surface').getBoundingClientRect().top;
    const seen=rect.top>=top && rect.bottom<box.bottom-44;
    const tx=ink.left-box.left+ink.width*.42, ty=ink.top-box.top+ink.height*.77;
    const x=seen ? rect.left-box.left : tx-56, y=seen ? rect.bottom-box.top-4 : ty-22;
    layer.className='scene-dust';layer.ariaHidden='true';layer.width=box.width;layer.height=box.height;
    dialog.append(layer); dustCanvas=layer;
    const stamp=document.createElement('canvas');stamp.width=82;stamp.height=32;
    const pen=stamp.getContext('2d');pen.font='21px Georgia';pen.fillText('sable',1,23);
    const mask=pen.getImageData(0,0,82,32).data, grains=[];
    for(let sy=0;sy<30;sy+=2)for(let sx=0;sx<72;sx+=2) {
      if(mask[(sy*82+sx)*4+3]>45)grains.push([sx,sy-23]);
    }
    const start=performance.now();
    function drift(now) {
      const t=Math.min(1,(now-start)/980);ctx.clearRect(0,0,layer.width,layer.height);
      grains.forEach(([dx,dy],i)=>{
        const f=Math.max(0,Math.min(1,t*1.34-dx/195)), endX=tx+(i*37%54)-24, endY=ty+(i%5);
        ctx.fillStyle=i%3?'#ac8455':'#776044';ctx.globalAlpha=(1-t*t)*.86;
        ctx.fillRect(x+dx+(endX-x-dx)*f, y+dy+(endY-y-dy)*f-Math.sin(f*Math.PI)*(14+i%28),1.5,1.5);
      });
      if(t<1) dustFrame=requestAnimationFrame(drift);else layer.remove();
    }
    dustFrame=requestAnimationFrame(drift);
  }
  function sceneTurn(direction) {
    if (!availableScenes || continuous) { turnPage(chapter+direction); return; }
    const next=scenePosition+direction;
    if(next<0 || next>=availableScenes.length) { turnPage(chapter+direction); return; }
    const sable = chapter===2 && scenePosition===0 && direction===1 ? $('chapter-page').querySelector('[data-gloss="sable"]')?.getBoundingClientRect() : null;
    scenePosition=next;remember(chapter,next);
    renderChapterPage();$('chapter-surface').scrollTop=0;
    showDust(sable);
  }
  pageMode.addEventListener('click',()=>{
    if(!availableScenes)return;
    if(chapter===2 && continuous) {
      const visible=[...$('chapter-page').querySelectorAll('.original-line')].find(el=>el.getBoundingClientRect().bottom>$('chapter-surface').getBoundingClientRect().top);
      film?.bookmarkParagraph(Number(visible?.dataset.paragraph || 1));
      continuous=false;renderChapterPage();return;
    }
    if(continuous){
      const top=$('chapter-surface').getBoundingClientRect().top;
      const first=[...$('chapter-page').querySelectorAll('.original-line')].find(el=>el.getBoundingClientRect().bottom>top);
      const para=Number(first?.dataset.paragraph || 1);
      scenePosition=availableScenes.findIndex(row=>row[0]>=para);
      remember(chapter,scenePosition);
    }
    continuous=!continuous;remember('continuous',continuous?1:0);
    renderChapterPage();$('chapter-surface').scrollTop=0;
    if(continuous && scenePosition>0){
      const first=availableScenes[scenePosition-1][0]+1;
      $('chapter-page').querySelector('[data-paragraph="'+first+'"]')?.scrollIntoView({block:'start'});
    }
  });
  dialog.addEventListener('keydown',event=>{
    if(dialog.classList.contains('prince-cinema') || !availableScenes || continuous || event.altKey || event.metaKey || event.ctrlKey || event.shiftKey || event.target.matches('input,textarea,select') || window.getSelection()?.toString()) return;
    if(event.key==='ArrowRight' || event.key==='ArrowLeft'){
      event.preventDefault();sceneTurn(event.key==='ArrowRight'?1:-1);
    }
  });
  $('chapter-page').addEventListener('click', event => {
    const word = event.target.closest('[data-gloss]');
    if (!word) return;
    const note = $('word-note');
    note.querySelector('strong').textContent = word.textContent;
    note.querySelector('span').textContent = PrinceTableaux.glosses[word.dataset.gloss];
    note.hidden = false;
  });
  $('word-note').querySelector('button').onclick=()=>{ $('word-note').hidden=true; };
  let film;
  function renderChapterPage() {
    const page = $('chapter-page');
    cancelEffects();page.replaceChildren();
    const add = (tag, value, parent = page) => {
      const el = document.createElement(tag);
      el.textContent = value;
      parent.append(el);
      return el;
    };
    $('remove-book').hidden = !personalBook;
    const book = personalBook || onlineBook;
    const sequence = PrinceTableaux.chapters[chapter];
    availableScenes = !personalBook && sequence && book?.[chapter-1]?.length===sequence.at(-1)[0] ? sequence : null;
    if(chapter===2 && availableScenes && !continuous) {
      if(!film) film=PrinceDesert.create({
        root:$('desert-stage'), dialog, scenes:availableScenes, recall, remember,
        close:leaveReader, finish:()=>turnPage(3),
        readWhole(paragraph) {
          continuous=true;
          renderChapterPage();
          page.querySelector('[data-paragraph="'+paragraph+'"]')?.scrollIntoView({block:'start'});
          pageMode.focus({preventScroll:true});
        }
      });
      dialog.classList.remove('staged');
      film.open(book[1], scenePosition);
      return;
    }
    film?.hide();
    const staged=Boolean(availableScenes && !continuous);
    const margin=$('margin-drawing'), plate=$('folio-plate');
    pageMode.hidden=!availableScenes;pageMode.textContent=staged?'连续阅读':'分幕阅读';
    if(chapter===2 && availableScenes) pageMode.textContent='逐句剧场';
    dialog.classList.toggle('staged',staged); margin.hidden=!staged;
    const row=staged ? availableScenes[scenePosition] : null;
    const start=staged && scenePosition ? availableScenes[scenePosition-1][0] : 0;
    const end=staged ? row[0] : book?.[chapter-1]?.length;
    $('prev').textContent=staged && scenePosition>0 ? '← 上一幕' : '← 上一章';
    $('next').textContent=staged && scenePosition<availableScenes.length-1 ? '继续 ✧' : '下一章 →';
    $('reader-page').textContent=staged ? '第 '+chapter+' 章 · '+(scenePosition+1)+' / '+availableScenes.length+' 幕' : roman(chapter)+'　/　XXVII';
    $('reader-page').setAttribute('aria-label',staged ? $('reader-page').textContent : '第 '+chapter+' 章，共 27 章');
    if(staged){
      const [,fr,zh,motif]=row;
      updateTableauPlate(motif);
      $('reader-label').textContent='Chapitre '+roman(chapter)+' · Tableau '+roman(scenePosition+1);
      $('reader-heading').textContent=fr;$('reader-zh').textContent=zh;
      const moving = !quietView && !motionPreference.matches;
      const edge = dialog.querySelector('.edge-life');
      edge.dataset.margin = chapter===2 ? 'desert' : 'rose';
      edge.getAnimations?.().forEach(effect=>effect.cancel());
      if (moving && typeof edge.animate === 'function') {
        const rise = chapter===2 ? -5 : 4;
        edge.animate([{opacity:.2,transform:'translateY('+rise+'px)'},{opacity:1,offset:.55},{opacity:1,transform:'none'}],{duration:820,easing:'ease-out'});
      }
      stopDrawing=PrinceTableaux.illustrate(margin,motif,moving);
      const ornament = $('reader-label');
      ornament.getAnimations?.().forEach(effect=>effect.cancel());
      if (moving && typeof ornament.animate === 'function') {
        ornament.animate([{color:'#865b59'},{color:'#b18a57',offset:.42},{color:'#865b59'}], {duration:700});
      }
    } else {
      delete plate.dataset.motif;
      $('reader-label').textContent='Chapitre '+roman(chapter);
      $('reader-heading').textContent=chapters[chapter-1][0];$('reader-zh').textContent=chapters[chapter-1][1];
      if(availableScenes || personalBook) {
        const base=plates[chapter>=24 ? 0 : routes.findIndex(r=>r[2]<=chapter&&r[3]>=chapter)];
        plate.dataset.scene=base.file;$('plate-image').src='petit-prince-plate-'+base.file+'.webp';
        $('plate-image').alt=base.alt;$('plate-fr').textContent=base.fr;$('plate-zh').textContent=base.zh;
      }
    }
    if (book) {
      add('p', personalBook ? '法语原文 · 我的版本' : '法语原文',page).className='text-kind';
      for (let i=start;i<end;i++) {
        const el=add('p','');el.className='original-line';el.lang='fr';el.dataset.paragraph=i+1;
        if(availableScenes) PrinceTableaux.typeset(el,book[chapter-1][i]);
        else el.textContent=book[chapter-1][i];
      }
      if (!personalBook && (!staged || scenePosition===availableScenes.length-1)) {
        const credit = add('p', 'Antoine de Saint-Exupéry · ');
        credit.className = 'source-credit';
        const source = add('a', '法文转写来源 ↗', credit);
        source.href = PrinceOnlineBook.source;
        source.target = '_blank';
        source.rel = 'noopener';
      }
    } else {
      const status = add('p', editionError ? '法语原文暂时未能载入。' : '正在载入法语原文…');
      status.setAttribute('role', 'status');
      if (editionError) {
        const retry = add('button', '重新载入正文');
        retry.type = 'button';
        retry.className = 'minor';
        retry.onclick = () => { editionError = false; showChapter(); };
        const original = add('a', '打开原版插图本 ↗');
        original.className = 'minor';
        original.href = $('original').href;
        original.target = '_blank';
        original.rel = 'noopener';
      }
    }
    if(staged && scenePosition<availableScenes.length-1) return;
    const guide = add('details', '');
    add('summary', '本章导读与中文', guide);
    const [fr, zh] = PrinceNotes[chapter - 1];
    add('p', fr, guide).lang = 'fr';
    add('p', zh, guide).lang = 'zh-CN';
  }
  $('book-file').addEventListener('change',async event=>{
    const file=event.target.files[0];if(!file)return;
    try {const result=await PrinceLocalBook.loadFile(file);personalBook=result.book;showChapter();$('chapter-surface').scrollTop=0;$('import-box').open=false;
      $('import-status').textContent=result.persisted?'已载入 27 章，保存在本机。':'已载入 27 章，当前浏览器只能在本次打开期间保留。';}
    catch(error){$('import-status').textContent=error.message;}
    finally{event.target.value='';}
  });
  $('remove-book').addEventListener('click',()=>{PrinceLocalBook.clear();personalBook=null;editionError=false;showChapter();$('chapter-surface').scrollTop=0;$('import-status').textContent='已移除导入的版本。';});
  function closeReader() {
    if(!dialog.open)return;
    film?.hide();cancelEffects();dialog.close();$('chapter-page').replaceChildren();
    if(opener?.isConnected)opener.focus({preventScroll:true});
    else routeList.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
  }
  function route() {
    const match=location.hash.match(/^#chapitre-(\d{1,2})$/);
    if(match&&Number(match[1])>=1&&Number(match[1])<=27){openReader(Number(match[1]));return;}
    closeReader();
    if(location.hash==='#studio'||location.hash==='#atlas')returnHash=location.hash;
  }
  function leaveReader() {
    history.replaceState(null,'',returnHash);
    closeReader();
  }
  function turnPage(n) {
    if(n<1||n>chapters.length)return;
    history.replaceState(null,'','#chapitre-'+n);openReader(n);
  }
  dialog.querySelector('[data-close]').addEventListener('click',leaveReader);
  dialog.addEventListener('cancel',e=>{e.preventDefault();leaveReader();});
  dialog.addEventListener('click',e=>{if(e.target===dialog){const rect=dialog.getBoundingClientRect();if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)leaveReader();}});
  $('hint-toggle').addEventListener('click',()=>{const hint=$('reader-hint');hint.hidden=!hint.hidden;$('hint-toggle').setAttribute('aria-expanded',String(!hint.hidden));$('hint-toggle').textContent=hint.hidden?'章节旁注 ＋':'收起旁注 −';});
  $('prev').addEventListener('click',()=>sceneTurn(-1));$('next').addEventListener('click',()=>sceneTurn(1));
  const payload=(scene,sample)=>({model_id:'eleven_v3',inputs:(sample?scene.lines.slice(...scene.sample):scene.lines).map(([role,text])=>({voice_id:voices[role].id,text}))});
  function selectScene(i) {
    currentScene=i;const scene=scenes[i];
    [...$('scene-list').children].forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)));
    const lines=scene.lines.map(([role,text])=>'<li><small>'+voices[role].name+'</small><p lang="fr">'+text.replace(/\[[^\]]+\]\s*/g,'')+'</p></li>').join('');
    const roles=[...new Set(scene.lines.map(l=>l[0]))].map(k=>voices[k].name+' · '+voices[k].voice).join('　／　');
    $('scene-sheet').innerHTML='<p class="over rust">Chapitre '+roman(scene.chapter)+' · '+scene.roles+'</p><h3 lang="fr">'+scene.fr+'</h3><p class="cue">'+scene.cue+'</p><ol class="lines">'+lines+'</ol><details><summary>ElevenLabs 导演提示与试录稿</summary><p lang="fr">'+scene.direction+'</p><p>'+roles+'。'+scene.test+'</p><p>这些对白为原创排演改编。复制的数据已按角色配声，方括号标注语气；法语导演说明供排演参考。正式录制前核听一次短样。</p><div class="prompt-actions"><button class="minor" data-copy>复制短样 JSON</button><button class="minor" data-full>下载本场 JSON</button><a class="minor" href="petit-prince-direction.md" download>全本导演手记 ↓</a><span class="copy-status" role="status"></span></div></details>';
    const status=$('scene-sheet').querySelector('.copy-status');
    const download=(sample)=>{
      const blob=new Blob([JSON.stringify(payload(scene,sample),null,2)],{type:'application/json'});
      const link=document.createElement('a');const objectUrl=URL.createObjectURL(blob);link.href=objectUrl;link.download='petit-prince-'+scene.chapter+(sample?'-sample':'')+'.json';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(objectUrl),1500);
    };
    $('scene-sheet').querySelector('[data-copy]').onclick=async()=>{try{await navigator.clipboard.writeText(JSON.stringify(payload(scene,true),null,2));status.textContent='已复制短样';}catch{download(true);status.textContent='短样已作为文件下载';}};
    $('scene-sheet').querySelector('[data-full]').onclick=()=>download(false);
  }
  scenes.forEach((s,i)=>{const b=document.createElement('button');b.type='button';b.innerHTML='<b>'+s.zh+'</b><i lang="fr">'+s.fr+'</i>';b.onclick=()=>selectScene(i);$('scene-list').append(b);});
  selectScene(currentScene);selectRoute(0);updateStart();window.addEventListener('hashchange',route);route();
})();
