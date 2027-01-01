import { useState } from 'react';
import { type MilaData, knowWord, setCard } from '../lib/progress';
import { type Card, type Rating, dueCards, formatWait, rate, waitAfter } from '../lib/review';
import { update } from '../lib/storage';
import { CALLOUT, PANEL, cx } from './styles';
import { Button, Chip, Heading, Intro, Section } from './ui';

const TYPE_LABEL: Record<Card['type'], string> = { vocab: 'VOCABULARY', grammar: 'GRAMMAR PATTERN', sentence: 'LISTENING SENTENCE' };
const RATINGS: { rating: Rating; label: string }[] = [
  { rating: 'again', label: 'Again' },
  { rating: 'hard', label: 'Hard' },
  { rating: 'good', label: 'Good' },
  { rating: 'easy', label: 'Easy' },
];

function ReviewCard({ id, card }: { id: string; card: Card }) {
  const [revealed, setRevealed] = useState(false);
  const rateCard = (rating: Rating) => void update((d) => setCard(d, id, rate(d.cards[id], rating, Date.now())));
  return (
    <div className={cx(PANEL, 'p-4.5')}>
      <p className="label-caps text-muted">{TYPE_LABEL[card.type]}</p>
      <h3 className="my-1.5 text-xl font-bold wrap-anywhere">{card.question}</h3>
      <p className="mt-1.5 mb-3.5 text-[0.85rem] text-muted">{card.hint}</p>
      {!revealed ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button onClick={() => setRevealed(true)}>Reveal answer</Button>
          {card.type === 'vocab' && (
            <Button variant="text" onClick={() => void update((d) => knowWord(d, card.question, Date.now()))}>
              ✓ I already know this · back in {formatWait(waitAfter(card, 'easy'))}
            </Button>
          )}
        </div>
      ) : (
        <>
          <div className={cx(CALLOUT, 'mt-3.5 bg-card')}>{card.answer}</div>
          <p className="mt-4 mb-2 text-[0.85rem] font-semibold">How well did you remember?</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {RATINGS.map((r) => (
              <Button key={r.rating} variant={r.rating === 'good' ? 'primary' : 'secondary'} className="flex-col" onClick={() => rateCard(r.rating)}>
                {r.label}
                <small className={cx('mt-0.5 text-[0.7rem] font-normal', r.rating === 'good' ? 'text-white/80' : 'text-muted')}>
                  {formatWait(waitAfter(card, r.rating))}
                </small>
              </Button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default function Review({ data, now }: { data: MilaData; now: number }) {
  const due = dueCards(data.cards, now);
  const [first] = due;

  return (
    <Section id="review">
      <Heading eyebrow="REVIEW" title="Spaced review" aside={<Chip>{due.length} DUE</Chip>} />
      <Intro>
        Recall the answer before revealing it. Each rating shows when the card comes back. Course words you practice in rounds are scheduled here too.
      </Intro>
      {first ? (
        <ReviewCard key={first[0]} id={first[0]} card={first[1]} />
      ) : (
        <div className={cx(PANEL, 'p-5')}>
          <h3 className="mb-1 font-bold">Nothing due right now</h3>
          <p className="text-[0.85rem] text-muted">Play a practice round, save today's vocabulary or grammar, or add a word from your reading below.</p>
        </div>
      )}
    </Section>
  );
}
