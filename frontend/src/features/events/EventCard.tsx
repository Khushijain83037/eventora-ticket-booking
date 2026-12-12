import { Link } from 'react-router';
import type { EventItem } from '../../api/types';
import { HeartIcon } from '../../components/icons';
import { getBookability, seatsLabel } from '../../lib/booking';
import { imageFor } from '../../lib/eventImages';
import { formatDay, formatPrice, formatTime } from '../../lib/format';
import { categoryLabel } from '../../lib/labels';

interface EventCardProps {
  event: EventItem;
  now: Date;
  onBook: (event: EventItem) => void;
  /**
   * poster: photo with details underneath, for grids.
   * feature: a larger version for the editorial row.
   * compact: a thumbnail row for lists; the whole row opens booking.
   */
  variant?: 'poster' | 'feature' | 'compact';
  /** Eager-load images for cards above the fold. */
  priority?: boolean;
  /** Offer the heart only when there is somewhere to save to (signed in). */
  saved?: boolean;
  onToggleSave?: (eventId: number) => void;
}

const blockedLabel = { 'sold-out': 'Sold out', started: 'Started' } as const;

export function EventCard({ event, now, onBook, variant = 'poster', priority = false, saved = false, onToggleSave }: EventCardProps) {
  const { canBook, reason } = getBookability(event, now);
  const blocked = blockedLabel[reason as keyof typeof blockedLabel];
  const props = { event, canBook, blocked, onBook, priority, saved, onToggleSave };
  return variant === 'compact' ? <CompactRow {...props} /> : <Poster {...props} large={variant === 'feature'} />;
}

interface InnerProps {
  event: EventItem;
  canBook: boolean;
  blocked?: string;
  onBook: (event: EventItem) => void;
  priority: boolean;
  saved: boolean;
  onToggleSave?: (eventId: number) => void;
}

const detailsPath = (e: EventItem) => `/events/${e.id}`;
const when = (e: EventItem) => `${formatDay(e.startsAt)} · ${formatTime(e.startsAt)}`;

function Availability({ seats, className = '' }: { seats: number; className?: string }) {
  if (seats <= 0) return null;
  const low = seats <= 10;
  return <span className={`tabular text-[13px] ${low ? 'font-medium text-warn' : 'text-muted'} ${className}`}>{seatsLabel(seats)}</span>;
}

function SaveButton({ event, saved, onToggleSave, className = '' }: Pick<InnerProps, 'event' | 'saved' | 'onToggleSave'> & { className?: string }) {
  if (!onToggleSave) return null;
  return (
    <button
      type="button"
      onClick={() => onToggleSave(event.id)}
      aria-pressed={saved}
      aria-label={`Save ${event.name}`}
      className={`z-10 inline-flex size-9 items-center justify-center rounded-full bg-paper shadow-card transition duration-150 hover:scale-105 active:scale-95 ${
        saved ? 'text-signal' : 'text-ink'
      } ${className}`}
    >
      <HeartIcon size={17} filled={saved} />
    </button>
  );
}

function Poster({ event, canBook, blocked, onBook, priority, saved, onToggleSave, large }: InnerProps & { large: boolean }) {
  return (
    <article className="group flex h-full flex-col">
      <div className={`relative overflow-hidden rounded-lg bg-raised ${large ? 'aspect-[16/10]' : 'aspect-[4/3]'}`}>
        <Link to={detailsPath(event)} tabIndex={-1} aria-hidden="true" className="absolute inset-0" />
        <img
          src={imageFor(event)}
          alt=""
          width={800}
          height={500}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          className={`pointer-events-none size-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.03] ${canBook ? '' : 'opacity-60 grayscale'}`}
        />
        <SaveButton event={event} saved={saved} onToggleSave={onToggleSave} className="absolute right-3 top-3" />
      </div>

      <div className="flex flex-1 flex-col pt-3">
        <p className="kicker text-signal">{when(event)}</p>
        <h3 className={`mt-1 line-clamp-2 font-semibold leading-snug text-ink ${large ? 'display text-[22px] sm:text-2xl' : 'text-base'}`}>
          <Link to={detailsPath(event)} className="hover:underline hover:decoration-1 hover:underline-offset-4">
            {event.name}
          </Link>
        </h3>
        <p className="mt-1 line-clamp-1 text-sm text-muted">{event.venue}</p>

        <div className="mt-auto flex items-center justify-between gap-3 pt-3">
          <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
            <span className="text-muted">
              From <span className="tabular font-semibold text-ink">{formatPrice(event.priceCents)}</span>
            </span>
            <Availability seats={event.seatsAvailable} />
            <span className="sr-only">
              {categoryLabel(event.category)} · code {event.code}
            </span>
          </p>
          {canBook ? (
            <button
              type="button"
              onClick={() => onBook(event)}
              aria-label={`Book tickets for ${event.name}`}
              className={`inline-flex shrink-0 items-center rounded-md bg-signal font-semibold text-white shadow-button transition duration-150 hover:bg-signal-hover active:translate-y-px ${
                large ? 'min-h-10 px-4 text-sm' : 'min-h-9 px-3.5 text-[13px]'
              }`}
            >
              Book
            </button>
          ) : (
            <button
              type="button"
              disabled
              className="inline-flex min-h-9 shrink-0 cursor-not-allowed items-center rounded-md bg-raised px-3.5 text-[13px] font-semibold text-muted"
            >
              {blocked}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

/** List row: thumbnail, details and price. The row opens the event page; Book opens booking. */
function CompactRow({ event, canBook, blocked, onBook, saved, onToggleSave }: InnerProps) {
  return (
    <article className="group relative flex items-center gap-4 rounded-lg p-2 transition-colors duration-150 hover:bg-raised">
      <div className="aspect-[4/3] w-24 shrink-0 overflow-hidden rounded-md bg-raised sm:w-28">
        <img
          src={imageFor(event)}
          alt=""
          width={224}
          height={168}
          loading="lazy"
          decoding="async"
          className={`size-full object-cover ${canBook ? '' : 'opacity-60 grayscale'}`}
        />
      </div>
      <div className="min-w-0 flex-1">
        <p className="kicker text-signal">{when(event)}</p>
        <h3 className="mt-0.5 truncate text-[15px] font-semibold text-ink">
          {/* The stretched link makes the whole row open the event page. */}
          <Link to={detailsPath(event)} className="after:absolute after:inset-0 after:rounded-lg">
            {event.name}
          </Link>
        </h3>
        <p className="truncate text-[13px] text-muted">{event.venue}</p>
        <p className="mt-1 flex flex-wrap items-baseline gap-x-2 text-[13px]">
          <span className="tabular font-semibold text-ink">{formatPrice(event.priceCents)}</span>
          {blocked ? <span className="font-medium text-muted">{blocked}</span> : <Availability seats={event.seatsAvailable} />}
        </p>
      </div>
      <div className="relative z-10 flex shrink-0 items-center gap-2">
        <SaveButton event={event} saved={saved} onToggleSave={onToggleSave} />
        {canBook ? (
          <button
            type="button"
            onClick={() => onBook(event)}
            aria-label={`Book tickets for ${event.name}`}
            className="hidden min-h-9 items-center rounded-md bg-signal px-3 text-[13px] font-semibold text-white shadow-button transition duration-150 hover:bg-signal-hover active:translate-y-px sm:inline-flex"
          >
            Book
          </button>
        ) : (
          <button type="button" disabled aria-label={blocked} className="sr-only" />
        )}
      </div>
    </article>
  );
}
