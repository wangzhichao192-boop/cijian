import {addDays, escapeHtml as esc} from './core.js?v=20261127-p1';
import {bare} from './context.js?v=20261129-comp1';

const nextDays = 7;
const weekdays = new Intl.DateTimeFormat('zh-CN', {weekday:'short', timeZone:'Asia/Shanghai'});
const dateLabel = date => Number(date.slice(5,7))+'月'+Number(date.slice(8,10))+'日';

function groupWords(rows, words) {
 const groups=new Map();
 for(const {card} of rows) {
  const label=words.get(card.wordId)?.word||card.target||card.wordId;
  const key=bare(label);
  const group=groups.get(key)||{label,entries:[]};
  if(group.label!==label) group.label=key;
  group.entries.push({id:card.wordId,label,meaning:card.answer});
  groups.set(key,group);
 }
 return {words:[...groups.values()].sort((a,b)=>a.label.localeCompare(b.label,'fr')),senses:rows.length};
}

export function reviewOutlook(plan, words, today) {
 const byDate=new Map();
 for(const row of plan.future) {
  if(!byDate.has(row.due)) byDate.set(row.due,[]);
  byDate.get(row.due).push(row);
 }
 return {
  backlog:{...groupWords(plan.overflow,words),datedCount:plan.overflow.filter(row=>row.due).length},
  days:Array.from({length:nextDays},(_,index)=>{
   const date=addDays(today,index+1);
   return {date,...groupWords(byDate.get(date)||[],words)};
  })
 };
}

const groupCount = group => group.words.length+' 词'+(group.senses!==group.words.length?' · '+group.senses+' 个义项':'');
function wordList(group) {
 if(!group.words.length) return '<p class="outlook-empty">'+(group.date?'这天暂无新到期的词。':'当前没有候补。')+'</p>';
 return '<ul class="outlook-words">'+group.words.map(({label,entries})=>{
  const single=entries.every(entry=>entry.id===entries[0].id);
  const word=single?'<button type="button" class="text-btn" data-word="'+esc(entries[0].id)+'" lang="fr">'+esc(label)+'</button>':'<strong lang="fr">'+esc(label)+'</strong>';
  const meanings=single?esc([...new Set(entries.map(entry=>entry.meaning))].join('、')):entries.map(entry=>
   '<button type="button" class="text-btn outlook-sense-link" data-word="'+esc(entry.id)+'"><span lang="fr">'+esc(entry.label)+'</span> '+esc(entry.meaning)+'</button>').join('');
  return '<li>'+word+'<span class="outlook-meanings">'+meanings+'</span></li>';
 }).join('')+'</ul>';
}

export function createReviewOutlook(host) {
 const summary=host.querySelector('[data-outlook-count]');
 const content=host.querySelector('[data-outlook-body]');
 let model;
 let rendered;
 function renderGroups() {
  if(!model||!host.open||model===rendered)return;
  const open=new Set([...content.querySelectorAll('details[open]')].map(item=>item.dataset.outlookGroup));
  const {backlog,days}=model;
  const details=(group,key,label)=>'<details data-outlook-group="'+key+'"'+(open.has(key)?' open':'')+'><summary><span>'+label+'</span><strong>'+groupCount(group)+'</strong></summary><div data-outlook-words>'+(open.has(key)?wordList(group):'')+'</div></details>';
  const dateTitle=({date},i)=>'<time datetime="'+date+'">'+dateLabel(date)+'</time> <span class="outlook-day">'+(i===0?'明天':i===1?'后天':weekdays.format(new Date(date+'T12:00:00+08:00')))+'</span>';
  content.innerHTML='<p class="outlook-caption">积压是今天未排入的候补。未来日期按当前排期显示新到期的词，会随复习更新。</p>'+
   details(backlog,'backlog','当前积压'+(backlog.senses?'<span class="outlook-day">到期 '+backlog.datedCount+' 项，待建基线 '+(backlog.senses-backlog.datedCount)+' 项</span>':''))+
   '<h3>未来 '+nextDays+' 天</h3>'+days.map((day,i)=>details(day,day.date,dateTitle(day,i))).join('');
  rendered=model;
 }
 host.addEventListener('toggle',event=>{
  if(event.target===host){renderGroups();return;}
  const item=event.target;
  if(!item.open||!item.dataset.outlookGroup||!model)return;
  const list=item.querySelector('[data-outlook-words]');
  if(list.firstElementChild)return;
  const group=item.dataset.outlookGroup==='backlog'?model.backlog:model.days.find(day=>day.date===item.dataset.outlookGroup);
  if(group)list.innerHTML=wordList(group);
 },true);
 return (plan,words,today)=>{
  model=reviewOutlook(plan,words,today);
  summary.textContent='积压 '+model.backlog.words.length+' 词 · 未来 '+nextDays+' 天';
  renderGroups();
 };
}
