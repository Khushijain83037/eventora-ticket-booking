import { Link } from 'react-router';

/** Eventora wordmark: a tilted admission ticket in the accent colour. */
export function Brand({ size = 'md' }: { size?: 'md' | 'lg' }) {
  const mark = size === 'lg' ? 34 : 30;
  return (
    <Link to="/" className="inline-flex shrink-0 items-center gap-2 rounded-md" aria-label="Eventora home">
      <TicketMark size={mark} />
      <span className={`display ${size === 'lg' ? 'text-[26px]' : 'text-[22px]'}`}>
        Event<span className="accent">ora</span>
      </span>
    </Link>
  );
}

export function TicketMark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <g transform="rotate(-18 16 16)" fill="none" stroke="#ff2e6e" strokeWidth="2.6" strokeLinejoin="round">
        <path d="M4 10h24v4a2.5 2.5 0 0 0 0 5v4H4v-4a2.5 2.5 0 0 0 0-5z" />
        <path d="M12 11.5v2M12 16v1M12 19.5v2" strokeLinecap="round" />
      </g>
    </svg>
  );
}
