/* Sentence-led staging for the aviator's first meeting in the Sahara. */
const PrinceDesert = (() => {
  'use strict';
  const directions = [
    ['stars','48%','27%'], ['stars','51%','31%'],
    ['boy','41%','21%'], ['boy','35%','16%'],
    ['pencil','42%','20%'], ['pencil','46%','25%'], ['pencil','38%','17%'],
    ['crate','45%','18%'], ['crate','51%','24%']
  ];
  function makeLines(paragraphs, scenes) {
    const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('fr',{granularity:'sentence'}) : null;
    const lines = [];
    paragraphs.forEach((para, index) => {
      const scene = scenes.findIndex(row => index < row[0]);
      const pieces = segmenter
        ? Array.from(segmenter.segment(para), part => part.segment)
        : para.match(/[^.!?…]+(?:[.!?…]+["»”]*\s*|$)|[.!?…]+\s*/gu) || [para];
      let carry = '';
      for (const piece of pieces) {
        carry += piece;
        if (!carry.trim() || /^\s*[-–—«»"“”]+\s*$/.test(carry)) continue;
        lines.push({text:carry, paragraph:index+1, scene, spoken:/^\s*[-–—]/.test(para)});
        carry = '';
      }
      if (carry && lines.length) lines.at(-1).text += carry;
    });
    return lines;
  }

  const pictures = [
    { name:'stars', label:'星空与飞机', scene:0 },
    { name:'boy', label:'初见小王子', scene:2, interlude:'arrival' },
    { name:'pencil', label:'给他画羊', scene:4, interlude:'sheep' },
    { name:'crate', label:'沙地上的箱子', scene:7, interlude:'box' }
  ];

  function create({root,dialog,scenes,recall,remember,close,finish,readWhole}) {
    const $ = id => root.querySelector('#'+id);
    const paragraph=$('film-line'), box=$('film-copy'), play=$('film-play'), gloss=$('film-gloss');
    const pages=[...root.querySelectorAll('.film-picture')], relief=root.querySelector('.film-relief');
    const media=matchMedia('(prefers-reduced-motion: reduce)');
    const corner=PrinceFilmArt.corner($('film-corner')), cinema=PrinceFilmArt.interlude($('film-interlude'));
    let book=null, lines=[], index=0, scene=-1, art='', front=0, open=false, playing=false, cutting=false;
    let timer=0, pictureTimer=0, stopSketch=()=>{}, touch=null, suppressClickUntil=0;
    let still=recall('film.still')==='1';
    const moving=()=>!media.matches && !still && !document.hidden;

    const marks=pictures.map(picture=>{
      const button=document.createElement('button');
      button.type='button';
      button.setAttribute('aria-label','插画 · '+picture.label);
      button.title=picture.label;
      button.onclick=()=>{
        pause();
        go(lines.findIndex(line=>line.scene===picture.scene),'choose');
      };
      $('film-marks').append(button);
      return button;
    });

    function setPlaying(on) {
      playing=on;
      play.setAttribute('aria-pressed',String(on));
      play.setAttribute('aria-label',on?'暂停':'连续播放');
      play.title=on?'暂停':'连续播放';
    }
    function pause(){ clearTimeout(timer); setPlaying(false); }
    function schedule(){
      clearTimeout(timer);
      if(!playing || !open || cutting || document.hidden)return;
      const words=lines[index].text.trim().split(/\s+/u).length;
      timer=setTimeout(()=>{
        if(index+1<lines.length)go(index+1,'forward');else pause();
      },Math.min(16000,Math.max(2700,1050+words*475)));
    }
    function endCut() {
      cinema.stop();cutting=false;root.classList.remove('film-cutting');
    }
    function startCut(kind) {
      clearTimeout(timer);cutting=true;
      cinema.play(kind,()=>root.classList.add('film-cutting'),()=>{cutting=false;root.classList.remove('film-cutting');schedule();});
    }
    function updatePicture(entry,animated) {
      const [name,x,mobileX]=directions[entry.scene];
      const change=art!==name;
      root.dataset.art=name;
      root.dataset.light=entry.scene<2?'night':'day';
      root.dataset.motif=scenes[entry.scene][3];
      const theme=name==='stars'?(entry.paragraph===1?'stars':entry.scene===0?'night':'sunrise'):
        name==='boy'?'sunrise':name==='pencil'?'graphite':'amber';
      root.dataset.theme=theme;
      if(change){
        clearTimeout(pictureTimer);
        const old=pages[front],incoming=pages[1-front];
        for(const page of pages)page.classList.remove('arrive','front');
        const url='url("prince-film-'+name+'.webp")';
        incoming.style.backgroundImage=url;
        relief.style.backgroundImage=url;
        if(art && animated){
          old.classList.add('front');incoming.classList.add('arrive');
          pictureTimer=setTimeout(()=>{old.classList.remove('front');incoming.classList.remove('arrive');},850);
        }
        incoming.classList.add('front');front=1-front;art=name;
      }
      root.style.setProperty('--shot-x',x);
      root.style.setProperty('--mobile-x',mobileX);
      marks.forEach((b,i)=>{
        if(pictures[i].name===name)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');
      });
      corner.set(theme,moving());
    }
    function render(direction='restore') {
      const entry=lines[index],row=scenes[entry.scene],shifted=entry.scene!==scene;
      const picture=pictures.find(p=>p.scene===entry.scene);
      const startsHere=!index || lines[index-1].scene!==entry.scene;
      const cut=startsHere && (direction==='forward' || direction==='choose') && moving() && picture?.interlude;
      gloss.hidden=true;scene=entry.scene;
      updatePicture(entry,shifted && direction==='forward' && moving() && !cut);
      $('film-title').textContent=row[1];$('film-scene-zh').textContent=row[2];
      paragraph.replaceChildren();paragraph.classList.toggle('handwritten',entry.spoken);
      paragraph.dataset.paragraph=entry.paragraph;paragraph.dataset.scene=entry.scene+1;
      PrinceTableaux.typeset(paragraph,entry.text.trim());
      for(const word of paragraph.querySelectorAll('[data-gloss]'))word.setAttribute('aria-controls','film-gloss');
      box.scrollTop=0;
      if(shifted){stopSketch();stopSketch=PrinceTableaux.illustrate($('desert-sketch'),row[3],moving());}
      if(moving() && !cut && direction!=='restore' && paragraph.animate){
        paragraph.getAnimations().forEach(a=>a.cancel());
        paragraph.animate([{opacity:.45,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:260,easing:'ease-out'});
        if(shifted)box.animate([{transform:'translateX(5px)'},{transform:'none'}],{duration:420,easing:'ease-out'});
      }
      remember('film.line',index);
      if(cut)startCut(cut);else schedule();
    }
    // When the narrator leaves the sand, a few grains carry the eye from the word into the painting.
    function scatterSand(word) {
      if(!word || !moving() || !word.animate)return;
      const rect=word.getBoundingClientRect(), stage=root.getBoundingClientRect();
      const layer=document.createElement('span');
      layer.className='film-grains';layer.setAttribute('aria-hidden','true');root.append(layer);
      for(let i=0;i<22;i++){
        const grain=document.createElement('i');
        grain.style.left=(rect.left-stage.left+(i*17%97)/97*rect.width)+'px';
        grain.style.top=(rect.top-stage.top+rect.height*(.34+(i*7%19)/45))+'px';
        layer.append(grain);
        grain.animate([{opacity:.85,transform:'translate(0,0)'},{opacity:0,transform:'translate('+(-34-i*5)+'px,'+(8+i*3%27)+'px)'}],
          {duration:520+i*12,fill:'both',easing:'ease-out'});
      }
      setTimeout(()=>layer.remove(),820);
    }
    function go(next,direction){
      if(next<0 || next>=lines.length)return;
      if(direction==='forward')scatterSand(paragraph.querySelector('[data-gloss="sable"]'));
      endCut();index=next;render(direction);
    }
    function step(amount) {
      pause();
      if(amount===1 && index===lines.length-1){endCut();finish();return;}
      go(index+amount,amount===1?'forward':'back');
    }
    function centerDepth() {
      root.style.setProperty('--pan-x','0px');root.style.setProperty('--pan-y','0px');
    }
    root.addEventListener('pointermove',event=>{
      if(!open || event.pointerType!=='mouse' || !moving() || cutting)return;
      const bounds=root.getBoundingClientRect();
      const x=(event.clientX-bounds.left)/bounds.width-.5,y=(event.clientY-bounds.top)/bounds.height-.5;
      root.style.setProperty('--pan-x',(x*11).toFixed(2)+'px');root.style.setProperty('--pan-y',(y*7).toFixed(2)+'px');
    });
    root.addEventListener('pointerleave',centerDepth);
    root.addEventListener('touchstart',event=>{
      touch=null;
      if(event.touches.length!==1 || event.target.closest('nav,header,aside,button'))return;
      touch=event.touches[0];
    },{passive:true});
    root.addEventListener('touchcancel',()=>{touch=null;});
    root.addEventListener('touchend',event=>{
      const start=touch;touch=null;
      if(!start || event.touches.length || window.getSelection()?.toString())return;
      const end=event.changedTouches[0], dx=end.clientX-start.clientX, dy=end.clientY-start.clientY;
      if(Math.abs(dx)>50 && Math.abs(dx)>Math.abs(dy)*1.6){
        suppressClickUntil=performance.now()+400;step(dx<0?1:-1);
      }
    },{passive:true});
    root.addEventListener('click',event=>{
      if(performance.now()<suppressClickUntil)return;
      const word=event.target.closest('[data-gloss]');
      if(!word || !paragraph.contains(word) || window.getSelection()?.toString())return;
      pause();gloss.querySelector('b').textContent=word.textContent;
      gloss.querySelector('span').textContent=PrinceTableaux.glosses[word.dataset.gloss];gloss.hidden=false;
    });
    dialog.addEventListener('keydown',event=>{
      if(!open || event.isComposing || event.altKey || event.metaKey || event.ctrlKey || event.shiftKey)return;
      if(event.key.toLowerCase()==='m'){
        if(!event.repeat && !media.matches){still=!still;remember('film.still',still?'1':'0');refreshMotion();}
        return;
      }
      const previous=event.key==='ArrowLeft';
      if(!previous && event.key!=='ArrowRight' && event.code!=='Space' && event.key!==' ')return;
      event.preventDefault();if(event.repeat)return;
      root.focus({preventScroll:true});step(previous?-1:1);
    });
    function refreshMotion(){
      if(!open)return;
      endCut();stopSketch();scene=-1;centerDepth();render();
    }
    media.addEventListener('change',refreshMotion);
    window.addEventListener('resize',()=>{if(open)corner.resize();});
    document.addEventListener('visibilitychange',()=>{
      if(!open)return;
      if(document.hidden){pause();endCut();corner.stop();stopSketch();}
      else refreshMotion();
    });
    play.onclick=()=>{
      if(playing){pause();return;}
      if(index===lines.length-1)go(0,'back');
      setPlaying(true);schedule();
    };
    $('film-close').onclick=close;
    $('film-whole').onclick=()=>{pause();readWhole(lines[index].paragraph);};
    gloss.querySelector('button').onclick=()=>{gloss.hidden=true;root.focus({preventScroll:true});};
    return {
      open(paras,previousScene=0) {
        if(book!==paras){
          book=paras;lines=makeLines(paras,scenes);
          const bookmark=recall('film.line'),saved=Number(bookmark);
          index=bookmark!=null && Number.isInteger(saved) && saved>=0 && saved<lines.length?
            saved:Math.max(0,lines.findIndex(line=>line.scene===previousScene));
        }
        if(!lines.length)return;
        root.hidden=false;dialog.classList.add('prince-cinema');dialog.setAttribute('aria-labelledby','film-title');
        if(!open){scene=-1;art='';cinema.preload();}
        open=true;render();root.focus({preventScroll:true});
      },
      bookmarkParagraph(num){
        if(lines[index]?.paragraph===num)return;
        const at=lines.findIndex(line=>line.paragraph===num);if(at>=0)index=at;
      },
      hide(){
        if(!open)return;
        open=false;pause();endCut();stopSketch();corner.stop();clearTimeout(pictureTimer);
        touch=null;centerDepth();pages.forEach(page=>page.classList.remove('front','arrive'));
        root.hidden=true;dialog.classList.remove('prince-cinema');dialog.setAttribute('aria-labelledby','reader-heading');
      }
    };
  }
  return {create,makeLines};
})();
