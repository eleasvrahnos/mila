import type { Course } from './courses';
import { type GameStats, type MilaData, addCard, gameAnswersOn, isKnown, updateDay } from './progress';
import { type Card, newCard, rate, savedWords, wordKey } from './review';

export type Mode = 'choice' | 'typing' | 'listening';
export type ModeSetting = Mode | 'mixed';

export const MODES: { value: ModeSetting; label: string }[] = [
  { value: 'mixed', label: 'Mix it up' },
  { value: 'choice', label: 'Quick choice' },
  { value: 'typing', label: 'Type the meaning' },
  { value: 'listening', label: 'Listen & translate' },
];

export const DAILY_GOAL = 10;
/** Items asked recently that won't come up again while there are others. */
export const RECENT_LIMIT = 8;
export const XP_PER_LEVEL = 100;

/** Original sentences for listening, read aloud by the device's Greek voice. */
export const SENTENCES = [
  { id: 'park', greek: 'Στη γειτονιά της Μαρίας υπάρχει ένα μικρό πάρκο.', english: "There is a small park in Maria's neighborhood." },
  { id: 'bus-stop', greek: 'Η στάση είναι κοντά στο σπίτι του.', english: 'The stop is near his house.' },
  { id: 'walk', greek: 'Η Άννα και ο αδελφός της θέλουν να πάνε μια βόλτα.', english: 'Anna and her brother want to go for a walk.' },
  { id: 'cook', greek: 'Το νέο τους σχέδιο είναι να μαγειρέψουν μαζί.', english: 'Their new plan is to cook together.' },
  { id: 'market', greek: 'Η Ελένη πηγαίνει στη λαϊκή αγορά.', english: 'Eleni goes to the open-air market.' },
  { id: 'residents', greek: 'Οι κάτοικοι συζητούν την πρόταση.', english: 'The residents are discussing the proposal.' },
];

/** One Greek term across the chosen courses, with every meaning and course it's listed in. */
export interface WordGroup {
  key: string;
  greek: string;
  definitions: string[];
  sources: string[];
}

export interface PracticeItem extends WordGroup {
  kind: 'word' | 'sentence';
  /** The saved card it schedules, if there is one. */
  cardId?: string;
  card?: Card;
  /** Nothing new or due was left, so answering leaves its schedule alone. */
  ahead: boolean;
}

export function groupEntries(courses: Course[], courseId: string): WordGroup[] {
  const byWord = new Map<string, WordGroup>();
  for (const course of courses) {
    if (courseId !== 'all' && course.id !== courseId) continue;
    const source = `${course.title} (${course.author})`;
    for (const [greek, english] of course.entries) {
      const key = wordKey(greek);
      let group = byWord.get(key);
      if (!group) byWord.set(key, (group = { key, greek, definitions: [], sources: [] }));
      if (!group.definitions.includes(english)) group.definitions.push(english);
      if (!group.sources.includes(source)) group.sources.push(source);
    }
  }
  return [...byWord.values()];
}

/** Mixed mode takes turns: choice, typing, listening. */
export function modeForRound(setting: ModeSetting, round: number): Mode {
  return setting === 'mixed' ? (['choice', 'typing', 'listening'] as const)[round % 3] : setting;
}

type Candidate = Omit<PracticeItem, 'ahead'>;

/** Due items first, then new ones, avoiding recent ones while possible. With neither left, practice ahead. */
function pickFrom(candidates: Candidate[], recent: string[], now: number, random: () => number): PracticeItem | null {
  if (!candidates.length) return null;
  const due = candidates.filter((c) => c.card && c.card.due <= now);
  const unseen = candidates.filter((c) => !c.card);
  const fresh = (items: Candidate[]) => items.filter((c) => !recent.includes(c.key));
  for (const pool of [fresh(due), fresh(unseen), due, unseen]) {
    if (pool.length) return { ...pick(pool, recent, random), ahead: false };
  }
  return { ...pick(candidates, recent, random), ahead: true };
}

function pick(items: Candidate[], recent: string[], random: () => number): Candidate {
  const notRecent = items.filter((c) => !recent.includes(c.key));
  const pool = notRecent.length ? notRecent : items;
  return pool[Math.floor(random() * pool.length)];
}

/** The next word (or sentence, for listening) to ask about. Null when every word in the course is known. */
export function nextItem(mode: Mode, groups: WordGroup[], data: MilaData, recent: string[], now: number, random = Math.random): PracticeItem | null {
  if (mode === 'listening') {
    const sentences = SENTENCES.map((s): Candidate => {
      const cardId = `sentence:${s.id}`;
      return { key: cardId, greek: s.greek, definitions: [s.english], sources: ['Original practice sentence'], kind: 'sentence', cardId, card: data.cards[cardId] };
    });
    return pickFrom(sentences, recent, now, random);
  }
  const saved = savedWords(data.cards);
  const words = groups
    .filter((g) => !isKnown(data, g.greek))
    .map((g): Candidate => {
      const s = saved.get(g.key);
      return { ...g, kind: 'word', cardId: s?.id, card: s?.card };
    });
  return pickFrom(words, recent, now, random);
}

/** The listed meaning and up to three others from different words, shuffled. */
export function choicesFor(item: WordGroup, groups: WordGroup[], random = Math.random): string[] {
  const correct = item.definitions[0];
  const taken = new Set(item.definitions.map((d) => d.toLocaleLowerCase('en')));
  const options = [correct];
  const pool = [...groups];
  while (pool.length && options.length < 4) {
    const [candidate] = pool.splice(Math.floor(random() * pool.length), 1);
    if (candidate.key === item.key) continue;
    const definition = candidate.definitions[0];
    const lower = definition.toLocaleLowerCase('en');
    if (taken.has(lower)) continue;
    taken.add(lower);
    options.push(definition);
  }
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  return options;
}

export const level = (stats: GameStats) => Math.floor(stats.xp / XP_PER_LEVEL) + 1;

/**
 * Scores an answer: XP, today's count, and (unless practicing ahead) its spaced-review schedule, adding a card for
 * words and sentences you hadn't saved.
 */
export function recordAnswer(data: MilaData, item: PracticeItem, correct: boolean, now: number, today: string) {
  const existing = item.kind === 'sentence' ? (item.cardId && data.cards[item.cardId] ? { id: item.cardId, card: data.cards[item.cardId] } : undefined) : savedWords(data.cards).get(item.key);
  const ahead = item.ahead || Boolean(existing && existing.card.due > now);
  let next = data;
  if (!ahead) {
    const id = existing?.id ?? item.cardId ?? `course:${item.key}`;
    next =
      item.kind === 'sentence'
        ? addCard(next, id, newCard('sentence', item.greek, item.definitions[0], 'Translate this sentence.', now))
        : addCard(next, id, newCard('vocab', item.greek, item.definitions.join(' · '), item.sources.join(' · '), now));
    next = { ...next, cards: { ...next.cards, [id]: rate(next.cards[id], correct ? 'good' : 'again', now) } };
  }
  const points = correct ? 10 : 2;
  next = updateDay(next, today, { gameAnswers: gameAnswersOn(next, today) + 1 });
  const { xp, answered, correct: right } = next.gameStats;
  next = { ...next, gameStats: { xp: xp + points, answered: answered + 1, correct: right + (correct ? 1 : 0) } };
  return { data: next, points, ahead };
}
