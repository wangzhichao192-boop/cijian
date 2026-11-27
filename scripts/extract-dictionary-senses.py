"""Extract attributed English definitions for the site's French headwords from a Kaikki dump."""
import gzip
import json
import re
from pathlib import Path
import sys
import unicodedata

root = Path(__file__).resolve().parent.parent
index = json.loads((root / 'public/library-index.json').read_text())
# The search index folds accents. Dictionary lookup keeps them.
def spelling(word):
    return unicodedata.normalize('NFC', word).lower().replace('’', "'").strip()

wanted = {re.sub(r"^(?:un |une |le |la |les |l')", "", spelling(r['lemma'])) for r in index}
result = {}
with gzip.open(sys.argv[1], 'rt') as source:
    for line in source:
        entry = json.loads(line)
        key = spelling(entry.get('word', ''))
        if key not in wanted or entry.get('lang_code') != 'fr':
            continue
        grouped = {}
        for sense in entry.get('senses', []):
            tags = set(sense.get('tags', []))
            if tags.intersection({'form-of', 'no-gloss'}) or sense.get('form_of'):
                continue
            gloss = ' — '.join(sense.get('glosses', []))
            if not gloss:
                continue
            gender = ' / '.join(g for g in ('masculine', 'feminine') if g in tags) if entry['pos'] == 'noun' else ''
            register = ', '.join(sorted(tags.intersection({'archaic','obsolete','slang','vulgar','colloquial','figuratively','dated','literary'})))
            definition = ('(' + register + ') ' if register else '') + gloss
            defs = grouped.setdefault(gender, [])
            if definition not in defs:
                defs.append(definition)
        for gender, defs in grouped.items():
            record = {'pos':entry['pos'], 'gender':gender, 'definitions':defs}
            records = result.setdefault(key, [])
            if record not in records:
                records.append(record)
(root/'scripts/dictionary-senses.json').write_text(json.dumps(result,ensure_ascii=False,separators=(',',':'))+'\n')
print(len(result), 'dictionary headwords')
