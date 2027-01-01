export const cx = (...classes: (string | false | null | undefined)[]) => classes.filter(Boolean).join(' ');

export const INPUT = 'w-full min-w-0 rounded-[10px] border border-line bg-input px-3 py-2.5';
/** A panel inside a section. */
export const PANEL = 'rounded-[10px] border border-line bg-input';
/** Text with a colored bar on the left: answers, examples, feedback. */
export const CALLOUT = 'rounded-r-lg border-l-3 border-accent px-3.5 py-3 text-[0.9rem] leading-relaxed';
