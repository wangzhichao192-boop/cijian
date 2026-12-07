"""Publish curated reading and event summaries; never raw conversations or local links."""
import json,re,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from study_paths import resolve_study_root
root=Path(__file__).resolve().parents[1]; workspace=resolve_study_root(root)
p=root/'public/data.json';data=json.loads(p.read_text());words=data['words']; byid={w['id']:w for w in words}
def clean(s):
 s=re.sub(r'\[([^\]]+)\]\([^)]*\)',r'\1',s)
 return s.replace('**','').replace('`','').strip()
for block in re.split(r'(?=^### .+ · V\d+)',(workspace/'单词库.md').read_text(),flags=re.M)[1:]:
 wid=re.match(r'### .+ · (V\d+)',block)[1];w=byid[wid]
 w['forms']=[clean(m) for m in re.findall(r'^- (?:词形／别名|形式／搭配)：(.+)$',block,re.M)]
 w['sources']=list(dict.fromkeys(re.findall(r'\[([^\]]+)\]\(', '\n'.join(l for l in block.splitlines() if l.startswith('- 来源：')))))
 w['usage']=[clean(m) for m in re.findall(r'^- (?:本次义项|搭配|用法)：(.+)$',block,re.M)]
 state=re.search(r'^- 理解：(.+)$',block,re.M)
 w['needsPractice']=bool(state and re.search('不太好|需巩固|需要巩固',state[1]))
 w['examples']=[{'fr':c['example'],'zh':c['translation']} for c in data['cards'] if c['wordId']==wid and c.get('kind')!='word' and not c.get('quizOnly')]
 if w['example'] and not w['examples']:w['examples']=[{'fr':w['example'],'zh':''}]
record=(workspace/'学习记录.md').read_text()
overview={}
for line in record.split('## 学习事件总览',1)[1].split('<a id=',1)[0].splitlines():
 cells=[x.strip() for x in line.split('|')[1:-1]]
 if len(cells)==5:overview[cells[0]]=cells
article_events={'01':'S001','02':'R002','03':'W001','04':'R004','05':'R005','06':'R006','08':'R008','09':'R009','10':'R010','11':'R012','12':'R013','13':'R014','14':'R015','15':'R016','16':'R017','17':'R018','18':'R019','19':'R020'}
def completed(eid):
 cells=overview.get(eid,[])
 return bool(cells and ('全文已完成' in cells[3] or '已完成阅读' in cells[3]))
answer_source=json.loads((root/'scripts/reading-answers.json').read_text())
CATEGORY_LABELS={'review':'纯复习','standard':'正常阅读','study':'学习文章','casual':'轻松阅读'}
def parse_article_meta(raw,num):
 cat_m=re.search(r'<!--\s*category:\s*(review|standard|study|casual)\s*-->',raw)
 fmt_m=re.search(r'<!--\s*format:\s*(micro-scenes|standard)\s*-->',raw)
 category=cat_m[1] if cat_m else ('casual' if num in ('06','07') else 'standard')
 fmt=fmt_m[1] if fmt_m else 'standard'
 return category, CATEGORY_LABELS[category], fmt

def parse_scenes(body_raw):
 """Parse optional ### scene headings inside ## Texte for micro-scenes articles."""
 if not re.search(r'^###\s+',body_raw,re.M):
  return None,[clean(x) for x in body_raw.strip().split('\n\n') if x.strip()]
 scenes=[]; paragraphs=[]
 chunks=re.split(r'(?=^###\s+)',body_raw.strip(),flags=re.M)
 for chunk in chunks:
  chunk=chunk.strip()
  if not chunk:continue
  m=re.match(r'^###\s+([^\n]+)\n+(.*)$',chunk,re.S)
  if m:
   title=clean(m[1]); rest=m[2].strip()
   parts=[clean(x) for x in rest.split('\n\n') if x.strip()]
   start=len(paragraphs)
   paragraphs.extend(parts)
   scenes.append({'title':title,'paragraphs':list(range(start,len(paragraphs)))})
  else:
   parts=[clean(x) for x in chunk.split('\n\n') if x.strip()]
   paragraphs.extend(parts)
 return (scenes or None), paragraphs

