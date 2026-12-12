import type { EventItem } from '../../api/types';
import { ArrowRightIcon, CalendarIcon, PinIcon } from '../../components/icons';
import { getBookability, seatsLabel } from '../../lib/booking';
import { imageFor } from '../../lib/eventImages';
import { formatDay, formatPrice, formatTime } from '../../lib/format';
import { categoryLabel } from '../../lib/labels';

interface EventCardProps {
  event: EventItem;
  now: Date;
  onBook: (event: EventItem) => void;
  /** Eager-load images for cards above the fold. */
  priority?: boolean;
}

const disabledLabel = { 'sold-out': 'Sold out', started: 'Started' } as const;

/** Poster-style card: photo, title, when and where, category, price, seats left and the Book action. */
export function EventCard({ event, now, onBook, priority = false }: EventCardProps) {
  const { canBook, reason } = getBookability(event, now);
  const low = event.seatsAvailable > 0 && event.seatsAvailable <= 10;

  return (
    <article className="group flex flex-col overflow-hidden rounded-lg border border-line bg-paper transition duration-300 hover:-translate-y-1 hover:border-signal/50 hover:shadow-glow">
      <div className="relative aspect-[16/10] overflow-hidden bg-raised">
        <img
          src={imageFor(event)}
          alt=""
          width={800}
          height={500}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          className={`size-full object-cover transition duration-500 group-hover:scale-105 ${canBook ? '' : 'grayscale-[60%]'}`}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-paper via-transparent to-transparent" aria-hidden="true" />
        <span className="absolute left-3 top-3 rounded-full bg-canvas/80 px-2.5 py-1 text-xs font-semibold backdrop-blur">
          {categoryLabel(event.category)}
        </span>
        {!canBook && (
          <span className="absolute right-3 top-3 rounded-full bg-canvas/85 px-2.5 py-1 text-xs font-semibold text-muted backdrop-blur">
            {disabledLabel[reason as keyof typeof disabledLabel]}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-2 text-[17px] leading-snug font-bold">{event.name}</h3>
        <p className="mt-2 flex items-center gap-2 text-sm text-ink-soft">
          <CalendarIcon size={15} className="shrink-0 text-signal" />
          <span>
            {formatDay(event.startsAt)} · {formatTime(event.startsAt)}
          </span>
        </p>
        <p className="mt-1 flex items-start gap-2 text-sm text-muted">
          <PinIcon size={15} className="mt-0.5 shrink-0 text-signal" />
          <span>{event.venue}</span>
        </p>

        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          <div>
            <p className="text-xs text-muted">From</p>
            <p className="tabular text-lg font-bold text-ok">{formatPrice(event.priceCents)}</p>
            <p className={`tabular text-xs ${low ? 'font-semibold text-warn' : 'text-subtle'}`}>
              {event.seatsAvailable > 0 ? seatsLabel(event.seatsAvailable) : ''}
              <span className="sr-only"> · code {event.code}</span>
            </p>
          </div>
          {canBook ? (
            <button
              type="button"
              onClick={() => onBook(event)}
              aria-label={`Book tickets for ${event.name}`}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-md bg-signal px-4 text-sm font-semibold text-white transition hover:bg-signal-hover active:scale-[0.97]"
            >
              Book now
              <ArrowRightIcon size={15} />
            </button>
          ) : (
            <button
              type="button"
              disabled
              className="inline-flex min-h-10 cursor-not-allowed items-center rounded-md border border-line-strong px-4 text-sm font-semibold text-muted"
            >
              {disabledLabel[reason as keyof typeof disabledLabel]}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
