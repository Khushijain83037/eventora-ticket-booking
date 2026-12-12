import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { ArrowRightIcon, CheckIcon } from '../icons';
import { Brand } from './Brand';

/**
 * Two-panel layout for login and registration: a concert photo that says what
 * Eventora is for, and the form. On phones the photo panel is hidden.
 */
export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: ReactNode; children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
      <aside className="relative isolate hidden overflow-hidden lg:flex lg:flex-col lg:justify-between lg:p-10">
        <img src="/images/auth.webp" alt="" width={760} height={1050} className="absolute inset-0 -z-10 size-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-canvas via-canvas/60 to-canvas/30" aria-hidden="true" />
        <Brand size="lg" />
        <div className="max-w-md animate-rise">
          <p className="display text-[44px]">
            Your next night out is <span className="accent">two clicks</span> away.
          </p>
          <ul className="mt-6 space-y-2.5 text-[15px] text-ink-soft">
            {['Live seat counts on every upcoming event', 'See the total before you confirm', 'Cancel any time before the event starts'].map((t) => (
              <li key={t} className="flex items-center gap-2.5">
                <span className="inline-flex size-5 items-center justify-center rounded-full bg-signal text-white">
                  <CheckIcon size={13} />
                </span>
                {t}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-sm text-muted">Photo: Unsplash</p>
      </aside>

      <section className="flex flex-col bg-canvas px-4 py-6 sm:px-8 lg:justify-center lg:border-l lg:border-line">
        <div className="flex items-center justify-between lg:hidden">
          <Brand />
        </div>
        <div className="mx-auto mt-12 w-full max-w-sm animate-rise lg:mt-0">
          <h1 className="display text-[36px]">{title}</h1>
          <div className="mt-1 text-[15px] text-muted">{subtitle}</div>
          <div className="mt-8">{children}</div>
          <Link to="/" className="mt-8 inline-flex min-h-11 items-center gap-1.5 text-[15px] text-muted hover:text-ink">
            <ArrowRightIcon size={15} className="rotate-180" />
            Back to home
          </Link>
        </div>
      </section>
    </div>
  );
}
