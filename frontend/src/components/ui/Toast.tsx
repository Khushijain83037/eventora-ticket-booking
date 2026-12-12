import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { AlertIcon, CheckIcon } from '../icons';

interface ToastApi {
  /** Shows a short message; 'error' for things that didn't work. */
  notify: (message: string, tone?: Tone) => void;
}

type Tone = 'success' | 'error';

const ToastContext = createContext<ToastApi | null>(null);

/** Brief confirmations after an action succeeds, announced by screen readers. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<{ text: string; tone: Tone } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const notify = useCallback((text: string, tone: Tone = 'success') => {
    setMessage({ text, tone });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(null), 3500);
  }, []);

  const api = useMemo(() => ({ notify }), [notify]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div aria-live="polite" role="status" className="pointer-events-none fixed inset-x-0 bottom-5 z-50 flex justify-center px-4">
        {message && (
          <div className="pointer-events-auto flex items-center gap-2 animate-pop rounded-md bg-night px-4 py-3 text-sm font-medium text-white shadow-pop">
            {message.tone === 'error' ? <AlertIcon size={16} className="text-sun" /> : <CheckIcon size={16} />}
            {message.text}
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
