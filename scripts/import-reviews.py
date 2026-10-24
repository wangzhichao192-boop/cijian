"""Import actual Site quiz evidence; idempotent by immutable attempt ID.
Run with an export or get_pending_reviews payload. After successful local writes,
acknowledge these event IDs through the Site tool, rebuild data and publish.
No free-recall, reading-completion or ordinary review counters are inferred.
"""
import argparse, json, re, os
from pathlib import Path
from datetime import datetime
from zoneinfo import ZoneInfo

def iso(value):
    d=datetime.fromisoformat(value.replace('Z','+00:00'))
    if d.tzinfo is None: raise ValueError('作答时间缺少时区')
    return d

def clean(s): return str(s).replace('|','／').replace('\n',' ').replace('<','＜').replace('>','＞')
def replace_block(text,start,end,body):
    block=start+'\n'+body.strip()+'\n'+end
    if start in text:
        a=text.index(start); b=text.index(end,a)+len(end)
        return text[:a]+block+text[b:]
    return text.rstrip()+'\n\n'+block+'\n'
def write_atomic(path,text):
    temp=path.with_name(path.name+'.pending');temp.write_text(text);os.replace(temp,path)

def run(workspace,payload,cards):
    vp=workspace/'单词库.md'; lp=workspace/'学习记录.md'; ledger=workspace/'网站/网站作答导入索引.json'
    vocabulary=vp.read_text(); learning=lp.read_text(); ids=set(re.findall(r'^### .+ · (V\d+)',vocabulary,re.M))
    old=json.loads(ledger.read_text()) if ledger.exists() else {'version':1,'events':[]}
    known={e['id']:e for e in old['events']}; definitions={(c['id'],c.get('revision',1)):c for c in cards}
    incoming=payload.get('events');assert payload.get('version')==1 and isinstance(incoming,list),'无效的词间数据'
    added=[]
    for raw in incoming:
        for k in ['id','sessionId']:
            if not isinstance(raw.get(k),str) or not re.fullmatch(r'[A-Za-z0-9:._-]{1,120}',raw[k]):raise ValueError('无效记录编号')
        when=iso(raw['at'])
        if when.timestamp()>datetime.now().timestamp()+300:raise ValueError('未来作答时间')
        if raw.get('type')=='self-reported-forgot':
            if raw.get('wordId') not in ids or any(k in raw for k in ['cardId','choice','correct']):raise ValueError('自报不是题目作答')
            if not isinstance(raw.get('context'),str) or len(raw['context'])>2500 or not isinstance(raw.get('meaning'),str) or len(raw['meaning'])>1000:raise ValueError('无效自报语境')
            e={k:raw[k] for k in ['id','sessionId','wordId','type','context','meaning']}
            e['at']=when.isoformat()
        else:
            c=definitions.get((raw.get('cardId'),raw.get('revision',1)))
            if not c or c['wordId'] not in ids or raw.get('wordId')!=c['wordId']:raise ValueError('未知题目／词条，先核对题目历史')
            kind='word-meaning-choice' if c.get('kind')=='word' else 'contextual-meaning-choice'
            if raw.get('type',kind)!=kind:raise ValueError('成绩题型与题目不符')
            if raw.get('choice') not in [c['answer'],*c['distractors'],'__unknown__']:raise ValueError('无效选项')
            if not isinstance(raw.get('correct'),bool) or raw['correct']!=(raw['choice']==c['answer']):raise ValueError('正误不符')
            e={k:raw[k] for k in ['id','sessionId','cardId','wordId','choice','correct']}
            if raw.get('lookupUsed') is not None and not isinstance(raw.get('lookupUsed'),bool):raise ValueError('无效查词标记')
            e.update(lookupUsed=raw.get('lookupUsed',False),at=when.isoformat(),revision=c.get('revision',1),answer=c['answer'],example=c['example'],type=kind)
        if e['id'] in known and known[e['id']]!=e:raise ValueError('同一作答编号的内容冲突')
        if e['id'] not in known:known[e['id']]=e;added.append(e['id'])
    if not added:return {'added':0,'eventIds':[e['id'] for e in incoming]}
    events=sorted(known.values(),key=lambda e:(e['at'],e['id']))
    tz=ZoneInfo('Asia/Shanghai')
    quizzes=[e for e in events if e.get('type')!='self-reported-forgot']
    reports=[e for e in events if e.get('type')=='self-reported-forgot']
    rows=['## 网站词义识别 · WWEB','', '来源：词间网站真实作答；包括词义选择和例句选择，均提供选项。按作答编号去重，按北京时间保留日期。只记录所考义项的识别，不据此确认阅读完成、主动使用、发音或拼写。','', '| 日期时间 | 会话 | 词条／题目 | 所考词义 | 本人选择 | 结果 | 作答编号 | 题型 |','|---|---|---|---|---|---|---|---|']
    for e in quizzes:
        rows.append('| '+' | '.join(map(clean,[iso(e['at']).astimezone(tz).strftime('%Y-%m-%d %H:%M:%S'),e['sessionId'],e['wordId']+' / '+e['cardId'],e['answer'],'想不起来' if e['choice']=='__unknown__' else e['choice'],('查词后：' if e.get('lookupUsed') else '')+('识别正确' if e['correct'] else '识别需巩固'),e['id'],'词义选择' if e.get('type')=='word-meaning-choice' else '例句选择']))+' |')
    if reports:
        rows+=['','### 本人报告没记住（不计选择题作答）','','| 日期时间 | 词条 | 所见含义／语境 | 事件编号 |','|---|---|---|---|']
        for e in reports:rows.append('| '+' | '.join(map(clean,[iso(e['at']).astimezone(tz).strftime('%Y-%m-%d %H:%M:%S'),e['wordId'],e['meaning']+'；'+e['context'],e['id']]))+' |')
    learning=replace_block(learning,'<!-- cijian-reviews:start -->','<!-- cijian-reviews:end -->','\n'.join(rows))
    overview='| WWEB | '+iso(events[0]['at']).astimezone(tz).strftime('%Y-%m-%d')+' 起 | 网站词义／例句选择；详见文内 WWEB | 已导入 '+str(len(quizzes))+' 次真实作答；'+str(len(reports))+' 次本人报告没记住 | 单独统计词义识别；不冒充主动回忆 |'
    if re.search(r'^\| WWEB \|',learning,re.M):learning=re.sub(r'^\| WWEB \|.*$',lambda _:overview,learning,flags=re.M)
    else:
        pos=learning.index('\n\n',learning.index('| 编号 |'))
        learning=learning[:pos]+'\n'+overview+learning[pos:]
    blocks=re.split(r'(?=^### .+ · V\d+)',vocabulary,flags=re.M)
    for i,block in enumerate(blocks):
        m=re.match(r'### .+ · (V\d+)',block)
        if not m:continue
        ev=[e for e in quizzes if e['wordId']==m[1]]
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
    # Event first, vocabulary second; ledger last. Generated blocks make retry safe.
    write_atomic(lp,learning);write_atomic(vp,vocabulary)
    ledger.parent.mkdir(exist_ok=True);write_atomic(ledger,json.dumps({'version':1,'events':events},ensure_ascii=False,indent=2)+'\n')
    return {'added':len(added),'eventIds':[e['id'] for e in incoming],'next':'acknowledge_reviews，然后重新生成网站词库、检查并发布；发布失败登记待同步'}

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('input',type=Path);parser.add_argument('--workspace',type=Path,default=Path(__file__).resolve().parents[3]);args=parser.parse_args()
    cards=json.loads((Path(__file__).resolve().parents[1]/'public/card-history.json').read_text())
    print(json.dumps(run(args.workspace,json.loads(args.input.read_text()),cards),ensure_ascii=False))
