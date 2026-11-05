// Reviewed ambiguous occurrences in the book. No learning evidence is created.
import fs from 'node:fs';import {tokens,normalizeForm} from '../public/context.js';
export const bookContexts={};
const rows=JSON.parse(fs.readFileSync(new URL('./books-source.json',import.meta.url))).flatMap(b=>b.chapters.flatMap(c=>c.paragraphs.flat()));
const rules=[
 ['son collier porte son nom','porte',{lemma:'porter',pos:'动词',meaning:'带有、写有；项圈上写着它的名字',reason:'porte 是 porter 的变位，不是门这个名词。'}],
 ['Nora pousse la porte','porte',{lemma:'porte',pos:'名词',meaning:'门；这里是图书馆的门',reason:'la porte 是动词 pousse 的宾语。'}],
 ['Paul pose du poisson dedans','dedans',{lemma:'dedans',pos:'副词',meaning:'在里面；指放进盘子里',reason:'从前一句的 assiette 找到 dedans 所指的容器。'}],
 ['Sur le collier','dessus',{lemma:'dessus',pos:'副词',meaning:'在上面；指项圈上',reason:'dessus 回指前面所说的 collier。'}],
 ['elle ouvre la fenêtre','ouvre',{lemma:'ouvrir',pos:'动词',meaning:'打开；这里是打开窗户',reason:'ouvre 是 ouvrir 的现在时第三人称单数。'}],
 ['ferme les yeux','ferme',{lemma:'fermer',pos:'动词',meaning:'闭上；这里是闭眼',reason:'ferme 是动作，不是关闭的状态形容词 fermé。'}],
 ['préfère regarder','préfère',{lemma:'préférer',pos:'动词',meaning:'更愿意、宁可；选择查看窗户',reason:'préférer 后接不定式 regarder，说明更想做什么。'}],
 ['une affiche annonce','annonce',{lemma:'annoncer',pos:'动词',meaning:'告知、宣布；告示写明开放时间',reason:'主语是 affiche，annonce 后面用 que 引出告知内容。'}],
 ['laisse sa fenêtre ouverte','ouverte',{lemma:'ouvert',pos:'形容词',meaning:'开着的；阴性形式，修饰 fenêtre',reason:'这里是窗户的状态，不是 ouvrir 的独立过去时。'}],
 ['Lucie en apporte','en',{lemma:'en',pos:'代词',meaning:'代替 chaises（椅子），后面保留 une autre 的数量',reason:'en apporte une autre：再带来一把椅子。'}],
 ['Tous les deux regardent','Tous',{lemma:'tout',pos:'代词',meaning:'tous les deux：他们两人都',reason:'tous les deux 在这里指 Nora 和 Paul。'}],
 ['s’assoit sur sa seule chaise','s’assoit',{lemma:'s’asseoir',pos:'动词',meaning:'坐下；猫自己坐到椅子上',reason:'代词式 s’asseoir 的现在时第三人称单数。'}],
 ['propose de ne plus lui donner','plus',{lemma:'ne…plus',pos:'否定结构',meaning:'不再；这里是别再给猫喂吃的',reason:'ne plus 放在不定式 donner 前，表示停止继续做这件事。'}],
 ['mange maintenant beaucoup trop','trop',{lemma:'trop',pos:'副词',meaning:'过多；这里指吃得太多',reason:'beaucoup trop 比单用 trop 更强调过量。'}],
];
for(const [match,form,entry]of rules)for(const row of rows.filter(s=>s.fr.includes(match)))for(const token of tokens(row.fr).filter(t=>normalizeForm(t.text)===normalizeForm(form)))(bookContexts[row.fr]??={})[token.start]=entry;

for(const [fr,entries]of Object.entries(JSON.parse(fs.readFileSync(new URL('./book-reference-contexts.json',import.meta.url)))))for(const [start,entry]of Object.entries(entries)){const specific=bookContexts[fr]?.[start];(bookContexts[fr]??={})[start]={...entry,...specific,wordId:entry.wordId};}
