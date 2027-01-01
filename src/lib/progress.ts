import type { LessonPlan } from './lesson';
import { type Card, newCard, rate, wordKey } from './review';
import type { Story } from './story';

export type LessonPart = 'vocab' | 'grammar' | 'reading' | 'story';

export interface DayProgress {
  vocab?: boolean;
  /** The word-form drills. */
  grammar?: boolean;
  reading?: boolean;
  story?: boolean;
  /** Answers in practice rounds. */
  gameAnswers?: number;
  /** Today's lesson, kept so it stays the same all day. */
  lesson?: LessonPlan;
  /** Today's AI story, if one was written. */
  aiStory?: Story;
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
  gameStats: GameStats;
}

/** What a vocabulary card shows once it's revealed. */
export interface Meaning {
  answer: string;
  hint: string;
}

export const EMPTY_DATA: MilaData = {
  cards: {},
  days: {},
  reader: { title: '', text: '' },
  gameStats: { xp: 0, answered: 0, correct: 0 },
};

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isCount = (v: unknown) => Number.isSafeInteger(v) && (v as number) >= 0;

/** Checks saved data, filling in parts older versions didn't have. Null if it can't be used. */
export function parseSaved(raw: unknown): MilaData | null {
  if (!isObject(raw) || !isObject(raw.cards) || !isObject(raw.days) || !isObject(raw.reader)) return null;
  if (raw.knownWords !== undefined && !isObject(raw.knownWords)) return null;
  const gameStats = raw.gameStats ?? EMPTY_DATA.gameStats;
  if (!isObject(gameStats) || !isCount(gameStats.xp) || !isCount(gameStats.answered) || !isCount(gameStats.correct)) return null;
  const reader = { title: String(raw.reader.title ?? ''), text: String(raw.reader.text ?? '') };
  return { cards: raw.cards, days: raw.days, reader, gameStats } as unknown as MilaData;
}

/** Words an earlier version took out of review for good, which `knowWord` now schedules far ahead instead. */
export function legacyKnownWords(raw: unknown): string[] {
  if (!isObject(raw) || !isObject(raw.knownWords)) return [];
  return Object.values(raw.knownWords).filter((w): w is string => typeof w === 'string' && w.trim() !== '');
}

/** Ids of every vocabulary card for a word. */
export function cardIdsFor(data: MilaData, word: string): string[] {
  const key = wordKey(word);
  return Object.keys(data.cards).filter((id) => data.cards[id].type === 'vocab' && wordKey(data.cards[id].question) === key);
}

export function setCard(data: MilaData, id: string, card: Card): MilaData {
  return { ...data, cards: { ...data.cards, [id]: card } };
}

/** Adds a card unless one with that id exists, which keeps its schedule. */
export function addCard(data: MilaData, id: string, card: Card): MilaData {
  return data.cards[id] ? data : setCard(data, id, card);
}

/**
 * "I already know this": like Anki's easy, every card for the word waits at least two weeks, then longer each time.
 * A word without a card gets one as `add`, so it still comes back eventually.
 */
export function knowWord(data: MilaData, word: string, now: number, add?: { id: string; meaning: Meaning }): MilaData {
  const ids = cardIdsFor(data, word);
  if (!ids.length) return add ? setCard(data, add.id, rate(newCard('vocab', word, add.meaning.answer, add.meaning.hint, now), 'easy', now)) : data;
  return ids.reduce((next, id) => setCard(next, id, rate(next.cards[id], 'easy', now)), data);
}

export function updateDay(data: MilaData, day: string, patch: DayProgress): MilaData {
  return { ...data, days: { ...data.days, [day]: { ...data.days[day], ...patch } } };
}

export function gameAnswersOn(data: MilaData, day: string): number {
  const n = data.days[day]?.gameAnswers;
  return isCount(n) ? (n as number) : 0;
}
