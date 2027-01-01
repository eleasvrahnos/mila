/** Local calendar dates as 'YYYY-MM-DD' strings, so progress belongs to the day it happened where you are. */

export function dateKey(d: Date = new Date()): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

/** Days since Jan 1, 1970, counted in UTC so daylight saving never skips or repeats a day. */
export function dayNumber(key: string): number {
  return Date.UTC(+key.slice(0, 4), +key.slice(5, 7) - 1, +key.slice(8, 10)) / 86_400_000;
}

/** "JAN 1" */
export function formatShortDay(d: Date = new Date()): string {
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }).toUpperCase();
}
