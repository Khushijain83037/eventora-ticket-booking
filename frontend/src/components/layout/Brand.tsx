import { Link } from 'react-router';

/** Eventora wordmark: a yellow admission ticket with a red punch, then the name in charcoal. */
export function Brand({ tone = 'dark' }: { tone?: 'dark' | 'light' }) {
  return (
    <Link to="/" className="inline-flex shrink-0 items-center gap-2 rounded-md" aria-label="Eventora home">
      <TicketMark />
      <span className={`display text-[21px] tracking-[-0.03em] ${tone === 'light' ? 'text-white' : 'text-ink'}`}>Eventora</span>
    </Link>
  );
}

export function TicketMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <g transform="rotate(-12 16 16)">
        <path
          d="M3 9h26v4.5a2.5 2.5 0 0 0 0 5V23H3v-4.5a2.5 2.5 0 0 0 0-5z"
          fill="#ffc83d"
          stroke="#171717"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path d="M11 11.5v2M11 15v2M11 18.5v2" stroke="#171717" strokeWidth="2" strokeLinecap="round" />
        <circle cx="19.5" cy="16" r="2.6" fill="#d92332" />
      </g>
    </svg>
  );
}
