import { createStore, get, set } from 'idb-keyval';
import { useSyncExternalStore } from 'react';
import { EMPTY_DATA, type MilaData, parseSaved } from './progress';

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

function readLegacy(): { data: MilaData | null; found: boolean } {
  const raw = localStorage.getItem(LEGACY_KEY);
  if (!raw) return { data: null, found: false };
  try {
    return { data: parseSaved(JSON.parse(raw)), found: true };
  } catch {
    return { data: null, found: true };
  }
}

async function load(): Promise<void> {
  try {
    const saved = await get<unknown>(DATA_KEY, db);
    if (saved !== undefined) {
      data = parseSaved(saved);
      if (!data) status = 'unreadable';
      return;
    }
    const legacy = readLegacy();
    if (legacy.found && !legacy.data) status = 'unreadable';
    data = legacy.data;
    if (data) await set(DATA_KEY, data, db);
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
