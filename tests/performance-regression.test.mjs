import test from 'node:test';
import assert from 'node:assert/strict';
import {dailyReviewPlan,reviewSchedule,dayKey} from '../public/core.js';
import {progressChanged} from '../public/sync.js';

test('bulk scheduling preserves per-sense history, revisions and duplicate event handling',()=>{
 const cards=[{id:'a',wordId:'w',revision:2,scheduleRevisions:[1]}, {id:'b',wordId:'w',revision:1}, {id:'c',wordId:'other'}];
 const words=[{id:'w'},{id:'other'}];
 const event=(id,at,extra)=>({id,at:at+'T04:00:00Z',wordId:'w',cardId:'a',revision:1,correct:true,...extra});
 const first=event('first','2026-10-10',{});
 const events=[event('later','2026-10-13',{}),first,event('forgot-b','2026-10-15',{type:'self-reported-forgot',senseId:'b'}),event('other-sense','2026-10-16',{senseId:'not-a'}),first];
 const plan=dailyReviewPlan(cards,{words,events,today:'2026-10-26'});
 for(const row of [...plan.items,...plan.overflow]){
  const {card,...actual}=row;
  assert.deepEqual(actual,reviewSchedule(card,words.find(w=>w.id===card.wordId),events));
 }
 assert.equal(plan.items.length,3);
 assert.equal(plan.items.find(r=>r.card.id==='a').due,'2026-10-16');
 assert.equal(plan.items.find(r=>r.card.id==='b').due,'2026-10-16');
 assert.equal(dayKey(new Date('2026-10-25T15:59:59Z')),'2026-10-25');
 assert.equal(dayKey(new Date('2026-10-25T16:00:00Z')),'2026-10-26');
});

test('unchanged cloud history avoids rerendering but remote evidence and preference cancellations apply',()=>{
 const op={wordId:'w',saved:true,changedAt:'2026-10-25T00:00:00Z',operationId:'one'};
 const previous={events:[{id:'a'}],favoriteOps:[op],masteredOps:[op]};
 const same=structuredClone(previous);
 assert.equal(progressChanged(previous,same),false);
 assert.equal(progressChanged(previous,{...same,events:[...same.events,{id:'b'}]}),true);
 for(const key of ['favoriteOps','masteredOps']){
  assert.equal(progressChanged(previous,{...same,[key]:[{...op,saved:false,operationId:'cancel'}]}),true);
  assert.equal(progressChanged(previous,{...same,[key]:[{...op,operationId:'newer',changedAt:'2026-10-26T00:00:00Z'}]}),true);
 }
 const another={...op,wordId:'z'};
 assert.equal(progressChanged({...previous,favoriteOps:[op,another]},{...same,favoriteOps:[another,op]}),false);
});
