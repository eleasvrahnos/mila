import { useState } from 'react';
import { type MilaData, setKnown } from '../lib/progress';
import { type Card, type Rating, dueCards, rate } from '../lib/review';
import { update } from '../lib/storage';
import { Button, Chip, Disclosure, Heading, Intro, PanelText, Section } from './ui';
import { CALLOUT, PANEL, cx } from './styles';

const TYPE_LABEL: Record<Card['type'], string> = { vocab: 'VOCABULARY', grammar: 'GRAMMAR PATTERN', sentence: 'LISTENING SENTENCE' };
const RATINGS: { rating: Rating; label: string; when: string }[] = [
  { rating: 'again', label: 'Again', when: '10 min' },
  { rating: 'hard', label: 'Hard', when: 'tomorrow' },
  { rating: 'good', label: 'Good', when: 'growing intervals' },
];

function ReviewCard({ id, card }: { id: string; card: Card }) {
  const [revealed, setRevealed] = useState(false);
  return (
    <div className={cx(PANEL, 'p-4.5')}>
      <p className="label-caps text-muted">{TYPE_LABEL[card.type]}</p>
      <h3 className="my-1.5 text-xl font-bold wrap-anywhere">{card.question}</h3>
      <p className="mt-1.5 mb-3.5 text-[0.85rem] text-muted">{card.hint}</p>
      {!revealed ? (
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setRevealed(true)}>Reveal answer</Button>
          {card.type === 'vocab' && <Button onClick={() => void update((d) => setKnown(d, card.question, true))}>I already know this word</Button>}
        </div>
      ) : (
        <>
          <div className={cx(CALLOUT, 'mt-3.5 bg-card')}>{card.answer}</div>
          <p className="mt-4 mb-2 text-[0.85rem] font-semibold">How well did you remember?</p>
          <div className="flex flex-wrap gap-2">
            {RATINGS.map((r) => (
              <Button
                key={r.rating}
                className="min-w-[100px] flex-1 flex-col"
                onClick={() => void update((d) => ({ ...d, cards: { ...d.cards, [id]: rate(d.cards[id], r.rating, Date.now()) } }))}
              >
                {r.label} <small className="mt-0.5 text-[0.7rem] font-normal text-muted">{r.when}</small>
              </Button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default function Review({ data, now }: { data: MilaData; now: number }) {
  const due = dueCards(data.cards, data.knownWords, now);
  const known = Object.values(data.knownWords).sort((a, b) => a.localeCompare(b, 'el'));
  const [first] = due;

  return (
    <Section id="review">
      <Heading eyebrow="REVIEW" title="Spaced review" aside={<Chip>{due.length} DUE</Chip>} />
      <Intro>Recall the answer before revealing it. Your rating changes when the card appears again.</Intro>
      {first ? (
        <ReviewCard key={first[0]} id={first[0]} card={first[1]} />
      ) : (
        <div className={cx(PANEL, 'p-5')}>
          <h3 className="mb-1 font-bold">Nothing due right now</h3>
          <p className="text-[0.85rem] text-muted">Save today's vocabulary or grammar, or add a word from your reading below.</p>
        </div>
      )}
      <Disclosure className="mt-3.5" summary={`Known words (${known.length})`}>
        <PanelText>
          Known words are excluded from review. Restore a word to resume its existing schedule; words you haven't saved still need to be added to review.
        </PanelText>
        {known.length ? (
          known.map((word) => (
            <div key={word} className="flex items-center justify-between gap-3 border-t border-line px-3.5 py-2">
              <span lang="el" className="min-w-0 wrap-anywhere">
                {word}
              </span>
              <Button className="shrink-0" aria-label={`Unmark ${word} as known`} onClick={() => void update((d) => setKnown(d, word, false))}>
                Restore
              </Button>
            </div>
          ))
        ) : (
          <PanelText>No words marked known.</PanelText>
        )}
      </Disclosure>
    </Section>
  );
}
