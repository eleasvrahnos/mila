import { type ReactNode, useState } from 'react';
import { Button, Feedback } from './ui';

interface QuizProps {
  question: ReactNode;
  options: string[];
  /** Index of the right option. */
  correct: number;
  /** Shown once you pick the right option. */
  explanation?: ReactNode;
  /** Said when you pick a wrong one. */
  retry: string;
  optionLang?: string;
  onCorrect: () => void;
}

/** Pick an answer until you get it right. */
export default function Quiz({ question, options, correct, explanation, retry, optionLang, onCorrect }: QuizProps) {
  const [result, setResult] = useState<'right' | 'wrong' | null>(null);
  return (
    <div className="mt-4">
      <div className="mb-2.5 text-[0.85rem] font-semibold">{question}</div>
      <div className="flex flex-wrap gap-2">
        {options.map((option, i) => (
          <Button
            key={option}
            lang={optionLang}
            className="text-left"
            disabled={result === 'right'}
            onClick={() => {
              if (i !== correct) return setResult('wrong');
              setResult('right');
              onCorrect();
            }}
          >
            {option}
          </Button>
        ))}
      </div>
      {result === 'wrong' && <Feedback error>Not quite. {retry}</Feedback>}
      {result === 'right' && <div className="mt-2 text-[0.8rem] leading-normal text-accent-text">That's right. {explanation}</div>}
    </div>
  );
}
