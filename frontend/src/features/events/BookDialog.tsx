import { useId, useRef, useState } from 'react';
import { Link } from 'react-router';
import { api, ApiError } from '../../api/client';
import type { Booking, EventItem } from '../../api/types';
import { CheckIcon, CopyIcon, MinusIcon, PlusIcon } from '../../components/icons';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { Notice } from '../../components/ui/States';
import { validateTickets } from '../../lib/booking';
import { formatDateTime, formatPrice } from '../../lib/format';
import { bookingRef } from '../../lib/labels';

interface BookDialogProps {
  /** The event being booked; null keeps the dialog closed. */
  event: EventItem | null;
  onClose: () => void;
  onBooked: (booking: Booking) => void;
}

export function BookDialog({ event, onClose, onBooked }: BookDialogProps) {
  return (
    <Dialog
      open={event !== null}
      onClose={onClose}
      title={event?.name ?? ''}
      description={event ? `${formatDateTime(event.startsAt)} · ${event.venue}` : undefined}
    >
      {/* Keyed by event so each opening starts fresh. */}
      {event && <BookForm key={event.id} event={event} onClose={onClose} onBooked={onBooked} />}
    </Dialog>
  );
}

type Phase = { name: 'editing' } | { name: 'submitting' } | { name: 'done'; booking: Booking } | { name: 'failed'; message: string };

function BookForm({ event, onClose, onBooked }: { event: EventItem; onClose: () => void; onBooked: (b: Booking) => void }) {
  const [value, setValue] = useState('1');
  const [phase, setPhase] = useState<Phase>({ name: 'editing' });
  const [copied, setCopied] = useState(false);
  const inFlight = useRef(false);
  const inputId = useId();
  const errorId = useId();

  const check = validateTickets(value, event.seatsAvailable);
  const count = check.ok ? check.tickets : null;
  const submitting = phase.name === 'submitting';

  const step = (delta: number) => {
    const current = count ?? 1;
    setValue(String(Math.min(event.seatsAvailable, Math.max(1, current + delta))));
    if (phase.name === 'failed') setPhase({ name: 'editing' });
  };

  async function submit() {
    // The ref blocks a second click that lands before React re-renders the disabled button.
    if (!check.ok || inFlight.current) return;
    inFlight.current = true;
    setPhase({ name: 'submitting' });
    try {
      const { booking } = await api.bookTickets(event.id, check.tickets);
      setPhase({ name: 'done', booking });
      onBooked(booking);
    } catch (err) {
      setPhase({ name: 'failed', message: err instanceof ApiError ? err.message : 'Booking failed. Try again.' });
    } finally {
      inFlight.current = false;
    }
  }

  if (phase.name === 'done') {
    const { booking } = phase;
    return (
      <div>
        <div className="flex items-start gap-3 rounded-md border border-ok/30 bg-ok-soft p-4">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-ok text-white">
            <CheckIcon size={16} />
          </span>
          <div>
            <p className="font-semibold">
              {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'} booked
            </p>
            <p className="text-sm text-ink-soft">
              Reference <span className="font-mono font-semibold">{bookingRef(booking.id)}</span> · {formatPrice(booking.totalPriceCents)} total
            </p>
            <button
              type="button"
              onClick={() => void navigator.clipboard?.writeText(bookingRef(booking.id)).then(() => setCopied(true), () => {})}
              className="mt-2 inline-flex min-h-8 items-center gap-1.5 rounded-md text-sm font-medium text-ink underline-offset-4 hover:underline"
            >
              <CopyIcon size={14} />
              {copied ? 'Copied' : 'Copy reference'}
            </button>
          </div>
        </div>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button onClick={onClose}>Done</Button>
          <Link
            to="/bookings"
            className="inline-flex min-h-11 items-center justify-center rounded-md bg-signal px-4 text-[15px] font-semibold text-white shadow-button hover:bg-signal-hover"
          >
            View my bookings
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <label htmlFor={inputId} className="mb-1.5 block text-sm font-medium">
        Tickets
      </label>
      <div className="flex items-stretch gap-2">
        <button
          type="button"
          onClick={() => step(-1)}
          disabled={submitting || (count ?? 1) <= 1}
          aria-label="Remove a ticket"
          className="inline-flex size-11 items-center justify-center rounded-md border border-line-strong bg-paper transition-colors duration-150 hover:border-ink/40 disabled:opacity-40 disabled:hover:border-line-strong"
        >
          <MinusIcon />
        </button>
        <input
          id={inputId}
          type="number"
          inputMode="numeric"
          min={1}
          max={event.seatsAvailable}
          step={1}
          value={value}
          disabled={submitting}
          onChange={(e) => {
            setValue(e.target.value);
            if (phase.name === 'failed') setPhase({ name: 'editing' });
          }}
          aria-invalid={!check.ok || undefined}
          aria-describedby={!check.ok ? errorId : undefined}
          className={`tabular min-h-11 w-20 rounded-md border bg-paper px-3 text-center text-lg font-semibold ${
            check.ok ? 'border-line-strong' : 'border-danger'
          }`}
        />
        <button
          type="button"
          onClick={() => step(1)}
          disabled={submitting || (count ?? 0) >= event.seatsAvailable}
          aria-label="Add a ticket"
          className="inline-flex size-11 items-center justify-center rounded-md border border-line-strong bg-paper transition-colors duration-150 hover:border-ink/40 disabled:opacity-40 disabled:hover:border-line-strong"
        >
          <PlusIcon />
        </button>
        <p className="ml-auto self-center text-right text-sm text-muted">
          {event.seatsAvailable} {event.seatsAvailable === 1 ? 'seat' : 'seats'} left
        </p>
      </div>
      {!check.ok && (
        <p id={errorId} className="mt-1.5 text-sm text-danger">
          {check.message}
        </p>
      )}

      <dl className="mt-5 space-y-2 border-t border-line pt-4 text-[15px]">
        <div className="flex justify-between">
          <dt className="text-muted">Price per ticket</dt>
          <dd className="tabular">{formatPrice(event.priceCents)}</dd>
        </div>
        <div className="flex items-baseline justify-between">
          <dt className="font-semibold">Total</dt>
          <dd data-testid="total" className="tabular display text-2xl">
            {count ? formatPrice(event.priceCents * count) : '—'}
          </dd>
        </div>
      </dl>

      {phase.name === 'failed' && (
        <div className="mt-4">
          <Notice tone="error">{phase.message}</Notice>
        </div>
      )}

      <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button onClick={onClose} disabled={submitting}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" loading={submitting} disabled={!check.ok}>
          Confirm booking
        </Button>
      </div>
    </form>
  );
}
