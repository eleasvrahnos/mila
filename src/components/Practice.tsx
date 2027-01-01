import { type FormEvent, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { COURSES } from '../lib/courses';
import {
  type Answer,
  DAILY_GOAL,
  DIRECTIONS,
  type Direction,
  MODES,
  type Mode,
  POINTS,
  type PracticeItem,
  RECENT_LIMIT,
  ROUND_LENGTHS,
  choicesFor,
  expectedAnswers,
  groupEntries,
  level,
  nextItem,
  pickDirection,
  pickMode,
  promptFor,
  recordAnswer,
} from '../lib/practice';
import { type MilaData, gameAnswersOn } from '../lib/progress';
import { type Card, formatWait, waitAfter } from '../lib/review';
import { sentencesFor } from '../lib/sentences';
import { speakGreek, stopSpeaking } from '../lib/speech';
import { type Settings, update, updateSettings, useSettings } from '../lib/storage';
import { useContent } from '../lib/useContent';
import { INPUT, PANEL, cx } from './styles';
import { Button, type ButtonVariant, Feedback, FieldLabel, Heading, Intro, Section } from './ui';

interface Question {
  item: PracticeItem;
  mode: Mode;
  direction: Direction;
  choices: string[];
  /** What you answered: undefined while you're answering, null once you said you didn't know it. */
  answer?: string | null;
  /** How long until it comes back, once you said you didn't know it. */
  wait?: number;
}

interface Result {
  item: PracticeItem;
  answer: Answer;
  points: number;
  /** How long until it comes back. Undefined when its schedule didn't change. */
  wait?: number;
}

interface Round {
  length: number;
  results: Result[];
  /** Null once the round is over. */
  question: Question | null;
  /** Why it stopped early, if it did. */
  note?: string;
}

const KIND: Record<Mode, string> = { choice: 'QUICK CHOICE', typing: 'TYPE THE ANSWER', listening: 'LISTEN & TRANSLATE' };
const DIRECTION_LABEL: Record<Direction, string> = { 'el-en': 'GREEK → ENGLISH', 'en-el': 'ENGLISH → GREEK' };
const LAST_LABEL: Record<Answer, string> = { again: 'Missed', good: 'Got it', easy: 'Already known' };

function instruction(mode: Mode, direction: Direction): string {
  if (mode === 'listening') return 'Listen to the sentence and translate it into English.';
  if (mode === 'choice') return direction === 'el-en' ? 'Which meaning is listed in this course?' : 'Which Greek word is listed for this meaning?';
  return direction === 'el-en' ? 'Translate this word or phrase into English.' : 'Write this in Greek.';
}

const lang = (direction: Direction, side: 'prompt' | 'answer') => ((direction === 'el-en') === (side === 'prompt') ? 'el' : 'en');

export default function Practice({ data, today }: { data: MilaData; today: string }) {
  const settings = useSettings();
  const [round, setRound] = useState<Round | null>(null);
  const [last, setLast] = useState<{ text: string; answer: Answer; wait?: number } | null>(null);
  const [combo, setCombo] = useState(0);
  const { content, failed: loadFailed } = useContent();
  const recent = useRef<string[]>([]);
  const groups = useMemo(() => (content ? groupEntries(content.courses, settings.courseId) : []), [content, settings.courseId]);
  const sentences = useMemo(() => (content ? sentencesFor(content.sentences, groups.map((g) => g.key)) : []), [content, groups]);

  const answered = gameAnswersOn(data, today);
  const stats = data.gameStats;
  const question = round?.question ?? null;

  /** The round with its next question, or over once it has all its answers. */
  const ask = (base: Round, latest: MilaData): Round => {
    if (base.results.length >= base.length) return { ...base, question: null };
    const mode = pickMode(settings.mode);
    const direction = pickDirection(settings.direction, mode);
    const item = nextItem(mode, groups, sentences, latest, recent.current, Date.now());
    if (!item) return { ...base, question: null, note: 'There are no words in this course to ask about.' };
    const choices = mode === 'choice' ? choicesFor(item, groups, direction) : [];
    if (mode === 'choice' && choices.length < 2) {
      return { ...base, question: null, note: 'This course has too few words for quick choice. Choose another course or mode.' };
    }
    recent.current = [...recent.current, item.key].slice(-RECENT_LIMIT);
    return { ...base, question: { item, mode, direction, choices } };
  };

  /** Scores the current question. `update` applies the change before it saves, so `out` is set by the time it returns. */
  const record = (item: PracticeItem, answer: Answer) => {
    const now = Date.now();
    let out: { data: MilaData; points: number; scheduled?: Card } = { data, points: POINTS[answer] };
    void update((d) => (out = recordAnswer(d, item, answer, now, today)).data);
    setCombo((c) => (answer === 'again' ? 0 : c + 1));
    const result: Result = { item, answer, points: out.points, wait: out.scheduled && out.scheduled.due - now };
    return { latest: out.data, result };
  };

  const start = () => {
    setCombo(0);
    setLast(null);
    setRound(ask({ length: settings.roundLength, results: [], question: null }, data));
  };

  /** "I got it", "I missed it" and "I already know this" go straight on to the next question. */
  const scoreAndGoOn = (answer: Answer) => {
    if (!round || !question) return;
    const { latest, result } = record(question.item, answer);
    setLast({ text: question.item.greek, answer, wait: result.wait });
    setRound(ask({ ...round, results: [...round.results, result] }, latest));
  };

  /** "I don't know this" shows the answer first. */
  const dontKnow = () => {
    if (!round || !question) return;
    const { result } = record(question.item, 'again');
    setLast(null);
    setRound({ ...round, results: [...round.results, result], question: { ...question, answer: null, wait: result.wait } });
  };

  const change = (patch: Partial<Settings>) => {
    recent.current = [];
    updateSettings(patch);
  };

  return (
    <Section id="play" className="border-[#50683a]">
      <Heading
        eyebrow="PRACTICE ROUNDS"
        title="One more round?"
        aside={<span className="shrink-0 rounded-lg border border-[#587b36] bg-[#3a5127] px-2.5 py-1.5 text-xs font-bold text-[#d7edbe]">LEVEL {level(stats)}</span>}
      />
      <Intro>
        Rounds of course words and listening, both ways. Words you don't know come back within minutes; words you know come back less and less often, like
        Anki.
      </Intro>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-[minmax(0,1fr)_92px_92px]">
        <div className={cx(PANEL, 'col-span-2 p-3 sm:col-span-1')}>
          <div className="flex justify-between gap-2.5 text-[0.8rem]">
            <strong>Today's goal</strong>
            <span className="font-bold text-accent-text">
              {answered} / {DAILY_GOAL}
            </span>
          </div>
          <progress className="my-2 block h-[7px] w-full accent-accent" value={Math.min(answered, DAILY_GOAL)} max={DAILY_GOAL} aria-label="Today's practice goal" />
          <p className="text-[0.72rem] text-muted">
            {answered >= DAILY_GOAL ? 'Goal complete! Keep playing or take a break.' : "10 answers is a great start. Keep going if you'd like."}
          </p>
        </div>
        <Stat value={stats.xp} label="total XP" />
        <Stat value={combo} label="combo" />
      </div>

      {loadFailed && (
        <p role="alert" className="mt-4 rounded-[10px] border border-warn-line bg-warn-bg p-3 text-[0.85rem] text-warn-text">
          The course words couldn't be loaded. Check your connection and reload the page.
        </p>
      )}

      {round && question ? (
        <QuestionCard
          key={`${round.results.length}:${question.item.key}`}
          question={question}
          number={round.results.length + (question.answer === null ? 0 : 1)}
          length={round.length}
          last={last}
          onAnswer={(answer) => {
            setLast(null);
            setRound({ ...round, question: { ...question, answer } });
          }}
          onScore={scoreAndGoOn}
          onDontKnow={dontKnow}
          onNext={() => setRound(ask(round, data))}
          onEnd={() => setRound({ ...round, question: null })}
        />
      ) : (
        <>
          <div className="my-4 grid gap-2.5 sm:grid-cols-2">
            <Select id="practice-course" label="COURSE" value={settings.courseId} onChange={(courseId) => change({ courseId })}>
              <option value="all">All courses</option>
              {COURSES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title} · {c.author}
                </option>
              ))}
            </Select>
            <Select id="practice-mode" label="PRACTICE MODE" value={settings.mode} onChange={(mode) => change({ mode: mode as Settings['mode'] })}>
              {MODES.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </Select>
            <Select id="practice-direction" label="DIRECTION" value={settings.direction} onChange={(direction) => change({ direction: direction as Settings['direction'] })}>
              {DIRECTIONS.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.label}
                </option>
              ))}
            </Select>
            <Select id="practice-length" label="QUESTIONS PER ROUND" value={String(settings.roundLength)} onChange={(n) => change({ roundLength: Number(n) })}>
              {ROUND_LENGTHS.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </Select>
          </div>
          <div className={cx(PANEL, 'flex flex-col items-start justify-between gap-3.5 p-4.5 sm:flex-row sm:items-center')}>
            {round?.results.length ? (
              <Summary round={round} />
            ) : (
              <div>
                <h3 className="font-bold">{round?.note ? 'Nothing to practice' : 'Ready when you are'}</h3>
                <p className="mt-1 text-[0.76rem] text-muted">{round?.note ?? 'Earn XP as you go. No timer, no lost streaks.'}</p>
              </div>
            )}
            <Button variant="primary" className="shrink-0" disabled={!content} onClick={start}>
              {!content && !loadFailed ? 'Loading words…' : round?.results.length ? 'Play another round →' : 'Start a round →'}
            </Button>
          </div>
        </>
      )}

      <p className="mt-3 text-[0.76rem] leading-normal text-muted">
        Course translations may have alternatives or mistakes, so you decide whether your answer counts. Audio uses your device's Greek voice.
      </p>
    </Section>
  );
}

