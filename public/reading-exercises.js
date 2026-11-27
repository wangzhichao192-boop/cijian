import {escapeHtml as esc} from './core.js?v=20261127-p1';

const DRAFT_KEY='cijian.exercise.drafts.v1';

export function loadExerciseDrafts(){
 try{return JSON.parse(localStorage.getItem(DRAFT_KEY)||'{}')||{};}catch{return {};}
}

export function saveExerciseDraft(id,value){
 try{
  const all=loadExerciseDrafts();
  if(value)all[id]=value;else delete all[id];
  localStorage.setItem(DRAFT_KEY,JSON.stringify(all));
 }catch{}
}

export function parseChoiceIndex(item){
 if(item?.type!=='choice'||!item.options?.length)return -1;
 const code=(item.answer?.fr||'').trim().charCodeAt(0)-65;
 return code>=0&&code<item.options.length?code:-1;
}

export function parseTrueFalseAnswer(item){
 if(item?.type!=='true-false')return null;
 const head=(item.answer?.fr||'').trim().toLowerCase();
 if(head.startsWith('vrai'))return 'vrai';
 if(head.startsWith('faux'))return 'faux';
 return null;
}

export function parseOrderExercise(item){
 if(item?.type!=='order')return null;
 const body=item.fr.includes(':')?item.fr.split(':').slice(1).join(':'):item.fr;
 const steps=[...body.matchAll(/\b([A-D])\.\s*([^;]+?)(?=(?:\s*[;.]\s*[A-D]\.|\s*$))/g)]
  .map(m=>({key:m[1],text:m[2].replace(/[.;\s]+$/,'').trim()}));
 const expected=[...(item.answer?.fr||'').matchAll(/\b([A-D])\b/g)].map(m=>m[1]);
 if(steps.length<2||expected.length!==steps.length)return null;
 return {steps,expected};
}

export function parseMatchingExercise(item){
 if(item?.type!=='matching')return null;
 const parts=item.fr.split(/\s*[—–]\s*/);
 if(parts.length<2)return null;
 const leftPart=parts[0].includes(':')?parts[0].split(':').slice(1).join(':'):parts[0];
 const rightPart=parts.slice(1).join(' — ');
 const left=[...leftPart.matchAll(/\b([1-5])\.\s*([^;,]+?)(?=(?:\s*[;,]\s*[1-5]\.|\s*$))/g)]
  .map(m=>({key:m[1],text:m[2].replace(/[.;,\s]+$/,'').trim()}));
 const right=[...rightPart.matchAll(/\b([A-E])\.\s*([^;,]+?)(?=(?:\s*[;,]\s*[A-E]\.|\s*$))/g)]
  .map(m=>({key:m[1],text:m[2].replace(/[.;,\s]+$/,'').trim()}));
 const expected={};
 for(const m of (item.answer?.fr||'').matchAll(/\b([1-5])\s*→\s*([A-E])\b/g))expected[m[1]]=m[2];
 if(left.length<2||right.length<2||Object.keys(expected).length!==left.length)return null;
 return {left,right,expected};
}

export function findEvidenceParagraph(article,evidence){
 if(!article?.paragraphs?.length||!evidence)return -1;
 const firstLine=evidence.split('\n\n')[0].trim();
 return article.paragraphs.findIndex(p=>p.includes(firstLine)||firstLine.includes(p));
}

export function formatExercisesForCopy(article,state={}){
 const drafts=loadExerciseDrafts();
 const lines=[article.title];
 let inExpression=false;
 (article.exerciseItems||[]).forEach((q,i)=>{
  if(i===0)lines.push('\n【混合理解题】');
  if(q.group==='expression'&&!inExpression){inExpression=true;lines.push('\n【表达（回忆）题 · 请帮我批改法语表达】');}
  let block=`${i+1}. ${q.fr}\n   ${q.zh}`;
  if(q.options?.length)block+=q.options.map((o,j)=>`\n   ${String.fromCharCode(65+j)}. ${o}`).join('');
  let userAns='';
  const st=state[q.id];
  if(q.group==='expression'){
   userAns=(drafts[q.id]||'').trim();
  }else if(q.type==='choice'&&st?.selected!==undefined){
   userAns=`${String.fromCharCode(65+st.selected)}. ${q.options[st.selected]||''}`;
  }else if(q.type==='true-false'&&st?.selected){
   userAns=st.selected==='vrai'?'Vrai':'Faux';
  }else if(q.type==='order'&&st?.sequence?.length){
   userAns=st.sequence.join(' → ');
  }else if(q.type==='matching'&&st?.pairs){
   userAns=Object.entries(st.pairs).map(([k,v])=>`${k} → ${v}`).join(' ; ');
  }
  block+=`\n我的回答：${userAns||'（未作答）'}`;
  lines.push(block);
 });
 return lines.join('\n');
}

