import { describe, expect, it } from 'vitest';
import type { Course } from './courses';
import { choicesFor, expectedAnswers, groupEntries, nextItem, pickDirection, pickMode, promptFor, recordAnswer } from './practice';
import { EMPTY_DATA, type MilaData, knowWord, legacyKnownWords, parseSaved } from './progress';
import { DAY, MINUTE, newCard, wordKey } from './review';

const NOW = 1_000_000_000_000;
const TODAY = '2027-01-01';
const first = () => 0;

const courses: Course[] = [
  { id: 'a', title: 'A', author: 'x', entries: [['η αγορά', 'market'], ['ο καιρός', 'weather'], ['η βροχή', 'rain']] },
  { id: 'b', title: 'B', author: 'y', entries: [['Η αγορά', 'the market'], ['η τιμή', 'price'], ['η αγορά', 'market'], ['το παζάρι', 'market']] },
];

describe('course words', () => {
  it('groups the same word across courses with each meaning and course once', () => {
    const groups = groupEntries(courses, 'all');
    expect(groups.map((g) => g.greek)).toEqual(['η αγορά', 'ο καιρός', 'η βροχή', 'η τιμή', 'το παζάρι']);
    expect(groups[0]).toMatchObject({ definitions: ['market', 'the market'], sources: ['A (x)', 'B (y)'] });
    expect(groupEntries(courses, 'b').map((g) => g.greek)).toEqual(['Η αγορά', 'η τιμή', 'το παζάρι']);
  });

  it('picks a random mode and direction when mixed, and listens only from Greek', () => {
    expect([0, 0.4, 0.9].map((n) => pickMode('mixed', () => n))).toEqual(['choice', 'typing', 'listening']);
    expect(pickMode('typing', () => 0.9)).toBe('typing');
    expect([0.2, 0.7].map((n) => pickDirection('both', 'choice', () => n))).toEqual(['el-en', 'en-el']);
    expect(pickDirection('en-el', 'listening', first)).toBe('el-en');
  });

  it('asks English to Greek with every listed meaning, expecting the Greek', () => {
    const [market] = groupEntries(courses, 'all');
    expect(promptFor(market, 'en-el')).toBe('market · the market');
    expect(expectedAnswers(market, 'en-el')).toEqual(['η αγορά']);
    expect(expectedAnswers(market, 'el-en')).toEqual(['market', 'the market']);
  });

  it('offers the listed answer and others, never ones that would also be right', () => {
    const all = groupEntries(courses, 'all');
    const meanings = choicesFor(all[0], all, 'el-en', first);
    expect(meanings).toHaveLength(4);
    expect(meanings).toContain('market');
    expect(meanings).not.toContain('the market');
    // το παζάρι also means "market", so it isn't offered as a wrong answer, even when it's drawn first.
    expect(choicesFor(all[0], all, 'en-el', () => 0.999).sort()).toEqual(['η αγορά', 'η βροχή', 'η τιμή', 'ο καιρός'].sort());
  });
});

describe('picking the next word', () => {
  const groups = groupEntries(courses, 'a');
  const withCard = (greek: string, due: number): MilaData => ({ ...EMPTY_DATA, cards: { [`course:${wordKey(greek)}`]: newCard('vocab', greek, '', '', due) } });

  it('asks due words before new ones', () => {
    expect(nextItem('choice', groups, [], withCard('η βροχή', NOW), [], NOW, first)).toMatchObject({ greek: 'η βροχή', ahead: false });
  });

  it('asks new words before ones due later, and avoids recent words while others are left', () => {
    const data = withCard('η αγορά', NOW + DAY);
    expect(nextItem('choice', groups, [], data, [], NOW, first)?.greek).toBe('ο καιρός');
    expect(nextItem('choice', groups, [], data, [wordKey('ο καιρός')], NOW, first)?.greek).toBe('η βροχή');
  });

  it('practices ahead once nothing is new or due, even if every word is known', () => {
    let data: MilaData = EMPTY_DATA;
    for (const g of groups) data = knowWord(data, g.greek, NOW, { id: `course:${g.key}`, meaning: { answer: '', hint: '' } });
    expect(nextItem('typing', groups, [], data, [], NOW, first)).toMatchObject({ greek: 'η αγορά', ahead: true });
  });
});

