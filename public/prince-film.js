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

  function atmosphere(canvas, dock) {
    const ctx=canvas.getContext('2d');
    let raf=0, width=0, height=0, base=0, scale=1, last=0, stamp=0;
    let motif='dunes', day=false, active=false, moving=false, grains=[];
    const tau=2*Math.PI;
    const size=()=>{
      const box=canvas.getBoundingClientRect();
      width=box.width;height=box.height;base=dock.getBoundingClientRect().top-box.top;
      scale=Math.min(window.devicePixelRatio||1,1.6);
      if(width&&height){canvas.width=Math.round(width*scale);canvas.height=Math.round(height*scale);}
    };
    function star(x,y,r,a) {
      ctx.globalAlpha=a;ctx.fillStyle='#fff0bb';
      ctx.beginPath();ctx.moveTo(x,y-r*1.5);ctx.quadraticCurveTo(x+.1*r,y-.15*r,x+r,y);
      ctx.quadraticCurveTo(x+.12*r,y+.13*r,x,y+r*1.5);ctx.quadraticCurveTo(x-.12*r,y+.13*r,x-r,y);
      ctx.quadraticCurveTo(x-.13*r,y-.15*r,x,y-r*1.5);ctx.fill();
    }
    function stroke(path, alpha, weight=1) {
      ctx.globalAlpha=alpha;ctx.lineWidth=weight;ctx.strokeStyle=day?'#735640':'#f2ce91';ctx.stroke(path);
    }
    function draw(now) {
      if(!ctx||!width||!height)return;
      const t=moving?(now-stamp)/1000:2.4, ink=day?'#88623e':'#eec88c';
      ctx.setTransform(scale,0,0,scale,0,0);ctx.clearRect(0,0,width,height);
      const side=width<720?9:width*.018;
      const rail=width<720?Math.min(132,width*.35):Math.min(330,width*.28);
      ctx.lineCap='round';
      if(!day){
        for(let i=0;i<8;i++){
          const phase=(t+3.76*i)%(7.3+i*.29), p=Math.min(1,phase/1.9);
          if(phase<1.9&&moving)star(width*[.085,.33,.77,.56,.19,.91,.43,.68][i],height*(.105+(i*13%18)/100),2.5+i%3,.88*Math.sin(p*Math.PI)**2);
        }
        if(moving&&t>8 && t%15<1){
          const f=t%15, x=width*(.17+.17*f),y=height*(.12+.09*f);
          const streak=new Path2D();streak.moveTo(x-26,y-10);streak.lineTo(x,y);stroke(streak,.48*Math.sin(f*Math.PI));star(x,y,2.3,.8*Math.sin(f*Math.PI));
        }
      }
      // The bottom illustration is separated from the text by the dock's ruled edge.
      ctx.save();ctx.translate(side,base-3);
      if(['dunes','steps','paper','boa'].includes(motif)){
        for(let j=0;j<2;j++){
          const ripple=new Path2D();
          for(let i=0;i<31;i++){
            const x=rail*i/30,y=-6-j*3-Math.sin(i/8+t*.32+j*.5)*3;
            if(i===0)ripple.moveTo(x,y);else ripple.lineTo(x,y);
          }
          stroke(ripple,.26-j*.08,.85);
        }
        if(motif==='steps'||motif==='paper'){
          for(let i=0;i<9;i++){
            const a=moving?Math.min(1,Math.max(0,(t%8-.25*i)*3),Math.max(0,(8-t%8)*1.9)):1;
            ctx.fillStyle=ink;ctx.globalAlpha=a*.75;
            ctx.beginPath();ctx.ellipse(12+i*rail/12,-14-i*.55+(i%2?3:-1),2.75,1.1,-.3,0,tau);ctx.fill();
          }
        }
      }else if(['sheep','ram','old'].includes(motif)){
        const wool=new Path2D();
        for(let j=0;j<6;j++){const x=12+j*12;wool.moveTo(x,-8);wool.bezierCurveTo(x+1,-22-j%3,x+15,-18,x+9,-10);}
        stroke(wool,.55,1.35);
        if(moving){const t0=(t*24)%(rail+12);star(t0,-9+Math.sin(t*5),2,.47);}
      }else{
        for(let j=0;j<13;j++){
          const x=rail*(.14+j*.055), bend=Math.sin(t*1.2-j*.29)*3;
          const blade=new Path2D();blade.moveTo(x,0);blade.quadraticCurveTo(x-1,-8,x-3+bend,-7-(j*7%14));stroke(blade,.56,1.2);
        }
      }
      ctx.restore();
      // A few grains at the outer edge make the wind visible even while the reader waits.
      if(moving && ['dunes','steps','paper','boa'].includes(motif)){
        for(let i=0;i<13;i++){
          const p=(t*.16+i*.157)%1, x=width*(.971+.018*Math.sin(p*5+i)),y=height*(.18+p*.49);
          ctx.globalAlpha=.33*Math.sin(Math.PI*p)**2;ctx.fillStyle=ink;ctx.fillRect(x,y,1.25,1.25);
        }
      }
      if(grains.length){
        const f=Math.min(1,(now-grains[0].time)/910);
        for(const g of grains){const e=f*f;ctx.globalAlpha=(1-f)*.95;ctx.fillStyle=g.color;
          ctx.fillRect(g.x+e*g.dx+Math.sin(f*5+g.a)*f*9,g.y+f*g.dy+e*16,1.6,1.6);}
        if(f>=1)grains=[];
      }
      ctx.globalAlpha=1;
    }
    function tick(now){if(!active||!moving)return;if(now-last>=44){draw(now);last=now;}raf=requestAnimationFrame(tick);}
    function stop(){active=false;cancelAnimationFrame(raf);grains=[];}
    return {
      set(next,light,animate,reset){
        if(!ctx)return;
        if(reset||!active)stamp=performance.now();
        cancelAnimationFrame(raf);active=true;motif=next;day=light;moving=animate;
        size();draw(performance.now());if(animate)raf=requestAnimationFrame(tick);
      },
      resize(){if(active){size();draw(performance.now());}},
      sand(node){
        if(!node||!moving)return;
        const bounds=node.getBoundingClientRect(),origin=canvas.getBoundingClientRect();
        const font=getComputedStyle(node),sample=document.createElement('canvas');
        const w=Math.min(180,Math.ceil(bounds.width+6)),h=Math.min(85,Math.ceil(bounds.height+4));
        if(w<=2||h<=2)return;sample.width=w;sample.height=h;
        const c=sample.getContext('2d');if(!c)return;
        c.font=font.fontSize+' '+font.fontFamily;c.textBaseline='middle';c.fillText(node.textContent,1,h*.51);
        const pixels=c.getImageData(0,0,w,h).data, time=performance.now();grains=[];
        for(let y=1;y<h;y+=2)for(let x=1;x<w;x+=2){
          if(pixels[(w*y+x)*4+3]<40)continue;
          grains.push({x:bounds.left-origin.left+x,y:bounds.top-origin.top+y,dx:32+(x*17+y*23)%97,dy:12+(y*13+x)%23,a:y*.14,time,color:day?'#99652e':'#f6cb82'});
        }
      }, stop
    };
  }
  function create({root,dialog,scenes,recall,remember,close,finish,readWhole}) {
    const $=id=>root.querySelector('#'+id);
    const paragraph=$('film-line'), box=$('film-copy'), play=$('film-play');
    const pages=[...root.querySelectorAll('.film-picture')], marks=$('film-marks');
    const media=matchMedia('(prefers-reduced-motion: reduce)');
    const air=atmosphere($('desert-air'),root.querySelector('.film-dock'));
    let book=null, lines=[], index=0, scene=-1, art='', front=0, playing=false, timer=0, open=false;
    let still=recall('film.still')==='1', stopSketch=()=>{}, pictureTimer=0;
    const animated=()=>!still&&!media.matches&&!document.hidden;
    const sceneButtons=scenes.map((row,i)=>{
      const button=document.createElement('button');button.type='button';button.title=row[2];
      button.setAttribute('aria-label','第 '+(i+1)+' 幕 · '+row[2]);
      button.addEventListener('click',()=>{pause();go(lines.findIndex(line=>line.scene===i));});
      marks.append(button);return button;
    });
    function schedule(){
      clearTimeout(timer);
      if(!playing||!open||document.hidden)return;
      const words=lines[index].text.trim().split(/\s+/u).length;
      timer=setTimeout(()=>{
        if(index+1<lines.length)go(index+1);else pause();
      },Math.min(16000,Math.max(2700,1050+words*475)));
    }
    function pause(){
      clearTimeout(timer);playing=false;play.textContent='▷ 连续播放';play.setAttribute('aria-pressed','false');
    }
    function updatePicture(next,reverse){
      const [name,x,mobileX]=directions[next],changed=art!==name;
      const light=next>=2;
      root.dataset.light=light?'day':'night';root.dataset.motif=scenes[next][3];
      if(!changed){
        pages[front].style.setProperty('--shot-x',x);pages[front].style.setProperty('--mobile-x',mobileX);
        return;
      }
      clearTimeout(pictureTimer);
      const old=pages[front];old.classList.remove('arrive');
      const incoming=pages[1-front];incoming.classList.remove('arrive','front');
      incoming.style.backgroundImage='url("prince-film-'+name+'.webp")';
      incoming.style.setProperty('--shot-x',x);incoming.style.setProperty('--mobile-x',mobileX);
      incoming.classList.add('front');
      if(art&&animated()&&!reverse){
        void incoming.offsetWidth;incoming.classList.add('arrive');
        pictureTimer=setTimeout(()=>{old.classList.remove('front');incoming.classList.remove('arrive');},1100);
      }else old.classList.remove('front');
      front=1-front;art=name;
    }
    function render(reverse=false){
      const entry=lines[index], row=scenes[entry.scene], shifted=scene!==entry.scene;
      $('film-gloss').hidden=true;
      scene=entry.scene;updatePicture(scene,reverse);
      $('film-title').textContent=row[1];$('film-scene-zh').textContent=row[2];
      paragraph.replaceChildren();paragraph.classList.toggle('handwritten',entry.spoken);
      paragraph.dataset.paragraph=entry.paragraph;paragraph.dataset.scene=scene+1;
      PrinceTableaux.typeset(paragraph,entry.text.trim());
      box.scrollTop=0;
      $('film-count').textContent='第 '+(index+1)+' / '+lines.length+' 句';
      $('film-prev').disabled=index===0;
      $('film-next').innerHTML=index===lines.length-1?'下一章 <span aria-hidden="true">→</span>':'下一句 <span aria-hidden="true">→</span>';
      sceneButtons.forEach((b,i)=>{if(i===scene)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');});
      $('film-motion').setAttribute('aria-pressed',String(still||media.matches));
      $('film-motion').disabled=media.matches;
      $('film-motion').textContent=media.matches?'静态模式':still?'恢复动效':'静止画面';
      if(shifted||!open){stopSketch();stopSketch=PrinceTableaux.illustrate($('desert-sketch'),row[3],animated());}
      air.set(row[3],scene>=2,animated(),shifted);
      if(animated()&&paragraph.animate){
        paragraph.getAnimations().forEach(a=>a.cancel());
        paragraph.animate([{opacity:.18,transform:'translate('+ (reverse?-7:7)+'px,5px)'},{opacity:1,transform:'none'}],
          {duration:entry.spoken?560:420,easing:'cubic-bezier(.2,.68,.2,1)'});
        const glint=paragraph.querySelector('[data-gloss="endormi"],[data-gloss="dessine"],[data-gloss="cornes"]');
        if(glint) glint.animate([{textShadow:'0 0 0 transparent'},{textShadow:'0 0 9px var(--glow)',offset:.5},{textShadow:'0 0 0 transparent'}],{duration:1150});
        if(shifted)$('film-title').animate([{opacity:.3,transform:'translateY(9px)'},{opacity:1,transform:'none'}],{duration:650,easing:'ease-out'});
      }
      remember('film.line',index);schedule();
    }
    function go(next){
      if(next<0||next>=lines.length)return;
      const reverse=next<index;
      if(!reverse)air.sand(paragraph.querySelector('[data-gloss="sable"]'));
      index=next;render(reverse);
    }
    function advance(){pause();if(index===lines.length-1)finish();else go(index+1);}
    function motionChanged(){if(open){stopSketch();scene=-1;render();}}
    media.addEventListener('change',motionChanged);
    window.addEventListener('resize',()=>air.resize());
    document.addEventListener('visibilitychange',()=>{if(!open)return;if(document.hidden){pause();stopSketch();air.stop();}else motionChanged();});
    $('film-prev').onclick=()=>{pause();go(index-1);};
    $('film-next').onclick=advance;
    $('film-whole').onclick=()=>{pause();readWhole(lines[index].paragraph);};
    $('film-close').onclick=close;
    $('film-motion').onclick=()=>{if(media.matches)return;still=!still;remember('film.still',still?1:0);motionChanged();};
    play.onclick=()=>{
      if(playing){pause();return;}
      if(index===lines.length-1)go(0);
      playing=true;play.textContent='Ⅱ 暂停';play.setAttribute('aria-pressed','true');schedule();
    };
    $('film-gloss').querySelector('button').onclick=()=>{$('film-gloss').hidden=true;};
    root.addEventListener('click',event=>{
      const word=event.target.closest('[data-gloss]');
      if(word){
        pause();const note=$('film-gloss');note.querySelector('b').textContent=word.textContent;
        note.querySelector('span').textContent=PrinceTableaux.glosses[word.dataset.gloss];note.hidden=false;return;
      }
      if(event.target.closest('button,nav,header,aside')||window.getSelection()?.toString())return;
      advance();
    });
    dialog.addEventListener('keydown',event=>{
      if(!open||event.shiftKey||event.ctrlKey||event.metaKey||event.altKey||window.getSelection()?.toString())return;
      if(event.key==='ArrowLeft'){event.preventDefault();pause();go(index-1);}
      if(event.key==='ArrowRight'){event.preventDefault();advance();}
      if(event.code==='Space'&&!event.target.closest('button,a,input')){event.preventDefault();play.click();}
    });
    return {
      open(paras, previousScene = 0){
        if(book !== paras){
          book = paras;
          lines = makeLines(paras, scenes);
          const bookmark = recall('film.line');
          const saved = Number(bookmark);
          const firstLine = lines.findIndex(line => line.scene === previousScene);
          index = bookmark != null && Number.isInteger(saved) && saved >= 0 && saved < lines.length
            ? saved : Math.max(0, firstLine);
        }
        if(!lines.length)return;
        root.hidden=false;dialog.classList.add('prince-cinema');dialog.setAttribute('aria-labelledby','film-title');
        if(!open){scene=-1;art='';}open=true;render();$('film-next').focus({preventScroll:true});
      },
      bookmarkParagraph(num){if(lines[index]?.paragraph!==num){const at=lines.findIndex(e=>e.paragraph===num);if(at>=0)index=at;}},
      hide(){
        if(!open)return;open=false;pause();stopSketch();air.stop();clearTimeout(pictureTimer);
        pages.forEach(p=>p.classList.remove('front','arrive'));root.hidden=true;
        dialog.classList.remove('prince-cinema');dialog.setAttribute('aria-labelledby','reader-heading');
      }
    };
  }
  return {create,makeLines};
})();
