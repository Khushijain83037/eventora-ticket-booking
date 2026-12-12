import type { ReactNode } from 'react';
import { AlertIcon, RefreshIcon } from '../icons';
import { Button } from './Button';

/** Placeholder rows shaped like the content they stand in for, announced once to screen readers. */
export function LoadingRows({ rows = 4, label }: { rows?: number; label: string }) {
  return (
    <div role="status" aria-live="polite" className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-paper">
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4 px-4 py-5" aria-hidden="true">
          <div className="h-4 w-14 animate-pulse rounded-sm bg-line" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-1/2 animate-pulse rounded-sm bg-line" />
            <div className="h-3 w-1/3 animate-pulse rounded-sm bg-line/70" />
          </div>
          <div className="hidden h-9 w-24 animate-pulse rounded-md bg-line sm:block" />
        </div>
      ))}
    </div>
  );
}

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}

export function EmptyState({ icon, title, children, action }: EmptyStateProps) {
  return (
    <div className="rounded-lg border border-dashed border-line-strong bg-paper px-6 py-12 text-center">
      <div className="mx-auto mb-3 flex size-11 items-center justify-center rounded-md bg-raised text-muted">{icon}</div>
      <h3 className="text-lg font-semibold">{title}</h3>
      {children && <p className="mx-auto mt-1 max-w-md text-[15px] text-muted">{children}</p>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

export function ErrorState({ title, message, onRetry }: { title: string; message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col gap-4 border border-danger/30 bg-danger-soft px-5 py-5 sm:flex-row sm:items-center">
      <AlertIcon size={22} className="shrink-0 text-danger" />
      <div className="flex-1">
        <p className="font-semibold text-ink">{title}</p>
        <p className="text-[15px] text-ink-soft">{message}</p>
      </div>
      {onRetry && (
        <Button onClick={onRetry} icon={<RefreshIcon size={16} />}>
          Try again
        </Button>
      )}
    </div>
  );
}

/** Inline message inside forms and dialogs. */
export function Notice({ tone, children }: { tone: 'error' | 'success'; children: ReactNode }) {
  const styles = tone === 'error' ? 'bg-danger-soft text-danger border-danger/30' : 'bg-ok-soft text-ok border-ok/30';
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`flex gap-2 rounded-md border px-3 py-2.5 text-sm ${styles}`}>
      {tone === 'error' && <AlertIcon size={16} className="mt-0.5 shrink-0" />}
      <div>{children}</div>
    </div>
  );
}
