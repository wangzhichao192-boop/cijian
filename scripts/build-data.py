"""Publish vocabulary facts only; never copy private event history or mutate source files."""
import json, re, hashlib
from pathlib import Path

root = Path(__file__).resolve().parents[1]
source = root.parent.parent / '单词库.md'
raw = source.read_text()
words = []
for block in re.split(r'(?=^### .+ · V\d+)', raw, flags=re.M)[1:]:
    heading = re.match(r'### (.+) · (V\d+)', block)
    definition = re.search(r'^- 词性：(.*?)。(?:本次)?含义／用法：(.*)$', block, re.M)
    if not heading or not definition:
        raise ValueError('Unparsed entry: ' + block[:100])
    example = re.search(r'^- 例句：(.*)$', block, re.M)
    words.append(dict(id=heading[2], word=heading[1], pos=definition[1], meaning=definition[2], example=example[1] if example else ''))
by_id = {w['id']: w for w in words}
cards = []
for line in (root / 'scripts/cards.tsv').read_text().splitlines():
    if not line or line.startswith('#'): continue
    fields = line.split('\t')
    assert len(fields) == 9, (len(fields), line)
    wid, group, target, example, translation, correct, a, b, c = fields
    assert wid in by_id, wid
    assert target.lower() in example.lower(), (wid, target)
    assert len({correct, a, b, c}) == 4, wid
    cards.append(dict(id=wid+'-01', wordId=wid, group=group, target=target, example=example, translation=translation, answer=correct, distractors=[a,b,c]))
assert len({c['id'] for c in cards}) == len(cards)
data = dict(version=1, snapshotDate='2026-10-16', sourceHash=hashlib.sha256(raw.encode()).hexdigest(), words=words, cards=cards)
(root/'dist/data.json').write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')))
print(f'{len(words)} searchable entries; {len(cards)} checked quiz cards. Source unchanged.')
