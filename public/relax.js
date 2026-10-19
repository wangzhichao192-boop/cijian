import {escapeHtml as esc,shuffle} from './core.js';
export const notes=[
 ['joke','Mon réveil et moi, on n’est pas d’accord sur l’heure du matin.','我的闹钟和我，对早晨该几点开始意见不一。'],
 ['joke','J’ai acheté un livre sur le rangement. Maintenant, je ne le trouve plus.','我买了一本整理收纳的书。现在找不到它了。'],
 ['joke','Je fais du sport : je cours après le bus.','我有运动：追公交车。'],
 ['joke','Mon café est froid. J’ai passé trop de temps à le prendre en photo.','我的咖啡凉了。我给它拍照拍了太久。'],
 ['joke','Je parle à mes plantes. Elles ne répondent pas, mais elles restent.','我跟植物说话。它们不回答，但也没走。'],
 ['joke','Je voulais faire une petite sieste. Mon lit avait un autre programme.','我本来只想小睡一下。我的床另有安排。'],
 ['dialogue','— Tu veux un café ?\n— Oui, et cinq minutes sans rien faire.','——喝杯咖啡吗？\n——好，还要五分钟什么都不做的时间。'],
 ['dialogue','— Tu cherches quoi ?\n— Mes lunettes.\n— Elles sont sur ta tête.','——你在找什么？\n——我的眼镜。\n——就在你头上。'],
 ['dialogue','— On sort ?\n— Il pleut.\n— Alors, on regarde la pluie.','——出去吗？\n——下雨了。\n——那我们看雨吧。'],
 ['dialogue','— Tu as un programme pour dimanche ?\n— Oui : ne pas avoir de programme.','——周日有什么安排？\n——有：不做安排。'],
 ['dialogue','— Tu veux la dernière part ?\n— Je pensais que tu ne demanderais jamais !','——最后一块你要吗？\n——我还以为你永远不会问呢！'],
 ['dialogue','— Pourquoi tu souris ?\n— Le pain est encore chaud.','——你为什么笑？\n——面包还是热的。'],
 ['gentle','Tu peux prendre ton temps. Le café aussi doit refroidir.','你可以慢慢来。咖啡也需要时间放凉。'],
 ['gentle','Aujourd’hui, une petite chose suffit.','今天，做一件小事就够了。'],
 ['gentle','Tu n’as pas besoin de tout finir ce soir.','你不需要今晚就把所有事做完。'],
 ['gentle','Ouvre la fenêtre. Écoute un instant.','打开窗，静静听一会儿。'],
 ['gentle','Il reste peut-être un peu de soleil au coin de la rue.','街角也许还留着一点阳光。'],
 ['gentle','Un jour calme peut être un très beau jour.','平静的一天，也可以是很好的一天。'],
];
export const cats=[
 ['Aujourd’hui, je suis très occupé : dormir, puis dormir encore.','今天我很忙：睡觉，然后再睡觉。'],
 ['Cette chaise est à toi ? Maintenant, elle est à moi.','这把椅子是你的？现在是我的了。'],
 ['Je ne suis pas paresseux. J’économise mon énergie.','我不是懒。我在节约能量。'],
 ['Tu travailles ? Très bien. Je vais dormir sur ton clavier.','你在工作？很好。我去你的键盘上睡。'],
 ['La boîte est petite, mais mon ambition est grande.','盒子很小，但我的志向很大。'],
 ['J’ai faim. Oui, je sais : je viens de manger.','我饿了。对，我知道：我刚吃过。'],
 ['Il pleut dehors. Heureusement, je suis responsable du canapé.','外面下雨了。幸好我的职责是看管沙发。'],
 ['Tu peux me caresser. Trois fois. Après, on verra.','你可以摸摸我。三下。之后再说。'],
 ['J’ai regardé un oiseau pendant une heure. Quelle journée !','我看了一个小时的鸟。多么充实的一天！'],
 ['Je ne fais rien. Et je le fais très bien.','我什么也没做。而且做得很好。'],
 ['Le soleil a bougé. Je dois changer de place. Encore du travail !','太阳挪位置了。我得换个地方。又有活儿干了！'],
 ['Miaou. Traduction : ouvre la porte. Non, l’autre porte.','喵。翻译：开门。不，是另一扇门。']
];
export const shop=[
 {id:'bread',name:'une baguette',zh:'一根法棍',fr:'La boulangère garde une baguette pour son voisin. Il arrive toujours cinq minutes avant la fermeture.',story:'面包师给邻居留了一根法棍。他总是在关门前五分钟赶来。'},
 {id:'coffee',name:'un café',zh:'一杯咖啡',fr:'Cette tasse est pour toi. Le serveur a dessiné un petit cœur dans la mousse.',story:'这杯是给你的。服务员在奶泡里画了一颗小小的心。'},
 {id:'menu',name:'la carte',zh:'菜单',fr:'Sur la carte, il y a un gâteau mystérieux. Le serveur sourit : « Le mystère, c’est qu’il n’en reste plus ! »',story:'菜单上有一款神秘蛋糕。服务员笑了：“神秘之处在于——已经卖光啦！”'},
 {id:'plant',name:'une plante',zh:'一盆植物',fr:'Cette plante s’appelle Oscar. Personne ne sait pourquoi. Mais tout le monde lui dit bonjour.',story:'这盆植物叫 Oscar。没人知道为什么，但每个人都会跟它打招呼。'},
 {id:'book',name:'un livre',zh:'一本书',fr:'Quelqu’un a laissé un livre sur la table. Entre deux pages, il y a un message : « Bonne journée ! »',story:'有人把一本书留在桌上。书页间夹着一张纸条：“祝你今天愉快！”'},
 {id:'cat',name:'un chat',zh:'一只猫',fr:'Le chat dort près de la fenêtre. Il ne paie jamais son café. Il ne boit pas de café non plus.',story:'猫在窗边睡觉。它从来不付咖啡钱。当然，它也从来不喝咖啡。'},
];
const catArt=`<svg viewBox="0 0 200 150" aria-hidden="true"><path d="M145 113q65 25 35-27" fill="none" stroke="#ba8663" stroke-width="17" stroke-linecap="round"/><ellipse cx="102" cy="111" rx="56" ry="29" fill="#d0a07b"/><path d="M52 85 48 27 78 48Q103 38 126 49L151 29 148 90Q100 122 52 85" fill="#d0a07b"/><path d="m55 40 3 27 15-14m68-10-3 26-14-15" fill="#e6bba7"/><path d="M70 76q9 10 17 0m26 0q9 10 17 0" fill="none" stroke="#4a4638" stroke-width="3" stroke-linecap="round"/><path d="m95 85 7 6 7-6" fill="#9e6660"/><path d="M102 91v5m0 0q-8 7-13 0m13 0q8 7 13 0" fill="none" stroke="#4a4638" stroke-width="2"/><path d="m63 88-26-4m26 12-27 5m102-14 27-4m-27 13 28 4" stroke="#795e4b" stroke-width="2"/><path d="m89 47 3 12m13-13v12m12-10-3 12" stroke="#ba8663" stroke-width="6" stroke-linecap="round"/><ellipse cx="80" cy="128" rx="16" ry="8" fill="#e4b895"/></svg>`;
const art={
 bread:'<svg viewBox="0 0 150 90" aria-hidden="true"><ellipse cx="75" cy="73" rx="65" ry="9" fill="#bd9b72" opacity=".3"/><g transform="rotate(-20 75 45)"><rect x="12" y="24" width="128" height="39" rx="20" fill="#d6a256"/><path d="m40 28-12 23m38-23-12 23m38-23-12 23m38-23-12 23" stroke="#f8d99a" stroke-width="7" stroke-linecap="round"/></g></svg>',
 coffee:'<svg viewBox="0 0 110 100" aria-hidden="true"><ellipse cx="52" cy="84" rx="42" ry="10" fill="#ded6c1"/><path d="M77 39h11q21 28-14 27" fill="none" stroke="#fcfaf1" stroke-width="9"/><path d="M20 36h60v25q0 24-30 24T20 61Z" fill="#fffdf6"/><ellipse cx="50" cy="37" rx="30" ry="8" fill="#956b4b"/><path d="M46 35q-10-9-13 0 1 5 13 8 14-8 10-12-5-5-10 4" fill="#e9d5ac"/><path d="M38 23q-8-9 0-17m21 17q8-9 0-17" stroke="#fffdf6" stroke-width="3" fill="none" opacity=".8"/></svg>',
 menu:'<svg viewBox="0 0 100 120" aria-hidden="true"><rect x="15" y="8" width="70" height="100" rx="5" fill="#405f51" stroke="#bd9b72" stroke-width="5"/><text x="50" y="38" text-anchor="middle" fill="#fff9e8" font-family="Georgia" font-size="14">MENU</text><path d="M30 54h40M30 67h30M30 80h35" stroke="#c9d6bd" stroke-width="2"/></svg>',
 plant:'<svg viewBox="0 0 110 130" aria-hidden="true"><path d="M54 90V34m0 34L30 51m24 2 23-20" stroke="#59735b" stroke-width="4"/><ellipse cx="30" cy="47" rx="12" ry="23" transform="rotate(-40 30 47)" fill="#829575"/><ellipse cx="75" cy="31" rx="12" ry="23" transform="rotate(35 75 31)" fill="#66825f"/><ellipse cx="55" cy="24" rx="10" ry="22" fill="#96a980"/><path d="M28 85h54l-8 38H36Z" fill="#c98668"/><path d="M25 84h60v9H25Z" fill="#d59a7b"/></svg>',
 book:'<svg viewBox="0 0 120 90" aria-hidden="true"><path d="m12 22 47 9 47-9v51L59 83 12 73Z" fill="#d09072"/><path d="m18 15 41 10 41-10v51L59 76 18 66Z" fill="#fff9e8"/><path d="M59 25v51m-33-45 24 5m-24 5 24 5m18-10 24-5m-24 15 24-5" stroke="#c8b99b" stroke-width="2"/></svg>',cat:catArt};
