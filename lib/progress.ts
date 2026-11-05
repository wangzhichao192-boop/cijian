import { env } from 'cloudflare:workers';
import data from '../public/data.json';
import history from '../public/card-history.json';
import { validateBackup,validateFavoriteOps,validateMasteredOps,dailyReviewPlan,reviewEvents,readingAssignments,senseKey,dayKey } from '../public/core.js';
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
export async function save(user:string,input:any){
 if(!input||!Array.isArray(input.events)||input.events.length>250)throw Error('一次最多同步250条记录。');
 const checked=validateBackup({version:1,events:input.events,favorites:[]},data.cards,data.words,history);
 const ops=validateFavoriteOps(input.favoriteOps??[],data.words);
 const mastered=validateMasteredOps(input.masteredOps??[],data.words);
 // Check immutable IDs before writing. INSERT OR IGNORE also protects concurrent retries.
 const statements=[];
 for(const e of checked.events){
  if(['reading-review','reading-plan'].includes(e.type)&&!data.articles.some(a=>a.id===e.articleId&&e.context&&a.paragraphs.some(p=>p.includes(e.context))))throw Error('未知阅读文章。');
  if(Date.parse(e.at)>Date.now()+300000)throw Error('作答时间晚于当前时间，请检查设备时钟。');
  const body=JSON.stringify(e);
  const existing=await db().prepare('SELECT body FROM attempts WHERE user_id=? AND event_id=?').bind(user,e.id).first<{body:string}>();
  if(existing&&existing.body!==body)throw Error('同编号作答内容冲突，原记录已保留。');
  statements.push(db().prepare('INSERT OR IGNORE INTO attempts(user_id,event_id,body) VALUES(?,?,?)').bind(user,e.id,body));
 }
 for(const o of ops)statements.push(db().prepare(`INSERT INTO favorites(user_id,word_id,saved,changed_at,operation_id) VALUES(?,?,?,?,?) ON CONFLICT(user_id,word_id) DO UPDATE SET saved=excluded.saved,changed_at=excluded.changed_at,operation_id=excluded.operation_id WHERE excluded.changed_at>favorites.changed_at OR (excluded.changed_at=favorites.changed_at AND excluded.operation_id>favorites.operation_id)`).bind(user,o.wordId,Number(o.saved),o.changedAt,o.operationId));
 for(const o of mastered)statements.push(db().prepare(`INSERT INTO mastery(user_id,word_id,saved,changed_at,operation_id) VALUES(?,?,?,?,?) ON CONFLICT(user_id,word_id) DO UPDATE SET saved=excluded.saved,changed_at=excluded.changed_at,operation_id=excluded.operation_id WHERE excluded.changed_at>mastery.changed_at OR (excluded.changed_at=mastery.changed_at AND excluded.operation_id>mastery.operation_id)`).bind(user,o.wordId,Number(o.saved),o.changedAt,o.operationId));
 if(statements.length)await db().batch(statements);
 // Read after write, rejecting a concurrent conflicting winner instead of silently acknowledging it.
 for(const e of checked.events){const row=await db().prepare('SELECT body FROM attempts WHERE user_id=? AND event_id=?').bind(user,e.id).first<{body:string}>();if(row?.body!==JSON.stringify(e))throw Error('同编号作答内容冲突，原记录已保留。');}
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
 let eventCursor=0,events:any[]=[];for(;;){const page=await list(user,eventCursor,false,500);events.push(...page.events);eventCursor=page.cursor;if(!page.hasMore)break;}
 return {events:reviewEvents(data.reviewEvents||[],events),preferences:await reviewPreferences(user)};
}
export async function sharedReviewQueue(user:string,cursor=0){
 const {events,preferences}=await reviewState(user),assigned=readingAssignments(events);
 const plan=dailyReviewPlan(data.cards,{words:data.words,events,...preferences});
 const rows=plan.items.map(r=>({wordId:r.card.wordId,senseId:senseKey(r.card),meaning:r.card.answer,due:r.due,baseDue:r.baseDue||r.due,advanced:!!r.advanced,loadAdjusted:!!r.loadAdjusted,interval:r.interval,successes:r.successes,reason:r.reason,assignedArticle:assigned.get(senseKey(r.card))?.articleId||null}));
 return {scheduleVersion:7,...preferences,items:rows.slice(cursor,cursor+200),cursor:Math.min(cursor+200,rows.length),hasMore:cursor+200<rows.length,total:rows.length,dailyLimit:plan.limit,adaptive:plan.adaptive,cleanup:plan.cleanup,completedToday:plan.completedCount,waitingCount:plan.overflow.length,rule:'仅2026-11-05这批原有存货临时按简单词优先，真实处理一次即退出临时优先；以后到期和后加入词恢复原顺序；阅读与选择题共用最多100个不同义项，已完成占额度、不从候补自动补位；阅读只从items选，其余选择题。waitingCount为排队项，今天不用做。防积压：待处理池超过200/500项时成功词间隔放宽1.5/2倍，最多60天；困难词不延后。少于50项时提前未来3天内成功词，提前成功不升级。随心练先未完成队列，再自选排队到期项。生成或安排不算完成。'};
}
export async function saveReadingReviews(user:string,events:any[]){
 if(!Array.isArray(events)||!events.length||events.some(e=>e.type!=='reading-review'))throw Error('仅接受实际完成阅读的逐义项证据。');
 return save(user,{events});
}
export async function saveReadingPlans(user:string,events:any[]){
 if(!Array.isArray(events)||!events.length||events.some(e=>e.type!=='reading-plan'))throw Error('仅接受阅读分配，不是学习成绩。');
 const current=await reviewState(user),known=new Set(current.events.map(e=>e.id));
 const active=new Set(dailyReviewPlan(data.cards,{words:data.words,events:current.events,...current.preferences}).items.map(r=>senseKey(r.card)));
 if(events.some(e=>e.action==='assign'&&dayKey(new Date(e.at))===dayKey()&&!known.has(e.id)&&!active.has(e.senseId)))throw Error('请从今日100个以内的队列选阅读目标；其他义项仍在排队。');
 return save(user,{events});
}