function Summary({ round }: { round: Round }) {
  const { results, length } = round;
  const right = results.filter((r) => r.answer !== 'again').length;
  const xp = results.reduce((sum, r) => sum + r.points, 0);
  const missed = [...new Set(results.filter((r) => r.answer === 'again').map((r) => r.item.greek))];
  return (
    <div className="min-w-0">
      <h3 className="font-bold">{results.length < length ? 'Round ended' : 'Round complete'}</h3>
      <p className="mt-1 text-[0.85rem]">
        {right} of {results.length} right · <span className="font-semibold text-accent-text">+{xp} XP</span>
      </p>
      {round.note && <p className="mt-1 text-[0.76rem] text-muted">{round.note}</p>}
      {missed.length > 0 && (
        <p className="mt-2 text-[0.8rem] text-muted">
          Coming back soon:{' '}
          <span lang="el" className="text-text">
            {missed.join(' · ')}
          </span>
        </p>
      )}
    </div>
  );
}

interface QuestionCardProps {
  question: Question;
  number: number;
  length: number;
  last: { text: string; answer: Answer; wait?: number } | null;
  onAnswer: (answer: string) => void;
  onScore: (answer: Answer) => void;
  onDontKnow: () => void;
  onNext: () => void;
  onEnd: () => void;
}