articles=[]
for file in sorted((workspace/'阅读文本').glob('*.md')):
 raw=file.read_text(); num=file.name[:2]; title=raw.splitlines()[0].lstrip('# ')
 sections=re.split(r'^## (.+)\n',raw,flags=re.M); sections=dict(zip(sections[1::2],sections[2::2]))
 body=next((v for k,v in sections.items() if k.startswith('Texte')),'')
 if num=='03':
  body='Salut ! Tu n’es pas venu au travail ce matin. Comment vas-tu ? Tu es malade ? Je suis inquiet. Je ne t’ai pas appelé pour ne pas te déranger. Est-ce que je peux te parler maintenant ?'
  title='Un message à un ami'
 if not body.strip():continue
 category,category_label,fmt=parse_article_meta(raw,num)
 scenes,paragraphs=parse_scenes(body)
 if scenes and fmt=='standard':fmt='micro-scenes'
 questions='\n'.join(v for k,v in sections.items() if k.startswith('Questions'))
 translation=next((v for k,v in sections.items() if '译文' in k),'')
 notes=[clean(l[2:]) for k,v in sections.items() if any(x in k for x in (['词汇','表达','新词','复现'] if int(num)>=8 else ['词汇','表达','新词'])) for l in v.splitlines() if l.startswith('- ')]
 article={'id':'r'+num,'number':num,'title':title,'level':'A2','kind':'趣味拓展' if num in ('06','07') else '我的阅读','category':category,'categoryLabel':category_label,'format':fmt,'status':'已完成阅读' if completed(article_events.get(num)) else '已提交写作' if num=='03' else '待学习','paragraphs':paragraphs,'questions':[clean(x) for x in re.findall(r'^\d\. (.+)$',questions,re.M)],'translation':[clean(x) for x in translation.strip().split('\n\n') if x.strip()], 'notes':notes}
 if scenes:article['scenes']=scenes
 if article['questions']:
  reference=answer_source[article['id']]
  if num in ('13','14'):
   order='Remettez ces événements dans l’ordre.'
   order_block=questions.split(order,1)[1].split('<details>',1)[0]
   steps=re.findall(r'^   ([A-D]\. .+?)\.[ \t]*$',order_block,re.M)
   article['questions']=[order[:-1]+' : '+' ; '.join(steps)+'.' if q==order else q for q in article['questions']]
  assert reference['paragraphs']==article['paragraphs'] and reference['questions']==article['questions'], 'Recheck answers after article edits: '+article['id']
  assert len(reference['answers'])==len(article['questions']) and all(x['fr'] and x['zh'] for x in reference['answers'])
  article['answers']=reference['answers']
 if num in ('11','12','13','14','15','16','17','18','19'):
  article['titleZh']={'11':'大厅里的一局牌','12':'维克多的平面图','13':'正式照','14':'隔着两层楼煮汤','15':'车铃说谢谢','16':'在博物馆吃下午点心','17':'这里能钓鱼吗？','18':'咖啡馆里的面试','19':'六个朋友，一份菜单'}[num]
  audio_index=json.loads((root/'public/audio-index.json').read_text())['recordings']
  article['audioStatus']='ready' if '\n\n'.join(article['paragraphs']) in audio_index else 'pending'
 article['eventId']=article_events.get(num)
 dates=re.findall(r'\d{4}-\d{2}-\d{2}',overview.get(article_events.get(num),['',''])[1])
 article['completedDate']=dates[0] if completed(article_events.get(num)) and dates else None
 article['wordCount']=len(re.findall(r"[A-Za-zÀ-ÿŒœ]+",body))
 articles.append(article)
# Books share the existing reader and completion flow, with their own hierarchy.
books=json.loads((root/'scripts/books-source.json').read_text()) if (root/'scripts/books-source.json').exists() else []
data['books']=[]
for book in books:
    chapter_ids=[]
    for c in book['chapters']:
        paragraphs=[' '.join(s['fr'] for s in p) for p in c['paragraphs']]
        reference=answer_source[c['id']]
        assert reference['paragraphs']==paragraphs and reference['questions']==c['questions']
        count=len(re.findall(r"[A-Za-zÀ-ÿŒœ]+",' '.join(paragraphs)))
        assert 0<count<=400
        articles.append({'id':c['id'],'number':str(c['number']).zfill(2),'title':c['title'],'titleZh':c['titleZh'],'level':book['level'],'kind':'读书','category':'casual','categoryLabel':'轻松阅读','format':'standard','status':'待阅读','bookId':book['id'],'chapter':c['number'],'audioStatus':'ready' if c['id'] in book.get('audioReadyChapterIds',[]) else 'pending','paragraphs':paragraphs,'translation':[' '.join(s['zh'] for s in p) for p in c['paragraphs']],'questions':c['questions'],'questionsZh':c['questionsZh'],'answers':c['answers'],'notes':c['notes'],'eventId':None,'completedDate':None,'wordCount':count})
        chapter_ids.append(c['id'])
    data['books'].append({k:v for k,v in book.items() if k!='chapters'}|{'chapterIds':chapter_ids})

