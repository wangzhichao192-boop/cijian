import { env } from 'cloudflare:workers';
import baseData from '../public/data.json';
import baseHistory from '../public/card-history.json';
import studyCatalog from '../public/study-data.json';
import { isEnrollment,isGlossaryWordId,withStudyCatalog,validateBackup,validateFavoriteOps,validateMasteredOps,dailyReviewPlan,generalReadingCandidates,scheduledReadingCandidates,reviewEvents,readingAssignments,isShortReading,senseKey,dayKey,SCHEDULE_VERSION } from '../public/core.js';
const data=withStudyCatalog(baseData,studyCatalog);
const history=[...baseHistory,...studyCatalog.history];
const SQL_CHUNK=80;
export function identity(request:Request) {
 const user=request.headers.get('oai-authenticated-user-id');
 if(!user)throw new Error('AUTH');
 return user;
}
export function db(){if(!env.DB)throw Error('STORE');return env.DB;}
export async function reviewPreferences(user:string){
 const rows=await db().prepare('SELECT word_id, saved, changed_at, operation_id FROM mastery WHERE user_id=?').bind(user).all<any>();
 const masteredOps=rows.results.map(r=>({wordId:r.word_id,saved:!!r.saved,changedAt:r.changed_at,operationId:r.operation_id}));
 return {masteredOps,masteredWordIds:masteredOps.filter(o=>o.saved).map(o=>o.wordId),meaning:'用户自报已学会，排除主动复习选词；允许自然出现在短文中，不改写历史成绩。'};
}
export async function list(user:string,cursor=0,pending=false,limit=500){
 const rows=await db().prepare(`SELECT seq, body FROM attempts WHERE user_id=? AND seq>? ${pending?'AND imported_at IS NULL':''} ORDER BY seq LIMIT ?`).bind(user,cursor,limit+1).all<{seq:number,body:string}>();
 const page=rows.results.slice(0,limit);
 const favorites=await db().prepare('SELECT word_id, saved, changed_at, operation_id FROM favorites WHERE user_id=?').bind(user).all<any>();
 return {version:1,taskType:'mixed-review',events:page.map(r=>JSON.parse(r.body)),favoriteOps:favorites.results.map(r=>({wordId:r.word_id,saved:!!r.saved,changedAt:r.changed_at,operationId:r.operation_id})),...await reviewPreferences(user),cursor:page.at(-1)?.seq??cursor,hasMore:rows.results.length>limit};
}
async function fetchAttemptsByIds(user:string,ids:string[]){
 const map=new Map<string,string>();
 const unique=[...new Set(ids)];
 for(let i=0;i<unique.length;i+=SQL_CHUNK){
  const chunk=unique.slice(i,i+SQL_CHUNK);
  const placeholders=chunk.map(()=>'?').join(',');
  const rows=await db().prepare(`SELECT event_id, body FROM attempts WHERE user_id=? AND event_id IN (${placeholders})`).bind(user,...chunk).all<{event_id:string,body:string}>();
  for(const row of rows.results)map.set(row.event_id,row.body);
 }
 return map;
}
async function fetchEnrolledGlossaryIds(user:string,wordIds:string[]){
 const enrolled=new Set<string>();
 const unique=[...new Set(wordIds)];
 for(let i=0;i<unique.length;i+=SQL_CHUNK){
  const chunk=unique.slice(i,i+SQL_CHUNK);
  const placeholders=chunk.map(()=>'?').join(',');
  const rows=await db().prepare(`SELECT DISTINCT json_extract(body,'$.wordId') AS word_id FROM attempts WHERE user_id=? AND json_extract(body,'$.type')='study-enrollment' AND json_extract(body,'$.wordId') IN (${placeholders})`).bind(user,...chunk).all<{word_id:string}>();
  for(const row of rows.results)if(row.word_id)enrolled.add(row.word_id);
 }
 return enrolled;
}
export async function save(user:string,input:any){
 if(!input||!Array.isArray(input.events)||input.events.length>250)throw Error('一次最多同步250条记录。');
 const checked=validateBackup({version:1,events:input.events,favorites:[]},data.cards,data.words,history);
 const ops=validateFavoriteOps(input.favoriteOps??[],data.words);
 const mastered=validateMasteredOps(input.masteredOps??[],data.words);
 // Batch-check glossary enrollments and immutable IDs before writing.
 const joiningIds=new Set(checked.events.filter(isEnrollment).map(e=>e.wordId));
 const needEnrollment=checked.events.filter(e=>!isEnrollment(e)&&isGlossaryWordId(e.wordId)&&!joiningIds.has(e.wordId)).map(e=>e.wordId);
 if(needEnrollment.length){
  const enrolled=await fetchEnrolledGlossaryIds(user,needEnrollment);
  if(needEnrollment.some(id=>!enrolled.has(id)))throw Error('请先将这个词加入学习。');
 }
 const serialized=new Map<string,string>();
 for(const e of checked.events){
  if(['reading-review','reading-plan'].includes(e.type)&&!baseData.articles.some(a=>a.id===e.articleId&&e.context&&a.paragraphs.some(p=>p.includes(e.context))))throw Error('未知阅读文章。');
  if(Date.parse(e.at)>Date.now()+300000)throw Error('作答时间晚于当前时间，请检查设备时钟。');
  const body=JSON.stringify(e);
  if(serialized.has(e.id)&&serialized.get(e.id)!==body)throw Error('同编号作答内容冲突，原记录已保留。');
  serialized.set(e.id,body);
 }
 const existingMap=checked.events.length?await fetchAttemptsByIds(user,[...serialized.keys()]):new Map<string,string>();
 const statements=[];
 for(const [id,body] of serialized){
  const existing=existingMap.get(id);
  if(existing!==undefined&&existing!==body)throw Error('同编号作答内容冲突，原记录已保留。');
  if(existing===undefined)statements.push(db().prepare('INSERT OR IGNORE INTO attempts(user_id,event_id,body) VALUES(?,?,?)').bind(user,id,body));
 }
 for(const o of ops)statements.push(db().prepare(`INSERT INTO favorites(user_id,word_id,saved,changed_at,operation_id) VALUES(?,?,?,?,?) ON CONFLICT(user_id,word_id) DO UPDATE SET saved=excluded.saved,changed_at=excluded.changed_at,operation_id=excluded.operation_id WHERE excluded.changed_at>favorites.changed_at OR (excluded.changed_at=favorites.changed_at AND excluded.operation_id>favorites.operation_id)`).bind(user,o.wordId,Number(o.saved),o.changedAt,o.operationId));
 for(const o of mastered)statements.push(db().prepare(`INSERT INTO mastery(user_id,word_id,saved,changed_at,operation_id) VALUES(?,?,?,?,?) ON CONFLICT(user_id,word_id) DO UPDATE SET saved=excluded.saved,changed_at=excluded.changed_at,operation_id=excluded.operation_id WHERE excluded.changed_at>mastery.changed_at OR (excluded.changed_at=mastery.changed_at AND excluded.operation_id>mastery.operation_id)`).bind(user,o.wordId,Number(o.saved),o.changedAt,o.operationId));
 if(statements.length)await db().batch(statements);
 // Batch read after write, rejecting a concurrent conflicting winner instead of silently acknowledging it.
 if(serialized.size){
  const persistedMap=await fetchAttemptsByIds(user,[...serialized.keys()]);
  for(const [id,body] of serialized){
   if(persistedMap.get(id)!==body)throw Error('同编号作答内容冲突，原记录已保留。');
  }
 }
 return {accepted:checked.events.map((e:any)=>e.id),syncedAt:new Date().toISOString()};
}
export async function receipt(user:string,ids:string[]){
 if(!Array.isArray(ids)||ids.length>250||ids.some(id=>typeof id!=='string'||id.length>120))throw Error('无效的记录编号。');
 if(ids.length)await db().batch(ids.map(id=>db().prepare('UPDATE attempts SET imported_at=? WHERE user_id=? AND event_id=?').bind(new Date().toISOString(),user,id)));
 return {acknowledged:ids.length};
}
export function failure(error:unknown){const m=error instanceof Error?error.message:'';return Response.json({error:m==='AUTH'?'请先登录，再同步学习记录。':m==='STORE'?'云端存储暂不可用，记录仍留在设备上。':m.includes('D1')?'同步暂不可用，请稍后重试。':m||'同步失败，请稍后重试。'},{status:m==='AUTH'?401:400,headers:{'Cache-Control':'no-store'}});}

