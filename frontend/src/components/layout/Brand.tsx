import { Link } from 'react-router';

/** Eventora wordmark: three equaliser bars in the pink tile, echoing the beat loader. */
export function Brand({ size = 'md' }: { size?: 'md' | 'lg' }) {
  const tile = size === 'lg' ? 36 : 30;
  return (
    <Link to="/" className="inline-flex items-center gap-2.5 rounded-md" aria-label="Eventora home">
      <svg width={tile} height={tile} viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="8" fill="#ff2e6e" />
        <g fill="#fff">
          <rect x="8" y="13" width="3" height="10" rx="1.5" />
          <rect x="14.5" y="8" width="3" height="15" rx="1.5" />
          <rect x="21" y="11" width="3" height="12" rx="1.5" />
        </g>
      </svg>
      <span className={`display ${size === 'lg' ? 'text-[28px]' : 'text-[23px]'}`}>
        Event<span className="accent">ora</span>
      </span>
    </Link>
  );
}
