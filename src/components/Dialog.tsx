import { type ReactNode, useEffect, useRef } from 'react';
import Icon from './Icon';

interface DialogProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}

export default function Dialog({ open, title, onClose, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="m-auto max-h-[88dvh] w-[min(600px,calc(100vw-24px))] rounded-card border border-line bg-card p-0 text-text backdrop:bg-black/60"
      onClose={onClose}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <header className="sticky top-0 flex items-center justify-between gap-3 border-b border-line bg-card px-4 py-2">
        <h2 className="text-lg font-bold">{title}</h2>
        <button className="grid size-11 place-items-center rounded-[10px] hover:bg-elev" onClick={onClose} aria-label="Close">
          <Icon name="close" />
        </button>
      </header>
      <div className="p-4">{children}</div>
    </dialog>
  );
}
