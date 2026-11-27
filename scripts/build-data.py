"""Publish vocabulary facts only; never copy private event history or mutate source files."""
import json, re, hashlib, sys
from pathlib import Path
from datetime import datetime
from zoneinfo import ZoneInfo

sys.path.insert(0, str(Path(__file__).resolve().parent))
from study_paths import resolve_study_root

root = Path(__file__).resolve().parents[1]
source = resolve_study_root(root) / '单词库.md'
raw = source.read_text()
words = []
for block in re.split(r'(?=^### .+ · V\d+)', raw, flags=re.M)[1:]:
    heading = re.match(r'### (.+) · (V\d+)', block)
    definition = re.search(r'^- 词性：(.*?)。(?:本次)?含义／用法：(.*)$', block, re.M)
    if not heading or not definition:
        raise ValueError('Unparsed entry: ' + block[:100])
    example = re.search(r'^- 例句：(.*)$', block, re.M)
    words.append(dict(id=heading[2], word=heading[1], pos=definition[1], meaning=definition[2], example=example[1] if example else ''))
    planned = re.findall(r'^- (?:下次复习|下次阅读)：(.*)$', block, re.M)
    due = re.match(r'(\d{4}-\d{2}-\d{2})', planned[-1]) if planned else None
    seen = re.findall(r'(?:上次学习|最近学习／本篇阅读)：?\s*(\d{4}-\d{2}-\d{2})', block)
    words[-1]['review'] = dict(suggestedDate=due[1] if due else None, lastSeen=max(seen) if seen else None, source='reading-plan')
references=json.loads((root/'scripts/book-reference-source.json').read_text())
for entry in references:
    if not any(w['id']==entry['id'] for w in words):
        words.append({k:entry[k] for k in ['id','word','pos','meaning','example','forms']} | dict(referenceOnly=True, sources=['读书预备资料'], examples=entry['usage']['examples'], usage=[], review={}))
by_id = {w['id']: w for w in words}
cards = []
def read_context_cards(path):
    for line in path.read_text().splitlines():
        if not line or line.startswith('#'): continue
        fields = line.split('\t')
        assert len(fields) in (9,10), (len(fields), line)
        key, group, target, example, translation, correct, a, b, c = fields[:9]
        wid = key.split('-')[0]
        cid = key if '-' in key else wid+'-01'
        assert wid in by_id, wid
        assert target.lower() in example.lower(), (wid, target)
        assert len({correct, a, b, c}) == 4, wid
        rev = int(fields[9]) if len(fields)==10 else 1
        card=dict(id=cid, revision=rev, wordId=wid, group=group, target=target, example=example, translation=translation, answer=correct, distractors=[a,b,c])
        if rev > 1:
            card['scheduleRevisions'] = list(range(1, rev + 1))
        cards.append(card)

read_context_cards(root / 'scripts/cards.tsv')
assert len({c['id'] for c in cards}) == len(cards)
# Every current question has an authored context. The original word-only revisions
# remain in card-history.json so old events keep their original meaning and score.
# A missing card is a failed release, never silently a searchable-only new word.
word_cards_path = root/'scripts/word-cards.json'
if not word_cards_path.exists(): raise ValueError('Missing authored word-question source')
if word_cards_path.exists():
    for item in json.loads(word_cards_path.read_text()):
        wid = item['id']
        assert wid in by_id, wid
        assert len(item['distractors']) == 3 and len({item['answer'], *item['distractors']}) == 4, wid
        assert all(isinstance(s,str) and s.strip() for s in [item['answer'], *item['distractors']]), wid
        assert all(item.get(k, '').strip() for k in ['target','example','translation']), wid
        assert item['target'].lower() in item['example'].lower(), wid
        cards.append(dict(id=wid+'-meaning-01', revision=item['revision'], wordId=wid,
            group='新语境', kind='context', quizOnly=True, scheduleRevisions=[1,2], target=item['target'], example=item['example'],
            translation=item['translation'], answer=item['answer'], distractors=item['distractors']))
for entry in references:
    c=entry['card']
    assert c['target'].lower().replace('’',"'") in c['example'].lower().replace('’',"'"),entry['id']
    assert len(set([c['answer'],*c['distractors']]))==4,entry['id']
    cards.append(dict(id=entry['id']+'-reference-01', revision=1, wordId=entry['id'], group='读书词汇', kind='context', quizOnly=True, **c))
read_context_cards(root / 'scripts/textbook-cards.tsv')
missing = {w['id'] for w in words if not w.get('referenceOnly') and w['id'] not in {e['id'] for e in references}}-{c['wordId'] for c in cards}
if missing: raise ValueError('Learned entries missing quiz cards: '+', '.join(sorted(missing)))
assert len({c['id'] for c in cards}) == len(cards)
for card in cards:
    if not re.search(r'[.!?…]$', card['example']) or card['example'] == by_id[card['wordId']]['word']:
        raise ValueError('Quiz requires a sentence: '+card['id'])
archive_path = root/'public/card-history.json'
archive = json.loads(archive_path.read_text()) if archive_path.exists() else []
known = {(c['id'], c.get('revision', 1)): c for c in archive}
for card in cards:
    key = (card['id'], card['revision'])
    if key in known:
        old = {**known[key], 'revision': known[key].get('revision', 1)}
        if old != card:
            raise ValueError('Question content changed without a new revision: '+card['id'])
    else:
        archive.append(card)
archive_path.write_text(json.dumps(archive, ensure_ascii=False, separators=(',', ':')))
data = dict(version=1, snapshotDate=datetime.now(ZoneInfo('Asia/Shanghai')).date().isoformat(), sourceHash=hashlib.sha256(raw.encode()).hexdigest(), words=words, cards=cards)
(root/'public/data.json').write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')))
print(f'{len(words)} searchable entries; {len(cards)} checked quiz cards. Source unchanged.')

import runpy
runpy.run_path(str(root/"scripts/build-reading.py"))
runpy.run_path(str(root/"scripts/build-glossary.py"))
runpy.run_path(str(root/"scripts/build-encounters.py"))

# Curated knowledge and contextual help must survive every vocabulary rebuild.
import subprocess
subprocess.run(["node",str(root/"scripts/build-reader.mjs")],cwd=root,check=True)

subprocess.run(["node",str(root/"scripts/build-review.mjs")],cwd=root,check=True)
