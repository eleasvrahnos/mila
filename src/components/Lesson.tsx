import { type ReactNode, useState } from 'react';
import { formatShortDay } from '../lib/dates';
import { type Lesson as LessonData, newsSearchUrl } from '../lib/lessons';
import { type LessonPart, type MilaData, addCard, isKnown, setKnown, updateDay } from '../lib/progress';
import { newCard } from '../lib/review';
import { update } from '../lib/storage';
import Quiz from './Quiz';
import { Button, Chip, Disclosure, Feedback, Heading, Intro, PanelText, Section } from './ui';
import { CALLOUT, PANEL, cx } from './styles';

const PARTS: { part: LessonPart; label: string }[] = [
  { part: 'vocab', label: 'Vocabulary' },
  { part: 'grammar', label: 'Grammar' },
  { part: 'reading', label: 'Reading' },
];

function Block({ eyebrow, title, chip, children }: { eyebrow: string; title: string; chip: string; children: ReactNode }) {
  return (
    <div className="mt-5 border-t border-line pt-5">
      <Heading eyebrow={eyebrow} title={title} aside={<Chip>{chip}</Chip>} level={3} />
      {children}
    </div>
  );
}

export default function Lesson({ lesson, data, today }: { lesson: LessonData; data: MilaData; today: string }) {
  const [vocabMessage, setVocabMessage] = useState('');
  const [grammarMessage, setGrammarMessage] = useState('');
  const done = data.days[today] ?? {};
  const complete = (part: LessonPart) => void update((d) => updateDay(d, today, { [part]: true }));

  const saveVocab = async () => {
    let added = 0;
    const saved = await update((d) => {
      let next = d;
      for (const w of lesson.vocab) {
        if (isKnown(next, w.greek) || next.cards[`vocab:${w.id}`]) continue;
        next = addCard(next, `vocab:${w.id}`, newCard('vocab', w.greek, w.english, w.example.split(' — ')[0], Date.now()));
        added++;
      }
      return updateDay(next, today, { vocab: true });
    });
    setVocabMessage(
      saved
        ? `${added} new ${added === 1 ? 'word' : 'words'} added. Known words are skipped; saved words keep their review schedule.`
        : 'Words are available for this session, but could not be saved.',
    );
  };

  const saveGrammar = async () => {
    const { grammar } = lesson;
    const id = `grammar:${grammar.id}`;
    const added = !data.cards[id];
    const saved = await update((d) => addCard(d, id, newCard('grammar', grammar.question, grammar.explanation, 'Recall the pattern you learned.', Date.now())));
    setGrammarMessage(saved ? (added ? 'Pattern added to review.' : 'Already saved; its review schedule is unchanged.') : 'Pattern is available for this session, but could not be saved.');
  };

  return (
    <Section id="today">
      <Heading eyebrow="DAILY LESSON" title="Today's practice" aside={<Chip>{formatShortDay()}</Chip>} />
      <Intro>Start with the words, learn the pattern, then read without translating every word. The four starter lessons rotate daily.</Intro>

      <div className={cx(PANEL, 'p-4')}>
        <span className="label-caps text-accent-text">TODAY'S TOPIC</span>
        <h3 className="my-1 text-lg font-bold">{lesson.title}</h3>
        <p className="text-[0.85rem] text-muted">{lesson.description}</p>
      </div>
      <div className="flex flex-wrap gap-2 pt-3.5 pb-1" aria-label="Today's progress">
        {PARTS.map(({ part, label }) => (
          <span key={part} className={cx('rounded-lg border border-line bg-elev px-2.5 py-1.5 text-xs', done[part] ? 'text-accent-text' : 'text-muted')}>
            {done[part] ? '✓' : '○'} {label}
          </span>
        ))}
      </div>

      <Block eyebrow="01 / VOCABULARY" title="Words in context" chip="3 WORDS">
        <p className="my-2 mb-3.5 text-[0.85rem] text-muted">Try to recall each meaning before opening it. Mark familiar words as known to exclude them from review.</p>
        <div className="mb-3.5 grid gap-2">
          {lesson.vocab.map((w) => {
            const known = isKnown(data, w.greek);
            return (
              <div key={w.id} className="flex flex-wrap items-start gap-2 sm:flex-nowrap">
                <Disclosure
                  className="my-0! min-w-0 basis-full sm:basis-auto sm:flex-1"
                  summaryLang="el"
                  summary={
                    <>
                      <span className="text-base">{w.greek}</span>
                      <span lang="en" className="float-right pt-1 text-[0.68rem] text-muted">
                        REVEAL MEANING +
                      </span>
                    </>
                  }
                >
                  <PanelText>
                    {w.english} · {w.example}
                  </PanelText>
                  <a className="mx-3.5 mb-3 inline-block text-[0.8rem] font-semibold" href={newsSearchUrl(w.greek)} target="_blank" rel="noopener noreferrer">
                    Search this word on ERT News ↗
                  </a>
                </Disclosure>
                <Button
                  className={cx('shrink-0', known && 'border-accent! text-accent-text!')}
                  aria-pressed={known}
                  aria-label={`Mark ${w.greek} as known`}
                  onClick={() => {
                    setVocabMessage('');
                    void update((d) => setKnown(d, w.greek, !known));
                  }}
                >
                  {known ? 'Known ✓' : 'Mark known'}
                </Button>
              </div>
            );
          })}
        </div>
        <Button onClick={saveVocab}>Save these words for review →</Button>
        <Feedback>{vocabMessage}</Feedback>
      </Block>

      <Block eyebrow="02 / GRAMMAR" title={lesson.grammar.title} chip="ONE PATTERN">
        <p className="my-2.5 text-[0.85rem] leading-relaxed text-muted">{lesson.grammar.text}</p>
        <div className={cx(CALLOUT, 'bg-input')}>{lesson.grammar.example}</div>
        <Quiz key={`grammar-${lesson.id}`} quiz={lesson.grammar} retry="Look at the example and try again." onCorrect={() => complete('grammar')} />
        <Button variant="text" onClick={saveGrammar}>
          + Save this pattern for review
        </Button>
        <Feedback className="mt-0">{grammarMessage}</Feedback>
      </Block>

      <Block eyebrow="03 / READING" title={lesson.reading.title} chip="ORIGINAL PRACTICE TEXT">
        <p className="my-2 mb-3.5 text-[0.85rem] text-muted">Read for the main idea first. Use the hint, then check the translation if you need it.</p>
        <div lang="el" className={cx(PANEL, 'my-4 p-4.5 text-base leading-[1.8] sm:text-[1.1rem]')}>
          {lesson.reading.passage}
        </div>
        <Disclosure summary="Give me a hint">
          <PanelText>{lesson.reading.hint}</PanelText>
        </Disclosure>
        <Disclosure summary="Show English translation">
          <PanelText>{lesson.reading.translation}</PanelText>
        </Disclosure>
        <Quiz key={`reading-${lesson.id}`} quiz={lesson.reading} retry="Look at the passage and try again." onCorrect={() => complete('reading')} />
      </Block>
    </Section>
  );
}
