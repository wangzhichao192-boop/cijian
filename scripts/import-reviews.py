"""Import actual Site quiz evidence; idempotent by immutable attempt ID.
Run with an export or get_pending_reviews payload. After successful local writes,
acknowledge these event IDs through the Site tool, rebuild data and publish.
No free-recall, reading-completion or ordinary review counters are inferred.
"""
import argparse, json, re, os, unicodedata
from pathlib import Path
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

def iso(value):
    d=datetime.fromisoformat(value.replace('Z','+00:00'))
    if d.tzinfo is None: raise ValueError('作答时间缺少时区')
    return d

def glossary_key(lemma):
    return 'gloss:'+unicodedata.normalize('NFC',lemma).lower().replace('’',"'").strip() if isinstance(lemma,str) and lemma.strip() and len(lemma)<=160 else None

def clean(s): return str(s).replace('|','／').replace('\n',' ').replace('<','＜').replace('>','＞')
def replace_block(text,start,end,body):
    block=start+'\n'+body.strip()+'\n'+end
    if start in text:
        a=text.index(start); b=text.index(end,a)+len(end)
        return text[:a]+block+text[b:]
    return text.rstrip()+'\n\n'+block+'\n'
def write_atomic(path,text):
    temp=path.with_name(path.name+'.pending');temp.write_text(text);os.replace(temp,path)

ACTION_TYPES = ('review-snooze', 'review-boost', 'review-keep-final')
ACTION_LABELS = {'review-snooze': '暂放延后', 'review-boost': '超熟跳一档', 'review-keep-final': '末轮再留一轮'}

def refresh_summary(workspace,vocabulary,events):
    """Derived local display only: never invent events, scores or mastery."""
    pref=workspace/'网站/网站复习偏好.json'
    preferences=json.loads(pref.read_text()) if pref.exists() else {}
    ops={o['wordId']:o for o in preferences.get('masteredOps',[])}
    blocks=re.split(r'(?=^### .+ · V\d+)',vocabulary,flags=re.M)
    for i,block in enumerate(blocks):
        match=re.match(r'### .+ · (V\d+)',block)
        if not match:continue
        wid=match[1]; actual=sorted([e for e in events if e['wordId']==wid and e.get('type') not in ('reading-plan',*ACTION_TYPES)],key=lambda e:(e['at'],e['id']))
        lines=[]
        if actual:
            e=actual[-1];when=iso(e['at']).astimezone(ZoneInfo('Asia/Shanghai')).strftime('%Y-%m-%d %H:%M:%S')
            kind=e.get('type','contextual-meaning-choice')
            if kind=='study-enrollment':label='本人加入学习'
            elif kind=='self-reported-forgot':label='本人报告没记住（不计题目作答）'
            elif kind=='reading-review':label='阅读理解：'+{'understood':'好（按约定）','forgot':'没记住','assisted':'需要帮助'}[e['outcome']]
            else:label=('词义选择' if kind=='word-meaning-choice' else '例句选择')+'；'+('查词后，' if e.get('lookupUsed') else '')+('识别正确' if e['correct'] else '需巩固')
            lines.append('- 最近网站记录：'+when+'；'+label+'。')
            quizzes=[e for e in actual if e.get('type') not in ('reading-review','self-reported-forgot','study-enrollment',*ACTION_TYPES)]
            if quizzes:lines.append('- 网站复习：'+str(len(quizzes))+'次真实作答；'+str(sum(e['correct'] for e in quizzes))+'次识别正确。属于选择题识别，不计自由回忆／主动使用；与下方历史阅读统计分列。')
        if preferences:
            op=ops.get(wid)
            lines.append('- 已学会：'+('是（本人标记；停止主动安排）' if op and op['saved'] else '未标记（仍可安排复习）')+'。'+('标记更新 '+iso(op['changedAt']).astimezone(ZoneInfo('Asia/Shanghai')).strftime('%Y-%m-%d %H:%M:%S')+'。' if op else '')+'这是安排偏好，不是测试成绩。')
        if not lines:continue
        start='<!-- cijian-current:start -->';end='<!-- cijian-current:end -->'
        if start in block:
            a=block.index(start);b=block.index(end,a)+len(end);block=block[:a]+block[b:]
        heading,rest=block.split('\n',1)
        block=heading+'\n\n'+start+'\n'+'\n'.join(lines)+'\n'+end+'\n'+rest.lstrip('\n')
        # Qualify the old counter without rewriting any recorded value/date.
        block=re.sub(r'^- 复习：', '- 历史阅读／对话复习（不含网站选择题）：',block,flags=re.M)
        blocks[i]=block
    return ''.join(blocks)

