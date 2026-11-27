import test from 'node:test';
import assert from 'node:assert/strict';
import {dailyReviewPlan,makeRound,reviewSchedule} from '../public/core.js';
import {feedbackCard,reviewSensesByWord} from '../public/sense-feedback.js';
import {reviewOutlook} from '../public/review-outlook.js';
import {renderSenseHistory, senseReviewHistory} from '../public/sense-history.js';

test('preview groups visible candidates by headword and uses the seven current plan dates', () => {
 const today='2026-12-30';
 const cards=Array.from({length:105},(_,i)=>({id:'card'+i,wordId:'word'+i,answer:'词义 '+i}));
 const byId=new Map(cards.map((card,i)=>[card.wordId,{id:card.wordId,word:'mot-'+i,review:{suggestedDate:today}}]));
 const future=[
  {id:'book',wordId:'book',answer:'书'},
  {id:'pound',wordId:'pound',answer:'磅'},
  {id:'mastered',wordId:'mastered',answer:'已学会'},
  {id:'pending',wordId:'pending',answer:'未加入学习'},
  {id:'far',wordId:'far',answer:'预览之外'}
 ];
 const extraWords=[
  {id:'book',word:'le livre',review:{suggestedDate:'2027-01-01'}},
  {id:'pound',word:'la livre',review:{suggestedDate:'2027-01-01'}},
  {id:'mastered',word:'lu',review:{suggestedDate:'2027-01-01'}},
  {id:'pending',word:'jaune',referenceOnly:true,review:{suggestedDate:'2027-01-01'}},
  {id:'far',word:'loin',review:{suggestedDate:'2027-01-07'}}
 ];
 for(const word of extraWords) byId.set(word.id,word);
 const plan=dailyReviewPlan([...cards,...future],{words:[...byId.values()],today,masteredOps:[{wordId:'mastered',saved:true}],includeFuture:true});
 const preview=reviewOutlook(plan,byId,today);
 assert.equal(preview.backlog.words.length,5);
 assert.equal(preview.backlog.datedCount,5);
 assert.deepEqual(preview.days.map(({date})=>date),
  ['2026-12-31','2027-01-01','2027-01-02','2027-01-03','2027-01-04','2027-01-05','2027-01-06']);
 assert.equal(preview.days[1].senses,2);
 assert.deepEqual(preview.days[1].words,[{label:'livre',entries:[
  {id:'book',label:'le livre',meaning:'书'},{id:'pound',label:'la livre',meaning:'磅'}
 ]}]);
 assert.ok(preview.days.filter((_,i)=>i!==1).every(day=>day.words.length===0));
});

test('history counts genuine records for the selected sense, resolving legacy card versions exactly', () => {
 const book={id:'book',wordId:'livre',senseId:'book',answer:'书 <义项>',revision:3};
 const oldBook={id:'old-book',wordId:'livre',senseId:'book',revision:1};
 const changedOldCard={id:'book',wordId:'livre',senseId:'weight',revision:1};
 const quiz=(id,date,extras)=>({id,at:date,wordId:'livre',cardId:'book',revision:3,correct:true,...extras});
 const events=[
  quiz('first','2026-11-18T17:05:00Z',{cardId:'old-book',revision:1}),
  quiz('ambiguous-legacy','2026-11-20T13:00:00Z',{revision:1}),
  quiz('similar','2026-11-20T14:00:00Z',{senseId:'weight'}),
  quiz('after-hint','2026-11-19T15:00:00Z',{senseId:'book',lookupUsed:true}),
  quiz('wrong','2026-11-20T06:00:00Z',{senseId:'book',correct:false}),
  {id:'reading',wordId:'livre',senseId:'book',at:'2026-11-23T02:00:00Z',type:'reading-review',outcome:'understood'},
  {id:'assigned',wordId:'livre',senseId:'book',at:'2026-11-22T02:00:00Z',type:'reading-plan'},
  {id:'word-only',wordId:'livre',at:'2026-11-22T03:00:00Z',type:'self-reported-forgot'}
 ];
 const records=senseReviewHistory(book,[...events,events[0]],[oldBook,changedOldCard]);
 assert.deepEqual(records,[
  {date:'2026-11-19',attempt:1,status:'success',source:'选择题'},
  {date:'2026-11-19',attempt:2,status:'assisted',source:'选择题'},
  {date:'2026-11-20',attempt:3,status:'failed',source:'选择题'},
  {date:'2026-11-23',attempt:4,status:'success',source:'阅读'}
 ]);
 const html=renderSenseHistory({card:book,records});
 assert.match(html,/11月23日.*第 4 次.*成功.*11月20日.*第 3 次.*失败.*第 2 次.*需帮助.*第 1 次/);
 assert.match(html,/书 &lt;义项&gt;/);
 assert.match(renderSenseHistory({card:book,records:[]}),/还没有复习记录/);
});

