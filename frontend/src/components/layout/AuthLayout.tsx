import type { ReactNode } from 'react';
import { Brand } from './Brand';

/**
 * Two-panel layout for login and registration: a dark panel that says what
 * the product does, and the form. On phones the panel shrinks to a header.
 */
export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: ReactNode; children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="flex flex-col justify-between bg-ink px-6 py-6 text-white sm:px-10 lg:py-10">
        <Brand inverted />
        <div className="hidden max-w-md lg:block">
          <TicketArt />
          <p className="display mt-10 text-[40px]">Concerts, conferences, sport and theatre. One queue-free door.</p>
          <ul className="mt-6 space-y-2 text-[15px] text-white/75">
            <li>See every upcoming event with live seat counts.</li>
            <li>Choose how many tickets, see the total, book.</li>
            <li>Cancel any booking until the event starts.</li>
          </ul>
        </div>
        <p className="hidden text-sm text-white/50 lg:block">Turnstile · Event ticket booking</p>
      </aside>

      <section className="flex items-start justify-center bg-paper px-4 py-10 sm:px-8 lg:items-center">
        <div className="w-full max-w-sm">
          <h1 className="display text-[34px]">{title}</h1>
          <div className="mt-1 text-[15px] text-muted">{subtitle}</div>
          <div className="mt-8">{children}</div>
        </div>
      </section>
    </div>
  );
}

/** A printed admission ticket, drawn to echo the product rather than decorate it. */
function TicketArt() {
  return (
    <svg viewBox="0 0 360 150" className="w-full max-w-sm" role="img" aria-label="Admission ticket">
      <path
        d="M6 6h348v48a20 20 0 0 0 0 42v48H6V96a20 20 0 0 0 0-42z"
        fill="#ffffff"
        transform="translate(0 0)"
      />
      <line x1="262" y1="14" x2="262" y2="136" stroke="#111317" strokeWidth="2" strokeDasharray="5 6" />
      <rect x="26" y="26" width="6" height="98" fill="#d42a1f" />
      <text x="46" y="52" fontFamily="Archivo Variable, sans-serif" fontSize="13" fill="#5a616d">
        Admit one
      </text>
      <text x="46" y="84" fontFamily="Archivo Variable, sans-serif" fontWeight="780" fontStretch="72%" fontSize="30" fill="#111317">
        Indie Night
      </text>
      <text x="46" y="110" fontFamily="Archivo Variable, sans-serif" fontSize="13" fill="#2b2f36">
        Sun 20 Dec · 7:30 pm
      </text>
      <text x="280" y="62" fontFamily="JetBrains Mono Variable, monospace" fontSize="12" fill="#5a616d">
        Tickets
      </text>
      <text x="280" y="88" fontFamily="Archivo Variable, sans-serif" fontWeight="780" fontSize="28" fill="#111317">
        2
      </text>
    </svg>
  );
}
