/** A short story written by AI around a lesson's words, with one grammar point from it and questions on it. */
export interface Story {
  model: string;
  title: string;
  greek: string;
  english: string;
  grammar: { title: string; explanation: string; examples: { greek: string; english: string }[] };
  questions: { question: string; options: string[]; answer: number }[];
}

export const STORY_SYSTEM =
  'You write short graded reading practice in Modern Greek for an English-speaking adult learner at about CEFR A2 to B1. ' +
  'Use natural, correct, everyday Modern Greek with monotonic accents. Reply with JSON only, without markdown.';

export function storyPrompt(words: { greek: string; english: string }[]): string {
  return [
    'Write a short story of 5 to 8 sentences that uses each of these words at least once, in whatever form fits:',
    ...words.map((w) => `- ${w.greek} (${w.english})`),
    '',
    'Then pick one grammar point the story actually uses, and explain it briefly in English for the learner.',
    'Reply with exactly this JSON shape:',
    '{"title": "a Greek title", "greek": "the story", "english": "a faithful English translation", ' +
      '"grammar": {"title": "the grammar point, in English", "explanation": "2 to 4 sentences in English", ' +
      '"examples": [{"greek": "a sentence from the story that uses it", "english": "its translation"}]}, ' +
      '"questions": [{"question": "a comprehension question in English", "options": ["answer", "answer", "answer"], "answer": 0}]}',
    'Give 1 to 3 examples and 3 questions, each with 3 short options and the index of the right one.',
  ].join('\n');
}

const isText = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';

/** Reads the model's reply, allowing a ```json fence around it. Throws if it isn't a complete story. */
export function parseStory(text: string, model: string): Story {
  const json = text.replace(/^\s*```(?:json)?\s*/i, '').replace(/\s*```\s*$/, '');
  let raw: Record<string, unknown>;
  try {
    raw = JSON.parse(json);
  } catch {
    throw new Error("The AI's reply wasn't in the expected format. Try again.");
  }
  const grammar = raw.grammar as Record<string, unknown> | undefined;
  const examples = Array.isArray(grammar?.examples) ? (grammar.examples as Record<string, unknown>[]) : [];
  const questions = Array.isArray(raw.questions) ? (raw.questions as Record<string, unknown>[]) : [];
  const story: Story = {
    model,
    title: String(raw.title ?? ''),
    greek: String(raw.greek ?? ''),
    english: String(raw.english ?? ''),
    grammar: {
      title: String(grammar?.title ?? ''),
      explanation: String(grammar?.explanation ?? ''),
      examples: examples.filter((e) => isText(e?.greek) && isText(e?.english)).map((e) => ({ greek: String(e.greek), english: String(e.english) })),
    },
    questions: questions
      .filter((q) => isText(q?.question) && Array.isArray(q.options) && q.options.length >= 2 && q.options.every(isText))
      .filter((q) => Number.isInteger(q.answer) && (q.answer as number) >= 0 && (q.answer as number) < (q.options as string[]).length)
      .map((q) => ({ question: String(q.question), options: (q.options as string[]).map(String), answer: q.answer as number })),
  };
  if (![story.title, story.greek, story.english, story.grammar.title, story.grammar.explanation].every(isText)) {
    throw new Error("The AI's reply was missing part of the story. Try again.");
  }
  return story;
}
