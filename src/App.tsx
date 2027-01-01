import { useEffect, useState } from 'react';
import Icon from './components/Icon';
import Lesson from './components/Lesson';
import Practice from './components/Practice';
import ReadingDesk from './components/ReadingDesk';
import Review from './components/Review';
import SettingsDialog from './components/SettingsDialog';
import { PANEL, cx } from './components/styles';
import { dateKey } from './lib/dates';
import { dueCards } from './lib/review';
import { useChangedAt, useData, useSaveStatus } from './lib/storage';

const NAV = [
  { href: '#play', label: 'Practice rounds' },
  { href: '#today', label: "Today's lesson" },
  { href: '#review', label: 'Spaced review' },
  { href: '#real-world', label: 'Real-world reading' },
];

const WARNINGS = {
  unreadable: "Saved data couldn't be read. Practice is available, but changes won't be saved.",
  failed: "Progress can't be saved in this browser. You can still practice, but changes may disappear when you leave.",
};

/** The time due cards are counted against: when your data last changed, or when you came back to the page. */
function useNow(): number {
  const changedAt = useChangedAt();
  const [visibleAt, setVisibleAt] = useState(0);
  useEffect(() => {
    const onChange = () => {
      if (document.visibilityState === 'visible') setVisibleAt(Date.now());
    };
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, []);
  return Math.max(changedAt, visibleAt);
}

export default function App() {
  const data = useData();
  const status = useSaveStatus();
  const now = useNow();
  const today = dateKey(new Date(now));
  const due = data ? dueCards(data.cards, now).length : 0;
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <div className="min-h-dvh">
      <header className="flex min-h-[54px] items-center justify-between gap-4 border-b border-line pr-2 pl-4 md:pr-4 md:pl-6">
        <a className="flex items-center gap-2.5 font-bold text-text no-underline" href="./">
          <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width={26} height={26} className="rounded-md" />
          Mila
        </a>
        <div className="flex items-center gap-2">
          <span className="label-caps text-muted">READING PRACTICE</span>
          <button className="grid size-11 place-items-center rounded-[10px] hover:bg-elev" onClick={() => setSettingsOpen(true)} aria-label="Settings">
            <Icon name="settings" />
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-[1150px] px-4 md:px-6">
        <section className="pt-6 pb-4.5 md:pt-7.5 md:pb-6">
          <h1 className="text-2xl font-bold md:text-[1.8rem]">Train your Greek</h1>
          <p className="mt-1 text-[0.95rem] text-muted">Build your reading skills with vocabulary, grammar, and real-world practice.</p>
        </section>

        {!data ? (
          <p className="py-12 text-center text-muted">Loading…</p>
        ) : (
          <div className="grid items-start gap-3 md:grid-cols-[220px_minmax(0,1fr)] md:gap-4">
            <aside className="rounded-card border border-line bg-card p-4 md:sticky md:top-4 md:p-4.5">
              <h2 className="text-[1.05rem] font-bold">Practice</h2>
              <div className="my-3 grid grid-cols-2 gap-2 md:my-4">
                <SidebarStat value={due} label="cards due" />
                <SidebarStat value={Object.keys(data.cards).length} label="saved cards" />
              </div>
              <nav className="flex flex-wrap gap-1 md:grid" aria-label="Practice sections">
                {NAV.map((n, i) => (
                  <a key={n.href} href={n.href} className="rounded-lg p-2 text-[0.85rem] font-semibold text-text no-underline hover:bg-elev md:px-2.5 md:py-2.25">
                    <span className="mr-1.5 text-[0.72rem] text-muted">{String(i + 1).padStart(2, '0')}</span>
                    {n.label}
                  </a>
                ))}
              </nav>
              <p className="mt-2.5 border-t border-line pt-2.5 text-[0.72rem] leading-normal text-muted md:mt-4 md:pt-3.5">
                Your progress and notes stay in this browser on this device. They don't sync.
              </p>
            </aside>

            <div className="grid min-w-0 gap-3.5">
              <Practice data={data} today={today} />
              <Lesson data={data} today={today} onOpenSettings={() => setSettingsOpen(true)} />
              <Review data={data} now={now} />
              <ReadingDesk data={data} />
            </div>
          </div>
        )}

        <footer className="pt-6 pb-9 text-xs leading-relaxed text-muted">
          Mila · Progress is stored locally ·{' '}
          <a href="https://tatoeba.org" target="_blank" rel="noopener noreferrer">
            Sentences from Tatoeba
          </a>{' '}
          (CC BY 2.0 FR) ·{' '}
          <a href="https://el.wiktionary.org" target="_blank" rel="noopener noreferrer">
            Word forms from Wiktionary
          </a>{' '}
          (CC BY-SA 4.0)
        </footer>
      </main>

      <SettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} />

      {status !== 'ok' && (
        <div role="alert" className="fixed inset-x-4 bottom-4 z-10 mx-auto max-w-[500px] rounded-[10px] border border-warn-line bg-warn-bg p-3 text-[0.85rem] text-warn-text">
          {WARNINGS[status]}
        </div>
      )}
    </div>
  );
}

function SidebarStat({ value, label }: { value: number; label: string }) {
  return (
    <div className={cx(PANEL, 'min-w-0 p-2.5')}>
      <strong className="block text-xl leading-tight">{value}</strong>
      <span className="mt-1 block text-[0.7rem] text-muted">{label}</span>
    </div>
  );
}
