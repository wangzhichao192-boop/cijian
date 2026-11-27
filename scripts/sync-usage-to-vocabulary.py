"""Mirror reviewed dictionary knowledge to Markdown without changing learning evidence."""
import json,re,subprocess,sys
from pathlib import Path

sys.path.insert(0,str(Path(__file__).resolve().parent))
from study_paths import resolve_study_root

root=Path(__file__).resolve().parents[1]
code="""import fs from 'node:fs';import curated from './scripts/lexicon-source.mjs';import {loadWordUsage} from './scripts/usage-source.mjs';const words=JSON.parse(fs.readFileSync('public/data.json')).words;const reader=JSON.parse(fs.readFileSync('public/reader-data.json'));const entries=loadWordUsage(words,curated);for(const [id,k]of Object.entries(entries)){if(!k.examples?.length)k.examples=reader.lexicon[k.lemma]?.examples||[];}process.stdout.write(JSON.stringify(entries));"""
entries=json.loads(subprocess.check_output(['node','--input-type=module','-e',code],cwd=root,text=True))
path=resolve_study_root(root)/'单词库.md'
raw=path.read_text()
def supplement(match):
    block=match.group(0);wid=re.match(r'### .+ · (V\d+)',block)[1];k=entries[wid]
    rows=['<!-- cijian-usage:start -->','- 用法详解（知识补充；不计学习／复习）：']
    for u in k['uses']:rows.append('  - '+u['title']+'：'+u['pattern']+'。'+u['explain'])
    if k['forms']:rows.append('- 形式提醒：'+'；'.join(k['forms']))
    for e in k.get('examples',[]):
        if e.get('fr') and e.get('zh'):rows.append('- 用法例句：'+e['fr']+' — '+e['zh'])
    rows+=['- 理解提醒：'+k['memory'],'<!-- cijian-usage:end -->']
    text='\n'.join(rows)
    if '<!-- cijian-usage:start -->' in block:
        return re.sub(r'<!-- cijian-usage:start -->.*?<!-- cijian-usage:end -->',lambda _:text,block,flags=re.S)
    anchor=re.search(r'^- 例句：.*$',block,re.M) or re.search(r'^- 词性：.*$',block,re.M)
    if not anchor:raise ValueError('No insertion point: '+wid)
    return block[:anchor.end()]+'\n'+text+block[anchor.end():]
updated=re.sub(r'^### [^\n]+ · V\d+\n.*?(?=^### [^\n]+ · V\d+|\Z)',supplement,raw,flags=re.M|re.S)
if len(re.findall(r'<!-- cijian-usage:start -->',updated))!=len(entries):raise ValueError('Markdown usage coverage differs')
path.write_text(updated)
print(f'{len(entries)} dictionary explanations mirrored; no learning counters changed.')
