import { useState } from 'react';
import type { Quiz as QuizData } from '../lib/lessons';
import { Button, Feedback } from './ui';

/** Pick an answer until you get it right, which completes that part of today's lesson. */
export default function Quiz({ quiz, retry, onCorrect }: { quiz: QuizData; retry: string; onCorrect: () => void }) {
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <div className="mt-4">
      <p className="mb-2.5 text-[0.85rem] font-semibold">{quiz.question}</p>
      <div className="flex flex-wrap gap-2">
        {quiz.options.map((option, i) => (
          <Button
            key={option}
            onClick={() => {
              if (i !== quiz.correct) return setResult({ ok: false, text: `Not quite. ${retry}` });
              setResult({ ok: true, text: `That's right. ${quiz.explanation}` });
              onCorrect();
            }}
          >
            {option}
          </Button>
        ))}
      </div>
      <Feedback error={result ? !result.ok : false}>{result?.text}</Feedback>
    </div>
  );
}
