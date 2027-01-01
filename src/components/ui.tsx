import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { PANEL, cx } from './styles';

const VARIANTS = {
  primary: 'border border-transparent bg-accent px-3.5 py-2.5 text-white enabled:hover:bg-accent-hover',
  secondary: 'border border-line bg-elev px-3.5 py-2.5 text-text enabled:hover:border-muted',
  warn: 'border border-warn-line bg-warn-bg px-3.5 py-2.5 text-warn-text enabled:hover:border-warn-text',
  text: 'border-0 bg-transparent py-3 text-accent-text',
};

export type ButtonVariant = keyof typeof VARIANTS;

export function Button({ variant = 'secondary', className, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  return (
    <button
      type="button"
      className={cx(
        'inline-flex items-center justify-center rounded-[10px] text-[0.85rem] font-semibold transition-colors disabled:opacity-50',
        VARIANTS[variant],
        className,
      )}
      {...props}
    />
  );
}

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cx('label-caps mb-1 text-muted', className)}>{children}</p>;
}

export function Chip({ children }: { children: ReactNode }) {
  return <span className="label-caps shrink-0 rounded-[7px] border border-line bg-elev px-2 py-1 text-center text-muted">{children}</span>;
}

export function FieldLabel({ htmlFor, children, className }: { htmlFor: string; children: ReactNode; className?: string }) {
  return (
    <label htmlFor={htmlFor} className={cx('label-caps mb-1.5 block text-muted', className)}>
      {children}
    </label>
  );
}

/** A status line under a button or form. Errors in red. */
export function Feedback({ children, error, className }: { children: ReactNode; error?: boolean; className?: string }) {
  return (
    <p role="status" className={cx('mt-2 text-[0.8rem] leading-normal empty:hidden', error ? 'text-bad' : 'text-accent-text', className)}>
      {children}
    </p>
  );
}

export function Heading({ eyebrow, title, aside, level = 2 }: { eyebrow: string; title: ReactNode; aside?: ReactNode; level?: 2 | 3 }) {
  const H = level === 2 ? 'h2' : 'h3';
  return (
    <div className="flex items-start justify-between gap-3 sm:items-center">
      <div>
        <Eyebrow>{eyebrow}</Eyebrow>
        <H className={cx('leading-tight font-bold', level === 2 ? 'text-xl' : 'text-[1.05rem]')}>{title}</H>
      </div>
      {aside}
    </div>
  );
}

export function Section({ id, className, children }: { id: string; className?: string; children: ReactNode }) {
  return (
    <section id={id} className={cx('min-w-0 scroll-mt-4 rounded-card border border-line bg-card p-4 md:p-5', className)}>
      {children}
    </section>
  );
}

export function Intro({ children }: { children: ReactNode }) {
  return <p className="mt-2 mb-4.5 text-[0.85rem] leading-relaxed text-muted">{children}</p>;
}

/** A collapsible panel. */
export function Disclosure({ summary, children, className, summaryLang }: { summary: ReactNode; children: ReactNode; className?: string; summaryLang?: string }) {
  return (
    <details className={cx(PANEL, 'my-2', className)}>
      <summary lang={summaryLang} className="px-3.5 py-3 text-[0.85rem] font-semibold">
        {summary}
      </summary>
      {children}
    </details>
  );
}

export function PanelText({ children }: { children: ReactNode }) {
  return <p className="px-3.5 pb-3 text-[0.85rem] leading-relaxed text-muted">{children}</p>;
}