export function initRelax(){
 const host=document.querySelector('#relax-content');let category='all',bags={},catBag=[],note=null,cat=null;
 const labels={joke:'一点小幽默',dialogue:'迷你对话',gentle:'温柔一句'};
 const draw=(name,items)=>{if(!bags[name]?.length)bags[name]=shuffle(items);return bags[name].pop();};
 function speech(fr){return `<button class="text-btn relax-audio" data-speak="${esc(fr)}">♫ 听法语</button>`;}
 function bilingual(fr,zh){return `<p class="relax-french" lang="fr">${esc(fr)}</p>${speech(fr)}<details class="relax-translation"><summary>翻开中文</summary><p>${esc(zh)}</p></details>`;}
 host.innerHTML=`<div class="pause-tabs" aria-label="轻松玩法"><button data-pause="paper" class="selected">随手抽一张</button><button data-pause="shop">逛一家小店</button><button data-pause="cat">小猫碎碎念</button></div><section id="pause-paper" class="pause-pane"><div class="paper-controls"><label for="paper-kind">今天想抽什么</label><select id="paper-kind"><option value="all">随缘，都可以</option><option value="joke">一点小幽默</option><option value="dialogue">迷你对话</option><option value="gentle">温柔一句</option></select></div><article class="little-paper" id="little-paper" aria-live="polite"></article><button class="primary draw-paper" id="draw-paper">再拆一张小纸条 ↗</button><p class="pause-caption">原创小句 · 想停就停，随时再来。</p></section><section id="pause-shop" class="pause-pane" hidden><div class="shop-scene" aria-label="可以点一点的咖啡小店"><div class="shop-sign">LE PETIT REPOS<small>一间可以慢下来的小店</small></div><div class="shop-window"><i class="window-sun"></i><i class="window-hill"></i></div><div class="shop-shelf"></div><div class="shop-counter"></div>${shop.map(s=>`<button class="shop-object shop-${s.id}" data-shop="${s.id}" aria-label="看看${s.zh}">${art[s.id]}<span>${s.zh}</span></button>`).join('')}</div><p class="pause-caption">点点面包、菜单，或者窗边的小猫。</p><article id="shop-story" class="shop-story" aria-live="polite"><p class="eyebrow">BIENVENUE</p><h2>随便坐，今天不赶时间。</h2><p>店里的每件小东西，都有一句话想告诉你。</p></article></section><section id="pause-cat" class="pause-pane" hidden><div class="cat-corner"><p class="eyebrow">LE CHAT A QUELQUE CHOSE À DIRE</p><button id="chatty-cat" class="chatty-cat" aria-label="点小猫，听它说一句">${catArt}</button><span class="cat-name">Moka · 本店休息主管</span><article id="cat-speech" class="cat-speech" aria-live="polite"></article><p class="pause-caption">再点一下小猫，听听它还想说什么。</p></div></section>`;
 function paper(){note=draw(category,notes.filter(n=>category==='all'||n[0]===category));document.querySelector('#little-paper').innerHTML=`<span class="paper-tape" aria-hidden="true"></span><p class="eyebrow">UN PETIT BILLET · ${labels[note[0]]}</p>${bilingual(note[1],note[2])}<span class="paper-signature">pour toi ♡</span>`;}
 function meow(){if(!catBag.length)catBag=shuffle(cats);cat=catBag.pop();document.querySelector('#cat-speech').innerHTML=bilingual(...cat);const b=document.querySelector('#chatty-cat');b.classList.remove('cat-bounce');void b.offsetWidth;b.classList.add('cat-bounce');}
 function select(name){for(const p of ['paper','shop','cat'])document.querySelector('#pause-'+p).hidden=name!==p;host.querySelectorAll('[data-pause]').forEach(b=>{b.classList.toggle('selected',b.dataset.pause===name);b.setAttribute('aria-pressed',String(b.dataset.pause===name));});}
 host.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.pause)select(b.dataset.pause);if(b.id==='draw-paper')paper();if(b.id==='chatty-cat')meow();if(b.dataset.shop){const s=shop.find(s=>s.id===b.dataset.shop);host.querySelectorAll('[data-shop]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));document.querySelector('#shop-story').innerHTML=`<p class="eyebrow">DANS NOTRE PETIT CAFÉ</p><h2 lang="fr">${esc(s.name)} <small>${esc(s.zh)}</small></h2>${bilingual(s.fr,s.story)}${s.id==='cat'?'<button class="secondary" data-pause="cat">听小猫继续碎碎念 →</button>':''}`;document.querySelector('#shop-story').scrollIntoView({block:'nearest',behavior:'smooth'});}});
 document.querySelector('#paper-kind').onchange=e=>{category=e.target.value;paper();};paper();meow();select('paper');
}