function QuestionCard({ question, number, length, last, onAnswer, onScore, onDontKnow, onNext, onEnd }: QuestionCardProps) {
  const { item, mode, direction, answer } = question;
  const [typed, setTyped] = useState('');
  const [typedError, setTypedError] = useState('');
  const [audioStatus, setAudioStatus] = useState('');
  useEffect(() => stopSpeaking, []);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!typed.trim()) return setTypedError("Type your answer first, or choose “I don't know this”.");
    onAnswer(typed.trim());
  };

  const play = () => setAudioStatus(speakGreek(item.greek, setAudioStatus) ?? '');
  const isLast = number >= length;

  return (
    <div className={cx(PANEL, 'mt-4 p-4.5')}>
      <div className="flex items-center gap-3">
        <span className="label-caps whitespace-nowrap text-muted">
          QUESTION {number} OF {length}
        </span>
        <progress className="h-[5px] min-w-0 flex-1 accent-accent" value={number - (answer === undefined ? 1 : 0)} max={length} aria-label="Round progress" />
        <Button variant="text" className="py-0 text-muted!" onClick={onEnd}>
          End round
        </Button>
      </div>
      {last && (
        <p className="mt-2 text-[0.76rem] text-muted">
          {LAST_LABEL[last.answer]}:{' '}
          <span lang="el" className="text-text">
            {last.text}
          </span>{' '}
          · {last.wait === undefined ? 'practiced early, schedule unchanged' : `back in ${formatWait(last.wait)}`}
        </p>
      )}

      <div className="mt-4 flex items-center justify-between gap-2.5">
        <span className="label-caps text-accent-text">
          {KIND[mode]} · {DIRECTION_LABEL[direction]}
        </span>
        <span className="label-caps shrink-0 rounded-[7px] border border-line bg-elev px-2 py-1 text-muted">
          {item.ahead ? 'PRACTICE AHEAD' : item.card ? 'REVIEW' : 'NEW'}
        </span>
      </div>
      <p className="mt-3 mb-2 text-[0.85rem] text-muted">{instruction(mode, direction)}</p>
      <h3 className="text-xl font-bold wrap-anywhere sm:text-2xl" lang={mode === 'listening' ? 'en' : lang(direction, 'prompt')}>
        {mode === 'listening' ? 'What did you hear?' : promptFor(item, direction)}
      </h3>
      <p className="mt-1 mb-4 text-[0.76rem] text-muted">{item.kind === 'word' ? item.sources.join(' · ') : 'A real sentence from Tatoeba'}</p>

      {mode === 'listening' && (
        <>
          <Button onClick={play}>▶ Play Greek audio</Button>
          <Feedback>{audioStatus}</Feedback>
        </>
      )}

      {answer === undefined ? (
        <>
          {mode === 'choice' ? (
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {question.choices.map((option) => (
                <button
                  key={option}
                  type="button"
                  lang={lang(direction, 'answer')}
                  onClick={() => onAnswer(option)}
                  className="rounded-[10px] border border-line bg-elev p-3 text-left text-[0.85rem] wrap-anywhere hover:border-accent-text"
                >
                  {option}
                </button>
              ))}
            </div>
          ) : (
            <form className="mt-4" onSubmit={submit}>
              <FieldLabel htmlFor="practice-answer">{direction === 'el-en' ? 'YOUR ENGLISH TRANSLATION' : 'YOUR GREEK'}</FieldLabel>
              <input
                id="practice-answer"
                className={INPUT}
                type="text"
                lang={lang(direction, 'answer')}
                autoComplete="off"
                autoFocus
                placeholder={direction === 'el-en' ? 'Type what you understood' : 'Type the Greek word or phrase'}
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
              />
              <Button type="submit" variant="primary" className="mt-2.5">
                Check answer
              </Button>
              <Feedback error>{typedError}</Feedback>
            </form>
          )}

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            <WaitButton variant="warn" label="? I don't know this" wait={waitAfter(item.card, 'again')} onClick={onDontKnow} />
            {item.kind === 'word' && (
              <WaitButton variant="text" className="ml-auto px-3.5" label="✓ I already know this" wait={waitAfter(item.card, 'easy')} onClick={() => onScore('easy')} />
            )}
          </div>
        </>
      ) : (
        <>
          <Compare question={question} />
          {answer === null ? (
            <>
              <p className="mt-3 text-[0.85rem] text-warn-text">Added to your reviews. It comes back in {formatWait(question.wait ?? 0)}.</p>
              <Button variant="primary" className="mt-3" onClick={onNext}>
                {isLast ? 'See results →' : 'Next question →'}
              </Button>
            </>
          ) : (
            <>
              <p className="mt-4 mb-2 text-[0.85rem] font-semibold">Did you get it?</p>
              <div className="grid grid-cols-2 gap-2">
                <WaitButton label="I missed it" wait={waitAfter(item.card, 'again')} onClick={() => onScore('again')} />
                <WaitButton
                  variant="primary"
                  label="I got it"
                  wait={item.ahead ? undefined : waitAfter(item.card, 'good')}
                  onClick={() => onScore('good')}
                />
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}

/** A button that says when the word comes back if you pick it, like Anki's. */
function WaitButton({
  label,
  wait,
  onClick,
  variant = 'secondary',
  className,
}: {
  label: string;
  wait?: number;
  onClick: () => void;
  variant?: ButtonVariant;
  className?: string;
}) {
  return (
    <Button variant={variant} className={cx('flex-col', className)} onClick={onClick}>
      {label}
      <small className={cx('mt-0.5 text-[0.7rem] font-normal', variant === 'primary' ? 'text-white/80' : 'opacity-75')}>
        {wait === undefined ? 'schedule unchanged' : `back in ${formatWait(wait)}`}
      </small>
    </Button>
  );
}

/** Your answer next to the course's, so you can judge it. */
function Compare({ question }: { question: Question }) {
  const { item, mode, direction, answer } = question;
  const answerLang = lang(direction, 'answer');
  return (
    <>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <div className="min-w-0 rounded-[10px] border border-line bg-card p-3">
          <p className="label-caps mb-1 text-muted">YOUR ANSWER</p>
          {answer ? (
            <p lang={answerLang} className="wrap-anywhere">
              {answer}
            </p>
          ) : (
            <p className="text-[0.9rem] text-muted italic">You didn't know this</p>
          )}
        </div>
        <div className="min-w-0 rounded-[10px] border border-accent/60 bg-card p-3">
          <p className="label-caps mb-1 text-accent-text">{item.kind === 'sentence' ? 'TRANSLATION' : 'COURSE ANSWER'}</p>
          {expectedAnswers(item, direction).map((a) => (
            <p key={a} lang={answerLang} className="wrap-anywhere">
              {a}
            </p>
          ))}
        </div>
      </div>
      {mode === 'listening' && (
        <p className="mt-3 text-[0.85rem] text-muted">
          You heard:{' '}
          <span lang="el" className="text-text">
            {item.greek}
          </span>
          {item.link && (
            <>
              {' · '}
              <a href={item.link} target="_blank" rel="noopener noreferrer" className="text-[0.76rem]">
                {item.sources.join(' · ')} ↗
              </a>
            </>
          )}
        </p>
      )}
    </>
  );
}

function Select({ id, label, value, onChange, children }: { id: string; label: string; value: string; onChange: (value: string) => void; children: ReactNode }) {
  return (
    <div>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <select id={id} className={cx(INPUT, 'text-[0.85rem]')} value={value} onChange={(e) => onChange(e.target.value)}>
        {children}
      </select>
    </div>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className={cx(PANEL, 'p-3')}>
      <strong className="block text-xl">{value}</strong>
      <span className="block text-[0.7rem] text-muted">{label}</span>
    </div>
  );
}
