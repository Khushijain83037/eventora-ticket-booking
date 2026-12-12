import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Brand } from './Brand';

/**
 * Login and registration: the form on the warm page colour, and a tall event
 * photograph on wide screens. The photo keeps its natural colours.
 */
export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: ReactNode; children: ReactNode }) {
  return (
    <div className="grid min-h-dvh bg-canvas lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
      <section className="flex flex-col px-4 py-6 sm:px-10 lg:px-16">
        <div className="flex items-center justify-between">
          <Brand />
          <Link to="/" className="text-sm font-medium text-muted hover:text-ink">
            Back to events
          </Link>
        </div>
        <div className="mx-auto my-auto w-full max-w-[380px] py-12">
          <h1 className="display text-[30px]">{title}</h1>
          <div className="mt-1.5 text-[15px] text-muted">{subtitle}</div>
          <div className="mt-8">{children}</div>
        </div>
      </section>

      <aside className="hidden p-4 lg:block">
        <figure className="relative h-full overflow-hidden rounded-lg">
          <img src="/images/auth.webp" alt="Crowd throwing coloured powder at a Holi celebration" width={900} height={1200} className="size-full object-cover" />
          <figcaption className="absolute bottom-4 left-4 max-w-[260px] rounded-md bg-paper px-4 py-3 shadow-lift">
            <p className="kicker text-signal">Festivals</p>
            <p className="mt-1 text-sm text-ink-soft">Colour runs, food fests and Holi parties, listed with live seat counts.</p>
          </figcaption>
        </figure>
      </aside>
    </div>
  );
}