describe('answering', () => {
  const groups = groupEntries(courses, 'a');
  const ask = (data: MilaData) => nextItem('choice', groups, [], data, [], NOW, first)!;

  it('adds a new word to review, schedules it and scores it', () => {
    const { data, points, scheduled } = recordAnswer(EMPTY_DATA, ask(EMPTY_DATA), 'good', NOW, TODAY);
    expect(points).toBe(10);
    expect(scheduled).toMatchObject({ type: 'vocab', answer: 'market', hint: 'A (x)', due: NOW + DAY });
    expect(data.cards['course:word:η αγορά']).toEqual(scheduled);
    expect(data.gameStats).toEqual({ xp: 10, answered: 1, correct: 1 });
    expect(data.days[TODAY].gameAnswers).toBe(1);
  });

  it("brings a word you didn't know back in 5 minutes, using the lesson's card if there is one", () => {
    const saved: MilaData = { ...EMPTY_DATA, cards: { 'vocab:market': newCard('vocab', 'η αγορά', 'market', '', NOW) } };
    const { data, points } = recordAnswer(saved, ask(saved), 'again', NOW, TODAY);
    expect(Object.keys(data.cards)).toEqual(['vocab:market']);
    expect(data.cards['vocab:market'].due).toBe(NOW + 5 * MINUTE);
    expect(points).toBe(2);
    expect(data.gameStats.correct).toBe(0);
  });

  it('puts a word you already know two weeks out, on every card for it', () => {
    const saved: MilaData = {
      ...EMPTY_DATA,
      cards: { 'vocab:market': newCard('vocab', 'η αγορά', 'market', '', NOW), 'custom:η αγορά': newCard('vocab', 'Η ΑΓΟΡΆ', 'market', '', NOW + 1) },
    };
    const { data, scheduled } = recordAnswer(saved, ask(saved), 'easy', NOW, TODAY);
    expect(scheduled?.due).toBe(NOW + 14 * DAY);
    expect(Object.values(data.cards).map((c) => c.interval)).toEqual([14, 14]);
    expect(recordAnswer(EMPTY_DATA, ask(EMPTY_DATA), 'easy', NOW, TODAY).data.cards['course:word:η αγορά'].interval).toBe(14);
  });

  it('leaves the schedule alone when you get it right early, but not when you miss it', () => {
    const saved: MilaData = { ...EMPTY_DATA, cards: Object.fromEntries(groups.map((g) => [`course:${g.key}`, newCard('vocab', g.greek, '', '', NOW + DAY)])) };
    const item = ask(saved);
    const right = recordAnswer(saved, item, 'good', NOW, TODAY);
    expect(right.scheduled).toBeUndefined();
    expect(right.data.cards).toEqual(saved.cards);
    expect(recordAnswer(saved, item, 'again', NOW, TODAY).data.cards[`course:${item.key}`].due).toBe(NOW + 5 * MINUTE);
  });

  it('listens to Tatoeba sentences, saved as their own cards with every translation', () => {
    const sentence = { id: 42, greek: 'Πήγα στην αγορά.', english: ['I went to the market.', 'I went shopping.'], author: 'someone' };
    const item = nextItem('listening', groups, [sentence], EMPTY_DATA, [], NOW, first)!;
    expect(item).toMatchObject({ kind: 'sentence', greek: 'Πήγα στην αγορά.', link: 'https://tatoeba.org/en/sentences/show/42' });
    const { data } = recordAnswer(EMPTY_DATA, item, 'good', NOW, TODAY);
    expect(data.cards['tatoeba:42']).toMatchObject({ type: 'sentence', answer: 'I went to the market. · I went shopping.', hint: 'Translate this sentence.' });
  });
});

describe('saved data', () => {
  it('reads data from the first version, which had no practice stats', () => {
    const old = { cards: {}, days: { [TODAY]: { vocab: true } }, reader: { title: 't', text: 'x' } };
    expect(parseSaved(old)).toEqual({ ...EMPTY_DATA, days: old.days, reader: old.reader });
  });

  it('finds words an earlier version took out of review for good, so they can be scheduled instead', () => {
    const old = { ...EMPTY_DATA, knownWords: { [wordKey('η αγορά')]: 'η αγορά' } };
    expect(parseSaved(old)).toEqual(EMPTY_DATA);
    expect(legacyKnownWords(old)).toEqual(['η αγορά']);
    expect(legacyKnownWords(EMPTY_DATA)).toEqual([]);
  });

  it("refuses data it can't use", () => {
    expect(parseSaved(null)).toBeNull();
    expect(parseSaved({ cards: {}, days: {} })).toBeNull();
    expect(parseSaved({ ...EMPTY_DATA, knownWords: [] })).toBeNull();
    expect(parseSaved({ ...EMPTY_DATA, gameStats: { xp: -1, answered: 0, correct: 0 } })).toBeNull();
  });
});
