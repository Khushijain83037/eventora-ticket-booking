import { Link } from 'react-router';

/** Wordmark: a ticket notch in signal red beside the condensed name. */
export function Brand({ inverted = false }: { inverted?: boolean }) {
  return (
    <Link to="/events" className="inline-flex items-center gap-2.5 rounded-sm">
      <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="4" fill={inverted ? '#ffffff' : '#111317'} />
        <path d="M8 11h16v3a2 2 0 0 0 0 4v3H8v-3a2 2 0 0 0 0-4z" fill="#d42a1f" />
      </svg>
      <span className={`display text-[22px] ${inverted ? 'text-white' : 'text-ink'}`}>Turnstile</span>
    </Link>
  );
}
