import type { Booking } from '../../api/types';
import { ClockIcon, PinIcon } from '../../components/icons';
import { Button } from '../../components/ui/Button';
import { formatDateTime, formatPrice } from '../../lib/format';
import { bookingRef, categoryLabel } from '../../lib/labels';

interface BookingStubProps {
  booking: Booking;
  cancellable: boolean;
  onCancel: (booking: Booking) => void;
}

/**
 * A booking laid out like a ticket: event details on the left, the stub with
 * reference, total and status on the right, split by a perforation.
 */
export function BookingStub({ booking, cancellable, onCancel }: BookingStubProps) {
  const { event } = booking;
  const cancelled = booking.status === 'CANCELLED';
  const start = new Date(event.startsAt);

  return (
    <li className={`flex flex-col overflow-hidden rounded-lg border border-line bg-paper transition hover:border-line-strong sm:flex-row ${cancelled ? 'text-muted' : ''}`}>
      <div className="flex flex-1 gap-4 p-4 sm:p-5">
        <div
          className={`flex w-14 shrink-0 flex-col self-start items-center justify-center rounded-md py-2 ${
            cancelled ? 'bg-raised' : 'bg-signal text-white'
          }`}
          aria-hidden="true"
        >
          <span className="text-xs">{start.toLocaleDateString('en-IN', { month: 'short' })}</span>
          <span className="display text-2xl">{start.getDate()}</span>
        </div>
        <div className="min-w-0">
          <p className="text-sm text-muted">{categoryLabel(event.category)}</p>
          <h3 className={`text-lg font-semibold leading-snug ${cancelled ? 'line-through decoration-1' : 'text-ink'}`}>
            {event.name}
          </h3>
          <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
            <span className="inline-flex items-center gap-1">
              <ClockIcon size={14} />
              {formatDateTime(event.startsAt)}
            </span>
            <span className="inline-flex items-center gap-1">
              <PinIcon size={14} />
              {event.venue}
            </span>
          </p>
          <p className="mt-2 text-sm">
            {booking.tickets} × {formatPrice(booking.unitPriceCents)}
          </p>
        </div>
      </div>

      {/* Perforation: dashed rule with notches, horizontal on phones and vertical from sm up. */}
      <div aria-hidden="true" className="relative mx-4 border-t-2 border-dashed border-line-strong sm:mx-0 sm:my-4 sm:border-l-2 sm:border-t-0" />

      <div className="flex items-center justify-between gap-4 p-4 sm:w-56 sm:flex-col sm:items-stretch sm:justify-center sm:p-5">
        <div>
          <p className="font-mono text-xs text-muted">{bookingRef(booking.id)}</p>
          <p className={`tabular display text-2xl ${cancelled ? '' : 'text-ink'}`}>{formatPrice(booking.totalPriceCents)}</p>
          <p className={`mt-0.5 text-sm font-medium ${cancelled ? 'text-muted' : 'text-ok'}`}>
            {cancelled ? 'Cancelled' : 'Confirmed'}
          </p>
        </div>
        {cancellable && (
          <Button size="sm" variant="danger" onClick={() => onCancel(booking)} aria-label={`Cancel booking for ${event.name}`}>
            Cancel
          </Button>
        )}
      </div>
    </li>
  );
}
