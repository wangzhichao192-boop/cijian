import { env } from 'cloudflare:workers';
import data from '../public/data.json';
import history from '../public/card-history.json';
import { validateBackup,validateFavoriteOps,validateMasteredOps } from '../public/core.js';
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
 return {version:1,taskType:'contextual-meaning-choice',events:page.map(r=>JSON.parse(r.body)),favoriteOps:favorites.results.map(r=>({wordId:r.word_id,saved:!!r.saved,changedAt:r.changed_at,operationId:r.operation_id})),...await reviewPreferences(user),cursor:page.at(-1)?.seq??cursor,hasMore:rows.results.length>limit};
}
export async function save(user:string,input:any){
 if(!input||!Array.isArray(input.events)||input.events.length>250)throw Error('一次最多同步250条作答。');
 const checked=validateBackup({version:1,events:input.events,favorites:[]},data.cards,data.words,history);
 const ops=validateFavoriteOps(input.favoriteOps??[],data.words);
 const mastered=validateMasteredOps(input.masteredOps??[],data.words);
 // Check immutable IDs before writing. INSERT OR IGNORE also protects concurrent retries.
 const statements=[];
 for(const e of checked.events){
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
