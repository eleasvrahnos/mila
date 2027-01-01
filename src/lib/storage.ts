import { createStore, get, set } from 'idb-keyval';
import { useSyncExternalStore } from 'react';
import { loadCourses } from './courses';
import { type DirectionSetting, type ModeSetting, groupEntries, meaningOf } from './practice';
import { EMPTY_DATA, type Meaning, type MilaData, knowWord, legacyKnownWords, parseSaved } from './progress';
import { wordKey } from './review';

export interface Settings {
  /** A course id, or 'all'. */
  courseId: string;
  mode: ModeSetting;
  direction: DirectionSetting;
  /** Questions in a practice round. */
  roundLength: number;
  /** Optional, for AI stories in the daily lesson. Stays in this browser and is only sent to Google. */
  geminiKey: string;
  geminiModel: string;
  /** Models the saved key can use, as loaded by "Test" in settings. */
  geminiModels: string[];
}

export const DEFAULT_SETTINGS: Settings = {
  courseId: 'all',
  mode: 'mixed',
  direction: 'both',
  roundLength: 10,
  geminiKey: '',
  geminiModel: 'gemini-4-hydrogen',
  geminiModels: [],
};

/** A tiny external store backed by localStorage, read with useSyncExternalStore. */
function localStore<T>(key: string, fallback: T, parse: (raw: unknown) => T = (raw) => raw as T) {
  const listeners = new Set<() => void>();
  let current: T = fallback;
  try {
    const raw = localStorage.getItem(key);
    if (raw) current = parse(JSON.parse(raw));
  } catch {
    /* ignore corrupt data */
  }
  const subscribe = (cb: () => void) => {
    listeners.add(cb);
    return () => listeners.delete(cb);
  };
  return {
    get: () => current,
    set(next: T) {
      current = next;
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        /* still applies for this visit */
      }
      listeners.forEach((l) => l());
    },
    use: () => useSyncExternalStore(subscribe, () => current),
  };
}

const settingsStore = localStore<Settings>('mila.settings', DEFAULT_SETTINGS, (raw) => ({ ...DEFAULT_SETTINGS, ...(raw as Partial<Settings>) }));

export const useSettings = settingsStore.use;
export function updateSettings(patch: Partial<Settings>) {
  settingsStore.set({ ...settingsStore.get(), ...patch });
}

/** 'unreadable': saved data exists but couldn't be read, so nothing is saved over it. */
export type SaveStatus = 'ok' | 'unreadable' | 'failed';

const db = createStore('mila', 'kv');
const DATA_KEY = 'data';
/** Where the first, plain-JavaScript version kept everything. Read once, then left alone. */
const LEGACY_KEY = 'mila-reading-v1';

const listeners = new Set<() => void>();
let data: MilaData | null = null;
let status: SaveStatus = 'ok';
let changedAt = 0;

function emit() {
  changedAt = Date.now();
  listeners.forEach((l) => l());
}

const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};

/** Meanings from the courses for words marked known before "known" scheduled them, by word key. */
async function knownMeanings(): Promise<Map<string, { id: string; meaning: Meaning }>> {
  const meanings = new Map<string, { id: string; meaning: Meaning }>();
  try {
    for (const g of groupEntries(await loadCourses(), 'all')) meanings.set(g.key, { id: `course:${g.key}`, meaning: meaningOf(g) });
  } catch {
    /* offline: words that already have a card are still scheduled */
  }
  return meanings;
}

async function load(): Promise<void> {
  try {
    let raw = await get<unknown>(DATA_KEY, db);
    const fromLegacy = raw === undefined;
    if (fromLegacy) {
      const legacy = localStorage.getItem(LEGACY_KEY);
      if (!legacy) return;
      try {
        raw = JSON.parse(legacy);
      } catch {
        status = 'unreadable';
        return;
      }
    }
    const parsed = parseSaved(raw);
    if (!parsed) {
      status = 'unreadable';
      return;
    }
    // Earlier versions could take a word out of review for good. Those words now come back in two weeks instead.
    const known = legacyKnownWords(raw);
    const meanings = known.length ? await knownMeanings() : null;
    const now = Date.now();
    data = known.reduce((d, word) => knowWord(d, word, now, meanings?.get(wordKey(word))), parsed);
    if (fromLegacy || known.length) await set(DATA_KEY, data, db);
  } catch {
    status = 'failed';
  }
}

void load().finally(() => {
  data ??= EMPTY_DATA;
  emit();
});

/** Your progress, or null while it loads from the device. */
export function useData(): MilaData | null {
  return useSyncExternalStore(subscribe, () => data);
}

export function useSaveStatus(): SaveStatus {
  return useSyncExternalStore(subscribe, () => status);
}

/** When your data last loaded or changed, in ms since the epoch. */
export function useChangedAt(): number {
  return useSyncExternalStore(subscribe, () => changedAt);
}

/** Applies a change and saves it. Resolves to whether it was saved on the device. */
export async function update(change: (d: MilaData) => MilaData): Promise<boolean> {
  if (!data) return false;
  data = change(data);
  emit();
  if (status !== 'ok') return false;
  try {
    await set(DATA_KEY, data, db);
    void requestPersistentStorage();
    return true;
  } catch {
    status = 'failed';
    emit();
    return false;
  }
}

let persistRequested = false;

/** Asks the browser not to evict your progress when space is low. Installed apps usually get this anyway. */
async function requestPersistentStorage(): Promise<void> {
  if (persistRequested || !navigator.storage?.persist) return;
  persistRequested = true;
  if (!(await navigator.storage.persisted())) await navigator.storage.persist().catch(() => false);
}
