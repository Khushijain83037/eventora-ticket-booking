import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import { api } from '../../api/client';
import type { EventItem } from '../../api/types';
import { useAuth } from '../../auth/AuthContext';
import { CalendarIcon, ExternalIcon, HeartIcon, PinIcon, TicketIcon } from '../../components/icons';
import { Badge } from '../../components/ui/Badge';
import { Skeleton } from '../../components/ui/Skeleton';
import { EmptyState, ErrorState } from '../../components/ui/States';
import { getBookability, seatsLabel } from '../../lib/booking';
import { imageFor } from '../../lib/eventImages';
import { directionsUrl, similarEvents } from '../../lib/eventDetails';
import { formatDay, formatPrice, formatTime } from '../../lib/format';
import { categoryLabel } from '../../lib/labels';
import { useSaved } from '../../lib/saved';
import { useNow } from '../../lib/useNow';
import { useResource } from '../../lib/useResource';
import { BookDialog } from './BookDialog';
import { EventCard } from './EventCard';
import { usePageTitle } from '../../lib/usePageTitle';

const wrap = 'mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-12';

/**
 * One event. The API has no single-event endpoint, so this reads the same
 * protected event list as the rest of the app and picks the event by id.
 */
export function EventDetailsPage() {
  const { id } = useParams();
  const events = useResource((signal) => api.listEvents(signal).then((r) => r.events), 'events-all');
  const event = events.data?.find((e) => String(e.id) === id);
  usePageTitle(event?.name ?? (events.data ? 'Event not found' : 'Event'));

  if (events.status === 'error' && !events.data) {
    return (
      <div className={`${wrap} py-10`}>
        <ErrorState title="This event couldn't be loaded" message={events.error.message} onRetry={events.reload} />
      </div>
    );
  }
  if (!events.data) return <DetailsSkeleton />;
  if (!event) {
    return (
      <div className={`${wrap} py-10`}>
        <EmptyState
          icon={<TicketIcon />}
          title="This event isn't listed any more"
          action={
            <Link to="/events" className="inline-flex min-h-11 items-center rounded-md bg-signal px-5 font-semibold text-white shadow-button hover:bg-signal-hover">
              See upcoming events
            </Link>
          }
        >
          It may have been removed by the organiser, or the link is mistyped.
        </EmptyState>
      </div>
    );
  }
  return <Details event={event} all={events.data} onChanged={events.reload} />;
}