test('a targeted forgotten report enters only that sense into history, mistakes and tomorrow’s schedule', () => {
 const word={id:'bout',word:'un bout',review:{suggestedDate:'2026-12-01'}};
 const part={id:'part-2',senseId:'part',wordId:word.id,answer:'一小段',example:'Un bout de corde.'};
 const end={id:'end',senseId:'end',wordId:word.id,answer:'尽头',example:'Au bout du couloir.'};
 const cards=[part,end];
 const scoped={id:'report',sessionId:'feedback:report',type:'self-reported-forgot',wordId:word.id,senseId:'part',
  at:'2026-11-26T06:00:00.000Z',context:part.example,meaning:part.answer};
 const laterEndSuccess={id:'end-success',wordId:word.id,senseId:'end',cardId:end.id,at:'2026-11-26T07:00:00.000Z',correct:true};
 const options={words:[word],today:'2026-11-26',includeFuture:true};
 const events=[scoped,laterEndSuccess];
 const plan=dailyReviewPlan(cards,{...options,events});
 assert.equal(plan.future.find(r=>r.card===part).due,'2026-11-27');
 assert.equal(reviewSchedule(end,word,events).due,'2026-12-01');
 assert.deepEqual(makeRound(cards,{...options,mode:'mistakes',events}),[part.id]);
 assert.deepEqual(senseReviewHistory(part,events),[{date:'2026-11-26',attempt:1,status:'failed',source:'自报'}]);
 assert.equal(senseReviewHistory(end,events).length,1);

 const mastery=[{wordId:word.id,saved:true,changedAt:'2026-11-26T05:00:00.000Z'}];
 const masteredPlan=dailyReviewPlan(cards,{...options,events,masteredOps:mastery});
 assert.deepEqual(masteredPlan.future.map(r=>r.card.id),[part.id]);
 assert.deepEqual(makeRound(cards,{...options,mode:'mistakes',events,masteredOps:mastery}),[part.id]);
 const reMarked=[{...mastery[0],changedAt:'2026-11-26T08:00:00.000Z'}];
 assert.deepEqual(makeRound(cards,{...options,mode:'mistakes',events,masteredOps:reMarked}),[]);
 assert.deepEqual(makeRound(cards,{...options,mode:'mistakes',events:[{...scoped,senseId:undefined}]}),[part.id]);

 const both=[scoped,{...scoped,id:'also-end',senseId:'end',meaning:end.answer}];
 assert.deepEqual(makeRound(cards,{...options,mode:'mistakes',events:both}),[part.id,end.id]);
});

test('only an explicit ID, a unique sentence, or an exact meaning selects a known sense', () => {
 const short={id:'part',wordId:'bout',answer:'一小段',example:'Un bout de corde.'};
 const end={id:'end',wordId:'bout',answer:'尽头',example:'Au bout du couloir.'};
 const catalog=reviewSensesByWord([short,end]).get('bout');
 assert.equal(feedbackCard(catalog,{senseId:'end',meaning:'一小段'}),end);
 assert.equal(feedbackCard(catalog,{senseId:'removed',meaning:'一小段'}),null);
 assert.equal(feedbackCard(catalog,{context:end.example}),end);
 assert.equal(feedbackCard(catalog,{meaning:'尽头。'}),end);
 assert.equal(feedbackCard(catalog,{meaning:'一小段；尽头'}),null);
 assert.equal(feedbackCard(catalog),null);
});
