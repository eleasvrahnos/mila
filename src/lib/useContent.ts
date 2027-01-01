import { useEffect, useState } from 'react';
import { type Course, loadCourses } from './courses';
import { type WordForms, loadForms } from './forms';
import { type SentenceIndex, loadSentences } from './sentences';

/** The course words, Tatoeba sentences and Wiktionary forms, which load after the rest of the app. */
export interface Content {
  courses: Course[];
  sentences: SentenceIndex;
  forms: Map<string, WordForms>;
}

let loading: Promise<Content> | null = null;

export function loadContent(): Promise<Content> {
  loading ??= Promise.all([loadCourses(), loadSentences(), loadForms()])
    .then(([courses, sentences, forms]) => ({ courses, sentences, forms }))
    .catch((e: unknown) => {
      loading = null;
      throw e;
    });
  return loading;
}

/** The content once it's loaded, or whether it couldn't be. */
export function useContent(): { content: Content | null; failed: boolean } {
  const [content, setContent] = useState<Content | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    loadContent()
      .then((c) => live && setContent(c))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, []);
  return { content, failed };
}
