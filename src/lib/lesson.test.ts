import { describe, expect, it } from 'vitest';
import { parseForms } from './forms';
import { buildLesson, planLesson } from './lesson';
import { type WordGroup, groupEntries } from './practice';
import { EMPTY_DATA, type MilaData } from './progress';
import { DAY, newCard, wordKey } from './review';
import { type Sentence, parseSentences } from './sentences';

const NOW = 1_000_000_000_000;

const groups: WordGroup[] = groupEntries(
  [
    {
      id: 'c',
      title: 'C',
      author: 'x',
      entries: [['η αγορά', 'market'], ['ο καιρός', 'weather'], ['η βροχή', 'rain'], ['μιλάω', 'I speak'], ['η τιμή', 'price'], ['το νερό', 'water'], ['σπάνιος', 'rare']],
    },
  ],
  'all',
);
const byKey = new Map(groups.map((g) => [g.key, g]));

const sentences = parseSentences(
  [
    '1\tΠήγα στην αγορά.\tI went to the market.\ta',
    '2\tΗ αγορά είναι κλειστή.\tThe market is closed.\tb',
    '8\tΗ αγορά είναι πάλι κλειστή.\tThe market is closed.\tb',
    '3\tΟ καιρός είναι καλός.\tThe weather is good.\t',
    '4\tΒρέχει; Όχι, δεν έχει βροχή.\tIs it raining? | No rain.\t',
    '5\tΜιλάω ελληνικά.\tI speak Greek.\t',
    '6\tΗ τιμή είναι καλή.\tThe price is good.\t',
    '7\tΘέλω νερό.\tI want water.\t',
  ].join('\n'),
);
const index = {
  sentences,
  byWord: new Map([
    [wordKey('η αγορά'), [1, 2, 8]],
    [wordKey('ο καιρός'), [3]],
    [wordKey('η βροχή'), [4]],
    [wordKey('μιλάω'), [5]],
    [wordKey('η τιμή'), [6]],
    [wordKey('το νερό'), [7]],
  ]),
};
const forms = parseForms(
  JSON.stringify({
    'η αγορά': 'noun|αγορά|αγοράς|αγορά|αγορές|αγορών|αγορές',
    μιλάω: `verb|μιλάω${'|'.repeat(6)}μιλούσα${'|'.repeat(6)}μίλησα${'|'.repeat(6)}θα μιλήσω|||||`,
  }),
);
const content = { sentences: index, forms };

describe('data files', () => {
  it('reads sentences with every translation and forms in their stored order', () => {
    expect(sentences.get(4)).toEqual({ id: 4, greek: 'Βρέχει; Όχι, δεν έχει βροχή.', english: ['Is it raining?', 'No rain.'], author: '' });
    expect(forms.get(wordKey('η αγορά'))).toEqual({
      pos: 'noun',
      forms: { 'nom.sg': 'αγορά', 'gen.sg': 'αγοράς', 'acc.sg': 'αγορά', 'nom.pl': 'αγορές', 'gen.pl': 'αγορών', 'acc.pl': 'αγορές' },
    });
    expect(forms.get(wordKey('μιλάω'))?.forms).toEqual({ 'pres.1sg': 'μιλάω', 'impf.1sg': 'μιλούσα', 'aor.1sg': 'μίλησα', 'fut.1sg': 'θα μιλήσω' });
  });
});

describe('planning a lesson', () => {
  it('picks five words with sentences, including ones you are still learning and new ones with forms', () => {
    const data: MilaData = { ...EMPTY_DATA, cards: { 'course:word:ο καιρός': newCard('vocab', 'ο καιρός', 'weather', '', NOW - DAY) } };
    const plan = planLesson(groups, content, data, NOW, 7);
    expect(plan.words).toHaveLength(5);
    expect(plan.words).toContain(wordKey('ο καιρός'));
    expect(plan.words).toEqual(expect.arrayContaining([wordKey('η αγορά'), wordKey('μιλάω')]));
    expect(plan.words).not.toContain(wordKey('σπάνιος'));
  });

  it('leaves out words you know well, and picks differently with another seed', () => {
    const known: MilaData = { ...EMPTY_DATA, cards: { k: { ...newCard('vocab', 'ο καιρός', '', '', NOW + 30 * DAY), interval: 30 } } };
    const plans = [1, 2, 3, 4, 5].map((seed) => planLesson(groups, content, known, NOW, seed).words);
    expect(plans.every((words) => !words.includes(wordKey('ο καιρός')))).toBe(true);
    expect(new Set(plans.map((w) => w.join())).size).toBeGreaterThan(1);
    expect(planLesson(groups, content, known, NOW, 3)).toEqual(planLesson(groups, content, known, NOW, 3));
  });
});

describe('building a lesson', () => {
  const lesson = buildLesson({ seed: 11, words: [wordKey('η αγορά'), wordKey('μιλάω'), wordKey('ο καιρός')] }, byKey, content);

  it('shows each word in one of its sentences', () => {
    expect(lesson.words.map((w) => w.group.greek)).toEqual(['η αγορά', 'μιλάω', 'ο καιρός']);
    expect([1, 2, 8]).toContain(lesson.words[0].sentence.id);
  });

  it("drills forms other than the dictionary one, with the word's other forms as wrong answers", () => {
    expect(lesson.drills.length).toBeGreaterThan(0);
    for (const drill of lesson.drills) {
      expect(drill.options).toContain(drill.answer);
      expect(new Set(drill.options).size).toBe(drill.options.length);
      expect(Object.values(drill.forms.forms)).toEqual(expect.arrayContaining(drill.options));
      expect(drill.label).not.toMatch(/^(nominative singular|present, I)$/);
    }
    expect(lesson.drills.map((d) => d.label)).toEqual(expect.arrayContaining([expect.stringMatching(/^(past continuous|simple past|simple future), I$/)]));
  });

  it('asks about other sentences with the same words, once per translation, with it among the options', () => {
    const shown = new Set(lesson.words.map((w) => w.sentence.id));
    const answers = [...lesson.words.map((w) => w.sentence.english[0]), ...lesson.reading.map((c) => c.answer)];
    expect(new Set(answers).size).toBe(answers.length);
    for (const check of lesson.reading) {
      expect(shown.has(check.sentence.id)).toBe(false);
      expect(check.options).toContain(check.answer);
      expect(check.answer).toBe((sentences.get(check.sentence.id) as Sentence).english[0]);
    }
    expect(lesson.reading.length).toBeGreaterThan(0);
  });
});
