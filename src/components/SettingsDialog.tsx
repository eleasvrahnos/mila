import { useEffect, useState } from 'react';
import { listModels } from '../lib/gemini';
import { updateSettings, useSettings } from '../lib/storage';
import Dialog from './Dialog';
import ModelSelect from './ModelSelect';
import { INPUT, cx } from './styles';
import { Button, FieldLabel } from './ui';

export default function SettingsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = useSettings();
  const [showKey, setShowKey] = useState(false);
  const [keyStatus, setKeyStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [checking, setChecking] = useState(false);

  // Load the model list in the background the first time settings open with a key.
  const needsModels = open && !!s.geminiKey && s.geminiModels.length === 0;
  useEffect(() => {
    if (!needsModels) return;
    listModels(s.geminiKey)
      .then((list) => updateSettings({ geminiModels: list }))
      .catch(() => undefined);
  }, [needsModels, s.geminiKey]);

  const checkKey = async () => {
    setChecking(true);
    setKeyStatus(null);
    try {
      const list = await listModels(s.geminiKey.trim());
      updateSettings({ geminiModels: list });
      setKeyStatus({ ok: true, text: `Key works · ${list.length} models available` });
    } catch (e) {
      setKeyStatus({ ok: false, text: e instanceof Error ? e.message : String(e) });
    } finally {
      setChecking(false);
    }
  };

  return (
    <Dialog open={open} title="Settings" onClose={onClose}>
      <section>
        <h3 className="mb-1 font-bold">AI stories (optional)</h3>
        <p className="text-[0.85rem] leading-relaxed text-muted">
          The daily lesson always uses real sentences and word forms. Add a{' '}
          <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">
            Google Gemini API key
          </a>{' '}
          to also get a short story written around the lesson's words, with a grammar point from it. The free tier is plenty for one person. Your key
          stays in this browser and is only sent to Google.
        </p>
        <FieldLabel htmlFor="gemini-key" className="mt-4">
          GEMINI API KEY
        </FieldLabel>
        <div className="flex flex-wrap gap-2">
          <input
            id="gemini-key"
            className={cx(INPUT, 'min-w-48 flex-1')}
            type={showKey ? 'text' : 'password'}
            value={s.geminiKey}
            placeholder="AIza…"
            autoComplete="off"
            spellCheck={false}
            onChange={(e) => {
              updateSettings({ geminiKey: e.target.value.trim(), geminiModels: [] });
              setKeyStatus(null);
            }}
          />
          <Button variant="text" className="px-2" onClick={() => setShowKey((v) => !v)}>
            {showKey ? 'Hide' : 'Show'}
          </Button>
          <Button onClick={checkKey} disabled={!s.geminiKey || checking}>
            {checking ? 'Checking…' : 'Test'}
          </Button>
        </div>
        {keyStatus && <p className={cx('mt-2 text-[0.8rem]', keyStatus.ok ? 'text-accent-text' : 'text-bad')}>{keyStatus.text}</p>}
        <FieldLabel htmlFor="gemini-model" className="mt-4">
          MODEL
        </FieldLabel>
        <ModelSelect id="gemini-model" value={s.geminiModel} models={s.geminiModels} onChange={(m) => updateSettings({ geminiModel: m })} />
        <p className="mt-2 text-[0.8rem] text-muted">
          {s.geminiModels.length
            ? 'If a model says it is busy, pick another free-tier one. "Other models" may need billing enabled.'
            : 'Press Test to load every model your key can use.'}
        </p>
      </section>
    </Dialog>
  );
}
