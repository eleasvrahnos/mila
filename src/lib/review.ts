export type CardType = 'vocab' | 'grammar' | 'sentence';
/** Like Anki's four buttons. "I don't know this" is again; "I already know this" is easy. */
export type Rating = 'again' | 'hard' | 'good' | 'easy';

export interface Card {
  type: CardType;
  question: string;
  answer: string;
  hint: string;
  /** When it's next due, in ms since the epoch. */
  due: number;
  /** Days until it's due, counted from the last rating. 0 while you're still learning it. */
  interval: number;
  /** Good or easy ratings in a row. */
  successes: number;
}

export const MINUTE = 60_000;
export const DAY = 86_400_000;
/** How soon a card you didn't know comes back. */
export const AGAIN_MINUTES = 5;
/** The shortest wait after "I already know this". */
export const EASY_DAYS = 14;

/** Matches a word or phrase ignoring capitalization and Unicode composition. */
export function wordKey(word: string): string {
  return `word:${word.trim().toLocaleLowerCase('el-GR').normalize('NFC')}`;
}

/** A new card is due straight away. */
export function newCard(type: CardType, question: string, answer: string, hint: string, now: number): Card {
  return { type, question, answer, hint, due: now, interval: 0, successes: 0 };
}

/** Good: 1 day, 3 days, 7 days, then 2.5× longer each time. */
function goodInterval(interval: number): number {
  if (interval < 1) return 1;
  if (interval < 3) return 3;
  if (interval < 7) return 7;
  return Math.round(interval * 2.5);
}

/** Again: 5 minutes, starting over. Hard: tomorrow, starting over. Good: growing steps. Easy: 14 days or 3× longer. */
export function rate(card: Card, rating: Rating, now: number): Card {
  if (rating === 'again') return { ...card, successes: 0, interval: 0, due: now + AGAIN_MINUTES * MINUTE };
  if (rating === 'hard') return { ...card, successes: 0, interval: 1, due: now + DAY };
  const interval = rating === 'easy' ? Math.max(EASY_DAYS, Math.round(card.interval * 3)) : goodInterval(card.interval);
  return { ...card, successes: card.successes + 1, interval, due: now + interval * DAY };
}

/** How long a rating would put a card (or a word with no card yet) away for, in ms. */
export function waitAfter(card: Card | undefined, rating: Rating): number {
  return rate(card ?? newCard('vocab', '', '', '', 0), rating, 0).due;
}

/** "5 minutes", "1 day", "18 days", "2 months" */
export function formatWait(ms: number): string {
  const plural = (n: number, unit: string) => `${n} ${unit}${n === 1 ? '' : 's'}`;
  if (ms < 60 * MINUTE) return plural(Math.max(1, Math.round(ms / MINUTE)), 'minute');
  if (ms < DAY) return plural(Math.round(ms / (60 * MINUTE)), 'hour');
  const days = Math.round(ms / DAY);
  return days < 60 ? plural(days, 'day') : plural(Math.round(days / 30), 'month');
}

/** Cards due now, oldest first. */
export function dueCards(cards: Record<string, Card>, now: number): [string, Card][] {
  return Object.entries(cards)
    .filter(([, c]) => Number.isFinite(c.due) && c.due <= now)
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
