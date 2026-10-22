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
