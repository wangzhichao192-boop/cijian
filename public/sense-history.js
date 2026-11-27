import {dayKey, escapeHtml as esc, isQuiz, isReading, reviewEvents, senseKey} from './core.js?v=20261127-p1';

export function senseReviewHistory(card, events, versions=[]) {
 const sense=senseKey(card);
 const relatedVersions=new Set([...versions,card].filter(c=>c.wordId===card.wordId&&senseKey(c)===sense).map(c=>c.id+':'+(c.revision||1)));
 return reviewEvents(events.filter(event=>{
  if(event.wordId!==card.wordId)return false;
  if(!isQuiz(event)&&!isReading(event)&&event.type!=='self-reported-forgot')return false;
  if(event.senseId)return event.senseId===sense;
  return isQuiz(event)&&relatedVersions.has(event.cardId+':'+(event.revision||1));
 })).map((event,i)=>{
  const source=isQuiz(event)?'选择题':isReading(event)?'阅读':'自报';
  const status=isQuiz(event)?(event.correct?(event.lookupUsed?'assisted':'success'):'failed'):
   event.outcome==='understood'?'success':event.outcome==='assisted'?'assisted':'failed';
  return {date:dayKey(new Date(event.at)),attempt:i+1,status,source};
 });
}

const statuses={success:'成功',failed:'失败',assisted:'需帮助'};
export function renderSenseHistory({card,records,hideMeaning=false}) {
 const items=[...records].reverse().map(({date,attempt,status,source})=>{
  const label=Number(date.slice(5,7))+'月'+Number(date.slice(8,10))+'日';
  return '<li><time datetime="'+date+'" title="'+date+'">'+label+'</time><span>第 '+attempt+' 次</span><strong class="sense-result sense-result--'+status+'">'+statuses[status]+'</strong><span class="sense-history-source">'+source+'</span></li>';
 }).join('');
 const meaningHtml=hideMeaning?'<p class="sense-history-spoiler-guard">作答前已隐藏中文释义，查看不计提示</p>':'<p class="sense-history-meaning">'+esc(card.answer)+'</p>';
 return '<section class="sense-history" aria-label="本义项的复习记录"><h3>本义项的复习记录</h3>'+meaningHtml+
  (items?'<ul>'+items+'</ul>':'<p class="sense-history-empty">这个义项还没有复习记录。</p>')+'</section>';
}
