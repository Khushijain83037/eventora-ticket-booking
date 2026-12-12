import { Link } from 'react-router';
import type { Booking } from '../../api/types';
import { CopyIcon } from '../../components/icons';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useToast } from '../../components/ui/Toast';
import type { BookingState } from '../../lib/eventDetails';
import { imageFor } from '../../lib/eventImages';
import { formatDay, formatPrice, formatTime } from '../../lib/format';
import { bookingRef, categoryLabel } from '../../lib/labels';

interface BookingStubProps {
  booking: Booking;
  state: BookingState;
  cancellable: boolean;
  onCancel: (booking: Booking) => void;
}

const stateBadge: Record<BookingState, { tone: 'ok' | 'neutral' | 'danger'; label: string }> = {
  upcoming: { tone: 'ok', label: 'Confirmed' },
  completed: { tone: 'neutral', label: 'Completed' },
  cancelled: { tone: 'danger', label: 'Cancelled' },
};

/**
 * The digital ticket: event photo and details, then a perforated stub with
 * the booking reference (copyable), ticket count and total paid.
 */
export function BookingStub({ booking, state, cancellable, onCancel }: BookingStubProps) {
  const { event } = booking;
  const ref = bookingRef(booking.id);
  const badge = stateBadge[state];
  const { notify } = useToast();
  const muted = state !== 'upcoming';

  async function copy() {
    try {
      await navigator.clipboard.writeText(ref);
      notify(`Copied ${ref}`);
    } catch {
      notify(`Couldn't copy. Your reference is ${ref}`, 'error');
    }
  }

  return (
    <li className="overflow-hidden rounded-lg bg-paper shadow-card">
      <div className="grid sm:grid-cols-[minmax(0,1fr)_15rem]">
        <div className="flex gap-4 p-4 sm:p-5">
          <img
            src={imageFor({ ...event, imageUrl: null })}
            alt=""
            width={160}
            height={160}
            loading="lazy"
            className={`size-20 shrink-0 rounded-md object-cover sm:size-24 ${muted ? 'grayscale' : ''}`}
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={badge.tone}>{badge.label}</Badge>
              <span className="text-[13px] text-muted">{categoryLabel(event.category)}</span>
            </div>
            <h3 className={`mt-1.5 text-[17px] font-semibold leading-snug ${state === 'cancelled' ? 'text-muted line-through decoration-1' : 'text-ink'}`}>
              <Link to={`/events/${event.id}`} className="hover:underline hover:underline-offset-4">
                {event.name}
              </Link>
            </h3>
            <p className="mt-1 text-sm text-ink-soft">
              {formatDay(event.startsAt)} · {formatTime(event.startsAt)}
            </p>
            <p className="truncate text-sm text-muted">{event.venue}</p>
          </div>
        </div>

        {/* The stub, behind a perforation: dashed line with punched notches. */}
        <div className="relative border-t-2 border-dashed border-line-strong p-4 sm:border-l-2 sm:border-t-0 sm:p-5">
          <span aria-hidden="true" className="absolute -left-2 -top-2 hidden size-4 rounded-full bg-canvas sm:block" />
          <span aria-hidden="true" className="absolute -bottom-2 -left-2 hidden size-4 rounded-full bg-canvas sm:block" />
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:grid-cols-1">
            <div>
              <dt className="text-[12px] text-muted">Booking reference</dt>
              <dd className="mt-0.5 flex items-center gap-1">
                <span className="font-mono text-[15px] font-semibold tracking-wide">{ref}</span>
                <button
                  type="button"
                  onClick={copy}
                  aria-label={`Copy booking reference ${ref}`}
                  className="inline-flex size-8 items-center justify-center rounded-md text-muted transition-colors duration-150 hover:bg-raised hover:text-ink"
                >
                  <CopyIcon size={15} />
                </button>
              </dd>
            </div>
            <div>
              <dt className="text-[12px] text-muted">
                {booking.tickets} × {formatPrice(booking.unitPriceCents)}
              </dt>
              <dd className="tabular mt-0.5 text-[17px] font-bold">{formatPrice(booking.totalPriceCents)}</dd>
            </div>
          </dl>
          {cancellable && (
            <Button size="sm" variant="danger" className="mt-4 w-full" onClick={() => onCancel(booking)} aria-label={`Cancel booking for ${event.name}`}>
              Cancel booking
            </Button>
          )}
        </div>
      </div>
    </li>
  );
}
