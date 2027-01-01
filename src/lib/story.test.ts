import { describe, expect, it } from 'vitest';
import { parseStory } from './story';

const reply = {
  title: 'Στην αγορά',
  greek: 'Η Άννα πηγαίνει στην αγορά.',
  english: 'Anna goes to the market.',
  grammar: { title: 'στην = σε + την', explanation: 'Σε joins the article.', examples: [{ greek: 'στην αγορά', english: 'to the market' }, { greek: '' }] },
  questions: [
    { question: 'Where does Anna go?', options: ['To the market', 'Home', 'To work'], answer: 0 },
    { question: 'Broken', options: ['a', 'b'], answer: 5 },
  ],
};

describe('AI stories', () => {
  it('reads a reply, even in a markdown fence, and drops broken examples and questions', () => {
    const story = parseStory('```json\n' + JSON.stringify(reply) + '\n```', 'gemini-test');
    expect(story).toMatchObject({ model: 'gemini-test', title: 'Στην αγορά', grammar: { examples: [{ greek: 'στην αγορά', english: 'to the market' }] } });
    expect(story.questions.map((q) => q.question)).toEqual(['Where does Anna go?']);
  });

  it('refuses replies that are not JSON or are missing the story', () => {
    expect(() => parseStory('Sure! Here is a story…', 'm')).toThrow(/expected format/);
    expect(() => parseStory(JSON.stringify({ ...reply, greek: '' }), 'm')).toThrow(/missing part/);
  });
});
