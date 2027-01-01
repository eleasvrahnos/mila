import { type FormEvent, useState } from 'react';
import { type MilaData, addCard, isKnown } from '../lib/progress';
import { newCard } from '../lib/review';
import { update } from '../lib/storage';
import { Button, Chip, Feedback, FieldLabel, Heading, Intro, Section } from './ui';
import { INPUT, PANEL, cx } from './styles';

export default function ReadingDesk({ data }: { data: MilaData }) {
  const [title, setTitle] = useState(data.reader.title);
  const [text, setText] = useState(data.reader.text);
  const [readerMessage, setReaderMessage] = useState('');
  const [greek, setGreek] = useState('');
  const [english, setEnglish] = useState('');
  const [wordMessage, setWordMessage] = useState('');

  const saveReader = async (e: FormEvent) => {
    e.preventDefault();
    const saved = await update((d) => ({ ...d, reader: { title: title.trim(), text } }));
    setReaderMessage(saved ? 'Saved on this device.' : "Couldn't save to this device.");
  };

  const addWord = async (e: FormEvent) => {
    e.preventDefault();
    const g = greek.trim();
    const en = english.trim();
    if (!g || !en) return setWordMessage('Enter both a Greek phrase and its meaning.');
    if (isKnown(data, g)) return setWordMessage('This word is marked known. Restore it under Spaced review before adding it.');
    const id = `custom:${g.toLocaleLowerCase('el-GR').normalize('NFC')}`;
    if (data.cards[id]) return setWordMessage('This word is already in your custom review deck.');
    const saved = await update((d) => addCard(d, id, newCard('vocab', g, en, 'Your saved word', Date.now())));
    setWordMessage(saved ? 'Added to review.' : "Added for this session, but couldn't be saved.");
    setGreek('');
    setEnglish('');
  };

  return (
    <Section id="real-world">
      <Heading eyebrow="REAL-WORLD READING" title="Reading desk" aside={<Chip>ARTICLES &amp; NOTES</Chip>} />
      <Intro>
        Choose an article, then bring back a short excerpt you have permission to use. Pick out a useful word and add it to your review deck. Articles aren't
        fetched or translated automatically.
      </Intro>
      <div className={cx(PANEL, 'flex flex-col items-start justify-between gap-4 p-4 sm:flex-row sm:items-center')}>
        <div>
          <strong className="text-[0.9rem]">ERT News</strong>
          <p className="mt-1 text-[0.8rem] text-muted">Browse current reporting in Greek on the publisher's site.</p>
        </div>
        <a className="text-[0.85rem] font-semibold whitespace-nowrap" href="https://www.ertnews.gr/" target="_blank" rel="noopener noreferrer">
          Open ERT News ↗
        </a>
      </div>

      <form className="mt-4.5" onSubmit={saveReader}>
        <FieldLabel htmlFor="article-title" className="mt-3">
          ARTICLE TITLE OR SOURCE
        </FieldLabel>
        <input id="article-title" className={INPUT} type="text" maxLength={200} placeholder="e.g. title and publication" value={title} onChange={(e) => setTitle(e.target.value)} />
        <FieldLabel htmlFor="article-text" className="mt-3">
          YOUR EXCERPT OR NOTES
        </FieldLabel>
        <textarea
          id="article-text"
          className={cx(INPUT, 'resize-y leading-normal')}
          rows={5}
          placeholder="Paste a short excerpt you have permission to use, or write your own notes…"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <div className="mt-2.5 flex flex-wrap items-baseline gap-2">
          <Button type="submit">Save to this device</Button>
          <Feedback className="mt-0">{readerMessage}</Feedback>
        </div>
      </form>

      <div className="mt-4.5 border-t border-line pt-4.5">
        <h3 className="text-[1.05rem] font-bold">Add a word you found</h3>
        <p className="mt-1.5 text-[0.85rem] text-muted">Use your own translation; the app won't check it automatically.</p>
        <form onSubmit={addWord}>
          <div className="grid gap-x-3 sm:grid-cols-2">
            <div>
              <FieldLabel htmlFor="custom-greek" className="mt-3">
                GREEK WORD OR PHRASE
              </FieldLabel>
              <input id="custom-greek" className={INPUT} lang="el" type="text" maxLength={150} required placeholder="e.g. η είδηση" value={greek} onChange={(e) => setGreek(e.target.value)} />
            </div>
            <div>
              <FieldLabel htmlFor="custom-english" className="mt-3">
                MEANING IN ENGLISH
              </FieldLabel>
              <input
                id="custom-english"
                className={INPUT}
                type="text"
                maxLength={200}
                required
                placeholder="e.g. the news item"
                value={english}
                onChange={(e) => setEnglish(e.target.value)}
              />
            </div>
          </div>
          <Button type="submit" variant="primary" className="mt-3">
            Add to review →
          </Button>
          <Feedback>{wordMessage}</Feedback>
        </form>
      </div>
    </Section>
  );
}
