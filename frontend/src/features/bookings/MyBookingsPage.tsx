import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { api, ApiError } from '../../api/client';
import type { Booking } from '../../api/types';
import { ArrowRightIcon, TicketIcon } from '../../components/icons';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { Segmented } from '../../components/ui/Segmented';
import { EmptyState, ErrorState, LoadingRows, Notice } from '../../components/ui/States';
import { useToast } from '../../components/ui/Toast';
import { canCancel } from '../../lib/booking';
import { formatDateTime, formatPrice } from '../../lib/format';
import { useNow } from '../../lib/useNow';
import { useResource } from '../../lib/useResource';
import { BookingStub } from './BookingStub';

type View = 'upcoming' | 'past';

export function MyBookingsPage() {
  const bookings = useResource((signal) => api.myBookings(signal).then((r) => r.bookings), 'mine');
  const now = useNow();
  const [view, setView] = useState<View>('upcoming');
  const [cancelling, setCancelling] = useState<Booking | null>(null);

  const { upcoming, past } = useMemo(() => {
    const list = bookings.data ?? [];
    const isUpcoming = (b: Booking) => b.status === 'CONFIRMED' && new Date(b.event.startsAt) > now;
    return {
      upcoming: list.filter(isUpcoming).sort((a, b) => a.event.startsAt.localeCompare(b.event.startsAt)),
      past: list.filter((b) => !isUpcoming(b)).sort((a, b) => b.event.startsAt.localeCompare(a.event.startsAt)),
    };
  }, [bookings.data, now]);

  const shown = view === 'upcoming' ? upcoming : past;

  return (
    <div className="mx-auto w-full max-w-3xl animate-rise px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display text-[34px] sm:text-[40px]">My bookings</h1>
          <p className="text-[15px] text-muted">Cancel any confirmed booking until its event starts.</p>
        </div>
        {bookings.data && bookings.data.length > 0 && (
          <Segmented
            label="Show bookings"
            value={view}
            onChange={setView}
            options={[
              { value: 'upcoming', label: 'Upcoming', count: upcoming.length },
              { value: 'past', label: 'Past and cancelled', count: past.length },
            ]}
          />
        )}
      </div>

      {bookings.status === 'loading' && !bookings.data && <LoadingRows rows={3} label="Loading your bookings" />}
      {bookings.status === 'error' && (
        <ErrorState title="Your bookings couldn't be loaded" message={bookings.error.message} onRetry={bookings.reload} />
      )}

      {bookings.data && bookings.data.length === 0 && (
        <EmptyState
          icon={<TicketIcon />}
          title="No bookings yet"
          action={
            <Link
              to="/events"
              className="inline-flex min-h-11 items-center gap-2 rounded-md bg-signal px-4 text-[15px] font-medium text-white hover:bg-signal-hover"
            >
              Browse events
              <ArrowRightIcon size={16} />
            </Link>
          }
        >
          Tickets you book will appear here with their reference and total.
        </EmptyState>
      )}

      {bookings.data && bookings.data.length > 0 && shown.length === 0 && (
        <EmptyState icon={<TicketIcon />} title={view === 'upcoming' ? 'Nothing coming up' : 'No past or cancelled bookings'}>
          {view === 'upcoming' ? 'Your confirmed tickets for future events will show here.' : 'Bookings move here after the event or once cancelled.'}
        </EmptyState>
      )}

      {shown.length > 0 && (
        <ul className="space-y-3">
          {shown.map((b) => (
            <BookingStub key={b.id} booking={b} cancellable={canCancel(b, now)} onCancel={setCancelling} />
          ))}
        </ul>
      )}

      <CancelDialog booking={cancelling} onClose={() => setCancelling(null)} onCancelled={bookings.reload} />
    </div>
  );
}

function CancelDialog({ booking, onClose, onCancelled }: { booking: Booking | null; onClose: () => void; onCancelled: () => void }) {
  const { notify } = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const close = () => {
    setError(null);
    onClose();
  };

  async function confirm() {
    if (!booking || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      await api.cancelBooking(booking.id);
      notify(`Booking for ${booking.event.name} cancelled`);
      onCancelled();
      close();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Cancellation failed. Try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={booking !== null} onClose={close} title="Cancel this booking?" busy={submitting}>
      {booking && (
        <>
          <p className="text-[15px]">
            <strong>{booking.event.name}</strong>, {formatDateTime(booking.event.startsAt)}.{' '}
            {booking.tickets} {booking.tickets === 1 ? 'ticket goes' : 'tickets go'} back on sale and the booking of{' '}
            {formatPrice(booking.totalPriceCents)} is marked cancelled. This can't be undone.
          </p>
          {error && (
            <div className="mt-4">
              <Notice tone="error">{error}</Notice>
            </div>
          )}
          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button onClick={close} disabled={submitting}>
              Keep booking
            </Button>
            <Button variant="primary" onClick={confirm} loading={submitting}>
              Cancel booking
            </Button>
          </div>
        </>
      )}
    </Dialog>
  );
}
