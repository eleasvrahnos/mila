import { type ReactNode, useEffect, useEffectEvent, useMemo, useState } from 'react';
import { formatShortDay } from '../lib/dates';
import { type Lesson as LessonData, type LessonPlan, buildLesson, newsSearchUrl, planLesson } from '../lib/lesson';
import { type WordGroup, groupEntries, meaningOf } from '../lib/practice';
import { type LessonPart, type MilaData, addCard, cardIdsFor, knowWord, updateDay } from '../lib/progress';
import { EASY_DAYS, newCard } from '../lib/review';
import { tatoebaUrl } from '../lib/sentences';
import { update, useSettings } from '../lib/storage';
import { useContent } from '../lib/useContent';
import AiStory from './AiStory';
import FormsTable from './FormsTable';
import Quiz from './Quiz';
import { PANEL, cx } from './styles';
import { Button, Chip, Feedback, Heading, Intro, Section } from './ui';

const newSeed = () => Math.floor(Math.random() * 2 ** 31);

function Block({ eyebrow, title, chip, children }: { eyebrow: string; title: string; chip: string; children: ReactNode }) {
  return (
    <div className="mt-5 border-t border-line pt-5">
      <Heading eyebrow={eyebrow} title={title} aside={<Chip>{chip}</Chip>} level={3} />
      {children}
    </div>
  );
}

interface LessonProps {
  data: MilaData;
  today: string;
  onOpenSettings: () => void;
}

export default function Lesson({ data, today, onOpenSettings }: LessonProps) {
  const { content, failed } = useContent();
  const { geminiKey } = useSettings();
  const groups = useMemo(() => (content ? groupEntries(content.courses, 'all') : []), [content]);
  const byKey = useMemo(() => new Map(groups.map((g) => [g.key, g])), [groups]);
  const day = data.days[today] ?? {};
  const plan = day.lesson;
  const lesson = useMemo(() => (content && plan ? buildLesson(plan, byKey, content) : null), [content, plan, byKey]);

  const newPlan = (d: MilaData): LessonPlan => planLesson(groups, content!, d, Date.now(), newSeed());

  // Picks today's words once the content has loaded, and keeps them for the day.
  const needsPlan = Boolean(content) && !plan;
  const makePlan = useEffectEvent(() => void update((d) => (d.days[today]?.lesson ? d : updateDay(d, today, { lesson: newPlan(d) }))));
  useEffect(() => {
    if (needsPlan) makePlan();
  }, [needsPlan]);

  const newLesson = () =>
    void update((d) => updateDay(d, today, { lesson: newPlan(d), vocab: false, grammar: false, reading: false, story: false, aiStory: undefined }));

  const parts: { part: LessonPart; label: string }[] = [
    { part: 'vocab', label: 'Words' },
    { part: 'grammar', label: 'Word forms' },
    { part: 'reading', label: 'Reading' },
    ...(geminiKey ? [{ part: 'story' as const, label: 'AI story' }] : []),
  ];

  return (
    <Section id="today">
      <Heading eyebrow="DAILY LESSON" title="Today's practice" aside={<Chip>{formatShortDay()}</Chip>} />
      <Intro>
        Five words from your deck and the courses, in real sentences from Tatoeba, with their forms from Wiktionary. A new set every day, or whenever you
        want one.
      </Intro>

      {failed ? (
        <p role="alert" className="rounded-[10px] border border-warn-line bg-warn-bg p-3 text-[0.85rem] text-warn-text">
          The lesson couldn't be loaded. Check your connection and reload the page.
        </p>
      ) : !lesson || !plan ? (
        <p className="py-6 text-center text-[0.85rem] text-muted">Putting today's lesson together…</p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2" aria-label="Today's progress">
            {parts.map(({ part, label }) => (
              <span key={part} className={cx('rounded-lg border border-line bg-elev px-2.5 py-1.5 text-xs', day[part] ? 'text-accent-text' : 'text-muted')}>
                {day[part] ? '✓' : '○'} {label}
              </span>
            ))}
            <Button variant="text" className="ml-auto py-1.5" onClick={newLesson}>
              ↻ New lesson
            </Button>
          </div>
          <LessonBody key={plan.seed} lesson={lesson} data={data} today={today} onOpenSettings={onOpenSettings} />
        </>
      )}
    </Section>
  );
}

