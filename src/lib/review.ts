export type CardType = 'vocab' | 'grammar' | 'sentence';
export type Rating = 'again' | 'hard' | 'good';

export interface Card {
  type: CardType;
  question: string;
  answer: string;
  hint: string;
  /** When it's next due, in ms since the epoch. */
  due: number;
  /** Days until the next review after a good rating. */
  interval: number;
  /** Good ratings in a row. */
  successes: number;
}

export const MINUTE = 60_000;
export const DAY = 86_400_000;

/** Matches a word or phrase ignoring capitalization and Unicode composition. */
export function wordKey(word: string): string {
  return `word:${word.trim().toLocaleLowerCase('el-GR').normalize('NFC')}`;
}

/** A new card is due straight away. */
export function newCard(type: CardType, question: string, answer: string, hint: string, now: number): Card {
  return { type, question, answer, hint, due: now, interval: 0, successes: 0 };
}

/** Again: 10 minutes. Hard: tomorrow, starting over. Good: 1 day, 3 days, then doubling. */
export function rate(card: Card, rating: Rating, now: number): Card {
  if (rating === 'again') return { ...card, successes: 0, interval: 0, due: now + 10 * MINUTE };
  if (rating === 'hard') return { ...card, successes: 0, interval: 1, due: now + DAY };
  const successes = card.successes + 1;
  const interval = successes === 1 ? 1 : successes === 2 ? 3 : Math.max(4, Math.round(card.interval * 2));
  return { ...card, successes, interval, due: now + interval * DAY };
}

/** Cards due now, oldest first. Vocabulary you marked known is left out. */
export function dueCards(cards: Record<string, Card>, knownWords: Record<string, string>, now: number): [string, Card][] {
  return Object.entries(cards)
    .filter(([, c]) => !(c.type === 'vocab' && Object.hasOwn(knownWords, wordKey(c.question))) && Number.isFinite(c.due) && c.due <= now)
    .sort((a, b) => a[1].due - b[1].due);
}

/** Saved vocabulary by word. A word saved twice (from a lesson and a course, say) keeps the card due first. */
export function savedWords(cards: Record<string, Card>): Map<string, { id: string; card: Card }> {
  const byWord = new Map<string, { id: string; card: Card }>();
  for (const [id, card] of Object.entries(cards)) {
    if (card.type !== 'vocab') continue;
    const key = wordKey(card.question);
    const old = byWord.get(key);
    if (!old || card.due < old.card.due) byWord.set(key, { id, card });
  }
  return byWord;
}
