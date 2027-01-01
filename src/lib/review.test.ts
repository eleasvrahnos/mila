import { describe, expect, it } from 'vitest';
import { DAY, MINUTE, dueCards, formatWait, newCard, rate, savedWords, waitAfter, wordKey } from './review';

const NOW = 1_000_000_000_000;

describe('ratings', () => {
  it('brings a card back in 5 minutes on again, and tomorrow on hard, starting over', () => {
    const card = { ...newCard('vocab', 'η βροχή', 'rain', '', NOW), successes: 3, interval: 12 };
    expect(rate(card, 'again', NOW)).toMatchObject({ successes: 0, interval: 0, due: NOW + 5 * MINUTE });
    expect(rate(card, 'hard', NOW)).toMatchObject({ successes: 0, interval: 1, due: NOW + DAY });
  });

  it('spaces good ratings 1 day, 3 days, 7 days, then 2.5× longer', () => {
    let card = newCard('vocab', 'η βροχή', 'rain', '', NOW);
    const intervals = [];
    for (let i = 0; i < 5; i++) {
      card = rate(card, 'good', NOW);
      intervals.push(card.interval);
    }
    expect(intervals).toEqual([1, 3, 7, 18, 45]);
    expect(card.due).toBe(NOW + 45 * DAY);
  });

  it('starts words you already know two weeks out, and keeps stretching them', () => {
    const known = rate(newCard('vocab', 'η βροχή', 'rain', '', NOW), 'easy', NOW);
    expect(known).toMatchObject({ interval: 14, due: NOW + 14 * DAY });
    expect(rate(known, 'good', NOW).interval).toBe(35);
    expect(rate(known, 'easy', NOW).interval).toBe(42);
  });

  it('says how long each rating would put a card away for', () => {
    expect(formatWait(waitAfter(undefined, 'again'))).toBe('5 minutes');
    expect(formatWait(waitAfter(undefined, 'good'))).toBe('1 day');
    expect(formatWait(waitAfter(undefined, 'easy'))).toBe('14 days');
    expect(formatWait(waitAfter({ ...newCard('vocab', '', '', '', 0), interval: 45 }, 'good'))).toBe('4 months');
    expect(formatWait(3 * 60 * MINUTE)).toBe('3 hours');
  });
});

describe('due cards', () => {
  it('lists cards due now, oldest first', () => {
    const cards = {
      later: newCard('vocab', 'ο καιρός', 'weather', '', NOW + 1),
      second: newCard('vocab', 'η αγορά', 'market', '', NOW - 1),
      first: newCard('grammar', 'Η Αγορά', 'pattern', '', NOW - 2),
    };
    expect(dueCards(cards, NOW).map(([id]) => id)).toEqual(['first', 'second']);
  });

  it('matches words regardless of case, accents composed differently and spaces around them', () => {
    expect(wordKey(' Η ΑΓΟΡΆ ')).toBe(wordKey('η αγορά'));
    expect(wordKey('ά'.normalize('NFD'))).toBe(wordKey('ά'));
  });

  it('keeps the card due first when a word was saved twice', () => {
    const words = savedWords({
      'vocab:market': newCard('vocab', 'η αγορά', 'market', '', NOW + 5),
      'course:word:η αγορά': newCard('vocab', 'Η αγορά', 'market', '', NOW),
      'grammar:x': newCard('grammar', 'η αγορά', '', '', 0),
    });
    expect([...words.values()].map((w) => w.id)).toEqual(['course:word:η αγορά']);
  });
});