export function renderExercisePanel(article,{text,optionTranslations,exerciseState={}}){
 if(!article.exerciseItems?.length)return '';
 const drafts=loadExerciseDrafts();
 const mixed=article.exerciseItems.filter(q=>q.group==='mixed');
 const expression=article.exerciseItems.filter(q=>q.group==='expression');
 const labels={'choice':'选择','true-false':'判断与依据','order':'排序','matching':'匹配','recall':'回忆表达','retell':'复述'};

 function renderEvidenceButton(q){
  const pIdx=findEvidenceParagraph(article,q.answer.evidence);
  return pIdx>=0?`<button type="button" class="text-btn ex-locate-btn" data-ex-locate="${pIdx}">定位第 ${pIdx+1} 段原文 ↗</button>`:'';
 }

 function renderMixedInteractive(q){
  const st=exerciseState[q.id]||{};
  if(q.type==='choice'&&q.options?.length){
   const correctIdx=parseChoiceIndex(q);
   const answered=st.selected!==undefined;
   const isRight=answered&&st.selected===correctIdx;
   return `<div class="ex-choice-list" role="group" aria-label="选择答案">${q.options.map((o,i)=>{
    const cls=answered?(i===correctIdx?'is-correct':i===st.selected?'is-wrong':'is-dim'):'';
    const mark=answered?(i===correctIdx?'✓':i===st.selected?'×':String.fromCharCode(65+i)):String.fromCharCode(65+i);
    return `<button type="button" class="ex-choice-btn ${cls}" data-ex-choice="${esc(q.id)}" data-ex-index="${i}"><span class="ex-letter">${mark}</span><span lang="fr">${esc(o)}</span></button>`;
   }).join('')}</div>${optionTranslations(q.options)}${answered?`<div class="ex-feedback ${isRight?'is-correct':'is-wrong'}" role="status"><strong>${isRight?'✓ 回答正确':'× 正确答案是 '+String.fromCharCode(65+correctIdx)}</strong><p>${esc(q.answer.zh)}</p>${renderEvidenceButton(q)}</div>`:''}`;
  }
  if(q.type==='true-false'){
   const expected=parseTrueFalseAnswer(q);
   const answered=!!st.selected;
   const isRight=answered&&st.selected===expected;
   return `<div class="ex-tf-row" role="group" aria-label="判断正误">${[['vrai','Vrai · 正确'],['faux','Faux · 错误']].map(([val,label])=>{
    const cls=answered?(val===expected?'is-correct':val===st.selected?'is-wrong':'is-dim'):'';
    return `<button type="button" class="ex-pill-btn ${cls}" data-ex-tf="${esc(q.id)}" data-ex-val="${val}">${label}</button>`;
   }).join('')}</div>${answered?`<div class="ex-feedback ${isRight?'is-correct':'is-wrong'}" role="status"><strong>${isRight?'✓ 判断正确':'× 正确答案：'+(expected==='vrai'?'Vrai':'Faux')}</strong><p lang="fr">${text(q.answer.fr,false)}</p><p>${esc(q.answer.zh)}</p>${renderEvidenceButton(q)}</div>`:''}`;
  }
  if(q.type==='order'){
   const parsed=parseOrderExercise(q);
   if(parsed){
    const seq=st.sequence||[];
    const done=seq.length===parsed.expected.length;
    const isRight=done&&seq.every((k,i)=>k===parsed.expected[i]);
    return `<div class="ex-order-box"><p class="ex-hint">按事件先后依次点击：</p><div class="ex-order-chips">${parsed.steps.map(step=>{
     const pos=seq.indexOf(step.key);
     return `<button type="button" class="ex-order-chip ${pos>=0?'is-picked':''}" data-ex-order="${esc(q.id)}" data-ex-step="${step.key}">${pos>=0?`<span class="ex-order-num">${pos+1}</span>`:''}<strong>${step.key}.</strong> <span lang="fr">${esc(step.text)}</span></button>`;
    }).join('')}</div><div class="ex-order-bar"><span class="ex-order-preview">${seq.length?'当前顺序：'+seq.join(' → '):'尚未排序'}</span>${seq.length?`<button type="button" class="text-btn" data-ex-order-reset="${esc(q.id)}">重置</button>`:''}</div>${done?`<div class="ex-feedback ${isRight?'is-correct':'is-wrong'}" role="status"><strong>${isRight?'✓ 顺序完全正确':'× 正确顺序：'+parsed.expected.join(' → ')}</strong><p>${esc(q.answer.zh)}</p>${renderEvidenceButton(q)}</div>`:''}</div>`;
   }
  }
  if(q.type==='matching'){
   const parsed=parseMatchingExercise(q);
   if(parsed){
    const pairs=st.pairs||{};
    const checked=!!st.checked;
    const allPicked=parsed.left.every(l=>pairs[l.key]);
    const isRight=checked&&parsed.left.every(l=>pairs[l.key]===parsed.expected[l.key]);
    return `<div class="ex-match-box"><div class="ex-match-legend">${parsed.right.map(r=>`<span><strong>${r.key}.</strong> <span lang="fr">${esc(r.text)}</span></span>`).join('')}</div><div class="ex-match-rows">${parsed.left.map(l=>{
     const picked=pairs[l.key]||'';
     const rowOk=checked&&picked===parsed.expected[l.key];
     return `<div class="ex-match-row ${checked?(rowOk?'is-correct':'is-wrong'):''}"><span class="ex-match-left"><strong>${l.key}.</strong> <span lang="fr">${esc(l.text)}</span></span><div class="ex-match-picks">${parsed.right.map(r=>`<button type="button" class="ex-mini-btn ${picked===r.key?'is-picked':''}" data-ex-match="${esc(q.id)}" data-ex-left="${l.key}" data-ex-right="${r.key}">${r.key}</button>`).join('')}</div></div>`;
    }).join('')}</div><div class="ex-match-actions"><button type="button" class="secondary ex-check-btn" data-ex-match-check="${esc(q.id)}" ${allPicked?'':'disabled'}>核对匹配</button></div>${checked?`<div class="ex-feedback ${isRight?'is-correct':'is-wrong'}" role="status"><strong>${isRight?'✓ 匹配完全正确':'× 参考答案：'+esc(q.answer.fr)}</strong><p>${esc(q.answer.zh)}</p>${renderEvidenceButton(q)}</div>`:''}</div>`;
   }
  }
  return '';
 }

 function renderExpressionInput(q){
  const val=drafts[q.id]||'';
  return `<div class="ex-draft-wrap"><textarea class="ex-draft-input" rows="${q.type==='retell'?4:2}" data-ex-draft="${esc(q.id)}" placeholder="${q.type==='retell'?'试着用 3–4 句法语复述这篇内容（自动暂存草稿）…':'试着用法语写下你的回答（自动暂存草稿）…'}" lang="fr">${esc(val)}</textarea></div>`;
 }

 function renderGroup(items,title,note,start,isExpression){
  return `<section class="exercise-group"><h3>${title}</h3><p class="exercise-instruction">${note}</p><ol class="exercise-list" start="${start}">${items.map(q=>`<li data-exercise-id="${esc(q.id)}"><span class="exercise-type">${labels[q.type]||'理解'}</span><p class="recall-question" lang="fr">${text(q.fr,false)}</p><p class="recall-question-zh">${esc(q.zh)}</p>${isExpression?renderExpressionInput(q):renderMixedInteractive(q)}<details class="recall-answer"><summary>${q.type==='retell'?'查看复述示例与原文依据':'查看参考答案与原文依据'}</summary><p lang="fr">${text(q.answer.fr,false)}</p><p class="answer-zh">${esc(q.answer.zh)}</p><details class="exercise-evidence"><summary>原文依据</summary><p lang="fr">${esc(q.answer.evidence)}</p></details>${renderEvidenceButton(q)}</details></li>`).join('')}</ol></section>`;
 }

 const mixedAnswered=mixed.filter(q=>{
  const st=exerciseState[q.id];
  if(!st)return false;
  if(q.type==='choice'||q.type==='true-false')return st.selected!==undefined;
  if(q.type==='order')return (st.sequence?.length||0)>0;
  if(q.type==='matching')return !!st.checked;
  return false;
 }).length;

 return `<details class="reader-extra reader-recall" open><summary>阅读训练场 · ${mixed.length} 道理解题（已做 ${mixedAnswered}/${mixed.length}）＋ ${expression.length} 道表达题</summary>${renderGroup(mixed,'混合理解题 · 即时核对','可以直接在页内点选核对，答完还能一键定位原文依据。',1,false)}${renderGroup(expression,'表达（回忆）题 · 写给 AI 批改','试着不看原文用法语作答，草稿自动保存在本机；写完后点下方按钮连同题目一起复制给 GPT 批改。',mixed.length+1,true)}<div class="button-row ex-footer-actions"><button type="button" class="primary" data-copy-questions>一键复制题目与我的回答</button></div></details>`;
}
