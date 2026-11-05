import {literaryCards} from '../public/relax-literature.js';
import {sentences,tokens,normalizeForm} from '../public/context.js';
const rules={
 'lit-002':{si:{lemma:'si',pos:'副词',meaning:'如此；这么（修饰 bleu、calme 的程度）',reason:'这里没有条件从句，si 修饰形容词，表达程度。'}},
 'lit-006':{air:{lemma:'air',pos:'名词',meaning:'神态；神情',reason:'cet air si bon 指旧餐橱像老人一般慈和的神情。'},si:{lemma:'si',pos:'副词',meaning:'如此；这么',reason:'si bon 是程度副词修饰形容词，不是“如果”。'}},
 'lit-008':{temps:{lemma:'temps',pos:'名词',meaning:'天气；时令',reason:'天气被拟人化，脱下寒冷与雨水的外衣；这里不是时间长短。'}},
 'lit-009':{part:{lemma:'partir',pos:'动词',meaning:'传出；发出',reason:'part 是 partir 的第三人称单数现在时。主语 une voix 放在动词后，意为每根枝条都传出声音。'}},
 'lit-013':{passer:{lemma:'passer',pos:'动词',meaning:'可被看作；可算得上',reason:'passer pour 表示被认为、可算作，不能逐词译成经过。'}},
 'lit-015':{'l’étude':{lemma:'étude',pos:'名词',meaning:'自习；自习课',reason:'Nous étions à l’étude 指学生正在学校自习。'},bourgeois:{lemma:'bourgeois',pos:'名词',meaning:'便服；en bourgeois 穿便服',reason:'与当时学校制服相对，描写新生衣着。'}},
 'lit-019':{si:{lemma:'si',pos:'副词',meaning:'如此；那么',reason:'si bien que 表示好到……的程度；这里不是如果。'}},
 'lit-020':{'l’air':{lemma:'air',pos:'名词',meaning:'空气',reason:'描写室外空气的清凉触感。'},frais:{lemma:'frais',pos:'形容词',meaning:'清凉的；清新的',reason:'这里描写空气，不是食物新鲜或复数费用。'}},
 'lit-021':{obliger:{lemma:'obliger',pos:'动词',meaning:'帮助；施惠于（此处的古典用法）',reason:'寓言劝人帮助别人，不能用常见的“强迫”义解释。'},petit:{lemma:'petit',pos:'名词',meaning:'较弱小者；较不起眼的人',reason:'un plus petit que soi 在这里名词化，指比自己弱小者。'}},
 'lit-023':{fin:{lemma:'fin',pos:'名词',meaning:'结局；后果',reason:'考虑事情最后会怎样，与寓言里下井前未想好如何出来相应。'}},
 'lit-025':{'l’esprit':{lemma:'esprit',pos:'名词',meaning:'才智；机智',reason:'与 jugement 判断力作对照，不是鬼魂或精神状态。'}},
 'lit-030':{perdue:{lemma:'perdre',pos:'形容词',meaning:'虚度的；白白度过的',reason:'过去分词作形容词修饰 journée，这里不是找不到的一天。'}}
};
const restriction={lemma:'ne… que',pos:'限制结构',meaning:'只……；仅仅……',reason:'这里的 ne…que 表示限制，不是否定。'};
const more={
 'lit-003':{ne:restriction,que:restriction},
 'lit-004':{"d’été":{lemma:'été',pos:'名词',meaning:'夏天；夏天的（de＋été）',reason:'d’été 修饰 soirs，表示夏日傍晚，不是 être 的过去分词。'}},
 'lit-006':{pris:{lemma:'prendre',pos:'动词',meaning:'呈现出；带上了（某种神态）',reason:'a pris cet air 描写旧餐橱渐渐有了慈和神情，不是拿取物品。'}},
 'lit-010':{que:{lemma:'que',pos:'连接词',meaning:'以至于（tant…que 结果结构）',reason:'前面的 tant 表示数量之多，que 引出花太多以至于绳结兜不住的结果。'},les:{lemma:'les',pos:'代词',meaning:'它们，指前面的玫瑰',reason:'les 在 contenir 前作直接宾语，不是冠词。',before:'pu '}},
 'lit-013':{pour:{lemma:'passer pour',pos:'动词短语',meaning:'被看作；可算得上',reason:'passer pour 连起来理解，表示被认为。'},"l’une":{lemma:'une',pos:'代词',meaning:'其中一座；其中一个（阴性）',reason:'l’une des plus jolies 指最漂亮的城镇之一。'}},
 'lit-015':{nouveau:{lemma:'nouveau',pos:'名词',meaning:'新生；新来的人',reason:'un nouveau 是名词化用法，指新来的学生。'},garçon:{lemma:'garçon de classe',pos:'名词短语',meaning:'校工；学校勤杂工',reason:'garçon de classe 在这个旧学校语境指搬运课桌的校工。'}},
 'lit-016':{ne:restriction,que:restriction,biens:{lemma:'bien',pos:'名词',meaning:'财产；财富（阳性复数）',reason:'tous biens 指磨坊主留下的全部财产，不是副词 bien。'}},
 'lit-018':{tout:{lemma:'tout',pos:'副词',meaning:'完全；全然',reason:'tout entière 表示完全、全部的程度，tout 修饰形容词。'}},
 'lit-019':{bien:{lemma:'bien',pos:'副词',meaning:'好；顺当',reason:'si bien que 是如此顺当以至于……的结果结构，不是 bien que 尽管。'},que:{lemma:'que',pos:'连接词',meaning:'以至于（si…que 的结果结构）',reason:'与前面的 si bien 连读，并非让步表达 bien que。'},les:{lemma:'les',pos:'代词',meaning:'它们，指前面的所有东西',reason:'les 是 ranger 的直接宾语，古典语序中置于 mieux 前。'}},
 'lit-022':{temps:{lemma:'temps',pos:'名词',meaning:'时间；时间的推移',reason:'longueur de temps 指时间的积累，不是天气。'}},
 'lit-024':{ne:restriction,que:restriction},
 'lit-025':{goût:{lemma:'goût',pos:'名词',meaning:'品味；审美判断',reason:'bon goût 在此指品味，并非食物味道。'}},
 'lit-026':{biens:{lemma:'bien',pos:'名词',meaning:'财富；珍贵之物（阳性复数）',reason:'把真正的朋友比作最珍贵的财富，不是副词好。'},"qu’on":{lemma:'que',pos:'代词',meaning:'指回真正的朋友，在从句里作 acquérir 的宾语',reason:'qu’ 是关系代词 que 的省音，on 是后面从句的主语。'}},
 'lit-028':{portent:{lemma:'porter',pos:'动词',meaning:'载着人；运送（第三人称复数）',reason:'河流像会前进的道路，载人去想去的地方；句中没有 porter sur。'}}
};
for(const [id,items]of Object.entries(more))Object.assign(rules[id]??={},items);
export const relaxContexts={};
for(const c of literaryCards)for(const s of sentences(c.fr)){
 const items=rules[c.id];if(!items)continue;
 for(const t of tokens(s.text))for(const [form,rule]of Object.entries(items)){
  if(normalizeForm(t.text)!==normalizeForm(form)||rule.before&&!s.text.slice(0,t.start).endsWith(rule.before))continue;
  const {before,...entry}=rule;(relaxContexts[s.text]??={})[t.start]=entry;
 }
}

