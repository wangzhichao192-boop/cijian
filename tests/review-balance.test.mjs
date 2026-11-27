import test from 'node:test';
import assert from 'node:assert/strict';
import {balanceReviewDays,dailyReviewPlan,reviewSchedule,validateBackup,mergeBackup,senseKey} from '../public/core.js';
const today='2026-11-12',tomorrow='2026-11-13';
const row=(i,extra={})=>({card:{id:'c'+i,wordId:'w'+i},due:today,interval:3,last:{id:'e'+i,correct:true},...extra});
const rows=(n,start=0,extra={})=>Array.from({length:n},(_,i)=>row(start+i,extra));
test('thresholds and odd totals follow one exclusive branch using the original daily counts',()=>{
 for(const [a,b,n] of [[0,0,0],[0,10,10],[0,90,20],[19,50,20],[20,19,20],[20,20,20],[20,41,30],[29,30,29],[30,90,30],[60,0,60],[61,0,30],[61,62,61],[80,40,60],[100,0,50],[101,0,100],[20,99,59],[20,101,60],[29,94,60],[20,300,60]]){
  const p=balanceReviewDays(rows(a),rows(b,a,{due:tomorrow}),today);
  assert.equal(p.items.length,n,`${a}/${b}`);
  assert.equal(new Set(p.items.map(r=>senseKey(r.card))).size,n);
 }
});
test('only tomorrow can be borrowed; help and no-success baselines cannot be advanced',()=>{
 const future=rows(5,50,{due:tomorrow,last:null});
 const p=balanceReviewDays(rows(10),future,today);assert.equal(p.items.length,10);assert.equal(p.advancedCount,0);
});
function fixture(a,b){
 const cards=rows(a+b).map(r=>({...r.card,revision:1,answer:'oui',distractors:['non','ici','là'],example:'Il est ici.'}));
 const words=cards.map((c,i)=>({id:c.wordId,review:{suggestedDate:i<a?today:'2026-11-10'}}));
 const events=cards.slice(a).map(c=>({id:'e'+c.id,sessionId:'s',cardId:c.id,wordId:c.wordId,senseId:c.id,revision:1,at:'2026-11-10T02:00:00Z',correct:true,choice:'oui',type:'contextual-meaning-choice'}));
 return {cards,words,events};
}
test('daily admissions include overdue/baseline work, freeze at midnight and never refill after completion',()=>{
 const f=fixture(25,55),start=dailyReviewPlan(f.cards,{...f,today});assert.equal(start.items.length,40);assert.equal(start.balance.advancedCount,15);
 const done=start.items[0].card;const event={...f.events[0],id:'done',cardId:done.id,wordId:done.wordId,senseId:done.id,at:today+'T02:00:00Z'};
 const after=dailyReviewPlan(f.cards,{...f,events:[...f.events,event],today});assert.deepEqual(after.items.map(r=>r.card.id),start.items.slice(1).map(r=>r.card.id));
 const outside=f.cards.at(-1),outsideEvent={...event,id:'outside',cardId:outside.id,wordId:outside.wordId,senseId:outside.id};
 assert.equal(dailyReviewPlan(f.cards,{...f,events:[...f.events,outsideEvent],today}).items.length,39);
 const high=fixture(80,20),p=dailyReviewPlan(high.cards,{...high,today});assert.equal(p.items.length,50);assert.equal(p.overflow.length,30);
 const next=dailyReviewPlan(high.cards,{...high,events:[...high.events,...p.items.map(r=>({...event,id:'done:'+r.card.id,wordId:r.card.wordId,cardId:r.card.id,senseId:r.card.id}))],today:tomorrow});
 assert.ok(next.items.some(r=>p.overflow.some(o=>o.card.id===r.card.id)),'deferred work returns on the next day');
 const large=fixture(101,0);assert.equal(dailyReviewPlan(large.cards,{...large,today}).items.length,100);
});
test('scheduled early success avoids tomorrow duplicate without advancing a stage; metadata survives backups',()=>{
 const f=fixture(0,1),card=f.cards[0],event={...f.events[0],id:'early',at:today+'T02:00:00Z',reviewAhead:true};
 const snapshot=JSON.stringify(f.events),s=reviewSchedule(card,f.words[0],[...f.events,event]);assert.equal(s.stage,0);assert.equal(s.due,'2026-11-15');assert.equal(JSON.stringify(f.events),snapshot);
 const checked=validateBackup({version:1,events:[event],favorites:[]},f.cards,f.words);assert.equal(checked.events[0].reviewAhead,true);assert.deepEqual(validateBackup(checked,f.cards,f.words),checked);
 const legacy={...checked,events:checked.events.map(({reviewAhead,...e})=>e)};
 assert.deepEqual(mergeBackup(legacy,checked).events,checked.events);
 assert.deepEqual(mergeBackup(checked,legacy).events,checked.events);
 assert.throws(()=>mergeBackup(checked,{...legacy,events:[{...legacy.events[0],correct:false}]}));
 const failed=reviewSchedule(card,f.words[0],[...f.events,{...event,correct:false}]);assert.equal(failed.stage,-1);assert.equal(failed.due,tomorrow);
 const incidental=reviewSchedule(card,f.words[0],[...f.events,{...event,reviewAhead:undefined}]);assert.equal(incidental.due,tomorrow);
 const reading={id:'r',sessionId:'r',wordId:card.wordId,senseId:card.id,articleId:'r01',at:event.at,type:'reading-review',outcome:'understood',context:'Il est ici.',meaning:'oui',reviewAhead:true};
 assert.equal(validateBackup({version:1,events:[reading],favorites:[]},f.cards,f.words).events[0].reviewAhead,true);
 assert.equal(reviewSchedule(card,f.words[0],[...f.events,reading]).due,'2026-11-15');
});
