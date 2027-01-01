import { type FormEvent, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { COURSES, type Course, loadCourses } from '../lib/courses';
import { type MilaData, gameAnswersOn, isKnown, setKnown } from '../lib/progress';
import {
  DAILY_GOAL,
  MODES,
  type Mode,
  type ModeSetting,
  type PracticeItem,
  RECENT_LIMIT,
  choicesFor,
  groupEntries,
  level,
  modeForRound,
  nextItem,
  recordAnswer,
} from '../lib/practice';
import { speakGreek, stopSpeaking } from '../lib/speech';
import { update } from '../lib/storage';
import { Button, Feedback, FieldLabel, Heading, Intro, Section } from './ui';
import { CALLOUT, INPUT, PANEL, cx } from './styles';

interface Round {
  item: PracticeItem;
  mode: Mode;
  choices: string[];
  picked: string | null;
  /** The listed meanings are showing. */
  revealed: boolean;
  result: { correct: boolean; points: number; ahead: boolean } | null;
}

const KIND: Record<Mode, string> = { choice: 'QUICK CHOICE', typing: 'TYPE THE MEANING', listening: 'LISTEN & TRANSLATE' };
const INSTRUCTION: Record<Mode, string> = {
  choice: 'Which meaning is listed in this course?',
  typing: 'Translate this word or phrase into English.',
  listening: 'Listen to the sentence and translate it into English.',
};
const READY = { title: 'Ready when you are', text: 'Earn XP as you go. No timer, no lost streaks.' };

export default function Practice({ data, today }: { data: MilaData; today: string }) {
  const [courseId, setCourseId] = useState('all');
  const [modeSetting, setModeSetting] = useState<ModeSetting>('mixed');
  const [start, setStart] = useState(READY);
  const [round, setRound] = useState<Round | null>(null);
  const [answer, setAnswer] = useState('');
  const [answerError, setAnswerError] = useState('');
  const [audioStatus, setAudioStatus] = useState('');
  const [combo, setCombo] = useState(0);
  const recent = useRef<string[]>([]);
  const roundNumber = useRef(0);
  /** The sentence being read aloud, so an error from an earlier one isn't shown. */
  const speaking = useRef<string | null>(null);
  const [courses, setCourses] = useState<Course[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  useEffect(() => {
    loadCourses()
      .then(setCourses)
      .catch(() => setLoadFailed(true));
  }, []);
  const groups = useMemo(() => (courses ? groupEntries(courses, courseId) : []), [courses, courseId]);

  const answered = gameAnswersOn(data, today);
  const stats = data.gameStats;

  const stop = (message = READY) => {
    stopSpeaking();
    speaking.current = null;
    setRound(null);
    setStart(message);
  };

  const next = () => {
    stopSpeaking();
    speaking.current = null;
    const mode = modeForRound(modeSetting, roundNumber.current++);
    const item = nextItem(mode, groups, data, recent.current, Date.now());
    if (!item) return stop({ title: 'No new or due words in this course', text: 'Restore a known word or choose a different course.' });
    recent.current = [...recent.current, item.key].slice(-RECENT_LIMIT);
    const choices = mode === 'choice' ? choicesFor(item, groups) : [];
    if (mode === 'choice' && choices.length < 2) {
      return stop({ title: 'Not enough choices in this course', text: 'Choose another course or use a different practice mode.' });
    }
    setAnswer('');
    setAnswerError('');
    setAudioStatus('');
    setRound({ item, mode, choices, picked: null, revealed: false, result: null });
  };

  const finish = (correct: boolean, base = round) => {
    if (!base || base.result) return;
    // `update` applies the change before it saves, so the result is set by the time it returns.
    let result: Round['result'] = null;
    void update((d) => {
      const r = recordAnswer(d, base.item, correct, Date.now(), today);
      result = { correct, points: r.points, ahead: r.ahead };
      return r.data;
    });
    setCombo((c) => (correct ? c + 1 : 0));
    setRound({ ...base, revealed: true, result });
  };

  const choose = (option: string) => {
    if (!round || round.picked) return;
    const picked = { ...round, picked: option, revealed: true };
    if (option === round.item.definitions[0]) finish(true, picked);
    else setRound(picked);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!answer.trim()) return setAnswerError('Type your translation first, or skip this challenge.');
    setRound(round && { ...round, revealed: true });
  };

  const play = () => {
    if (!round) return;
    const key = round.item.key;
    speaking.current = key;
    setAudioStatus(
      speakGreek(round.item.greek, (message) => {
        if (speaking.current === key) setAudioStatus(message);
      }) ?? '',
    );
  };

  // Marking the current word known, here or anywhere else, moves on to the next one.
  const currentKnown = round && !round.result && round.item.kind === 'word' && isKnown(data, round.item.greek);
  const skipKnown = useEffectEvent(next);
  useEffect(() => {
    if (currentKnown) skipKnown();
  }, [currentKnown]);

  useEffect(() => stopSpeaking, []);

  const changeSettings = () => {
    recent.current = [];
    roundNumber.current = 0;
    stop();
  };

  const matchedChoice = round?.mode === 'choice' && round.picked === round.item.definitions[0];
  const { item, mode } = round ?? {};

  return (
    <Section id="play" className="border-[#50683a]">
      <Heading
        eyebrow="PRACTICE ROUNDS"
        title="One more word?"
        aside={<span className="shrink-0 rounded-lg border border-[#587b36] bg-[#3a5127] px-2.5 py-1.5 text-xs font-bold text-[#d7edbe]">LEVEL {level(stats)}</span>}
      />
      <Intro>A mix of words, phrases, and listening. Review what's due or discover something new.</Intro>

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
        <Stat value={combo} label="round combo" />
      </div>

      <div className="my-4 grid gap-2.5 sm:grid-cols-2">
        <div>
          <FieldLabel htmlFor="game-course">COURSE</FieldLabel>
          <select
            id="game-course"
            className={cx(INPUT, 'text-[0.85rem]')}
            value={courseId}
            onChange={(e) => {
              setCourseId(e.target.value);
              changeSettings();
            }}
          >
            <option value="all">All courses</option>
            {COURSES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title} · {c.author}
              </option>
            ))}
          </select>
        </div>
        <div>
          <FieldLabel htmlFor="game-mode">PRACTICE MODE</FieldLabel>
          <select
            id="game-mode"
            className={cx(INPUT, 'text-[0.85rem]')}
            value={modeSetting}
            onChange={(e) => {
              setModeSetting(e.target.value as ModeSetting);
              changeSettings();
            }}
          >
            {MODES.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loadFailed && (
        <p role="alert" className="mb-3 rounded-[10px] border border-warn-line bg-warn-bg p-3 text-[0.85rem] text-warn-text">
          The course words couldn't be loaded. Check your connection and reload the page.
        </p>
      )}

      {!round || !item || !mode ? (
        <div className={cx(PANEL, 'flex flex-col items-start justify-between gap-3.5 p-4.5 sm:flex-row sm:items-center')}>
          <div>
            <h3 className="font-bold">{start.title}</h3>
            <p className="mt-1 text-[0.76rem] text-muted">{start.text}</p>
          </div>
          <Button
            variant="primary"
            disabled={!courses}
            onClick={() => {
              recent.current = [];
              next();
            }}
          >
            {courses || loadFailed ? 'Start practicing →' : 'Loading words…'}
          </Button>
        </div>
      ) : (
        <div className={cx(PANEL, 'p-4.5')}>
          <div className="flex items-center justify-between gap-2.5">
            <span className="label-caps text-accent-text">{KIND[mode]}</span>
            <span className="label-caps rounded-[7px] border border-line bg-elev px-2 py-1 text-muted">
              {item.ahead ? 'PRACTICE AHEAD' : item.card ? 'DUE REVIEW' : 'NEW'}
            </span>
          </div>
          <p className="mt-4 mb-2 text-[0.85rem] text-muted">{INSTRUCTION[mode]}</p>
          <h3 className="text-xl font-bold wrap-anywhere sm:text-2xl" lang={mode === 'listening' ? 'en' : 'el'}>
            {mode === 'listening' ? 'What did you hear?' : item.greek}
          </h3>
          <p className="mt-1 mb-4 text-[0.76rem] text-muted">{item.sources.join(' · ')}</p>

          {mode === 'listening' && (
            <>
              <Button onClick={play}>▶ Play Greek audio</Button>
              <Feedback>{audioStatus}</Feedback>
            </>
          )}

          {mode === 'choice' && (
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {round.choices.map((option) => (
                <button
                  key={option}
                  type="button"
                  disabled={Boolean(round.picked)}
                  onClick={() => choose(option)}
                  className={cx(
                    'rounded-[10px] border bg-elev p-3 text-left text-[0.85rem] wrap-anywhere enabled:hover:border-accent-text disabled:opacity-80',
                    round.picked === option ? 'border-accent-text' : 'border-line',
                  )}
                >
                  {option}
                </button>
              ))}
            </div>
          )}

          {mode !== 'choice' && !round.revealed && (
            <form className="mt-4" onSubmit={submit}>
              <FieldLabel htmlFor="game-answer">YOUR ENGLISH TRANSLATION</FieldLabel>
              <input
                id="game-answer"
                className={INPUT}
                type="text"
                autoComplete="off"
                placeholder="Type what you understood"
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
              />
              <Button type="submit" className="mt-2.5">
                Show answer
              </Button>
              <Feedback error>{answerError}</Feedback>
            </form>
          )}

          {round.revealed && (
            <div role="status" className={cx(CALLOUT, 'mt-4 bg-card text-[0.85rem] whitespace-pre-wrap wrap-anywhere')}>
              {mode === 'listening' && `You heard: ${item.greek}\n\n`}
              Listed {item.definitions.length === 1 ? 'meaning' : 'meanings'}: {item.definitions.join(' · ')}
              {mode === 'choice' && !matchedChoice && '\nOther translations may also be valid. Rate your answer below.'}
              {round.result &&
                `\n\n${round.result.correct ? 'Nice work!' : 'Keep practicing.'} +${round.result.points} XP${round.result.ahead ? ' · Existing review schedule unchanged.' : ''}`}
            </div>
          )}

          {round.revealed && !round.result && (
            <div className="mt-3 flex flex-wrap gap-2">
              <Button onClick={() => finish(false)}>Need practice</Button>
              <Button variant="primary" onClick={() => finish(true)}>
                I got it
              </Button>
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-2">
            {!round.revealed && (
              <>
                {item.kind === 'word' && (
                  <Button variant="text" onClick={() => void update((d) => setKnown(d, item.greek, true))}>
                    I already know this
                  </Button>
                )}
                <Button variant="text" onClick={() => next()}>
                  Skip
                </Button>
              </>
            )}
            {round.result && (
              <Button variant="primary" className="my-2 ml-auto" onClick={() => next()}>
                Next challenge →
              </Button>
            )}
          </div>
        </div>
      )}

      <p className="mt-3 text-[0.76rem] leading-normal text-muted">
        Course translations may have alternatives or mistakes. Typing and listening are self-checked. Audio uses your device's Greek voice.
      </p>
    </Section>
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
