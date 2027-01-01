import { wordKey } from './review';

/** A Tatoeba sentence with its English translations. */
export interface Sentence {
  id: number;
  greek: string;
  english: string[];
  author: string;
}

export interface SentenceIndex {
  sentences: Map<number, Sentence>;
  /** Sentence ids by word key, shortest sentence first. */
  byWord: Map<string, number[]>;
}

export const tatoebaUrl = (id: number) => `https://tatoeba.org/en/sentences/show/${id}`;

/** Reads data/sentences.tsv: id, Greek, English translations joined with " | ", author. */
export function parseSentences(tsv: string): Map<number, Sentence> {
  const sentences = new Map<number, Sentence>();
  for (const line of tsv.split('\n')) {
    const [id, greek, english, author = ''] = line.split('\t');
    if (!id || !greek || !english) continue;
    sentences.set(Number(id), { id: Number(id), greek, english: english.split(' | '), author });
  }
  return sentences;
}

/** Reads data/word-sentences.json, keyed by each word as written in the course CSVs. */
export function parseIndex(json: string): Map<string, number[]> {
  const raw = JSON.parse(json) as Record<string, number[]>;
  return new Map(Object.entries(raw).map(([word, ids]) => [wordKey(word), ids]));
}

export async function loadSentences(): Promise<SentenceIndex> {
  const { tsv, index } = await import('./sentenceData');
  return { sentences: parseSentences(tsv), byWord: parseIndex(index) };
}

/** Every sentence that uses one of these words, once each. */
export function sentencesFor(index: SentenceIndex, keys: Iterable<string>): Sentence[] {
  const ids = new Set<number>();
  for (const key of keys) for (const id of index.byWord.get(key) ?? []) ids.add(id);
  return [...ids].map((id) => index.sentences.get(id)).filter((s): s is Sentence => Boolean(s));
}
