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
  let currentScene = 0;
  let personalBook = PrinceLocalBook.read();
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
    if(!dialog.open){opener=document.activeElement;dialog.showModal();}
    chapter=n;bookmark=n;
    try{localStorage.setItem(prefix,String(n));}catch{}
    updateStart();selectRoute(routes.findIndex(r=>r[2]<=n&&r[3]>=n));
    $('reader-label').textContent='Chapitre '+roman(n)+' · '+zh;
    $('reader-heading').textContent=title;$('reader-heading').lang='fr';$('hint-fr').textContent=question;$('hint-zh').textContent=hint;
    $('reader-hint').hidden=true;$('hint-toggle').setAttribute('aria-expanded','false');$('hint-toggle').textContent='读前旁注 ＋';
    const url=edition+'#_Toc'+(214655239+n);
    $('original').href=url;$('reader-page').textContent=n+' / '+chapters.length;
    $('prev').disabled=n===1;$('next').disabled=n===chapters.length;
    $('import-box').open=false;$('import-status').textContent='';
    renderChapterPage();
  }
  function renderChapterPage() {
    const page=$('chapter-page');page.replaceChildren();
    const text=(tag,value,cls,lang)=>{const e=document.createElement(tag);e.textContent=value;if(cls)e.className=cls;if(lang)e.lang=lang;page.append(e);return e;};
    $('remove-book').hidden=!personalBook;
    if(personalBook) {
      text('p','Texte français · 本机法语原文','over rust');
      personalBook[chapter-1].forEach(p=>text('p',p,'original-line','fr'));
    } else {
      text('p','Avant de lire · 词间原创导读','over rust');
      const [fr,zh]=PrinceNotes[chapter-1];text('p',fr,'note-lead','fr');
      const tr=document.createElement('details');const summary=document.createElement('summary');summary.textContent='展开中文';tr.append(summary);
      const p=document.createElement('p');p.textContent=zh;tr.append(p);page.append(tr);
      const go=document.createElement('a');go.className='source-cta';go.href=$('original').href;go.target='_blank';go.rel='noopener';
      go.textContent='阅读第 '+chapter+' 章法语原著 ↗';page.append(go);
      text('p','原版插图本 · Ebooks libres et gratuits · 在新标签页打开','source-credit');
    }
    $('chapter-surface').scrollTop=0;
  }
  $('book-file').addEventListener('change',async event=>{
    const file=event.target.files[0];if(!file)return;
    try {const result=await PrinceLocalBook.loadFile(file);personalBook=result.book;renderChapterPage();$('import-box').open=false;
      $('import-status').textContent=result.persisted?'已载入 27 章，保存在本机。':'已载入 27 章，当前浏览器只能在本次打开期间保留。';}
    catch(error){$('import-status').textContent=error.message;}
    finally{event.target.value='';}
  });
  $('remove-book').addEventListener('click',()=>{PrinceLocalBook.clear();personalBook=null;renderChapterPage();$('import-status').textContent='已移除本站保存的正文。';});
  function closeReader() {
    if(!dialog.open)return;
    dialog.close();$('chapter-page').replaceChildren();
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
  $('hint-toggle').addEventListener('click',()=>{const hint=$('reader-hint');hint.hidden=!hint.hidden;$('hint-toggle').setAttribute('aria-expanded',String(!hint.hidden));$('hint-toggle').textContent=hint.hidden?'读前旁注 ＋':'收起旁注 −';});
  $('prev').addEventListener('click',()=>turnPage(chapter-1));$('next').addEventListener('click',()=>turnPage(chapter+1));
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
