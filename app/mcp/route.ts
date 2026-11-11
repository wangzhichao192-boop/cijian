import {identity,list,receipt,reviewPreferences,sharedReviewQueue,saveReadingReviews,saveReadingPlans} from '../../lib/progress';
const tools=[
 {name:'record_reading_plan',description:'把已核对主题和正文的当天到期义项分给阅读，或取消分配回选择题。只安排，不记学习。events为reading-plan，含id/sessionId/wordId/senseId/articleId/at/context/meaning/action(assign或release)，context必须是正文原句。最多250条，保留同批ID用于幂等同步。',inputSchema:{type:'object',properties:{events:{type:'array',maxItems:250,items:{type:'object',properties:{id:{type:'string'},sessionId:{type:'string'},wordId:{type:'string'},senseId:{type:'string'},articleId:{type:'string'},at:{type:'string'},type:{const:'reading-plan'},context:{type:'string'},meaning:{type:'string'},action:{enum:['assign','release']}},required:['id','sessionId','wordId','senseId','articleId','at','type','context','meaning','action'],additionalProperties:false}}},required:['events'],additionalProperties:false},annotations:{readOnlyHint:false,destructiveHint:false,idempotentHint:true}},
 {name:'get_review_queue',description:'选阅读前读取今日共享队列，阅读与选择题合计最多100个不同义项，已完成占额度、不自动补位。items只含本日未完成范围；waitingCount是排队池，不能越过items指定阅读重点。无日期项是待建基线；不提前凑数；loadAdjusted是积压期间放宽，最长120天；adaptive返回倍率和数量。stage为当前等待阶段，finalRound标最后一轮，成功后本义项结束自动复习。assignedArticle只是安排。按主题选薄弱项约4–8个，其余选择题；随心练先处理队列内未完成项。cursor起始0，有hasMore再继续。',inputSchema:{type:'object',properties:{cursor:{type:'integer',minimum:0}},additionalProperties:false},annotations:{readOnlyHint:true}},
 {name:'record_reading_review',description:'仅在用户明确读完或提交本人作答后保存实际阅读义项证据，不能用于材料生成。优先沿用网站已有reading-review事件ID避免重复；understood是按约定阅读理解，不冒充选择题或自由回忆。逐义项核对正文，错误/忘记/需要帮助分别记forgot/assisted。先保存本地学习事件，再调用；同任务发布学习快照。',inputSchema:{type:'object',properties:{events:{type:'array',maxItems:250,items:{type:'object',properties:{id:{type:'string'},sessionId:{type:'string'},wordId:{type:'string'},senseId:{type:'string'},articleId:{type:'string'},at:{type:'string'},type:{const:'reading-review'},context:{type:'string'},meaning:{type:'string'},outcome:{enum:['understood','forgot','assisted']}},required:['id','sessionId','wordId','senseId','articleId','at','type','context','meaning','outcome'],additionalProperties:false}}},required:['events'],additionalProperties:false},annotations:{readOnlyHint:false,destructiveHint:false,idempotentHint:true}},
 {name:'get_review_preferences',description:'读取当前用户自报的已学会标记及取消记录。安排网站练习、阅读重点复现或其他主动复习时先排除masteredWordIds；允许高频词自然出现。标记不等同逐义项测试成绩，不改写历史学习记录。返回完整当前快照，无需导入回执。',inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:{readOnlyHint:true}},
 {name:'get_pending_reviews',description:'读取当前用户尚未导入电脑学习记录的真实网站作答，按序分页。结果包括词义选择、例句选择及self-reported-forgot本人报告、reading-review阅读理解、reading-plan安排；按type分别导入，安排不计学习。不能记为自由回忆或主动使用。cursor起始为0，hasMore为true时继续。',inputSchema:{type:'object',properties:{cursor:{type:'integer',minimum:0}},additionalProperties:false},annotations:{readOnlyHint:true}},
 {name:'acknowledge_reviews',description:'仅在助手已成功保存学习事件和词库后，标记对应作答已导入。不能提前确认。不会删除作答；网站发布失败须另记待同步。',inputSchema:{type:'object',properties:{eventIds:{type:'array',items:{type:'string'},maxItems:250}},required:['eventIds'],additionalProperties:false},annotations:{readOnlyHint:false,destructiveHint:false,idempotentHint:true}}
];
export async function POST(request:Request){
 let id:any=null;
 try{
  const user=identity(request);const raw=await request.text();if(raw.length>100000)throw Error('请求过大');const msg=JSON.parse(raw);id=msg.id??null;
  const reply=(result:any)=>Response.json({jsonrpc:'2.0',id,result},{headers:{'Cache-Control':'no-store'}});
  if(msg.method==='server/discover')return reply({supportedVersions:['2026-07-28'],capabilities:{tools:{}}});
  if(msg.method==='initialize')return reply({protocolVersion:'2025-03-26',capabilities:{tools:{}},serverInfo:{name:'cijian-learning',version:'3.0.0'}});
  if(msg.method?.startsWith('notifications/'))return new Response(null,{status:202});
  if(msg.method==='tools/list')return reply({tools});
  if(msg.method==='tools/call'){
   try{const args=msg.params.arguments??{};let result;
    if(msg.params.name==='record_reading_plan')result=await saveReadingPlans(user,args.events);
    else if(msg.params.name==='get_review_queue'){const c=args.cursor??0;if(!Number.isSafeInteger(c)||c<0)throw Error('游标无效');result=await sharedReviewQueue(user,c);}
    else if(msg.params.name==='record_reading_review')result=await saveReadingReviews(user,args.events);
    else if(msg.params.name==='get_review_preferences')result=await reviewPreferences(user);
    else if(msg.params.name==='get_pending_reviews'){const c=args.cursor??0;if(!Number.isSafeInteger(c)||c<0)throw Error('游标无效');result=await list(user,c,true,200);}
    else if(msg.params.name==='acknowledge_reviews')result=await receipt(user,args.eventIds);
    else throw Error('未知工具');
    return reply({content:[{type:'text',text:JSON.stringify(result)}]});
   }catch(e){return reply({isError:true,content:[{type:'text',text:e instanceof Error?e.message:'执行失败'}]});}
  }
  return Response.json({jsonrpc:'2.0',id,error:{code:-32601,message:'Method not found'}},{status:200});
 }catch(e){return Response.json({jsonrpc:'2.0',id,error:{code:-32600,message:e instanceof Error&&e.message==='AUTH'?'Authentication required':'Invalid request'}},{status:e instanceof Error&&e.message==='AUTH'?401:400});}
}