def run(workspace,payload,cards):
    vp=workspace/'单词库.md'; lp=workspace/'学习记录.md'; ledger=workspace/'网站/网站作答导入索引.json'
    vocabulary=vp.read_text(); learning=lp.read_text(); ids=set(re.findall(r'^### .+ · (V\d+)',vocabulary,re.M))
    study_path=workspace/'网站/french-revision/public/study-data.json'
    supplemental=json.loads(study_path.read_text()) if study_path.exists() else {}
    ids.update(w['id'] for w in supplemental.get('words',[]))
    cards=[*cards,*supplemental.get('history',[])]
    old=json.loads(ledger.read_text()) if ledger.exists() else {'version':1,'events':[]}
    known={e['id']:e for e in old['events']}; definitions={(c['id'],c.get('revision',1)):c for c in cards}
    incoming=payload.get('events');assert payload.get('version')==1 and isinstance(incoming,list),'无效的词间数据'
    refpath=workspace/'网站/french-revision/scripts/book-reference-source.json'
    refs={e['id']:e for e in json.loads(refpath.read_text())} if refpath.exists() else {}
    promoted=set()
    for raw in incoming:
        wid=raw.get('wordId')
        if wid in refs and wid not in ids and raw.get('type') not in ('reading-plan','study-enrollment',*ACTION_TYPES):
            ids.add(wid);promoted.add(wid)
    added=[]
    for raw in incoming:
        for k in ['id','sessionId']:
            if not isinstance(raw.get(k),str) or not re.fullmatch(r'[A-Za-z0-9:._-]{1,120}',raw[k]):raise ValueError('无效记录编号')
        when=iso(raw['at'])
        if when.timestamp()>datetime.now().timestamp()+300:raise ValueError('未来作答时间')
        if raw.get('type') in ['reading-review','reading-plan']:
            if raw.get('wordId') not in ids or any(k in raw for k in ['cardId','choice','correct']):raise ValueError('阅读记录不是选择题')
            if not any(c['wordId']==raw['wordId'] and c.get('senseId',c['id'])==raw.get('senseId') for c in cards):raise ValueError('未知阅读义项')
            if not re.fullmatch(r'(?:r[0-9]{2,4}|b[0-9]{2,4}-c[0-9]{2,4})',raw.get('articleId','')):raise ValueError('未知阅读文章')
            if not isinstance(raw.get('context'),str) or len(raw['context'])>2500 or not isinstance(raw.get('meaning'),str) or len(raw['meaning'])>1000:raise ValueError('无效阅读语境')
            field='outcome' if raw['type']=='reading-review' else 'action'
            if raw.get(field) not in (['understood','forgot','assisted'] if field=='outcome' else ['assign','release']):raise ValueError('无效阅读状态')
            e={k:raw[k] for k in ['id','sessionId','wordId','senseId','articleId','type','context','meaning',field]};e['at']=when.isoformat()
            if 'hold' in raw:
                if raw['hold'] is not True or raw.get('action')!='assign' or not raw['articleId'].startswith('r') or field!='action':raise ValueError('无效待阅读安排')
                e['hold']=True
            if 'readingMode' in raw:
                mode=raw['readingMode']
                if field!='outcome' or mode not in ['general','scheduled'] or (mode=='scheduled' and not raw['articleId'].startswith('r')):raise ValueError('无效阅读范围')
                e['readingMode']=mode

        elif raw.get('type') in ['review-snooze','review-boost','review-keep-final']:
            if raw.get('wordId') not in ids or any(k in raw for k in ['cardId','choice','correct','reviewAhead']):raise ValueError('无效复习操作记录')
            if not any(c['wordId']==raw['wordId'] and c.get('senseId',c['id'])==raw.get('senseId') for c in cards):raise ValueError('未知复习操作义项')
            e={k:raw[k] for k in ['id','sessionId','wordId','senseId','type']}
            e['at']=when.isoformat()
            if raw['type']=='review-snooze':
                days=raw.get('days',7)
                if not isinstance(days,int) or isinstance(days,bool) or days<1 or days>30:raise ValueError('无效暂放天数')
                e['days']=days
        elif raw.get('type')=='study-enrollment':
            lemma=raw.get('lemma')
            key=glossary_key(lemma)
            if not key or not lemma.strip() or len(lemma)>160 or (raw.get('wordId') not in ids|set(refs) and raw.get('wordId')!=key):
                raise ValueError('无效待学词条')
            if any(k in raw for k in ['cardId','choice','correct','senseId','reviewAhead']):
                raise ValueError('加入学习不是作答')
            if not isinstance(raw.get('context'),str) or len(raw['context'])>2500 or not isinstance(raw.get('meaning'),str) or not raw['meaning'].strip() or len(raw['meaning'])>1000:
                raise ValueError('无效待学语境')
            e={k:raw[k] for k in ['id','sessionId','wordId','lemma','type','context','meaning']}
            e['at']=when.isoformat()
        elif raw.get('type')=='self-reported-forgot':
            word_id=raw.get('wordId')
            key=glossary_key(raw.get('lemma'))
            glossary=key is not None and word_id==key
            if (word_id not in ids and not glossary) or any(k in raw for k in ['cardId','choice','correct','reviewAhead']):raise ValueError('无效遗忘自报')
            if not isinstance(raw.get('context'),str) or len(raw['context'])>2500 or not isinstance(raw.get('meaning'),str) or len(raw['meaning'])>1000:raise ValueError('无效自报语境')
            e={k:raw[k] for k in ['id','sessionId','wordId','type','context','meaning']}
            e['at']=when.isoformat()
            if glossary:e['lemma']=raw['lemma']
            if raw.get('senseId') is not None:
                if not any(c['wordId']==raw['wordId'] and c.get('senseId',c['id'])==raw['senseId'] for c in cards):raise ValueError('未知遗忘义项')
                e['senseId']=raw['senseId']
            if 'readingMode' in raw:
                if raw['readingMode']!='general':raise ValueError('无效阅读范围')
                e['readingMode']='general'
        else:
            c=definitions.get((raw.get('cardId'),raw.get('revision',1)))
            if not c or c['wordId'] not in ids or raw.get('wordId')!=c['wordId']:raise ValueError('未知题目／词条，先核对题目历史')
            kind='word-meaning-choice' if c.get('kind')=='word' else 'contextual-meaning-choice'
            if raw.get('type',kind)!=kind:raise ValueError('成绩题型与题目不符')
            if raw.get('choice') not in [c['answer'],*c['distractors'],'__unknown__']:raise ValueError('无效选项')
            if not isinstance(raw.get('correct'),bool) or raw['correct']!=(raw['choice']==c['answer']):raise ValueError('正误不符')
            e={k:raw[k] for k in ['id','sessionId','cardId','wordId','choice','correct']}
            if raw.get('lookupUsed') is not None and not isinstance(raw.get('lookupUsed'),bool):raise ValueError('无效查词标记')
            if raw.get('reviewAhead') is not None:
                if not isinstance(raw.get('reviewAhead'),bool):raise ValueError('无效提前复习标记')
                if raw['reviewAhead']:e['reviewAhead']=True
            if raw.get('senseId') is not None:
                if raw['senseId']!=c.get('senseId',c['id']):raise ValueError('作答义项不符')
                e['senseId']=raw['senseId']
            e.update(lookupUsed=raw.get('lookupUsed',False),at=when.isoformat(),revision=c.get('revision',1),answer=c['answer'],example=c['example'],type=kind)
        if e['id'] in known and known[e['id']]!=e:raise ValueError('同一作答编号的内容冲突')
        if e['id'] not in known:known[e['id']]=e;added.append(e['id'])
    if 'masteredOps' in payload:
        operations=payload['masteredOps']
        if not isinstance(operations,list):raise ValueError('无效已学会快照')
        for op in operations:
            if op.get('wordId') not in ids|set(refs) or not isinstance(op.get('saved'),bool):raise ValueError('无效已学会标记')
            iso(op['changedAt'])
        pref=workspace/'网站/网站复习偏好.json';pref.parent.mkdir(exist_ok=True)
        write_atomic(pref,json.dumps({'readAt':datetime.now(ZoneInfo('Asia/Shanghai')).isoformat(),'masteredOps':operations,'masteredWordIds':[o['wordId'] for o in operations if o['saved']]},ensure_ascii=False,indent=2)+'\n')
    if not added:
        updated=refresh_summary(workspace,vocabulary,list(known.values()))
        if updated!=vocabulary:write_atomic(vp,updated)
        return {'added':0,'eventIds':[e['id'] for e in incoming]}
    for wid in sorted(promoted):
        entry=refs[wid]
        last=max((e for e in known.values() if e['wordId']==wid and e.get('type') not in ('reading-plan','study-enrollment',*ACTION_TYPES)),key=lambda e:e['at'])
        failed=last.get('type')=='self-reported-forgot' or last.get('outcome') in ['forgot','assisted'] or last.get('correct') is False or last.get('lookupUsed')
        due=(iso(last['at']).astimezone(ZoneInfo('Asia/Shanghai'))+timedelta(days=1 if failed else 3)).date().isoformat()
        if last.get('readingMode')=='general':due='待建立基线'
        vocabulary+='\n\n### '+entry['word']+' · '+wid+'\n- 词性：'+entry['pos']+'。含义／用法：'+entry['meaning']+'\n- 例句：'+entry['example']+'\n- 来源：读书预备资料；本次由真实网站反馈转入个人词库，日期以WWEB事件为准。\n- 下次复习：'+due+'\n- 理解：依据本人的实际反馈，详见下方网站事件。\n<!-- cijian-usage:start -->\n- 词语用法：'+entry['usage']['summary']+'\n<!-- cijian-usage:end -->\n'
    events=sorted(known.values(),key=lambda e:(e['at'],e['id']))
    tz=ZoneInfo('Asia/Shanghai')
    quizzes=[e for e in events if e.get('type') not in ('self-reported-forgot','reading-review','reading-plan','study-enrollment',*ACTION_TYPES)]
    readings=[e for e in events if e.get('type')=='reading-review']
    plans=[e for e in events if e.get('type')=='reading-plan']
    reports=[e for e in events if e.get('type')=='self-reported-forgot']
    actions=[e for e in events if e.get('type') in ACTION_TYPES]
    rows=['## 网站词义识别 · WWEB','', '来源：词间网站真实作答；包括词义选择和例句选择，均提供选项。按作答编号去重，按北京时间保留日期。只记录所考义项的识别，不据此确认阅读完成、主动使用、发音或拼写。','', '| 日期时间 | 会话 | 词条／题目 | 所考词义 | 本人选择 | 结果 | 作答编号 | 题型 |','|---|---|---|---|---|---|---|---|']
    for e in quizzes:
        rows.append('| '+' | '.join(map(clean,[iso(e['at']).astimezone(tz).strftime('%Y-%m-%d %H:%M:%S'),e['sessionId'],e['wordId']+' / '+e['cardId'],e['answer'],'想不起来' if e['choice']=='__unknown__' else e['choice'],('查词后：' if e.get('lookupUsed') else '')+('识别正确' if e['correct'] else '识别需巩固'),e['id'],'词义选择' if e.get('type')=='word-meaning-choice' else '例句选择']))+' |')
    if reports:
        rows+=['','### 本人报告没记住（不计选择题作答）','','| 日期时间 | 词条 | 所见含义／语境 | 事件编号 |','|---|---|---|---|']
        for e in reports:rows.append('| '+' | '.join(map(clean,[iso(e['at']).astimezone(tz).strftime('%Y-%m-%d %H:%M:%S'),e.get('lemma',e['wordId']),e['meaning']+'；'+e['context'],e['id']]))+' |')
    if readings:
        rows+=['','### 网站确认的阅读理解（不计选择题或自由回忆）','','| 日期时间 | 文章／会话 | 词条／义项 | 本次表现 | 事件编号 |','|---|---|---|---|---|']
        for e in readings:rows.append('| '+' | '.join(map(clean,[iso(e['at']).astimezone(tz).strftime('%Y-%m-%d %H:%M:%S'),e['articleId']+' / '+e['sessionId'],e['wordId']+' / '+e['senseId']+'：'+e['meaning'],{'understood':'阅读理解好（按用户约定）','forgot':'本次没记住','assisted':'需要帮助'}[e['outcome']],e['id']]))+' |')
    enrollments=[e for e in events if e.get('type')=='study-enrollment']
    if enrollments:
        rows+=['','### 本人加入学习','','| 日期时间 | 词语 | 词义／语境 | 事件编号 |','|---|---|---|---|']
        for e in enrollments:
            rows.append('| '+' | '.join(map(clean,[iso(e['at']).astimezone(tz).strftime('%Y-%m-%d %H:%M:%S'),e['lemma'],e['meaning']+'；'+e['context'],e['id']]))+' |')
    if plans:
        rows+=['','### 阅读分配记录（只计安排，不计学习）','']
        for e in plans:rows.append('- '+clean(e['id'])+'：'+clean(e['articleId'])+' / '+clean(e['senseId'])+' '+('安排阅读' if e['action']=='assign' else '转回选择题')+'；'+iso(e['at']).astimezone(tz).strftime('%Y-%m-%d %H:%M'))
    if actions:
        rows+=['','### 复习节奏调节记录（只调排期，不计作答）','']
        for e in actions:
            detail=ACTION_LABELS.get(e['type'],e['type'])+(f" {e.get('days',7)} 天" if e['type']=='review-snooze' else '')
            rows.append('- '+clean(e['id'])+'：'+clean(e['wordId'])+' / '+clean(e['senseId'])+' '+detail+'；'+iso(e['at']).astimezone(tz).strftime('%Y-%m-%d %H:%M'))
    learning=replace_block(learning,'<!-- cijian-reviews:start -->','<!-- cijian-reviews:end -->','\n'.join(rows))
    overview='| WWEB | '+iso(events[0]['at']).astimezone(tz).strftime('%Y-%m-%d')+' 起 | 网站词义／例句选择；详见文内 WWEB | 已导入 '+str(len(quizzes))+' 次真实作答；'+str(len(reports))+' 次本人报告没记住；'+str(len(readings))+' 条阅读义项反馈；'+str(len(plans))+' 条安排 | 单独统计词义识别；不冒充主动回忆 |'
    if re.search(r'^\| WWEB \|',learning,re.M):learning=re.sub(r'^\| WWEB \|.*$',lambda _:overview,learning,flags=re.M)
    else:
        pos=learning.index('\n\n',learning.index('| 编号 |'))
        learning=learning[:pos]+'\n'+overview+learning[pos:]
    blocks=re.split(r'(?=^### .+ · V\d+)',vocabulary,flags=re.M)
    for i,block in enumerate(blocks):
        m=re.match(r'### .+ · (V\d+)',block)
        if not m:continue
        ev=[e for e in quizzes if e['wordId']==m[1]]
        reading=[e for e in readings if e['wordId']==m[1]]
        if reading:
            last=reading[-1]
            block=replace_block(block,'<!-- cijian-reading:start -->','<!-- cijian-reading:end -->','- 网站阅读反馈：'+str(len({e['sessionId'] for e in reading}))+'次确认读完；最近 '+iso(last['at']).astimezone(tz).strftime('%Y-%m-%d %H:%M')+'；'+clean(last['meaning'])+'：'+{'understood':'阅读理解好（按用户约定）','forgot':'没记住，需巩固','assisted':'需要帮助，需巩固'}[last['outcome']]+'。按原会话核对全文后维护阅读／复习统计，不另加一轮；不计选择题或主动回忆。依据WWEB。')
            blocks[i]=block
        feedback=[e for e in reports if e['wordId']==m[1]]
        if feedback:
            latest=feedback[-1]
            block=replace_block(block,'<!-- cijian-feedback:start -->','<!-- cijian-feedback:end -->','- 网站本人报告没记住：'+str(len(feedback))+'次；最近 '+iso(latest['at']).astimezone(tz).strftime('%Y-%m-%d %H:%M')+'；所见含义：'+clean(latest['meaning'])+'；语境：'+clean(latest['context'])+'；不计题目作答、阅读或自由回忆。依据：学习记录WWEB。')
            blocks[i]=block
        if not ev:continue
        by_sense={}
        for e in ev:by_sense.setdefault((e['cardId'],e['revision']),[]).append(e)
        lines=['- 网站词义识别：'+str(len(ev))+'次作答，'+str(len({e['sessionId'] for e in ev}))+'个练习会话；与阅读／主动回忆统计分开，不相加为总次数。']
        for (cid,revision),part in by_sense.items():
            latest=part[-1]
            lines.append('- 网站用法 '+cid+'（题目版本'+str(revision)+'）：'+clean(latest['answer'])+'；'+('词义选择' if latest.get('type')=='word-meaning-choice' else '例句选择')+'；最近 '+iso(latest['at']).astimezone(tz).strftime('%Y-%m-%d %H:%M')+' '+('查词后：' if latest.get('lookupUsed') else '')+('词义识别正确' if latest['correct'] else '词义识别需巩固')+'；'+str(sum(e['correct'] for e in part))+'/'+str(len(part))+'次识别正确。依据：学习记录 WWEB。')
        blocks[i]=replace_block(block,'<!-- cijian-evidence:start -->','<!-- cijian-evidence:end -->','\n'.join(lines))
    vocabulary=''.join(blocks)
    # Keep browser-confirmed reading IDs in the shared scheduling source. GPT
    # still audits all body units in the original session before updating counters.
    source_path=workspace/'网站/french-revision/scripts/review-source.json'
    if readings:
        source_path.parent.mkdir(parents=True,exist_ok=True)
        source=json.loads(source_path.read_text()) if source_path.exists() else {'version':1,'senseAliases':{},'events':[]}
        mapped={e['id']:e for e in source['events']}
        for e in readings:
            if e['id'] in mapped and {**mapped[e['id']],'at':iso(mapped[e['id']]['at']).isoformat()}!=e:raise ValueError('统一阅读事件编号冲突')
            mapped[e['id']]=e
        source['events']=list(mapped.values())
    # Event first, vocabulary second; source and ledger last. Retrying is idempotent.
    write_atomic(lp,learning);write_atomic(vp,refresh_summary(workspace,vocabulary,events))
    if readings:write_atomic(source_path,json.dumps(source,ensure_ascii=False,indent=2)+'\n')
    ledger.parent.mkdir(exist_ok=True);write_atomic(ledger,json.dumps({'version':1,'events':events},ensure_ascii=False,indent=2)+'\n')
    return {'added':len(added),'eventIds':[e['id'] for e in incoming],'next':'acknowledge_reviews，然后重新生成网站词库、检查并发布；发布失败登记待同步'}

if __name__=='__main__':
    import sys
    sys.path.insert(0,str(Path(__file__).resolve().parent))
    from study_paths import resolve_study_root
    parser=argparse.ArgumentParser();parser.add_argument('input',type=Path);parser.add_argument('--workspace',type=Path,default=None);args=parser.parse_args()
    ws=args.workspace if args.workspace is not None else resolve_study_root()
    cards=json.loads((Path(__file__).resolve().parents[1]/'public/card-history.json').read_text())
    print(json.dumps(run(ws,json.loads(args.input.read_text()),cards),ensure_ascii=False))
