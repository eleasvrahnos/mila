"""Builds Mila's reading data from Tatoeba and Wiktionary.

Writes three files in data/, which the app loads on demand:

- sentences.tsv: Tatoeba sentence id, Greek, English translations (joined with " | "), author.
  Only Greek sentences with an English translation that contain at least one course word.
- word-sentences.json: each course word, exactly as written in its CSV, and the ids of sentences that use it in any
  form, shortest first.
- forms.json: word forms for course nouns, adjectives and verbs, for the lesson's word-form drills, as
  "pos|form|form|..." in the order of SLOTS below.

Sources, downloaded into .cache/ on the first run (about 135 MB):

- Tatoeba (https://tatoeba.org) Greek and English sentences and the links between them. CC BY 2.0 FR.
- The Greek Wiktionary (https://el.wiktionary.org) as extracted by Wiktextract (https://kaikki.org). CC BY-SA 4.0.

Run from the repository root: python scripts/build_reading_data.py
"""

import bz2
import csv
import glob
import gzip
import json
import re
import sys
import unicodedata
import urllib.request
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / '.cache'
OUT = ROOT / 'data'
TATOEBA = 'https://downloads.tatoeba.org/exports/per_language'
SOURCES = {
    'ell_sentences_detailed.tsv.bz2': f'{TATOEBA}/ell/ell_sentences_detailed.tsv.bz2',
    'ell-eng_links.tsv.bz2': f'{TATOEBA}/ell/ell-eng_links.tsv.bz2',
    'eng_sentences.tsv.bz2': f'{TATOEBA}/eng/eng_sentences.tsv.bz2',
    'el-extract.jsonl.gz': 'https://kaikki.org/dictionary/downloads/el/el-extract.jsonl.gz',
}
ARTICLES = {'ο', 'η', 'το', 'οι', 'τα'}
POS = {'noun', 'adj', 'verb'}
# Sentences per word, shortest first. Enough for a different one most days without bloating the app.
PER_WORD = 12
MAX_LENGTH = 160
WORD = re.compile(r"[^\W\d_]+(?:['’][^\W\d_]+)*")
# Usage labels that Wiktionary tables sometimes put in a form's cell ("formal").
LABELS = {'λόγιο'}

# The forms the drills ask about, as short codes. Everything else only helps find sentences.
CASES = {'nominative': 'nom', 'genitive': 'gen', 'accusative': 'acc'}
NUMBERS = {'singular': 'sg', 'plural': 'pl'}
GENDERS = {'masculine': 'm', 'feminine': 'f', 'neuter': 'n'}
TENSES = {'present': 'pres', 'imperfect': 'impf', 'aorist': 'aor', 'future': 'fut'}
PERSONS = {'first-person': '1', 'second-person': '2', 'third-person': '3'}
# forms.json stores each word as "pos|form|form|..." in this order, with empty slots for missing forms.
# src/lib/forms.ts reads it with the same order.
SLOTS = {
    'noun': [f'{c}.{n}' for n in ('sg', 'pl') for c in ('nom', 'gen', 'acc')],
    'adj': [f'{g}.{c}.{n}' for n in ('sg', 'pl') for c in ('nom', 'gen', 'acc') for g in ('m', 'f', 'n')],
    'verb': [f'{t}.{p}{n}' for t in ('pres', 'impf', 'aor', 'fut') for n in ('sg', 'pl') for p in ('1', '2', '3')],
}


def norm(text: str) -> str:
    return unicodedata.normalize('NFC', text).lower()


def tokens(text: str) -> list[str]:
    return WORD.findall(norm(text))


def download() -> None:
    CACHE.mkdir(exist_ok=True)
    for name, url in SOURCES.items():
        path = CACHE / name
        if not path.exists():
            print(f'Downloading {url}', file=sys.stderr)
            urllib.request.urlretrieve(url, path)


def course_words() -> list[str]:
    words = []
    for path in sorted(glob.glob(str(ROOT / 'cleaned-courses' / '*.csv'))):
        with open(path, encoding='utf-8-sig', newline='') as f:
            rows = list(csv.reader(f))[1:]
        words += [row[0].strip() for row in rows if len(row) == 2 and row[0].strip()]
    return list(dict.fromkeys(words))


def drill_code(pos: str, tags: set[str]) -> str | None:
    if pos == 'verb':
        if tags & {'passive', 'subjunctive', 'imperative', 'perfect', 'pluperfect', 'type-b'}:
            return None
        tense = [TENSES[t] for t in TENSES if t in tags]
        # "future imperfect" is the continuous future; only the simple one is drilled.
        if tense == ['impf', 'fut']:
            return None
        person = [PERSONS[t] for t in PERSONS if t in tags]
        number = [NUMBERS[t] for t in NUMBERS if t in tags]
        if len(tense) == 1 and len(person) == 1 and len(number) == 1:
            return f'{tense[0]}.{person[0]}{number[0]}'
        return None
    case = [CASES[t] for t in CASES if t in tags]
    number = [NUMBERS[t] for t in NUMBERS if t in tags]
    if len(case) != 1 or len(number) != 1:
        return None
    if pos == 'adj':
        gender = [GENDERS[t] for t in GENDERS if t in tags]
        return f'{gender[0]}.{case[0]}.{number[0]}' if len(gender) == 1 else None
    return f'{case[0]}.{number[0]}'


