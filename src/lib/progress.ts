import { type Card, wordKey } from './review';

export type LessonPart = 'vocab' | 'grammar' | 'reading';

export interface DayProgress {
  vocab?: boolean;
  grammar?: boolean;
  reading?: boolean;
  /** Answers in practice rounds. */
  gameAnswers?: number;
}

export interface GameStats {
  xp: number;
  answered: number;
  correct: number;
}

export interface MilaData {
  cards: Record<string, Card>;
  /** By date key. */
  days: Record<string, DayProgress>;
  /** The one excerpt or note saved in the reading desk. */
  reader: { title: string; text: string };
  /** Word as written, by word key. */
  knownWords: Record<string, string>;
  gameStats: GameStats;
}

export const EMPTY_DATA: MilaData = {
  cards: {},
  days: {},
  reader: { title: '', text: '' },
  knownWords: {},
  gameStats: { xp: 0, answered: 0, correct: 0 },
};

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isCount = (v: unknown) => Number.isSafeInteger(v) && (v as number) >= 0;

/** Checks saved data, filling in parts older versions didn't have. Null if it can't be used. */
export function parseSaved(raw: unknown): MilaData | null {
  if (!isObject(raw) || !isObject(raw.cards) || !isObject(raw.days) || !isObject(raw.reader)) return null;
  const knownWords = raw.knownWords ?? {};
  const gameStats = raw.gameStats ?? EMPTY_DATA.gameStats;
  if (!isObject(knownWords) || !isObject(gameStats) || !isCount(gameStats.xp) || !isCount(gameStats.answered) || !isCount(gameStats.correct)) {
    return null;
  }
  const reader = { title: String(raw.reader.title ?? ''), text: String(raw.reader.text ?? '') };
  return { ...raw, reader, knownWords, gameStats } as unknown as MilaData;
}

export function isKnown(data: MilaData, word: string): boolean {
  return Object.hasOwn(data.knownWords, wordKey(word));
}

/** Known words are left out of review and practice rounds. Restoring one resumes its old schedule. */
export function setKnown(data: MilaData, word: string, known: boolean): MilaData {
  const knownWords = { ...data.knownWords };
  if (known) knownWords[wordKey(word)] = word;
  else delete knownWords[wordKey(word)];
  return { ...data, knownWords };
}

/** Adds a card unless one with that id exists, which keeps its schedule. */
export function addCard(data: MilaData, id: string, card: Card): MilaData {
  return data.cards[id] ? data : { ...data, cards: { ...data.cards, [id]: card } };
}

export function updateDay(data: MilaData, day: string, patch: DayProgress): MilaData {
  return { ...data, days: { ...data.days, [day]: { ...data.days[day], ...patch } } };
}

export function gameAnswersOn(data: MilaData, day: string): number {
  const n = data.days[day]?.gameAnswers;
  return isCount(n) ? (n as number) : 0;
}
