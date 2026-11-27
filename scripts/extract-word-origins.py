"""Select site headwords from EtymDB 2.1 (Fourrier and Sagot, CC BY-SA 4.0).

Pass EtymDB's data/split_etymdb directory. The shipped JSON can be rebuilt
offline without the full research dataset at site build time.
"""

import collections
import csv
import difflib
import gzip
import json
import pathlib
import re
import sys
import unicodedata


def spelling(text):
    return text.lower().replace('’', "'").strip()


def stem(text):
    return re.sub(r"^(?:un |une |le |la |les |l')", '', spelling(text))


def plain(text):
    return ''.join(c for c in unicodedata.normalize('NFKD', text) if not unicodedata.combining(c))


def extract(folder, headwords):
    nodes = {}
    heads = collections.defaultdict(list)
    with (folder / 'etymdb_values.csv').open(encoding='utf8') as source:
        for line in source:
            number, language, _, word, *_ = line.rstrip('\n').split('\t')
            number = int(number)
            nodes[number] = (language, word)
            if language == 'fr' and spelling(word) in headwords:
                heads[spelling(word)].append(number)

    compound = {}
    with (folder / 'etymdb_links_index.csv').open(encoding='utf8') as source:
        for line in source:
            number, *parts = map(int, line.split())
            compound[number] = parts

    parents = collections.defaultdict(list)
    children = collections.defaultdict(list)
    with (folder / 'etymdb_links_info.csv').open(encoding='utf8') as source:
        for line in source:
            relation, child, parent = line.split()
            child, parent = int(child), int(parent)
            parts = compound.get(parent, [parent])
            if relation == 'cog' or child not in nodes or any(p not in nodes for p in parts):
                continue
            parents[child].append((relation, parts))
            for p in parts:
                children[p].append((relation, child))

    result = {}
    base_languages = {'fr', 'fro', 'frm', 'xno', 'la', 'VL.', 'it', 'es', 'en', 'enm', 'grc', 'el', 'de', 'ar', 'nl', 'non', 'oc', 'pt', 'ru', 'ja'}
    for word, ids in sorted(heads.items()):
        # Copy only a distinct immediate source. Conflicting entries require a
        # sense-by-sense editorial decision, including homographs merged upstream.
        origins = set()
        family = {}
        for number in ids:
            for relation, parts in parents[number]:
                sources = tuple(nodes[p] for p in parts)
                if all(lang in base_languages and base for lang, base in sources):
                    origins.add((relation, sources))
                for language, source in sources:
                    key = spelling(source)
                    if relation.startswith('der') and language == 'fr' and key in headwords and key != word:
                        family[key] = 'base'
            for relation, child in children[number]:
                language, derivative = nodes[child]
                key = spelling(derivative)
                if relation.startswith('der') and language == 'fr' and key in headwords and key != word:
                    family.setdefault(key, 'derived')

        english = []
        # Borrowings traced directly or through an earlier form of the same
        # spelling. A spelling score only ranks attested links.
        for number in ids:
            ancestors = {number}
            for _, parts in parents[number]:
                ancestors.update(p for p in parts if nodes[p][0] in {'fro', 'frm', 'xno'} and spelling(nodes[p][1]) == word)
            for ancestor in ancestors:
                for relation, child in children[ancestor]:
                    if relation not in {'bor', 'inh'}:
                        continue
                    lang, _ = nodes[child]
                    links = [child] if lang == 'en' else [c for r, c in children[child] if lang == 'enm' and r == 'inh' and nodes[c][0] == 'en']
                    english.extend(nodes[c][1] for c in links)
        english = sorted({e for e in english if re.fullmatch(r'[a-z]{3,14}', e) and difflib.SequenceMatcher(None, plain(word), e).ratio() >= .65},
                         key=lambda e: (-difflib.SequenceMatcher(None, plain(word), e).ratio(), len(e), e))

        item = {}
        if len(origins) == 1:
            relation, sources = next(iter(origins))
            item['origin'] = [relation, sources]
        if family:
            item['family'] = list(sorted(family.items(), key=lambda x: (x[1], len(x[0]), x[0])))[:6]
        if english:
            item['english'] = english[:2]
        if item:
            result[word] = item
    return result


def extract_morphology(folder, headwords):
    roots_by_word = {}
    by_root = collections.defaultdict(list)
    for table in sorted(folder.glob('[0-9]*.csv')):
        with table.open(encoding='utf8', newline='') as source:
            for row in csv.DictReader(source):
                word = spelling(row['item'])
                # The source groups soucoupe under couper, which gives a
                # misleading learner association with the ordinary verb.
                if word not in headwords or word == 'soucoupe':
                    continue
                segmentation = row['canon_segm']
                roots = re.findall(r'\(([^()]+)\)', segmentation)
                if len(roots) != 1 or not roots[0].isalpha():
                    continue
                root = roots[0]
                parts = re.findall(r'<([^<>()]+)<|\(([^()]+)\)|>([^<>()]+)>', segmentation)
                pieces = [(prefix+'–') if prefix else (root_part if root_part else '–'+suffix) for prefix, root_part, suffix in parts]
                roots_by_word[word] = (root, pieces)
                by_root[root].append((word, float(row['freq'] or 0)))

    result = {}
    for word, (root, pieces) in sorted(roots_by_word.items()):
        family = [other for other, _ in sorted(by_root[root], key=lambda pair: (pair[0] != root, -pair[1], pair[0])) if other != word][:5]
        if len(pieces) > 1 or family:
            result[word] = {'parts': pieces if len(pieces) > 1 else [], 'family': family}
    return result