def strip_accent(text: str) -> str:
    return unicodedata.normalize('NFC', unicodedata.normalize('NFD', text).replace('\u0301', ''))


def regular_verb_forms(lemma: str, header: dict[str, list[str]]) -> set[str]:
    """Likely forms of a verb whose Wiktionary page only lists its principal parts, to find it in sentences.

    Only regular endings that keep the accent in place, so a form is rarely invented that means something else.
    """
    forms = set()
    if lemma.endswith('ομαι'):
        stem = lemma[:-4]
        forms |= {stem + e for e in ('ομαι', 'εσαι', 'εται', 'εστε', 'ονται')}
        forms.add(strip_accent(stem) + 'όμαστε')
    elif lemma.endswith('άω'):
        forms |= {lemma[:-2] + e for e in ('άω', 'άς', 'άει', 'άμε', 'άτε', 'άνε', 'ώ', 'ούμε', 'ούν', 'ούνε')}
    elif lemma.endswith('ώ'):
        forms |= {lemma[:-1] + e for e in ('ώ', 'άς', 'άει', 'άμε', 'ούμε', 'άτε', 'ούν', 'ούνε', 'είς', 'εί', 'είτε')}
    elif lemma.endswith('ω'):
        forms |= {lemma[:-1] + e for e in ('ω', 'εις', 'ει', 'ουμε', 'ετε', 'ουν', 'ουνε')}
    for past in header.get('imperfect', []) + header.get('aorist', []) + header.get('passive aorist', []):
        if past.endswith('α'):
            forms |= {past[:-1] + e for e in ('α', 'ες', 'ε', 'αν', 'ανε')}
    for dependent in header.get('future', []):
        if dependent.endswith('ώ'):
            forms |= {dependent[:-1] + e for e in ('ώ', 'είς', 'εί', 'ούμε', 'είτε', 'ούν', 'ούνε')}
        elif dependent.endswith('ω'):
            forms |= {dependent[:-1] + e for e in ('ω', 'εις', 'ει', 'ουμε', 'ετε', 'ουν', 'ουνε')}
    return forms


def principal_parts(lemma: str, header: dict[str, list[str]]) -> dict[str, str]:
    """A verb's drillable forms when Wiktionary has no full table: I do, I was doing, I did, I will do."""
    table = {'pres.1sg': lemma}
    if header.get('imperfect'):
        table['impf.1sg'] = header['imperfect'][0]
    aorist = header.get('aorist') or (header.get('passive aorist') if lemma.endswith('μαι') else None)
    if aorist:
        table['aor.1sg'] = aorist[0]
    if header.get('future'):
        table['fut.1sg'] = f"θα {header['future'][0]}"
    return table


def wiktionary(lemmas: set[str]) -> tuple[dict[str, set[str]], dict[str, dict]]:
    """Every form of each lemma, for matching sentences, and the drillable ones with their part of speech."""
    all_forms: dict[str, set[str]] = defaultdict(set)
    drills: dict[str, dict] = {}
    with gzip.open(CACHE / 'el-extract.jsonl.gz', 'rt', encoding='utf-8') as f:
        for line in f:
            entry = json.loads(line)
            if entry.get('lang_code') != 'el':
                continue
            lemma = norm(entry.get('word', ''))
            if lemma not in lemmas:
                continue
            all_forms[lemma].add(lemma)
            pos = entry.get('pos')
            table = {}
            header = defaultdict(list)
            for form in entry.get('forms', []):
                text = form.get('form', '').strip()
                tags = set(form.get('tags', []))
                alternatives = [a for a in re.split(r'\s*[/,]\s*', text) if tokens(a)]
                if form.get('source') == 'header' and pos == 'verb' and len(alternatives) == 1:
                    key = ' '.join(t for t in ('passive', 'imperfect', 'aorist', 'future') if t in tags)
                    if key in ('imperfect', 'aorist', 'passive aorist', 'future') and tokens(text) == [norm(text)] and norm(text) not in LABELS:
                        header[key].append(norm(text))
                        all_forms[lemma].add(norm(text))
                if form.get('source') not in ('declension', 'conjugation') or 'inflection-template' in tags:
                    continue
                # Perfect tenses are έχω + a form listed elsewhere. Their cells can hold έχω's forms on their own,
                # which would match every sentence with "έχεις" to this verb.
                if tags & {'perfect', 'pluperfect', 'type-b'}:
                    continue
                for alternative in alternatives:
                    last = tokens(alternative)[-1]
                    if len(last) > 1 and last not in LABELS:
                        all_forms[lemma].add(last)
                code = drill_code(pos, tags) if pos in POS else None
                if code and alternatives and code not in table:
                    table[code] = alternatives[0]
            if pos == 'verb':
                all_forms[lemma] |= regular_verb_forms(lemma, header)
                if len(table) < 4:
                    table = principal_parts(lemma, header)
            if len(table) >= (3 if pos == 'verb' else 4) and lemma not in drills:
                drills[lemma] = {'pos': pos, 'forms': table}
    return all_forms, drills