function LessonBody({ lesson, data, today, onOpenSettings }: { lesson: LessonData; data: MilaData; today: string; onOpenSettings: () => void }) {
  const [vocabMessage, setVocabMessage] = useState('');
  const [drillsRight, setDrillsRight] = useState<Set<number>>(new Set());
  const [readingRight, setReadingRight] = useState<Set<number>>(new Set());
  const complete = (part: LessonPart) => void update((d) => updateDay(d, today, { [part]: true }));

  const saveWords = async () => {
    let added = 0;
    const saved = await update((d) => {
      let next = d;
      for (const { group } of lesson.words) {
        if (cardIdsFor(next, group.greek).length) continue;
        const { answer, hint } = meaningOf(group);
        next = addCard(next, `course:${group.key}`, newCard('vocab', group.greek, answer, hint, Date.now()));
        added++;
      }
      return updateDay(next, today, { vocab: true });
    });
    setVocabMessage(
      saved
        ? `${added} new ${added === 1 ? 'word' : 'words'} added. Words you've already saved keep their review schedule.`
        : 'Words are available for this session, but could not be saved.',
    );
  };

  const know = (group: WordGroup) => {
    void update((d) => knowWord(d, group.greek, Date.now(), { id: `course:${group.key}`, meaning: meaningOf(group) }));
    setVocabMessage(`${group.greek} comes back for review in ${EASY_DAYS} days or more.`);
  };

  /** Marks a part done once every question in it has been answered right. */
  const answeredRight = (right: Set<number>, setRight: (s: Set<number>) => void, i: number, total: number, part: LessonPart) => {
    const next = new Set(right).add(i);
    setRight(next);
    if (next.size === total) complete(part);
  };

  return (
    <>
      <Block eyebrow="01 / WORDS" title="Words in context" chip={`${lesson.words.length} WORDS`}>
        <p className="my-2 mb-3.5 text-[0.85rem] text-muted">Read each sentence and guess the word's meaning before you open it.</p>
        <div className="mb-3.5 grid gap-2">
          {lesson.words.map(({ group, sentence }) => {
            const known = cardIdsFor(data, group.greek).some((id) => data.cards[id].interval >= EASY_DAYS);
            return (
              <div key={group.key} className={cx(PANEL, 'p-3.5')}>
                <div className="flex items-start justify-between gap-3">
                  <span lang="el" className="text-base font-semibold">
                    {group.greek}
                  </span>
                  <Button
                    className={cx('shrink-0 px-2.5 py-1.5 text-xs', known && 'border-accent! text-accent-text! opacity-100!')}
                    disabled={known}
                    aria-label={known ? `${group.greek} is known` : `I know ${group.greek}`}
                    onClick={() => know(group)}
                  >
                    {known ? 'Known ✓' : 'I know this'}
                  </Button>
                </div>
                <p lang="el" className="mt-1.5 text-[0.95rem] leading-relaxed">
                  {sentence.greek}
                </p>
                <details className="mt-2">
                  <summary className="text-[0.8rem] font-semibold text-accent-text">Show meaning</summary>
                  <div className="mt-2 grid gap-1 text-[0.85rem] text-muted">
                    <p>
                      <span lang="el" className="text-text">
                        {group.greek}
                      </span>
                      : {group.definitions.join(' · ')}
                    </p>
                    <p>“{sentence.english[0]}”</p>
                    <p className="text-[0.76rem]">
                      <a href={tatoebaUrl(sentence.id)} target="_blank" rel="noopener noreferrer">
                        Tatoeba #{sentence.id}
                        {sentence.author && ` by ${sentence.author}`} ↗
                      </a>
                      {' · '}
                      <a href={newsSearchUrl(group.greek)} target="_blank" rel="noopener noreferrer">
                        Search ERT News ↗
                      </a>
                    </p>
                  </div>
                </details>
              </div>
            );
          })}
        </div>
        <Button onClick={saveWords}>Save these words for review →</Button>
        <Feedback>{vocabMessage}</Feedback>
      </Block>

      <Block eyebrow="02 / WORD FORMS" title="Word forms" chip="FROM WIKTIONARY">
        {lesson.drills.length ? (
          <>
            <p className="my-2 text-[0.85rem] text-muted">Greek words change their endings. Pick the right form of each word.</p>
            {lesson.drills.map((drill, i) => (
              <Quiz
                key={`${drill.word}:${drill.label}`}
                question={
                  <>
                    <span lang="el">{drill.word}</span>: {drill.label}?
                  </>
                }
                options={drill.options}
                correct={drill.options.indexOf(drill.answer)}
                optionLang="el"
                retry="Look at the other forms and try again."
                explanation={
                  <details className="mt-1 text-text">
                    <summary className="text-accent-text">
                      All forms of <span lang="el">{drill.word}</span>
                    </summary>
                    <FormsTable forms={drill.forms} />
                  </details>
                }
                onCorrect={() => answeredRight(drillsRight, setDrillsRight, i, lesson.drills.length, 'grammar')}
              />
            ))}
          </>
        ) : (
          <p className="my-2 text-[0.85rem] text-muted">None of today's words have forms listed on Wiktionary. Try a new lesson for some.</p>
        )}
      </Block>

      <Block eyebrow="03 / READING" title="What does it mean?" chip="REAL SENTENCES">
        {lesson.reading.length ? (
          <>
            <p className="my-2 text-[0.85rem] text-muted">More sentences with today's words. Read each one, then pick its translation.</p>
            {lesson.reading.map((check, i) => (
              <Quiz
                key={check.sentence.id}
                question={
                  <p lang="el" className="text-base font-normal">
                    {check.sentence.greek}
                  </p>
                }
                options={check.options}
                correct={check.options.indexOf(check.answer)}
                retry="Read it again and try another."
                explanation={
                  <a href={tatoebaUrl(check.sentence.id)} target="_blank" rel="noopener noreferrer">
                    Tatoeba #{check.sentence.id} ↗
                  </a>
                }
                onCorrect={() => answeredRight(readingRight, setReadingRight, i, lesson.reading.length, 'reading')}
              />
            ))}
          </>
        ) : (
          <p className="my-2 text-[0.85rem] text-muted">Today's words don't have more sentences on Tatoeba. Try a new lesson for some.</p>
        )}
      </Block>

      <Block eyebrow="04 / STORY" title="A story with these words" chip="OPTIONAL · AI">
        <div className="mt-3">
          <AiStory
            words={lesson.words.map(({ group }) => ({ greek: group.greek, english: group.definitions.join('; ') }))}
            data={data}
            today={today}
            onOpenSettings={onOpenSettings}
          />
        </div>
      </Block>
    </>
  );
}
