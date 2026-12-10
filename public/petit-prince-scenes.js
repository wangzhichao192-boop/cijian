/* Each endpoint is inclusive in the printed, one-based paragraph numbering. */
const PrinceTableaux = (() => {
  const chapters = {
    2: [
      [2, 'Sous les étoiles', '沙上独宿', 'dunes'],
      [5, 'Une petite voix', '一个小小的声音', 'steps'],
      [11, 'L’apparition', '清晨的来客', 'paper'],
      [15, 'Le premier essai', '铅笔下的蟒蛇', 'boa'],
      [18, 'Le mouton malade', '第一只羊', 'sheep'],
      [21, 'Les cornes', '多了一对角', 'ram'],
      [24, 'Trop vieux', '又一张草图', 'old'],
      [27, 'La caisse', '箱子里的答案', 'box'],
      [35, 'Il s’est endormi', '它睡着了', 'grass']
    ],
    8: [
      [1, 'Une pousse', '一株新芽', 'seed'],
      [2, 'Sa toilette', '花萼里的梳妆', 'bud'],
      [5, 'À l’aube', '日出时的呵欠', 'dawn'],
      [9, 'Que vous êtes belle', '一句赞美', 'petal'],
      [12, 'Le petit déjeuner', '一壶清水', 'water'],
      [17, 'Quatre épines', '她的四根刺', 'thorns'],
      [19, 'Un courant d’air', '穿堂风', 'wind'],
      [24, 'Sous le verre', '晚间的玻璃罩', 'glass'],
      [28, 'Le parfum', '留下的花香', 'scent']
    ]
  };

  // Hand-drawn motifs in the margin share a paper baseline. Each chapter has its own ink.
  function illustrate(canvas, motif, moving) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return () => {};
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const width = 260, height = 82;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    const desert = chapters[2].some(row => row[3] === motif);
    const ink = desert ? '#776450' : '#87586a';
    const gold = '#b58b51', green = '#72846c', rose = '#ae6473';
    let frame;
    const start = performance.now();
    function draw(now) {
      const t = moving ? Math.min(1, (now - start) / 880) : 1;
      const ease = 1 - Math.pow(1-t, 3);
      ctx.setTransform(dpr,0,0,dpr,0,0);
      ctx.clearRect(0,0,width,height);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      function stroke(path, color = ink, weight = 1.45, trace = false) {
        ctx.strokeStyle = color; ctx.lineWidth = weight;
        ctx.setLineDash(trace && t<1 ? [ease*420, 700] : []);
        ctx.stroke(new Path2D(path)); ctx.setLineDash([]);
      }
      function ellipse(x,y,rx,ry,color,angle=0) {
        ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x,y,rx,ry,angle,0,Math.PI*2); ctx.fill();
      }
      if (desert) {
        stroke('M6 65 Q48 61 68 64 T124 65 Q153 61 183 65 T252 65', '#c8b494', .8);
        for (let j=0;j<58;j++) {
          let x=10+(j*61%237), y=66+(j*31%11);
          ellipse(x,y,.36+(j%3)*.15,.43,'#cbb897');
        }
      }
      if (motif==='dunes'||motif==='steps'||motif==='paper') {
        stroke('M12 63 Q52 62 75 49 Q90 45 107 57 Q122 62 148 64 M75 49 Q72 55 61 60',gold,1.35,true);
        if (motif==='dunes') {
          stroke('M166 24 L167 17 L169 24 L176 26 L169 28 L167 35 L165 28 L160 26 Z',gold,.9,true);
        } else {
          for (let i=0;i<8;i++) {
            ctx.globalAlpha=Math.max(0,Math.min(1,(ease*10-i)/2));
            ellipse(112+i*11,59-i*1.55+(i%2?2:-1),2.2,.95,ink,-.32);
          }
          ctx.globalAlpha=1;
        }
        if(motif==='paper') stroke('M180 51 L204 35 L230 41 L206 58 Z M204 35 L205 40 L211 37',ink,1.25,true);
      } else if(motif==='boa') {
        stroke('M75 57 C91 55 99 48 107 40 Q119 30 128 27 Q149 18 161 33 Q172 47 182 49 Q192 52 199 50 Q195 61 168 61 Q125 66 75 60 Z',ink,1.8,true);
        ellipse(191,53,.9,.9,ink);
      } else if(['sheep','ram','old'].includes(motif)) {
        const old=motif==='old', ram=motif==='ram';
        stroke('M101 41 Q92 31 100 28 Q100 19 111 22 Q117 12 127 18 Q138 11 145 20 Q153 15 158 23 Q171 20 171 31 L178 37 Q180 44 171 44 L162 41 Q159 53 148 53 Q131 59 111 52 Q99 53 101 41 Z',ink,1.7,true);
        stroke('M100 33 Q91 35 91 42 M113 53 L111 63 L116 63 M124 55 L125 62 M147 54 L149 64 L155 63 M156 50 L161 59',ink,1.35,true);
        stroke('M159 29 Q148 36 155 39 Q160 37 163 32',ink,1.1,true);
        ellipse(170,35,1.2,1.1,ink);
        if(ram)stroke('M163 32 C146 28 149 13 159 14 C171 13 174 29 164 29 C157 30 155 20 161 19 Q167 17 166 24',gold,2.2,true);
        if(old)stroke('M166 44 L170 55 L171 48 L174 52 L174 44 M112 31 Q125 42 138 37 M123 45 Q137 49 150 43',ink,1,true);
        if(!ram&&!old)stroke('M164 40 Q160 49 155 50 Q155 46 158 40',gold,1.2,true);
      } else if(motif==='box'||motif==='grass') {
        stroke('M92 37 L150 26 L179 36 L119 49 Z M92 37 L93 56 L119 69 L119 49 M119 69 L179 55 L179 36',ink,1.65,true);
        for(let i=0;i<3;i++)ellipse(134+i*15,54-i*3.2,2.6,3.4,ink,.14);
        if(motif==='grass')stroke('M187 65 Q189 57 185 52 M188 65 Q194 53 198 53 M196 65 Q202 57 203 49 M76 64 Q75 58 72 56',green,1.4,true);
      } else {
        stroke('M16 70 Q62 60 97 65 T163 66 Q211 61 246 69','#c0ad9b',.85);
        ctx.save();
        ctx.translate(130,63); ctx.rotate(motif==='wind'?.075*Math.sin(2*Math.PI*t):0);ctx.translate(-130,-63);
        stroke('M130 66 C123 56 135 44 129 28 M129 49 Q116 39 111 45 Q117 52 129 49 M129 55 Q137 44 147 46 Q142 52 129 55',green,1.5,true);
        if(motif==='seed'||motif==='bud') {
          ctx.save();ctx.translate(129,28);ctx.rotate(motif==='bud'?.11*Math.sin(Math.PI*2*t):0);ctx.translate(-129,-28);
          stroke('M129 35 C118 29 120 21 126 17 Q130 13 133 12 Q140 27 129 35 Z M129 35 Q132 26 133 16 M129 34 Q128 25 123 22',green,1.6,true);
          if(motif==='bud')stroke('M128 24 Q129 19 132 17',rose,2.5,true);
          ctx.restore();
        } else {
          stroke('M129 34 C119 32 114 27 116 21 Q113 14 120 15 Q120 8 127 12 Q136 7 139 14 Q146 11 145 18 Q150 23 141 30 Q136 34 129 34 Z M119 17 Q122 25 131 27 Q139 24 142 17 M124 15 Q131 15 136 19 Q132 25 126 20 M122 28 Q131 35 139 27',rose,1.55,true);
          if(motif==='dawn')stroke('M58 60 A13 13 0 0 1 84 60 M71 39 L71 34 M51 47 L47 43 M89 46 L94 42',gold,1.1,true);
          if(motif==='petal')stroke('M148 31 Q158 22 163 26 Q160 35 148 31',rose,1.25,true);
          if(motif==='water') {
            stroke('M171 26 L188 22 L196 36 L180 40 Z M172 30 L157 34 L163 29 L173 26 M189 24 C199 15 207 30 194 32',ink,1.35,true);
            for(let j=0;j<4;j++)ellipse(152-3*j,35+4*j+4*Math.sin(Math.PI*t),.85,1.55,'#6894a1',.36);
          }
          if(motif==='thorns') stroke('M129 39 L135 34 L131 42 M128 47 L122 42 L127 49 M128 54 L134 50 L129 57 M128 60 L123 56 L128 63',ink,1.55,true);
          if(motif==='wind')stroke('M28 35 Q55 25 79 36 Q93 43 102 35 Q108 25 99 26 M40 43 Q67 39 82 45 Q95 50 108 46', '#9ca9a4',1.1,true);
          if(motif==='glass')stroke('M98 63 L100 43 C98 9 113 6 129 5 Q159 3 160 36 L162 62 M94 64 Q128 70 165 63 M108 29 Q109 18 116 15', '#899daa',1.5,true);
          if(motif==='scent')stroke('M145 32 C158 29 155 17 172 21 Q186 26 196 15 M153 38 Q179 39 186 32', '#c2a3aa',.9,true);
        }
        ctx.restore();
      }
      if(t<1) frame=requestAnimationFrame(draw);
    }
    draw(start);
    return () => cancelAnimationFrame(frame);
  }
  const glosses = {
    sable:'沙子。飞行员独自睡在沙地上。', panne:'故障。这里指飞机发生了故障。', voix:'声音。飞行员听见的那一个声音。',
    mouton:'绵羊。孩子要飞行员给他画一只羊。', moutons:'绵羊（复数）。', dessine:'画。这里是 dessiner 的变位。',
    bélier:'公羊，头上长着角。', cornes:'角。孩子凭这一点认出了公羊。', caisse:'木箱。画出来的箱子给羊留出了想象的位置。',
    herbe:'草。孩子在想羊需要吃多少草。', endormi:'睡着了。', serpent:'蛇。', éléphant:'大象。', moteur:'发动机。',
    arbuste:'灌木，小树。', bouton:'花苞，花还没有打开。', toilette:'梳妆打扮。这里写花开之前的准备。',
    pétales:'花瓣。', épanouie:'绽放的，舒展开来的。', bâillement:'呵欠。', arrosoir:'洒水壶。',
    épines:'刺。玫瑰用来保护自己的小刺。', tigres:'老虎。', paravent:'挡风屏。', globe:'玻璃罩。这里指给花挡风的罩子。',
    toux:'咳嗽。', parfum:'香气。', embaumait:'散发着芳香。这里写香气弥漫在小王子的星球上。'
  };
  function typeset(paragraph, text) {
    for (const piece of text.split(/(\p{L}[\p{L}\p{M}]*)/u)) {
      const key = piece.toLocaleLowerCase('fr');
      if (!Object.hasOwn(glosses, key)) {
        paragraph.append(piece);
        continue;
      }
      const word = document.createElement('button');
      word.type = 'button';
      word.className = 'folio-word';
      word.dataset.gloss = key;
      word.setAttribute('aria-controls', 'word-note');
      word.textContent = piece;
      paragraph.append(word);
    }
  }
  return {chapters, illustrate, typeset, glosses};
})();
