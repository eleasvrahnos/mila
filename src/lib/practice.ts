import type { Course } from './courses';
import { type GameStats, type Meaning, type MilaData, addCard, gameAnswersOn, knowWord, setCard, updateDay } from './progress';
import { type Card, newCard, rate, savedWords, wordKey } from './review';

export type Mode = 'choice' | 'typing' | 'listening';
export type ModeSetting = Mode | 'mixed';
/** Which language the question is in: 'el-en' shows Greek and asks for English. */
export type Direction = 'el-en' | 'en-el';
export type DirectionSetting = Direction | 'both';
/** How a question went: didn't know it or missed it, got it, or already knew it. */
export type Answer = 'again' | 'good' | 'easy';

export const MODES: { value: ModeSetting; label: string }[] = [
  { value: 'mixed', label: 'Mix it up' },
  { value: 'choice', label: 'Quick choice' },
  { value: 'typing', label: 'Type the answer' },
  { value: 'listening', label: 'Listen & translate' },
];

export const DIRECTIONS: { value: DirectionSetting; label: string }[] = [
  { value: 'both', label: 'Both ways' },
  { value: 'el-en', label: 'Greek → English' },
  { value: 'en-el', label: 'English → Greek' },
];

export const ROUND_LENGTHS = [5, 10, 15, 20, 30, 50];
export const DAILY_GOAL = 10;
/** Items asked recently that won't come up again while there are others. */
export const RECENT_LIMIT = 8;
export const XP_PER_LEVEL = 100;
export const POINTS: Record<Answer, number> = { again: 2, good: 10, easy: 10 };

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
  /** Nothing new or due was left, so it's asked before it's due. */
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

/** Mixed mode picks one at random for each question. */
export function pickMode(setting: ModeSetting, random = Math.random): Mode {
  return setting === 'mixed' ? (['choice', 'typing', 'listening'] as const)[Math.floor(random() * 3)] : setting;
}

/** Listening is always Greek audio to English. */
export function pickDirection(setting: DirectionSetting, mode: Mode, random = Math.random): Direction {
  if (mode === 'listening') return 'el-en';
  return setting === 'both' ? (random() < 0.5 ? 'el-en' : 'en-el') : setting;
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

/** The next word (or sentence, for listening) to ask about. Null only when there's nothing to ask. */
export function nextItem(mode: Mode, groups: WordGroup[], data: MilaData, recent: string[], now: number, random = Math.random): PracticeItem | null {
  if (mode === 'listening') {
    const sentences = SENTENCES.map((s): Candidate => {
      const cardId = `sentence:${s.id}`;
      return { key: cardId, greek: s.greek, definitions: [s.english], sources: ['Original practice sentence'], kind: 'sentence', cardId, card: data.cards[cardId] };
    });
    return pickFrom(sentences, recent, now, random);
  }
  const saved = savedWords(data.cards);
  const words = groups.map((g): Candidate => {
    const s = saved.get(g.key);
    return { ...g, kind: 'word', cardId: s?.id, card: s?.card };
  });
  return pickFrom(words, recent, now, random);
}

/** What the question shows. */
export function promptFor(item: WordGroup, direction: Direction): string {
  return direction === 'el-en' ? item.greek : item.definitions.join(' · ');
}

/** What the course lists as the answer. */
export function expectedAnswers(item: WordGroup, direction: Direction): string[] {
  return direction === 'el-en' ? item.definitions : [item.greek];
}

/** The listed answer and up to three from other words, shuffled. Leaves out words that would also be right. */
export function choicesFor(item: WordGroup, groups: WordGroup[], direction: Direction, random = Math.random): string[] {
  const answerOf = (g: WordGroup) => (direction === 'el-en' ? g.definitions[0] : g.greek);
  const lower = (s: string) => s.toLocaleLowerCase('en');
  const meanings = new Set(item.definitions.map(lower));
  const taken = new Set(direction === 'el-en' ? meanings : [lower(item.greek)]);
  const options = [answerOf(item)];
  const pool = [...groups];
  while (pool.length && options.length < 4) {
    const [candidate] = pool.splice(Math.floor(random() * pool.length), 1);
    if (candidate.key === item.key) continue;
    if (direction === 'en-el' && candidate.definitions.some((d) => meanings.has(lower(d)))) continue;
    const answer = answerOf(candidate);
    if (taken.has(lower(answer))) continue;
    taken.add(lower(answer));
    options.push(answer);
  }
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  return options;
}

export const level = (stats: GameStats) => Math.floor(stats.xp / XP_PER_LEVEL) + 1;

/** What a course word's review card shows. */
export const meaningOf = (item: WordGroup): Meaning => ({ answer: item.definitions.join(' · '), hint: item.sources.join(' · ') });

/**
 * Scores an answer and schedules it for review like Anki, adding a card for words and sentences you hadn't saved.
 * Getting an item right before it's due leaves its schedule alone; missing it or already knowing it doesn't.
 * Returns the card's new schedule, if it changed.
 */
export function recordAnswer(data: MilaData, item: PracticeItem, answer: Answer, now: number, today: string) {
  const existing =
    item.kind === 'sentence'
      ? item.cardId && data.cards[item.cardId]
        ? { id: item.cardId, card: data.cards[item.cardId] }
        : undefined
      : savedWords(data.cards).get(item.key);
  const early = item.ahead || Boolean(existing && existing.card.due > now);
  const id = existing?.id ?? item.cardId ?? `course:${item.key}`;
  let next = data;
  let scheduled: Card | undefined;
  if (!(early && answer === 'good')) {
    if (item.kind === 'word' && answer === 'easy') {
      next = knowWord(next, item.greek, now, { id, meaning: meaningOf(item) });
    } else {
      const card =
        item.kind === 'sentence'
          ? newCard('sentence', item.greek, item.definitions[0], 'Translate this sentence.', now)
          : newCard('vocab', item.greek, meaningOf(item).answer, meaningOf(item).hint, now);
      next = addCard(next, id, card);
      next = setCard(next, id, rate(next.cards[id], answer, now));
    }
    scheduled = next.cards[id];
  }
  const points = POINTS[answer];
  next = updateDay(next, today, { gameAnswers: gameAnswersOn(next, today) + 1 });
  const { xp, answered, correct } = next.gameStats;
  next = { ...next, gameStats: { xp: xp + points, answered: answered + 1, correct: correct + (answer === 'again' ? 0 : 1) } };
  return { data: next, points, scheduled };
}