def extract_wiktionary(file, headwords):
    candidates = collections.defaultdict(list)
    historical = {'inh': 'inh', 'bor': 'bor', 'lbor': 'bor', 'slbor': 'bor', 'der': 'der', 'cal': 'cal'}
    languages = {'fro', 'frm', 'xno', 'la', 'la-cla', 'la-lat', 'la-med', 'la-vul', 'it', 'es', 'en', 'enm', 'grc', 'el', 'de', 'ar', 'nl', 'non', 'oc', 'pt', 'ru', 'ja', 'zh', 'pl', 'he'}
    with gzip.open(file, 'rb') as source:
        for line in source:
            entry = json.loads(line)
            word = spelling(entry.get('word', ''))
            if word not in headwords or entry.get('lang_code') != 'fr':
                continue
            if all('form-of' in sense.get('tags', []) for sense in entry.get('senses', [])):
                continue
            origin = None
            parts = []
            text = entry.get('etymology_text', '')
            certain = not re.search(r'\b(?:unknown|uncertain|disputed|obscure|possibly|probably|perhaps)\b', text, re.I)
            for template in entry.get('etymology_templates', []):
                name, args = template['name'], template['args']
                if args.get('1') != 'fr':
                    continue
                lang, term = args.get('2', ''), args.get('3', '')
                if certain and name in historical and lang in languages and term.strip('-') and spelling(term) != word:
                    if origin is None:
                        origin = (historical[name], ((lang, args.get('4') or term),))
                if certain and name in {'af', 'surf', 'compound', 'prefix', 'suffix'} and not parts:
                    possible = [part.strip() for index in range(2, 7) if (part := args.get(str(index), ''))]
                    # Keep reader-facing contemporary parts; language tags and
                    # explicit qualifications belong in the historical source.
                    if len(possible) >= 2 and all(re.fullmatch(r'[-\w]+', part) for part in possible):
                        parts = possible
            relatives = {spelling(row['word']) for row in entry.get('derived', []) if 'word' in row}
            relatives = sorted(relatives.intersection(headwords)-{word}, key=lambda name: (' ' in name, len(name), name))[:8]
            candidates[word].append((origin, tuple(parts), tuple(relatives)))

    result = {}
    for word, records in sorted(candidates.items()):
        origins, paths, _ = map(set, zip(*records))
        # Numbered homographs can have entirely different roots. Only use
        # material shared by the base entries if more than one is present.
        relatives = set.intersection(*(set(record[2]) for record in records))
        item = {}
        if len(origins) == 1 and (origin := next(iter(origins))):
            item['origin'] = origin
        if len(paths) == 1 and (parts := next(iter(paths))):
            item['parts'] = parts
        if relatives:
            item['family'] = sorted(relatives, key=lambda name: (' ' in name, len(name), name))[:6]
        if item:
            result[word] = item
    return result


if __name__ == '__main__':
    target = pathlib.Path(__file__).parent
    index = json.loads((target.parent / 'public/library-index.json').read_text(encoding='utf8'))
    headwords = {stem(row['lemma']) for row in index}
    entries = extract(pathlib.Path(sys.argv[1]), headwords)
    snapshot = {
        'source': 'EtymDB 2.1 · Clémentine Fourrier et Benoît Sagot · CC BY-SA 4.0',
        'url': 'https://github.com/clefourrier/EtymDB',
        'license': 'https://creativecommons.org/licenses/by-sa/4.0/',
        'entries': entries,
    }
    (target / 'etymdb-headwords.json').write_text(json.dumps(snapshot, ensure_ascii=False, separators=(',', ':'))+'\n', encoding='utf8')
    morphology = {
        'source': 'MorphoLex-FR · Mailhot et al. · CC BY-NC-SA 4.0',
        'url': 'https://github.com/hugomailhot/morpholex-fr',
        'license': 'https://creativecommons.org/licenses/by-nc-sa/4.0/',
        'entries': extract_morphology(pathlib.Path(sys.argv[2]), headwords),
    }
    (target / 'morpholex-headwords.json').write_text(json.dumps(morphology, ensure_ascii=False, separators=(',', ':'))+'\n', encoding='utf8')
    wiktionary = {
        'source': 'Wiktionary · 2026-10-01 · CC BY-SA 4.0',
        'url': 'https://kaikki.org/dictionary/French/index.html',
        'license': 'https://creativecommons.org/licenses/by-sa/4.0/',
        'entries': extract_wiktionary(pathlib.Path(sys.argv[3]), headwords),
    }
    (target / 'wiktionary-headwords.json').write_text(json.dumps(wiktionary, ensure_ascii=False, separators=(',', ':'))+'\n', encoding='utf8')
