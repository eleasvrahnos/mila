import { DICTIONARY_FORM, type PartOfSpeech, type WordForms, formLabel } from './forms';
import type { WordGroup } from './practice';
import type { MilaData } from './progress';
import { savedWords } from './review';
import type { Sentence, SentenceIndex } from './sentences';

export const LESSON_WORDS = 5;
/** New words come from this many of the earliest unlearned course words, so frequent ones come first. */
const NEW_WORD_WINDOW = 200;
const MAX_DRILLS = 5;
const MAX_READING = 4;

/** Which words a day's lesson uses, saved so it stays the same all day. */
export interface LessonPlan {
  seed: number;
  /** Word keys. */
  words: string[];
}

export interface LessonWord {
  group: WordGroup;
  sentence: Sentence;
}

/** "What's the genitive plural of η αγορά?" with other forms of the same word as the wrong answers. */
export interface Drill {
  word: string;
  pos: PartOfSpeech;
  label: string;
  answer: string;
  options: string[];
  forms: WordForms;
}

/** A sentence to read, with its translation among others to pick from. */
export interface ReadingCheck {
  sentence: Sentence;
  answer: string;
  options: string[];
}

export interface Lesson {
  words: LessonWord[];
  drills: Drill[];
  reading: ReadingCheck[];
}

export interface LessonContent {
  sentences: SentenceIndex;
  forms: Map<string, WordForms>;
}

/** A small seeded random number generator (mulberry32), so a saved plan always builds the same lesson. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(items: T[], random: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Picks a lesson's words: up to two from your deck that are due or still being learned, two new ones with word forms
 * to drill, then more new ones. Only words with a Tatoeba sentence are picked. `groups` is in course order.
 */
export function planLesson(groups: WordGroup[], content: LessonContent, data: MilaData, now: number, seed: number): LessonPlan {
  const random = seeded(seed);
  const eligible = groups.filter((g) => content.sentences.byWord.has(g.key));
  const saved = savedWords(data.cards);
  const learning = eligible
    .filter((g) => {
      const card = saved.get(g.key)?.card;
      return card && (card.due <= now || card.interval < 7);
    })
    .sort((a, b) => saved.get(a.key)!.card.due - saved.get(b.key)!.card.due);
  const fresh = shuffle(
    eligible.filter((g) => !saved.has(g.key)).slice(0, NEW_WORD_WINDOW),
    random,
  );
  const picked = new Set<string>();
  const add = (g: WordGroup) => picked.size < LESSON_WORDS && picked.add(g.key);
  shuffle(learning.slice(0, 10), random).slice(0, 2).forEach(add);
  fresh.filter((g) => content.forms.has(g.key)).slice(0, 2).forEach(add);
  fresh.forEach(add);
  shuffle(eligible, random).forEach(add);
  return { seed, words: [...picked] };
}

/** The lesson for a plan: each word in a real sentence, drills on their forms, and other sentences to read. */
export function buildLesson(plan: LessonPlan, groups: Map<string, WordGroup>, content: LessonContent): Lesson {
  const random = seeded(plan.seed + 1);
  const { sentences, byWord } = content.sentences;
  const words: LessonWord[] = [];
  for (const key of plan.words) {
    const group = groups.get(key);
    const ids = byWord.get(key) ?? [];
    const sentence = sentences.get(ids[Math.floor(random() * ids.length)]);
    if (group && sentence) words.push({ group, sentence });
  }

  const drills: Drill[] = [];
  for (const { group } of words) {
    const forms = content.forms.get(group.key);
    if (!forms) continue;
    const distinct = [...new Set(Object.values(forms.forms))];
    const codes = shuffle(
      Object.keys(forms.forms).filter((c) => c !== DICTIONARY_FORM[forms.pos]),
      random,
    );
    for (const code of codes.slice(0, 2)) {
      const answer = forms.forms[code];
      const wrong = shuffle(
        distinct.filter((f) => f !== answer),
        random,
      ).slice(0, 3);
      if (wrong.length && drills.length < MAX_DRILLS) {
        drills.push({ word: group.greek, pos: forms.pos, label: formLabel(code), answer, options: shuffle([answer, ...wrong], random), forms });
      }
    }
  }

  const shown = new Set(words.map((w) => w.sentence.id));
  // Tatoeba often has near-identical sentences; one per translation is enough.
  const translations = new Set(words.map((w) => w.sentence.english[0]));
  const more = [...new Set(words.flatMap((w) => byWord.get(w.group.key) ?? []))].filter((id) => !shown.has(id));
  const all = [...sentences.values()];
  const reading: ReadingCheck[] = [];
  for (const id of shuffle(more, random)) {
    const sentence = sentences.get(id)!;
    const answer = sentence.english[0];
    if (translations.has(answer) || reading.length >= MAX_READING) continue;
    translations.add(answer);
    const wrong = new Set<string>();
    for (let tries = 0; wrong.size < 2 && tries < 20; tries++) {
      const other = all[Math.floor(random() * all.length)];
      if (other.id !== id && other.english[0] !== answer) wrong.add(other.english[0]);
    }
    reading.push({ sentence, answer, options: shuffle([answer, ...wrong], random) });
  }

  return { words, drills, reading };
}

/** An ERT News search for a word, without its article so inflected forms still match. */
export function newsSearchUrl(greek: string): string {
  return `https://www.ertnews.gr/?s=${encodeURIComponent(greek.replace(/^(η|ο|το|οι|τα)\s+/i, ''))}`;
}
