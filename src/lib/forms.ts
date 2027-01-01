import { wordKey } from './review';

export type PartOfSpeech = 'noun' | 'adj' | 'verb';

export interface WordForms {
  pos: PartOfSpeech;
  /** Form by code, like 'gen.pl', 'f.acc.sg' or 'aor.1sg'. Missing forms are left out. */
  forms: Record<string, string>;
}

/** The order forms are stored in data/forms.json. Must match SLOTS in scripts/build_reading_data.py. */
export const SLOTS: Record<PartOfSpeech, string[]> = {
  noun: ['sg', 'pl'].flatMap((n) => ['nom', 'gen', 'acc'].map((c) => `${c}.${n}`)),
  adj: ['sg', 'pl'].flatMap((n) => ['nom', 'gen', 'acc'].flatMap((c) => ['m', 'f', 'n'].map((g) => `${g}.${c}.${n}`))),
  verb: ['pres', 'impf', 'aor', 'fut'].flatMap((t) => ['sg', 'pl'].flatMap((n) => ['1', '2', '3'].map((p) => `${t}.${p}${n}`))),
};

/** Reads data/forms.json: each course word as written in its CSV, with "pos|form|form|..." in SLOTS order. */
export function parseForms(json: string): Map<string, WordForms> {
  const raw = JSON.parse(json) as Record<string, string>;
  const out = new Map<string, WordForms>();
  for (const [word, packed] of Object.entries(raw)) {
    const [pos, ...values] = packed.split('|') as [PartOfSpeech, ...string[]];
    if (!SLOTS[pos]) continue;
    const forms = Object.fromEntries(SLOTS[pos].map((code, i) => [code, values[i]]).filter(([, form]) => form));
    out.set(wordKey(word), { pos, forms });
  }
  return out;
}

export async function loadForms(): Promise<Map<string, WordForms>> {
  return parseForms((await import('./formData')).default);
}

const CASE: Record<string, string> = { nom: 'nominative', gen: 'genitive', acc: 'accusative' };
const NUMBER: Record<string, string> = { sg: 'singular', pl: 'plural' };
const GENDER: Record<string, string> = { m: 'masculine', f: 'feminine', n: 'neuter' };
const TENSE: Record<string, string> = { pres: 'present', impf: 'past continuous', aor: 'simple past', fut: 'simple future' };
const PERSON: Record<string, string> = { '1sg': 'I', '2sg': 'you', '3sg': 'he/she/it', '1pl': 'we', '2pl': 'you (plural)', '3pl': 'they' };

/** "genitive plural", "feminine accusative singular", "simple past, I" */
export function formLabel(code: string): string {
  const parts = code.split('.');
  if (parts.length === 3) return `${GENDER[parts[0]]} ${CASE[parts[1]]} ${NUMBER[parts[2]]}`;
  if (TENSE[parts[0]]) return `${TENSE[parts[0]]}, ${PERSON[parts[1]]}`;
  return `${CASE[parts[0]]} ${NUMBER[parts[1]]}`;
}

/** The form a dictionary lists, which drills don't ask for. */
export const DICTIONARY_FORM: Record<PartOfSpeech, string> = { noun: 'nom.sg', adj: 'm.nom.sg', verb: 'pres.1sg' };
