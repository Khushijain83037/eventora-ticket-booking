import type { EventItem } from '../../api/types';
import { ArrowRightIcon, CalendarIcon, HeartIcon, PinIcon } from '../../components/icons';
import { getBookability, seatsLabel } from '../../lib/booking';
import { imageFor } from '../../lib/eventImages';
import { formatDay, formatPrice, formatTime } from '../../lib/format';
import { categoryLabel } from '../../lib/labels';

interface EventCardProps {
  event: EventItem;
  now: Date;
  onBook: (event: EventItem) => void;
  /** poster: large card with a Book Now button. compact: shorter card for long lists. */
  variant?: 'poster' | 'compact';
  /** Eager-load images for cards above the fold. */
  priority?: boolean;
  /** Offer the heart only when there is somewhere to save to (signed in). */
  saved?: boolean;
  onToggleSave?: (eventId: number) => void;
}

const disabledLabel = { 'sold-out': 'Sold out', started: 'Started' } as const;

/** Event card: photo, title, when and where, category, price, seats and the Book action. */
export function EventCard({ event, now, onBook, variant = 'poster', priority = false, saved = false, onToggleSave }: EventCardProps) {
  const { canBook, reason } = getBookability(event, now);
  const blocked = disabledLabel[reason as keyof typeof disabledLabel];
  const low = event.seatsAvailable > 0 && event.seatsAvailable <= 10;
  const compact = variant === 'compact';

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-xl border border-line bg-paper transition duration-300 hover:-translate-y-1 hover:border-line-strong hover:shadow-pop">
      <div className={`relative overflow-hidden bg-raised ${compact ? 'aspect-[16/8]' : 'aspect-[16/10]'}`}>
        <img
          src={imageFor(event)}
          alt=""
          width={800}
          height={500}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          className={`size-full object-cover transition duration-500 group-hover:scale-105 ${canBook ? '' : 'grayscale-[60%]'}`}
        />
        {blocked && (
          <span className="absolute left-3 top-3 rounded-md bg-canvas/85 px-2 py-1 text-xs font-bold uppercase tracking-wide text-ink backdrop-blur">
            {blocked}
          </span>
        )}
      </div>

      {onToggleSave && (
        <button
          type="button"
          onClick={() => onToggleSave(event.id)}
          aria-pressed={saved}
          aria-label={`Save ${event.name}`}
          className={`absolute right-2.5 top-2.5 z-10 inline-flex size-9 items-center justify-center rounded-full backdrop-blur transition active:scale-90 ${
            saved ? 'bg-signal text-white' : 'bg-canvas/60 text-white hover:bg-canvas/85'
          }`}
        >
          <HeartIcon size={18} filled={saved} />
        </button>
      )}

      <div className={`flex flex-1 flex-col ${compact ? 'p-3.5' : 'p-4'}`}>
        <h3 className={`line-clamp-2 font-bold leading-snug ${compact ? 'text-[15px]' : 'text-[17px]'}`}>{event.name}</h3>
        <p className="mt-2 flex items-center gap-2 text-sm text-ink-soft">
          <CalendarIcon size={15} className="shrink-0 text-signal" />
          <span>
            {formatDay(event.startsAt)} · {formatTime(event.startsAt)}
          </span>
        </p>
        <p className="mt-1 flex items-start gap-2 text-sm text-muted">
          <PinIcon size={15} className="mt-0.5 shrink-0 text-signal" />
          <span className="line-clamp-1">{event.venue}</span>
        </p>

        {!compact && (
          <p className="mt-3">
            <span className="inline-flex rounded-md bg-raised px-2 py-0.5 text-xs font-semibold text-ink-soft">{categoryLabel(event.category)}</span>
          </p>
        )}

        <div className={`mt-auto flex items-end justify-between gap-3 ${compact ? 'pt-3' : 'pt-4'}`}>
          {compact && (
            <span className="inline-flex rounded-full border border-line-strong px-2.5 py-0.5 text-xs font-semibold text-ink-soft">
              {categoryLabel(event.category)}
            </span>
          )}
          <div className={compact ? 'text-right' : ''}>
            <p className="text-sm text-ink-soft">
              From <span className="tabular text-base font-bold text-ok">{formatPrice(event.priceCents)}</span>
            </p>
            <p className={`tabular text-xs ${low ? 'font-semibold text-warn' : 'text-subtle'}`}>
              {event.seatsAvailable > 0 ? seatsLabel(event.seatsAvailable) : ''}
              <span className="sr-only"> · code {event.code}</span>
            </p>
          </div>
          {!compact &&
            (canBook ? (
              <button
                type="button"
                onClick={() => onBook(event)}
                aria-label={`Book tickets for ${event.name}`}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-md bg-signal px-3.5 text-sm font-semibold text-white transition hover:bg-signal-hover active:scale-[0.97]"
              >
                Book Now
                <ArrowRightIcon size={15} />
              </button>
            ) : (
              <button
                type="button"
                disabled
                className="inline-flex min-h-9 cursor-not-allowed items-center rounded-md border border-line-strong px-3.5 text-sm font-semibold text-muted"
              >
                {blocked}
              </button>
            ))}
        </div>
      </div>

      {/* Compact cards are booked by clicking anywhere on the card; the heart sits above this. */}
      {compact &&
        (canBook ? (
          <button type="button" onClick={() => onBook(event)} aria-label={`Book tickets for ${event.name}`} className="absolute inset-0 rounded-xl" />
        ) : (
          <button type="button" disabled aria-label={blocked} className="sr-only" />
        ))}
    </article>
  );
}
