import type { ReactNode } from 'react';

type Tone = 'neutral' | 'ok' | 'warn' | 'danger' | 'sun';

const tones: Record<Tone, string> = {
  neutral: 'bg-raised text-ink-soft',
  ok: 'bg-ok-soft text-ok',
  warn: 'bg-warn-soft text-warn',
  danger: 'bg-danger-soft text-danger',
  sun: 'bg-sun text-ink',
};

/** A short status label, e.g. "On sale" or "Cancelled". Only for states, never decoration. */
export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={`inline-flex h-6 items-center rounded-sm px-2 text-[12px] font-semibold whitespace-nowrap ${tones[tone]}`}>
      {children}
    </span>
  );
}
