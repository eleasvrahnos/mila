import { describe, expect, it } from 'vitest';
import type { Course } from './courses';
import { choicesFor, groupEntries, modeForRound, nextItem, recordAnswer } from './practice';
import { EMPTY_DATA, type MilaData, parseSaved, setKnown } from './progress';
import { DAY, newCard, wordKey } from './review';

const NOW = 1_000_000_000_000;
const TODAY = '2027-01-01';
const first = () => 0;

const courses: Course[] = [
  { id: 'a', title: 'A', author: 'x', entries: [['η αγορά', 'market'], ['ο καιρός', 'weather'], ['η βροχή', 'rain']] },
  { id: 'b', title: 'B', author: 'y', entries: [['Η αγορά', 'the market'], ['η τιμή', 'price'], ['η αγορά', 'market']] },
];

describe('course words', () => {
  it('groups the same word across courses with each meaning and course once', () => {
    const groups = groupEntries(courses, 'all');
    expect(groups.map((g) => g.greek)).toEqual(['η αγορά', 'ο καιρός', 'η βροχή', 'η τιμή']);
    expect(groups[0]).toMatchObject({ definitions: ['market', 'the market'], sources: ['A (x)', 'B (y)'] });
    expect(groupEntries(courses, 'b').map((g) => g.greek)).toEqual(['Η αγορά', 'η τιμή']);
  });

  it('takes turns between modes when mixed', () => {
    expect([0, 1, 2, 3].map((n) => modeForRound('mixed', n))).toEqual(['choice', 'typing', 'listening', 'choice']);
    expect(modeForRound('typing', 2)).toBe('typing');
  });
});

describe('picking the next word', () => {
  const groups = groupEntries(courses, 'a');
  const withCard = (greek: string, due: number): MilaData => ({ ...EMPTY_DATA, cards: { [`course:${wordKey(greek)}`]: newCard('vocab', greek, '', '', due) } });

  it('asks due words before new ones', () => {
    expect(nextItem('choice', groups, withCard('η βροχή', NOW), [], NOW, first)).toMatchObject({ greek: 'η βροχή', ahead: false });
  });

  it('asks new words before ones due later, and avoids recent words while others are left', () => {
    const data = withCard('η αγορά', NOW + DAY);
    expect(nextItem('choice', groups, data, [], NOW, first)?.greek).toBe('ο καιρός');
    expect(nextItem('choice', groups, data, [wordKey('ο καιρός')], NOW, first)?.greek).toBe('η βροχή');
  });

  it('practices ahead once nothing is new or due, and skips known words', () => {
    let data: MilaData = { ...EMPTY_DATA, cards: Object.fromEntries(groups.map((g) => [`course:${g.key}`, newCard('vocab', g.greek, '', '', NOW + DAY)])) };
    expect(nextItem('typing', groups, data, [], NOW, first)).toMatchObject({ greek: 'η αγορά', ahead: true });
    for (const g of groups) data = setKnown(data, g.greek, true);
    expect(nextItem('typing', groups, data, [], NOW, first)).toBeNull();
  });

  it('offers the listed meaning and three others, never another meaning of the same word', () => {
    const all = groupEntries(courses, 'all');
    const choices = choicesFor(all[0], all, first);
    expect(choices).toHaveLength(4);
    expect(choices).toContain('market');
    expect(choices).not.toContain('the market');
  });
});

describe('answering', () => {
  const groups = groupEntries(courses, 'a');

  it('adds a new word to review, schedules it and scores it', () => {
    const item = nextItem('choice', groups, EMPTY_DATA, [], NOW, first)!;
    const { data, points, ahead } = recordAnswer(EMPTY_DATA, item, true, NOW, TODAY);
    expect({ points, ahead }).toEqual({ points: 10, ahead: false });
    expect(data.cards['course:word:η αγορά']).toMatchObject({ type: 'vocab', answer: 'market', hint: 'A (x)', due: NOW + DAY });
    expect(data.gameStats).toEqual({ xp: 10, answered: 1, correct: 1 });
    expect(data.days[TODAY].gameAnswers).toBe(1);
  });

  it('reschedules a word saved from a lesson instead of adding a second card', () => {
    const saved: MilaData = { ...EMPTY_DATA, cards: { 'vocab:market': newCard('vocab', 'η αγορά', 'market', '', NOW) } };
    const item = nextItem('choice', groups, saved, [], NOW, first)!;
    const { data, points } = recordAnswer(saved, item, false, NOW, TODAY);
    expect(Object.keys(data.cards)).toEqual(['vocab:market']);
    expect(data.cards['vocab:market'].due).toBe(NOW + 10 * 60_000);
    expect(points).toBe(2);
  });

  it('leaves the schedule alone when practicing ahead', () => {
    const saved: MilaData = { ...EMPTY_DATA, cards: Object.fromEntries(groups.map((g) => [`course:${g.key}`, newCard('vocab', g.greek, '', '', NOW + DAY)])) };
    const item = nextItem('choice', groups, saved, [], NOW, first)!;
    const { data, ahead } = recordAnswer(saved, item, true, NOW, TODAY);
    expect(ahead).toBe(true);
    expect(data.cards).toEqual(saved.cards);
    expect(data.gameStats.xp).toBe(10);
  });

  it('saves listening sentences as their own cards', () => {
    const item = nextItem('listening', groups, EMPTY_DATA, [], NOW, first)!;
    const { data } = recordAnswer(EMPTY_DATA, item, true, NOW, TODAY);
    expect(data.cards['sentence:park']).toMatchObject({ type: 'sentence', question: item.greek, hint: 'Translate this sentence.' });
  });
});

describe('saved data', () => {
  it('reads data from the first version, which had no known words or practice stats', () => {
    const old = { cards: {}, days: { [TODAY]: { vocab: true } }, reader: { title: 't', text: 'x' } };
    expect(parseSaved(old)).toEqual({ ...EMPTY_DATA, days: old.days, reader: old.reader });
  });

  it("refuses data it can't use", () => {
    expect(parseSaved(null)).toBeNull();
    expect(parseSaved({ cards: {}, days: {} })).toBeNull();
    expect(parseSaved({ ...EMPTY_DATA, knownWords: [] })).toBeNull();
    expect(parseSaved({ ...EMPTY_DATA, gameStats: { xp: -1, answered: 0, correct: 0 } })).toBeNull();
  });
});
