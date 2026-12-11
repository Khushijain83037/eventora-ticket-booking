import type { EventItem } from '../../api/types';
import { Button } from '../../components/ui/Button';
import { PinIcon } from '../../components/icons';
import { getBookability, seatsLabel } from '../../lib/booking';
import { formatPrice, formatTime } from '../../lib/format';
import { categoryLabel } from '../../lib/labels';

interface EventRowProps {
  event: EventItem;
  now: Date;
  onBook: (event: EventItem) => void;
}

const disabledLabel = { 'sold-out': 'Sold out', started: 'Started' } as const;

/** One line of the listings: time, what and where, price, seats left, and the Book action. */
export function EventRow({ event, now, onBook }: EventRowProps) {
  const { canBook, reason } = getBookability(event, now);
  const low = event.seatsAvailable > 0 && event.seatsAvailable <= 10;

  return (
    <li className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-4 gap-y-3 px-4 py-4 transition-colors hover:bg-canvas/60 sm:grid-cols-[5rem_minmax(0,1fr)_7rem_6rem_8.5rem] sm:items-center sm:px-5">
      <div className="tabular pt-0.5 text-[15px] font-semibold sm:pt-0">{formatTime(event.startsAt)}</div>

      <div className="min-w-0">
        <p className="text-[17px] font-semibold leading-snug">{event.name}</p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
          <span className="inline-flex items-center gap-1">
            <PinIcon size={14} />
            <span>{event.venue}</span>
          </span>
          <span>{categoryLabel(event.category)}</span>
          <span className="font-mono text-xs text-subtle">{event.code}</span>
        </p>
      </div>

      <div className="col-start-2 flex items-center gap-4 sm:contents">
        <p className="tabular text-[15px] font-medium sm:text-right">{formatPrice(event.priceCents)}</p>
        <p
          className={`tabular text-sm sm:text-right ${
            event.seatsAvailable === 0 ? 'text-muted' : low ? 'font-semibold text-warn' : 'text-ink-soft'
          }`}
        >
          {/* When sold out, the disabled button already says so. */}
          {event.seatsAvailable > 0 ? seatsLabel(event.seatsAvailable) : ''}
        </p>
        <div className="ml-auto sm:ml-0 sm:text-right">
          {canBook ? (
            <Button variant="primary" size="sm" className="sm:w-28" onClick={() => onBook(event)} aria-label={`Book tickets for ${event.name}`}>
              Book
            </Button>
          ) : (
            <Button size="sm" className="sm:w-28" disabled>
              {disabledLabel[reason as keyof typeof disabledLabel]}
            </Button>
          )}
        </div>
      </div>
    </li>
  );
}
