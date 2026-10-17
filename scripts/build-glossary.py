import json,re,unicodedata
from pathlib import Path
root=Path(__file__).resolve().parents[1];d=json.loads((root/'public/data.json').read_text())
def norm(s):return unicodedata.normalize('NFC',s.lower().replace('’',"'"))
g={}
for w in d['words']:
 key=re.sub(r"^(?:un |une |le |la |les |l['’])",'',w['word']).strip()
 if re.fullmatch(r'[A-Za-zÀ-ÿŒœ-]+',key):g.setdefault(norm(key),{'meaning':w['meaning'],'wordId':w['id']})
for c in d['cards']:
 if re.fullmatch(r'[A-Za-zÀ-ÿŒœ-]+',c['target']):g.setdefault(norm(c['target']),{'meaning':c['answer'],'wordId':c['wordId']})
manual=root/'scripts/glossary-extra.json'
if manual.exists():
 for k,v in json.loads(manual.read_text()).items():
  original=g.get(k,{})
  base=v['meaning'].split('｜')[0]
  match=next((w for w in d['words'] if w['word']==base or w['word']=='se '+base),None)
  g[k]={**original,**v}
  if match:g[k]['wordId']=match['id']
tokens=set()
for text in [p for a in d['articles'] for p in a['paragraphs']]+[c['example'] for c in d['cards']]:tokens.update(norm(x) for x in re.findall(r'[A-Za-zÀ-ÿŒœ]+(?:-[A-Za-zÀ-ÿŒœ]+)*',text))
missing=sorted(tokens-set(g))
(root/'public/glossary.json').write_text(json.dumps(g,ensure_ascii=False,separators=(',',':')))
(root/'scripts/glossary-missing.txt').write_text('\n'.join(missing))
print('Missing',len(missing));print(' '.join(missing))