// Read-only shared queue: no import receipts or fabricated scores.
async function reviewState(user:string){
 let eventCursor=0,events:any[]=[];
 const limit=500;
 for(;;){
  const rows=await db().prepare('SELECT seq, body FROM attempts WHERE user_id=? AND seq>? ORDER BY seq LIMIT ?').bind(user,eventCursor,limit+1).all<{seq:number,body:string}>();
  const page=rows.results.slice(0,limit);
  for(const row of page)events.push(JSON.parse(row.body));
  eventCursor=page.at(-1)?.seq??eventCursor;
  if(rows.results.length<=limit)break;
 }
 return {events:reviewEvents(data.reviewEvents||[],events),preferences:await reviewPreferences(user)};
}
export async function sharedReviewQueue(user:string,cursor=0,mode="daily"){
 const {events,preferences}=await reviewState(user),assigned=readingAssignments(events);
 const options={words:data.words,events,...preferences};
 const today=dayKey();
 if(mode==='scheduled-reading'){
  const {source,items:candidates}=scheduledReadingCandidates(data.cards,{...options,today});
  const items=candidates.slice(cursor,cursor+100).map(r=>({wordId:r.card.wordId,senseId:senseKey(r.card),meaning:r.card.answer,due:r.due,proficiency:r.proficiency,needsPractice:r.needsPractice,candidateDate:source==='today'?today:r.due}));
  const next=Math.min(cursor+100,candidates.length);
  return {mode,source,today,...preferences,items,cursor:next,hasMore:next<candidates.length,total:candidates.length};
 }
 if(mode==='general-reading'){
  const candidates=generalReadingCandidates(data.cards,options);
  const items=candidates.slice(cursor,cursor+100).map(r=>({wordId:r.card.wordId,senseId:senseKey(r.card),meaning:r.card.answer,proficiency:r.proficiency,needsPractice:r.needsPractice}));
  const next=Math.min(cursor+100,candidates.length);
  return {mode,...preferences,items,cursor:next,hasMore:next<candidates.length,total:candidates.length};
 }
 const plan=dailyReviewPlan(data.cards,options);
 const rows=plan.items.map(r=>({wordId:r.card.wordId,senseId:senseKey(r.card),meaning:r.card.answer,due:r.due,baseDue:r.baseDue||r.due,advanced:!!r.advanced,loadAdjusted:!!r.loadAdjusted,fixedDate:r.fixedDate||null,fixedBatchId:r.fixedBatchId||null,interval:r.interval,successes:r.successes,proficiency:r.proficiency,needsPractice:r.needsPractice,stage:r.stage,finalRound:r.finalRound,completed:r.completed,reason:r.reason,assignedArticle:assigned.get(senseKey(r.card))?.articleId||null}));
 return {scheduleVersion:SCHEDULE_VERSION,...preferences,items:rows.slice(cursor,cursor+200),cursor:Math.min(cursor+200,rows.length),hasMore:cursor+200<rows.length,total:rows.length,dailyLimit:plan.limit,adaptive:plan.adaptive,balance:plan.balance,fixedBatch:plan.fixedBatch,cleanup:plan.cleanup,completedToday:plan.completedCount,waitingCount:plan.overflow.length,readingHolds:plan.readingHolds.map(p=>({wordId:p.wordId,senseId:p.senseId,articleId:p.articleId,meaning:p.meaning})),rule:'6档柔和间隔：3→7→14→30→60→60天，每个义项每天最多升一格。高档位（stage>=2）答错或自报没记住软着陆退2档、先经1/3/6天巩固（正常次日，积压>200为3天，>500为6天），巩固成功后恢复目标档位；查提示后答对仅降1档。支持先放7天（review-snooze）、超熟跳一档（review-boost）与末轮再留一轮（review-keep-final）。阅读与选择题共用每日最多100义项；复习文章命中今日/积压义项确认读懂后同步抵扣并推进排期，轻松阅读只记足迹。'};
}
export async function saveReadingReviews(user:string,events:any[]){
 if(!Array.isArray(events)||!events.length||events.length>250||events.some(e=>e.type!=='reading-review'))throw Error('仅接受实际完成阅读的逐义项证据。');
 const current=await reviewState(user),known=new Map(current.events.map(e=>[e.id,e]));
 const atCache=new Map();
 const dueCache=new Map<string,Set<string>>();
 const classified=events.map(e=>{
  const old=known.get(e.id);
  if(old)return e.readingMode===undefined&&old.readingMode?{...e,readingMode:old.readingMode}:e;
  const stamp=new Date(e.at);
  if(!Number.isFinite(stamp.getTime()))throw Error('无效阅读完成时间。');
  const at=stamp.toISOString();
  const day=dayKey(stamp);
  if(!atCache.has(at)){
   const earlier=current.events.filter(p=>new Date(p.at).getTime()<=stamp.getTime());
   atCache.set(at,readingAssignments(earlier,day));
  }
  if(!dueCache.has(day)){
   const p=dailyReviewPlan(data.cards,{words:data.words,events:current.events,...current.preferences,today:day});
   dueCache.set(day,new Set([...p.items,...p.overflow].map(r=>senseKey(r.card))));
  }
  const reservation=atCache.get(at).get(e.senseId);
  const article=baseData.articles.find(a=>a.id===e.articleId);
  const reviewEligible=!!article&&isShortReading(e.articleId)&&article.kind!=='趣味拓展'&&(article as any).category!=='casual';
  const scheduled=reviewEligible&&(
   (reservation?.articleId===e.articleId&&reservation?.wordId===e.wordId)||
   dueCache.get(day)!.has(e.senseId)||
   current.events.some(p=>p.type==='reading-review'&&p.readingMode==='scheduled'&&p.sessionId===e.sessionId&&p.articleId===e.articleId&&p.senseId===e.senseId&&p.wordId===e.wordId)
  );
  if(e.readingMode==='scheduled'&&!scheduled)throw Error('只有已加入本篇短文阅读或命中今日待复习的义项可以更新排期。');
  return {...e,readingMode:e.readingMode??(scheduled?'scheduled':'general')};
 });
 return save(user,{events:classified});
}
export async function saveReadingPlans(user:string,events:any[]){
 if(!Array.isArray(events)||!events.length||events.some(e=>e.type!=='reading-plan'))throw Error('仅接受阅读分配，不是学习成绩。');
 for(const e of events){
  if(typeof e.at!=='string'||!Number.isFinite(Date.parse(e.at)))throw Error('无效阅读安排时间。');
 }
 const current=await reviewState(user),known=new Map(current.events.map(e=>[e.id,e]));
 const today=dayKey();
 const {items}=scheduledReadingCandidates(data.cards,{words:data.words,events:current.events,...current.preferences,today});
 const eligible=new Set(items.map(r=>senseKey(r.card)));
 if(events.some(e=>e.action==='assign'&&dayKey(new Date(e.at))===today&&!known.has(e.id)&&!eligible.has(e.senseId)))throw Error('请从复习短文候选取词。今日有待做义项时使用今日队列，今日待做为空时才使用未来安排。');
 return save(user,{events:events.map(e=>e.action==='assign'&&(!known.has(e.id)||known.get(e.id)?.hold)&&e.hold===undefined?{...e,hold:true}:e)});
}
