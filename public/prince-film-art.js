// Decorative ink and three short, interruptible chapter-II shots. All geometry is in picture space.
const PrinceFilmArt = (() => {
  'use strict';
  const tau = Math.PI * 2;
  const clamp = value => Math.max(0, Math.min(1, value));
  const ease = value => { const t = clamp(value); return t * t * (3 - 2 * t); };
  const paths = new Map();
  function path(ctx, drawing, color, weight = 1) {
    if (!paths.has(drawing)) paths.set(drawing, new Path2D(drawing));
    ctx.strokeStyle = color;
    ctx.lineWidth = weight;
    ctx.stroke(paths.get(drawing));
  }
  function ellipse(ctx,x,y,rx,ry,fill,angle=0) {
    ctx.beginPath(); ctx.ellipse(x,y,rx,ry,angle,0,tau); ctx.fillStyle=fill; ctx.fill();
  }
  function star(ctx, x, y, radius, color) {
    ctx.save(); ctx.translate(x,y); ctx.scale(radius,radius);
    ctx.beginPath(); ctx.moveTo(0,-1.4);
    ctx.quadraticCurveTo(.09,-.13,.84,0); ctx.quadraticCurveTo(.09,.12,0,1.4);
    ctx.quadraticCurveTo(-.09,.14,-.84,0); ctx.quadraticCurveTo(-.1,-.13,0,-1.4);
    ctx.fillStyle=color; ctx.fill(); ctx.restore();
  }
  function corner(canvas) {
    const ctx = canvas.getContext('2d');
    let frame = 0, theme = '', start = 0, last = 0, moving = false;
    function paint(seconds) {
      const w=canvas.width, h=canvas.height;
      ctx.setTransform(w/300,0,0,h/186,0,0);
      ctx.clearRect(0,0,300,186); ctx.lineCap='round'; ctx.lineJoin='round';
      const dark=theme==='stars' || theme==='night';
      const pen=canvas.clientWidth<210?1.45:1;
      const gold=dark?'#e8c880':'#93632d', faint=dark?'#ceb77e88':'#95672966';
      // The two tapered sprays curl towards a single gilded corner on the sheet.
      path(ctx,'M9 22 C48 27 86 5 133 12 S219 39 260 11 Q286 -1 283 19 C278 45 257 54 266 87 S296 130 281 175',gold,1.25*pen);
      path(ctx,'M30 26 C94 23 100 -4 174 16 S249 31 270 13 C252 44 255 67 266 91 S293 142 283 159',faint,.85*pen);
      path(ctx,'M130 12 C106 10 99 23 109 25 C121 26 124 13 146 15 M267 88 C271 69 289 65 286 75 C284 85 271 85 271 101',gold,.95*pen);
      for(const [x,y,r] of [[12,22,1.5],[41,23,1.1],[89,15,1.5],[131,12,1.6],[263,13,2],[268,92,1.4],[282,175,1.2]])ellipse(ctx,x,y,r,r,gold);
      if(dark) {
        for(const [drawing,width] of [
          ['M73 37 C128 2 248 3 269 33 S226 88 174 84 C142 81 164 56 203 43 S269 27 288 38',1.05],
          ['M111 34 C165 12 260 15 272 41 C278 59 249 86 213 101',.65],
          ['M199 22 C224 11 266 32 277 60 S276 111 263 126',.75]
        ])path(ctx,drawing,faint,width*pen);
        const points=[[59,29,2.5],[100,25,3.4],[149,12,2.5],[187,24,3.7],[246,53,5.8],[210,78,2.6],[275,111,3.4],[257,134,2],[284,151,2.3]];
        for(const [x,y,r] of points) {
          const phase=(seconds+x*.067)%7;
          const shine=moving ? Math.max(0,1-Math.abs(phase-2)*1.6) : .34;
          star(ctx,x,y,r*(.75+shine*.45)*Math.sqrt(pen),gold);
          if(shine>.4){ctx.globalAlpha=shine*.5;ellipse(ctx,x,y,r*1.8,r*1.8,'#e7bc5f33');ctx.globalAlpha=1;}
        }
        if(theme==='night') {
          ctx.beginPath();ctx.arc(233,37,11,.3*Math.PI,1.70*Math.PI);
          ctx.quadraticCurveTo(221,39,239.5,46);ctx.fillStyle='#edd4a0';ctx.fill();
        }
        const flight=(seconds+9)%15;
        if(moving && flight<1.15) {
          const f=flight/1.15, x=210-f*142, y=30+f*69;
          const grad=ctx.createLinearGradient(x,y,x+42,y-20);
          grad.addColorStop(0,'#fff0bd');grad.addColorStop(1,'#efd59800');ctx.strokeStyle=grad;
          ctx.globalAlpha=Math.sin(f*Math.PI);ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+42,y-20);ctx.stroke();
          star(ctx,x,y,2.5,'#fff2d0');ctx.globalAlpha=1;
        }
      } else if (theme==='sunrise' || theme==='amber') {
        const visible=moving ? .5-.5*Math.cos(seconds*tau/13) : .64;
        const cy=58-visible*9, cx=231;
        for(let i=0;i<17;i++){
          const a=Math.PI*(.93+i/18*1.14);
          ctx.strokeStyle=faint;ctx.lineWidth=i%3===0?1.4:.7;ctx.beginPath();
          ctx.moveTo(cx+Math.cos(a)*21,cy+Math.sin(a)*21);ctx.lineTo(cx+Math.cos(a)*(i%3===0?31:26),cy+Math.sin(a)*(i%3===0?31:26));ctx.stroke();
        }
        const solar=ctx.createRadialGradient(cx-4,cy-5,1,cx,cy,16);
        solar.addColorStop(0,'#fff3be');solar.addColorStop(.7,'#e7b55e');solar.addColorStop(1,'#cf9152');
        ellipse(ctx,cx,cy,15,15,solar);
        ctx.save();ctx.translate((1-visible)*16,0);
        const cloud='M166 65 Q172 60 181 60 Q185 52 194 56 Q200 43 210 52 Q218 47 224 57 Q237 54 244 63 Q251 62 256 66 C224 74 193 65 166 65 Z';
        const cloudFill=ctx.createLinearGradient(0,50,0,73);cloudFill.addColorStop(0,'#ead8ba');cloudFill.addColorStop(1,'#e1c2ad');
        ctx.fillStyle=cloudFill;ctx.fill(new Path2D(cloud));path(ctx,cloud,gold,.8);ctx.restore();
        path(ctx,'M138 60 Q152 51 166 55 Q176 46 186 50 M197 75 Q218 72 231 76 T261 75 M220 82 Q235 79 248 81',faint,.8);
      } else {
        // Pencil-shaving scrolls and a little sheaf of desert grass.
        path(ctx,'M170 65 C202 62 228 40 263 19 M206 51 Q210 34 228 22 M217 45 Q238 45 253 36 M245 30 Q252 12 263 9 M260 48 Q240 64 236 85',gold,1.1);
        for (const [x,y,a] of [[187,60,-.5],[200,55,-.8],[214,46,-1],[234,41,-.35],[245,34,-.5],[244,66,-1.2]]) {
          ctx.save();ctx.translate(x,y);ctx.rotate(a);path(ctx,'M0 0 Q4 -5 12 -3 Q9 1 0 0',gold,.8);ctx.restore();
        }
        star(ctx,210,51,2+Math.pow(Math.sin(seconds*.52),8)*2,gold);
      }
    }
    function resize() {
      if(!ctx || !theme)return;
      const bounds=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);
      canvas.width=Math.max(1,Math.round(bounds.width*dpr));canvas.height=Math.max(1,Math.round(bounds.height*dpr));
      paint(moving?(performance.now()-start)/1000:0);
    }
    function tick(now) {
      if(now-last>=65){last=now;paint((now-start)/1000);}
      frame=requestAnimationFrame(tick);
    }
    function stop(){cancelAnimationFrame(frame);frame=0;theme='';}
    return {stop,resize,set(next,animate){
      if(!ctx || (next===theme && animate===moving))return;
      stop();theme=next;moving=animate;start=performance.now();resize();
      if(animate)frame=requestAnimationFrame(tick);
    }};
  }

  // These pen strokes are sampled once so the wooden pencil follows the actual graphite tip.
  function curve(start, segments) {
    const points=[start];let from=start;
    for(const [x1,y1,x2,y2,x3,y3] of segments){
      for(let i=1;i<=18;i++){
        const t=i/18,u=1-t;
        points.push([u*u*u*from[0]+3*u*u*t*x1+3*u*t*t*x2+t*t*t*x3,
                     u*u*u*from[1]+3*u*u*t*y1+3*u*t*t*y2+t*t*t*y3]);
      }
      from=[x3,y3];
    }
    return points;
  }
  const sheep=[
    curve([-74,-7],[[-84,-19,-77,-29,-66,-29],[-64,-43,-48,-48,-36,-39],[-29,-54,-11,-52,-3,-43],[11,-54,25,-47,30,-41],[45,-48,59,-38,55,-26],[68,-31,74,-21,68,-13],[52,-10,56,1,65,6],[59,17,42,12,37,2],[21,15,-26,20,-48,10],[-62,18,-79,10,-74,-7]]),
    [[-61,9],[-62,35],[-55,36],[-48,12]], [[-37,15],[-34,37],[-26,37],[-26,16]], [[18,13],[15,37],[23,38],[30,10]], [[32,8],[38,31],[45,32],[43,10]],
    curve([54,-22],[[62,-25,60,-10,55,-5],[47,-9,49,-18,54,-22]]), [[66,-17],[68,-16]]
  ];
  const crate=[
    [[-83,-26],[26,-42],[88,-18],[86,33],[-25,46],[-83,20],[-83,-26]],
    [[-83,-26],[-24,-4],[88,-18]], [[-24,-4],[-25,46]],
    ...[1,2,3].map(i=>curve([-16+i*22,9-i*2],[[ -15+i*22,1-i*2,-6+i*22,3-i*2,-7+i*22,9-i*2],[-8+i*22,15-i*2,-16+i*22,17-i*2,-16+i*22,9-i*2]]))
  ];
  function trace(ctx,strokes,progress) {
    const lengths=strokes.map(points=>points.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p[0]-points[i][0],p[1]-points[i][1]),0));
    let remaining=clamp(progress)*lengths.reduce((a,b)=>a+b,0),tip=strokes[0][0];
    ctx.strokeStyle='#635246';ctx.lineWidth=1.75;ctx.lineCap='round';ctx.lineJoin='round';
    for(const points of strokes){
      if(remaining<=0)break;
      ctx.beginPath();ctx.moveTo(...points[0]);
      for(let i=1;i<points.length && remaining>0;i++){
        const [a,b]=points[i-1],[x,y]=points[i],distance=Math.hypot(x-a,y-b),f=Math.min(1,remaining/(distance||1));
        tip=[a+(x-a)*f,b+(y-b)*f];ctx.lineTo(...tip);remaining-=distance;
      }
      ctx.stroke();
    }
    if(progress<1){
      ctx.save();ctx.translate(...tip);ctx.rotate(-.86);ctx.fillStyle='#ae7948';
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(9,-2.3);ctx.lineTo(55,-2.3);ctx.lineTo(55,2.3);ctx.lineTo(9,2.3);ctx.closePath();ctx.fill();
      ctx.fillStyle='#413b39';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(3,-.95);ctx.lineTo(3,.95);ctx.fill();ctx.restore();
    }
  }
  function interlude(canvas) {
    const ctx=canvas.getContext('2d');
    const images=new Map();
    let frame=0, run=0, loadingTimer=0;
    function image(name){
      if(!images.has(name)){const img=new Image();img.src='prince-film-'+name+'.webp';images.set(name,img);}
      return images.get(name);
    }
    function photograph(name,w,h,zoom,x,y,opacity=1) {
      const img=image(name);
      if(!img.naturalWidth || !img.complete || opacity<=0)return;
      const scale=Math.max(w/img.naturalWidth,h/img.naturalHeight)*zoom;
      const dw=img.naturalWidth*scale,dh=img.naturalHeight*scale;
      ctx.globalAlpha=clamp(opacity);ctx.drawImage(img,(w-dw)*x,(h-dh)*y,dw,dh);ctx.globalAlpha=1;
    }
    function aperture(w,h,f,color) {
      const radius=Math.hypot(w,h)*(.24+f*.85);
      const light=ctx.createRadialGradient(w*.29,h*.45,0,w*.29,h*.45,radius);
      light.addColorStop(0,color);light.addColorStop(1,'rgba(255,231,170,0)');ctx.fillStyle=light;ctx.fillRect(0,0,w,h);
    }
    function draw(kind,t,w,h) {
      ctx.fillStyle=kind==='arrival'?'#21314b':'#dbc4a2';ctx.fillRect(0,0,w,h);
      if(kind==='arrival'){
        photograph('stars',w,h,1.04+t*.06,.22,.62);
        photograph('boy',w,h,1.18-.15*ease(t),.19,.45,ease((t-.16)/.52));
        const dawn=Math.sin(Math.PI*clamp((t-.10)/.72));
        aperture(w,h,t,'rgba(255,218,161,'+(dawn*.60)+')');
        for(let i=0;i<32;i++){
          const f=(i*.071+t*.48)%1,x=w*(f*1.14-.07),y=h*(.69+(i*13%29)/100)-Math.sin(f*7+i)*h*.04;
          ellipse(ctx,x,y,1+i%3,.8+i%2,'rgba(253,221,164,'+(dawn*.48)+')');
        }
        return;
      }
      const isBox=kind==='box';
      photograph('pencil',w,h,1.05+.23*ease(t),.29,.6);
      const sheet=ease(t/.28)*(1-ease((t-.73)/.27));
      ctx.save();ctx.globalAlpha=sheet;
      const side=Math.max(w,h);
      const paper=ctx.createRadialGradient(w*.44,h*.45,14,w*.49,h*.6,side*.8);
      paper.addColorStop(0,'#f4e6cc');paper.addColorStop(.62,'#e9d3b0');paper.addColorStop(1,'#c8a481');
      ctx.fillStyle=paper;ctx.fillRect(0,0,w,h);
      for(let i=0;i<380;i++){const x=((i*331)%997)/997*w,y=((i*619)%991)/991*h;
        ctx.fillStyle=i%3?'#99805d24':'#fff3d763';ctx.fillRect(x,y,.6+i%3,.7);}
      ctx.translate(w*.5,h*.5);ctx.rotate(isBox?-.09:.045);
      const scale=Math.min(w/240,h/160,4);ctx.scale(scale,scale);
      trace(ctx,isBox?crate:sheep,ease((t-.14)/.58));ctx.restore();
      if(isBox)photograph('crate',w,h,1.12-.10*ease(t),.17,.61,ease((t-.72)/.24));
    }
    function stop(){run++;clearTimeout(loadingTimer);cancelAnimationFrame(frame);frame=0;canvas.hidden=true;}
    return {stop,preload(){['stars','boy','pencil','crate'].forEach(image);},async play(kind,onStart,onEnd){
      stop();
      if(!ctx){onEnd();return;}
      const needed=kind==='arrival'?['stars','boy']:kind==='box'?['pencil','crate']:['pencil'];
      const id=run;
      const shots=needed.map(image);
      if(!shots.every(img=>img.complete && img.naturalWidth)){
        const timeout=new Promise(resolve=>{loadingTimer=setTimeout(resolve,1800);});
        await Promise.race([Promise.all(shots.map(img=>img.decode())).catch(()=>{}),timeout]);
        if(id!==run)return;
        clearTimeout(loadingTimer);
        if(!shots.every(img=>img.complete && img.naturalWidth)){onEnd();return;}
      }
      canvas.hidden=false;onStart();
      const started=performance.now(),duration=kind==='arrival'?2350:2750;
      let last=-100;
      function tick(now){
        if(id!==run)return;
        const t=clamp((now-started)/duration);
        if(now-last>=30 || t===1){
          const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(devicePixelRatio||1,1.6);
          const pw=Math.round(w*dpr),ph=Math.round(h*dpr);
          if(pw && ph){if(canvas.width!==pw || canvas.height!==ph){canvas.width=pw;canvas.height=ph;}
            ctx.setTransform(dpr,0,0,dpr,0,0);draw(kind,t,w,h);}
          last=now;
        }
        if(t<1)frame=requestAnimationFrame(tick);else{stop();onEnd();}
      }
      tick(started);
    }};
  }
  return {corner,interlude};
})();