def tatoeba() -> dict[int, dict]:
    greek = {}
    with bz2.open(CACHE / 'ell_sentences_detailed.tsv.bz2', 'rt', encoding='utf-8') as f:
        for line in f:
            parts = line.rstrip('\n').split('\t')
            if len(parts) >= 4 and len(parts[2]) <= MAX_LENGTH:
                greek[int(parts[0])] = {'text': parts[2], 'author': parts[3] if parts[3] != '\\N' else '', 'english': []}
    links = defaultdict(list)
    with bz2.open(CACHE / 'ell-eng_links.tsv.bz2', 'rt', encoding='utf-8') as f:
        for line in f:
            a, b = line.split()
            if int(a) in greek:
                links[int(b)].append(int(a))
    with bz2.open(CACHE / 'eng_sentences.tsv.bz2', 'rt', encoding='utf-8') as f:
        for line in f:
            parts = line.rstrip('\n').split('\t')
            for gid in links.get(int(parts[0]), ()):
                greek[gid]['english'].append(parts[2])
    return {sid: s for sid, s in greek.items() if s['english']}


def main() -> None:
    download()
    words = course_words()
    # A noun's lemma is the word without its article: "η αγορά" is found as αγορά, αγοράς, αγορές...
    heads = {}
    for word in words:
        parts = tokens(word)
        if len(parts) > 1 and parts[0] in ARTICLES:
            parts = parts[1:]
        heads[word] = parts
    all_forms, drills = wiktionary({parts[0] for parts in heads.values() if len(parts) == 1})

    form_to_words = defaultdict(set)
    phrases = {}
    for word, parts in heads.items():
        if len(parts) == 1:
            for form in all_forms.get(parts[0], {parts[0]}):
                form_to_words[form].add(word)
        elif parts:
            phrases[word] = ' ' + ' '.join(parts) + ' '

    sentences = tatoeba()
    matches = defaultdict(list)
    for sid, sentence in sentences.items():
        toks = tokens(sentence['text'])
        found = set()
        for tok in toks:
            found |= form_to_words.get(tok, set())
        joined = ' ' + ' '.join(toks) + ' '
        found |= {word for word, phrase in phrases.items() if phrase in joined}
        for word in found:
            matches[word].append(sid)

    by_word = {}
    used = set()
    for word in words:
        ids = sorted(matches.get(word, []), key=lambda i: (len(sentences[i]['text']), i))[:PER_WORD]
        if ids:
            by_word[word] = ids
            used.update(ids)

    forms_out = {}
    for word, parts in heads.items():
        drill = drills.get(parts[0]) if len(parts) == 1 else None
        if drill:
            slots = [drill['forms'].get(code, '') for code in SLOTS[drill['pos']]]
            forms_out[word] = '|'.join([drill['pos'], *slots])

    OUT.mkdir(exist_ok=True)
    with open(OUT / 'sentences.tsv', 'w', encoding='utf-8', newline='\n') as f:
        for sid in sorted(used):
            s = sentences[sid]
            english = ' | '.join(dict.fromkeys(e.replace('\t', ' ') for e in s['english']))
            f.write(f"{sid}\t{s['text']}\t{english}\t{s['author']}\n")
    with open(OUT / 'word-sentences.json', 'w', encoding='utf-8') as f:
        json.dump(by_word, f, ensure_ascii=False, separators=(',', ':'))
    with open(OUT / 'forms.json', 'w', encoding='utf-8') as f:
        json.dump(forms_out, f, ensure_ascii=False, separators=(',', ':'))

    print(f'{len(words)} course words; {len(by_word)} with sentences ({len(by_word) / len(words):.0%}), '
          f'{len(forms_out)} with word forms ({len(forms_out) / len(words):.0%})')
    print(f'{len(sentences)} Greek sentences with English translations; {len(used)} used')
    for name in ('sentences.tsv', 'word-sentences.json', 'forms.json'):
        print(f'data/{name}: {(OUT / name).stat().st_size / 1024:.0f} KB')


if __name__ == '__main__':
    main()
