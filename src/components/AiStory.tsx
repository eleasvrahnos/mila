import { useState } from 'react';
import { generate } from '../lib/gemini';
import { type MilaData, updateDay } from '../lib/progress';
import { STORY_SYSTEM, type Story, parseStory, storyPrompt } from '../lib/story';
import { update, useSettings } from '../lib/storage';
import Quiz from './Quiz';
import { CALLOUT, PANEL, cx } from './styles';
import { Button, Disclosure, Feedback, PanelText } from './ui';

interface AiStoryProps {
  words: { greek: string; english: string }[];
  data: MilaData;
  today: string;
  onOpenSettings: () => void;
}

/** An optional story written by Gemini around today's words, kept for the day once it's written. */
export default function AiStory({ words, data, today, onOpenSettings }: AiStoryProps) {
  const { geminiKey, geminiModel } = useSettings();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const story = data.days[today]?.aiStory;

  if (!geminiKey) {
    return (
      <div className={cx(PANEL, 'flex flex-col items-start justify-between gap-3 p-4 sm:flex-row sm:items-center')}>
        <p className="text-[0.85rem] text-muted">Add a free Gemini key in Settings to also get a short story and a grammar point written around today's words.</p>
        <Button className="shrink-0" onClick={onOpenSettings}>
          Open settings
        </Button>
      </div>
    );
  }

  const write = async () => {
    setBusy(true);
    setError('');
    try {
      const text = await generate({ key: geminiKey, model: geminiModel, system: STORY_SYSTEM, prompt: storyPrompt(words) });
      const written = parseStory(text, geminiModel);
      await update((d) => updateDay(d, today, { aiStory: written, story: false }));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {story ? (
        <StoryView key={story.greek} story={story} onDone={() => void update((d) => updateDay(d, today, { story: true }))} />
      ) : (
        <p className="mb-3 text-[0.85rem] text-muted">A short story using today's words, with one grammar point from it. It takes a few seconds.</p>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button variant={story ? 'secondary' : 'primary'} disabled={busy || !words.length} onClick={write}>
          {busy ? 'Writing…' : story ? 'Write another story' : "Write today's story →"}
        </Button>
        {story && <span className="text-[0.76rem] text-muted">Written by {story.model}. AI can make mistakes, especially in explanations.</span>}
      </div>
      <Feedback error>{error}</Feedback>
    </>
  );
}

function StoryView({ story, onDone }: { story: Story; onDone: () => void }) {
  const [right, setRight] = useState<Set<number>>(new Set());
  return (
    <>
      <h4 lang="el" className="text-lg font-bold">
        {story.title}
      </h4>
      <div lang="el" className={cx(PANEL, 'my-3 p-4.5 text-base leading-[1.8] whitespace-pre-line sm:text-[1.05rem]')}>
        {story.greek}
      </div>
      <Disclosure summary="Show English translation">
        <PanelText>{story.english}</PanelText>
      </Disclosure>

      <div className={cx(PANEL, 'mt-4 p-4')}>
        <p className="label-caps text-accent-text">GRAMMAR POINT</p>
        <h4 className="mt-1 font-bold">{story.grammar.title}</h4>
        <p className="mt-1.5 text-[0.85rem] leading-relaxed text-muted">{story.grammar.explanation}</p>
        {story.grammar.examples.map((ex) => (
          <div key={ex.greek} className={cx(CALLOUT, 'mt-2.5 bg-card')}>
            <span lang="el">{ex.greek}</span> — {ex.english}
          </div>
        ))}
      </div>

      {story.questions.map((q, i) => (
        <Quiz
          key={q.question}
          question={q.question}
          options={q.options}
          correct={q.answer}
          retry="Look at the story and try again."
          onCorrect={() => {
            const next = new Set(right).add(i);
            setRight(next);
            if (next.size === story.questions.length) onDone();
          }}
        />
      ))}
    </>
  );
}
