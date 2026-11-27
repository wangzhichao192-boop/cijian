"""Index real source locations, preserving material vs. learning evidence."""
import json,re,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from study_paths import resolve_study_root
root=Path(__file__).resolve().parents[1]; workspace=resolve_study_root(root)
path=root/'public/data.json';data=json.loads(path.read_text());record=(workspace/'学习记录.md').read_text()
def norm(s):return s.casefold().replace('’',"'")
def clean(s):return re.sub(r'\[([^\]]+)\]\([^)]*\)',r'\1',s).replace('**','').strip()
article_event={'r01':'S001','r02':'R002','r03':'W001','r04':'R004','r05':'R005','r06':'R006'}
sections={e['id']:(re.search(r'^## '+e['id']+r'\b.*?(?=^## |\Z)',record,re.M|re.S) or [''])[0] for e in data['learningEvents']}
# Keep explicit paragraph references from vocabulary/event tables authoritative.
positions={}; mentions={}
for eid,section in sections.items():
 for line in section.splitlines():
  if not line.startswith('|'):continue
  cells=[clean(x) for x in line.split('|')[1:-1]]
  if not cells:continue
  ids=re.findall(r'\bV\d{4}\b',cells[0])
  for wid in ids:
   ps=[int(x)-1 for x in re.findall(r'\bP(\d+)',line)]
   positions.setdefault((eid,wid),set()).update(ps)
   detail=' · '.join(cells[1:3])
   if detail:mentions.setdefault((eid,wid),[]).append(detail)
terms={}
for w in data['words']:
 term=norm(re.sub(r"^(?:un |une |le |la |les |l['’])",'',w['word']).strip())
 if re.fullmatch(r"[a-zà-ÿœ' -]+",term):terms.setdefault(term,[]).append(w['id'])
for w in data['words']:
 encounters=[]
 for a in data['articles']:
  eid=article_event.get(a['id']); explicit=positions.get((eid,w['id']))
  if explicit is not None:
   indexes=sorted(explicit)
  else:
   term=norm(re.sub(r"^(?:un |une |le |la |les |l['’])",'',w['word']).strip())
   # Ambiguous homographs need explicit evidence; do not map arbitrary conjugations.
   if terms.get(term)!=[w['id']]:continue
   pattern=re.compile(r"(?<![a-zà-ÿœ])"+re.escape(term)+r"(?![a-zà-ÿœ])")
   indexes=[i for i,p in enumerate(a['paragraphs']) if pattern.search(norm(p))]
  for i in indexes:
   if i<len(a['paragraphs']):encounters.append({'articleId':a['id'],'paragraph':i,'eventId':eid,'recordLinked':explicit is not None})
 w['encounters']=encounters
 w['eventMentions']=[{'eventId':e['id'],'notes':list(dict.fromkeys(mentions.get((e['id'],w['id']),[])))[:3]} for e in data['learningEvents'] if not e['pending'] and w['id'] in e['wordIds'] and e['id']!='H001']
path.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')))
print('Source locations:',sum(len(w['encounters']) for w in data['words']))