function Details({ event, all, onChanged }: { event: EventItem; all: EventItem[]; onChanged: () => void }) {
  const { user } = useAuth();
  const now = useNow();
  const saved = useSaved(user?.id ?? null);
  const [booking, setBooking] = useState<EventItem | null>(null);
  const { canBook, reason } = getBookability(event, now);
  const similar = useMemo(() => similarEvents(event, all, now, 4), [event, all, now]);
  const category = categoryLabel(event.category);
  const status = canBook ? null : reason === 'started' ? 'This event has started' : 'Sold out';

  const bookButton = (full: boolean) =>
    canBook ? (
      <button
        type="button"
        onClick={() => setBooking(event)}
        className={`inline-flex min-h-12 items-center justify-center rounded-md bg-signal px-6 text-[15px] font-semibold text-white shadow-button transition duration-150 hover:bg-signal-hover active:translate-y-px ${full ? 'w-full' : ''}`}
      >
        Book tickets
      </button>
    ) : (
      <button type="button" disabled className={`inline-flex min-h-12 cursor-not-allowed items-center justify-center rounded-md bg-raised px-6 text-[15px] font-semibold text-muted ${full ? 'w-full' : ''}`}>
        {reason === 'started' ? 'Booking closed' : 'Sold out'}
      </button>
    );

  return (
    <article>
      <div className={`${wrap} pt-6`}>
        <nav aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-x-2 text-[13px] text-muted">
            <li><Link to="/" className="hover:text-ink">Home</Link></li>
            <li aria-hidden="true">/</li>
            <li><Link to="/events" className="hover:text-ink">Events</Link></li>
            <li aria-hidden="true">/</li>
            <li><Link to={`/events?category=${event.category}`} className="hover:text-ink">{category}</Link></li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="max-w-[24ch] truncate text-ink">{event.name}</li>
          </ol>
        </nav>

        <figure className="mt-4 overflow-hidden rounded-lg bg-raised">
          <img
            src={imageFor(event)}
            alt=""
            width={1600}
            height={700}
            fetchPriority="high"
            className={`aspect-[4/3] w-full object-cover sm:aspect-[2/1] lg:aspect-[21/8] ${canBook ? '' : 'grayscale'}`}
          />
        </figure>
      </div>

      <div className={`${wrap} mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12`}>
        <div className="min-w-0 lg:col-span-8">
          <p className="kicker text-signal">{category}</p>
          <h1 className="display mt-2 text-[32px] sm:text-[40px]">{event.name}</h1>

          <dl className="mt-6 grid gap-5 border-y border-line py-5 sm:grid-cols-2">
            <div className="flex gap-3">
              <CalendarIcon size={20} className="mt-0.5 shrink-0 text-muted" />
              <div>
                <dt className="sr-only">Date and time</dt>
                <dd className="font-semibold">{formatDay(event.startsAt)}</dd>
                <dd className="text-sm text-muted">Starts {formatTime(event.startsAt)}</dd>
              </div>
            </div>
            <div className="flex gap-3">
              <PinIcon size={20} className="mt-0.5 shrink-0 text-muted" />
              <div>
                <dt className="sr-only">Venue</dt>
                <dd className="font-semibold">{event.venue}</dd>
                <dd>
                  <a
                    href={directionsUrl(event.venue)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-sm font-medium text-ink underline underline-offset-4 hover:text-signal"
                  >
                    Get directions
                    <ExternalIcon size={14} />
                    <span className="sr-only">(opens Google Maps in a new tab)</span>
                  </a>
                </dd>
              </div>
            </div>
          </dl>

          <section aria-labelledby="about" className="mt-8">
            <h2 id="about" className="display text-[22px]">About this event</h2>
            <p className="mt-3 max-w-[62ch] text-[15px] leading-relaxed text-ink-soft">
              {category} at {event.venue}, starting {formatTime(event.startsAt)} on {formatDay(event.startsAt)}. Tickets are{' '}
              {formatPrice(event.priceCents)} each
              {event.seatsAvailable > 0 ? ` and ${event.seatsAvailable} ${event.seatsAvailable === 1 ? 'seat is' : 'seats are'} still available.` : ', and every seat has been booked.'}{' '}
              Event code <span className="font-mono text-[13px]">{event.code}</span>.
            </p>
          </section>

          <section aria-labelledby="policies" className="mt-10">
            <h2 id="policies" className="display text-[22px]">Booking and cancellation</h2>
            <ul className="mt-3 max-w-[62ch] divide-y divide-line border-y border-line text-[15px]">
              <li className="py-3">
                <span className="font-semibold">Price.</span> You pay {formatPrice(event.priceCents)} per ticket. The total shown before you confirm is the amount charged. There are no booking fees.
              </li>
              <li className="py-3">
                <span className="font-semibold">Tickets.</span> Book any whole number of tickets, up to the seats still available.
              </li>
              <li className="py-3">
                <span className="font-semibold">Booking closes</span> when the event starts.
              </li>
              <li className="py-3">
                <span className="font-semibold">Cancellation.</span> Cancel from My bookings any time before the event starts. Your seats go back on sale.
              </li>
            </ul>
          </section>
        </div>

        {/* Desktop booking panel; stays in view while the details scroll. */}
        <aside aria-label="Tickets" className="hidden lg:col-span-4 lg:block">
          <div className="sticky top-24 rounded-lg bg-paper p-6 shadow-lift">
            <p className="text-sm text-muted">Price per ticket</p>
            <p className="tabular display mt-1 text-[32px]">{formatPrice(event.priceCents)}</p>
            <div className="mt-3 flex items-center gap-2">
              {status ? <Badge tone="neutral">{status}</Badge> : <Badge tone={event.seatsAvailable <= 10 ? 'warn' : 'ok'}>{seatsLabel(event.seatsAvailable)}</Badge>}
            </div>
            <div className="mt-6 flex gap-2">
              <div className="flex-1">{bookButton(true)}</div>
              <SaveToggle event={event} saved={saved.isSaved(event.id)} onToggle={saved.toggle} />
            </div>
            <p className="mt-4 text-[13px] text-muted">Choose how many tickets on the next step and see the total before you confirm.</p>
          </div>
        </aside>
      </div>

      {similar.length > 0 && (
        <section aria-labelledby="similar" className={`${wrap} mt-16`}>
          <h2 id="similar" className="display mb-6 text-[26px]">More like this</h2>
          <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {similar.map((e) => (
              <EventCard key={e.id} event={e} now={now} onBook={setBooking} saved={saved.isSaved(e.id)} onToggleSave={saved.toggle} />
            ))}
          </div>
        </section>
      )}

      {/* Phone booking bar. Sticky, not fixed: it rests above the footer instead of covering it. */}
      <div className="sticky bottom-0 z-20 mt-12 border-t border-line bg-paper/95 lg:hidden">
        <div className={`${wrap} flex items-center gap-3 py-3`}>
          <div className="min-w-0 flex-1">
            <p className="tabular text-lg font-bold leading-tight">{formatPrice(event.priceCents)}</p>
            <p className="truncate text-[13px] text-muted">{status ?? `${seatsLabel(event.seatsAvailable)} · per ticket`}</p>
          </div>
          <SaveToggle event={event} saved={saved.isSaved(event.id)} onToggle={saved.toggle} />
          {bookButton(false)}
        </div>
      </div>

      <BookDialog event={booking} onClose={() => setBooking(null)} onBooked={() => onChanged()} />
    </article>
  );
}

function SaveToggle({ event, saved, onToggle }: { event: EventItem; saved: boolean; onToggle: (id: number) => void }) {
  return (
    <button
      type="button"
      onClick={() => onToggle(event.id)}
      aria-pressed={saved}
      aria-label={`Save ${event.name}`}
      className={`inline-flex size-12 shrink-0 items-center justify-center rounded-md border border-line-strong bg-paper transition duration-150 hover:border-ink/40 active:translate-y-px ${saved ? 'text-signal' : 'text-ink'}`}
    >
      <HeartIcon size={19} filled={saved} />
    </button>
  );
}

function DetailsSkeleton() {
  return (
    <div role="status" className={`${wrap} pt-6`}>
      <span className="sr-only">Loading event</span>
      <Skeleton className="h-3 w-64" />
      <Skeleton className="mt-4 aspect-[4/3] rounded-lg sm:aspect-[2/1] lg:aspect-[21/8]" />
      <div className="mt-8 grid grid-cols-1 gap-12 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="mt-3 h-10 w-3/4" />
          <Skeleton className="mt-6 h-20 w-full" />
        </div>
        <Skeleton className="hidden h-64 rounded-lg lg:col-span-4 lg:block" />
      </div>
    </div>
  );
}
