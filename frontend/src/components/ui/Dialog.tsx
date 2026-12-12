import { useEffect, useId, useRef, type ReactNode } from 'react';
import { CloseIcon } from '../icons';

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  children: ReactNode;
  /** Wider dialogs hold forms; the default suits confirmations. */
  size?: 'sm' | 'md';
  /** While true, Escape and the close button do nothing, so a request can't be orphaned. */
  busy?: boolean;
}

/**
 * Modal built on the native <dialog> element: the browser handles focus
 * trapping, the backdrop and Escape, and focus returns to the opener on close.
 */
export function Dialog({ open, onClose, title, description, children, size = 'sm', busy = false }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal?.();
    if (!open && el.open) el.close?.();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
      onClick={(e) => {
        // A click on the backdrop lands on the dialog element itself.
        if (e.target === ref.current && !busy) onClose();
      }}
      className={`m-auto w-[calc(100%-2rem)] rounded-lg border border-line-strong bg-paper p-0 text-ink shadow-pop ${
        size === 'md' ? 'max-w-xl' : 'max-w-md'
      }`}
    >
      {open && (
        <div className="p-5 sm:p-6">
          <div className="mb-4 flex items-start justify-between gap-4">
            <div>
              <h2 id={titleId} className="display text-2xl">
                {title}
              </h2>
              {description && (
                <div id={descId} className="mt-1 text-[15px] text-muted">
                  {description}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              aria-label="Close"
              className="-mr-2 -mt-1 inline-flex size-10 shrink-0 items-center justify-center rounded-md text-muted hover:bg-raised hover:text-ink disabled:opacity-40"
            >
              <CloseIcon />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}