// Authored Moka dialogues: resolve forms and expressions in their actual sentence.
const dialogueRules=[
 ['Entre deux siestes, je suis très demandé.',{demandé:['demandé','形容词','很抢手的；很受欢迎的']}],
 ['Enfin, je vais passer du coussin de jour au coussin du soir.',{Enfin:['enfin','话语标记','嗯；确切地说（幽默补充）'],passer:['passer','动词','从一个坐垫换到另一个坐垫（passer de…à…）']}],
 ['Je mène l’enquête.',{mène:['mener','动词','进行；开展（mener l’enquête 展开调查）']}],
 ['Elle se tient sur le canapé.',{tient:['se tenir','代词式动词','举行；在某处进行（指和你的这场会议）']}],
 ['Au fait, un gâteau a disparu.',{Au:['au fait','话语表达','对了；说起来'],fait:['au fait','话语表达','对了；说起来'],a:['avoir','助动词','与disparu构成复合过去时：消失了']}],
 ['Tu m’aides ?',{'m’aides':['aider','动词','你帮我一下吗（m’为宾语“我”）']}],
 ['Quelqu’un a même léché la crème.',{a:['avoir','助动词','与léché构成复合过去时：舔过'],même:['même','副词','甚至；居然连奶油也舔了']}],
 ['Mais restons concentrés sur l’enquête.',{restons:['rester','动词','让我们保持（命令式nous形式）']}],
 ['Toi, tu cuisines ; moi, je surveille le beurre.',{cuisines:['cuisiner','动词','你做饭；你负责烹饪（tu的现在时）']}],
 ['Notre histoire ne tient pas.',{histoire:['histoire','名词','编出来的说法；故事'],tient:['tenir','动词','站得住脚；说得通（此处被否定）']}],
 ['J’ai reçu une plainte : je prends trop de place.',{'J’ai':['avoir','助动词','与reçu构成复合过去时：我收到了'],prends:['prendre de la place','动词表达','占用空间'],place:['place','名词','空间；地方（不是动词placer）']}],
 ['J’ai donc créé un comité des chaises.',{'J’ai':['avoir','助动词','与créé构成复合过去时：我成立了']}],
 ['Remplis ce formulaire : nom, prénom, nombre de coussins.',{Remplis:['remplir','动词','填写（表格）；tu命令式']}],
 ['Je retire une patte.',{retire:['retirer','动词','收回；把爪子挪开']}],
 ['Voilà ton bureau.',{bureau:['bureau','名词','办公桌；这里幽默地指留给你的这一点空间']}],
 ['Mais si tu te lèves, ton poste sera immédiatement repris.',{repris:['reprendre','过去分词','被收回；岗位会重新被占走']}],
 ['Je déménage dans mon nouveau siège social.',{siège:['siège social','名词短语','总部；公司的注册地址（小猫把纸箱称为总部）'],social:['siège social','名词短语','与siège合起来表示总部']}],
 ['J’ai plié un bateau en papier.',{'J’ai':['avoir','助动词','与plié构成复合过去时：我折了']}],
 ['Bienvenue à bord !',{bord:['à bord','介词表达','登船；在船上（Bienvenue à bord 欢迎登船）']}],
 ['Attention, la cuillère forme un récif dangereux.',{forme:['former','动词','构成；形成（不是名词“形状”）']}],
 ['Le voyage risque de finir avant le départ.',{risque:['risquer de','动词表达','有可能；恐怕会（接不希望发生的事）']}],
 ['Première expédition réussie : personne n’est mouillé.',{personne:['personne','否定代词','没有人（与ne连用）'],"n’est":['être','动词','与personne构成否定：没有谁是湿的']}]
];
for(const [text,items]of dialogueRules)for(const t of tokens(text)){
 const match=Object.entries(items).find(([form])=>normalizeForm(form)===normalizeForm(t.text));if(!match)continue;
 const [lemma,pos,meaning]=match[1];(relaxContexts[text]??={})[t.start]={lemma,pos,meaning,reason:'按这句小猫对白的具体语境解释。'};
}
