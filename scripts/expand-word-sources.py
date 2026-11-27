"""Build a headword extract from the CC BY-SA Wiktionary / Kaikki French dump."""
import collections
import gzip
import json
import pathlib
import re
import sys
import unicodedata

root = pathlib.Path(__file__).parent

def key(text):
    return unicodedata.normalize('NFC', text).lower().replace('’', "'").strip()

def head(text):
    return re.sub(r"^(?:un |une |le |la |les |l')", "", key(text))

def text_head(text):
    return key(text).replace('…', '...')

index = json.loads((root.parent/'public/library-index.json').read_text())
wanted = {head(row['lemma']) for row in index}
records = collections.defaultdict(list)
belongs = collections.defaultdict(set)
glosses = {}
source_pos = {'noun','verb','adj','adv','prep','conj','pron','det','article','intj','name','phrase','proverb','num','prefix','suffix','contraction','particle'}
with gzip.open(sys.argv[1], 'rb') as source:
    for line in source:
        entry = json.loads(line)
        word = text_head(entry.get('word', ''))
        pos = entry.get('pos','')
        if entry.get('lang_code') != 'fr' or pos not in source_pos:
            continue
        senses = entry.get('senses', [])
        base_forms = sorted({key(r['word']) for s in senses for r in s.get('form_of', []) if r.get('word')})
        real = [s for s in senses if 'form-of' not in s.get('tags', [])]
        if real and word not in glosses:
            gloss = next((g for s in real for g in s.get('glosses', []) if 2 <= len(g) <= 78), '')
            translations = [t.get('word','') for t in entry.get('translations',[]) if t.get('code') in {'cmn','zh'}]
            zh = next((t for t in translations if re.search(r'[一-龯]',t) and len(t)<16), '')
            if zh or gloss:
                glosses[word] = (zh, gloss)
        family = {key(d['word']) for d in entry.get('derived',[]) if d.get('word')}
        origins, pieces = [], []
        for template in entry.get('etymology_templates',[]):
            name, args = template['name'], template['args']
            if args.get('1') != 'fr':
                continue
            lang, form = args.get('2',''), args.get('3','')
            if name in {'inh','bor','lbor','slbor','der','cal'} and re.fullmatch(r'[a-z]{2,3}(?:-[a-z]{2,4})?',lang) and lang != 'fr' and form not in {'','-'}:
                origins.append([{'inh':'inh','bor':'bor','lbor':'bor','slbor':'bor','der':'der','cal':'cal'}[name],lang,args.get('4') or form])
            if name in {'af','surf','compound','prefix','suffix'} and not pieces:
                proposed = [args[str(i)].strip() for i in range(2,8) if args.get(str(i))]
                if len(proposed)>=2 and all(re.fullmatch(r"[-\w’' ]+",x) for x in proposed):
                    pieces = proposed
        for p in pieces:
            if key(p) in wanted and not p.startswith('-') and not p.endswith('-') and p!=word:
                belongs[key(p)].add(word)
        if word not in wanted:
            continue
        source_text = entry.get('etymology_text','')
        clue = next((r for r in origins if key(r[2])!=word), origins[0] if origins else None)
        record = {'pos':pos}
        for label, value in [('root',clue),('parts',pieces),('bases',base_forms),('mentions',sorted(family - {word})),('source',source_text[:330])]:
            if value:
                record[label] = value
        if any(k in record for k in ('source','root','parts')) and re.search(r'\b(?:unknown|uncertain|disputed|obscure|possibly|probably|perhaps|unattested)\b',source_text,re.I):
            record['uncertain'] = True
        if record not in records[word]:
            records[word].append(record)

for word, entries in records.items():
    for r in entries:
        terms = sorted(set(r.pop('mentions',[]))|belongs[word],key=lambda t:(t not in wanted, not glosses.get(t,('',''))[0], ' ' in t, len(t),t))
        r['family'] = [[t,*glosses.get(t,('',''))] for t in terms if t!=word and (t in wanted or t in glosses) and len(t)<38][:10]

(root/'expanded-word-sources.json').write_text(json.dumps(records,ensure_ascii=False,separators=(',',':'))+'\n')
print(len(records), 'matched')