# Exercise source is pinned to the unchanged body; mixed comprehension and recall stay separate.
exercise_source=json.loads((root/'scripts/reading-exercises.json').read_text())
for article in articles:
    exercises=exercise_source[article['id']]
    assert exercises['paragraphs']==article['paragraphs'], 'Recheck exercises after body edits: '+article['id']
    items=exercises['items']
    assert 3<=sum(q['group']=='mixed' for q in items)<=5
    assert sum(q['group']=='expression' for q in items)==3
    assert [q['fr'] for q in items]==article['questions']
    assert all(q['answer']['evidence'] in '\n\n'.join(article['paragraphs']) for q in items)
    article['exerciseItems']=items
    article['exerciseRevision']=exercises['revision']
    article['questionsZh']=[q['zh'] for q in items]

# Keep earlier example selections stable; use verified sentence boundaries and translations for new readings.
reading_help=json.loads((root/'scripts/reading-help.json').read_text())
# Attach real reading sentences as contextual examples, without fabricating learning.
for w in words:
 if len(w['examples'])>=3:continue
 term=re.sub(r"^(?:un |une |le |la |les |l['’])",'',w['word']).strip()
 if len(term)<3:continue
 pattern=re.compile(r'(?<![A-Za-zÀ-ÿ])'+re.escape(term)+r'(?![A-Za-zÀ-ÿ])',re.I)
 for a in (x for x in articles if not x.get('bookId')):
  for paragraph in a['paragraphs']:
   curated=next((p for p in reading_help.get(a['id'],[]) if p['text']==paragraph),None) if int(a['number'])>=8 else None
   sentence_rows=curated['sentences'] if curated else [{'fr':sentence,'zh':'阅读语境 · '+a['title']} for sentence in re.split(r'(?<=[.!?])\s+',paragraph)]
   for row in sentence_rows:
    sentence=row['fr']
    if pattern.search(sentence) and len(w['examples'])<3 and not any(x['fr']==sentence for x in w['examples']):
     w['examples'].append({'fr':sentence,'zh':row['zh']})
data['articles']=articles
record=(workspace/'学习记录.md').read_text(); events=[]
for line in record.split('## 学习事件总览',1)[1].split('<a id=',1)[0].splitlines():
 cells=[x.strip() for x in line.split('|')[1:-1]]
 if len(cells)!=5 or not re.fullmatch(r'(?:[HSMRDWL]\d{3}|WWEB)',cells[0]) or cells[0].startswith('M'):continue
 eid,date,title,status,_=cells
 section=re.search(r'^## '+eid+r'\b.*?(?=^## |\Z)',record,re.M|re.S)
 if eid=='WWEB':section=re.search(r'<!-- cijian-reviews:start -->.*?<!-- cijian-reviews:end -->',record,re.S)
 ids=list(dict.fromkeys(re.findall(r'\b(V\d{4})\b',section[0] if section else '')))
 if section and re.search(r'^- 同一会话归并：',section[0],re.M):continue
 if eid=='H001': ids=[w['id'] for w in words if any('Leçon' in s for s in w['sources'])]
 pending=eid.startswith('R') and not completed(eid)
 if eid.startswith('R'):state='待学习 · 材料准备' if pending else status
 elif eid.startswith('D'):state='对话学习 · 含辨义、形式与拓展'
 elif eid=='W001':state='已提交独立写作 · 按用户约定完成相关阅读'
 elif eid=='S001':state='已完成阅读 · 回忆题未提交'
 elif eid.startswith('L'):state=status
 elif eid=='WWEB':state='网站词义识别 · 按实际作答日期记录'
 else:state='已报告学过 · 历史日期未记录'
 events.append({'id':eid,'date':date,'title':title,'status':state,'wordIds':[i for i in ids if i in byid],'pending':pending})
data['learningEvents']=events
p.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')))
print(f'{len(articles)} readings; {len(events)} curated learning summaries')
