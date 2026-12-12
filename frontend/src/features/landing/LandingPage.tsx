import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { api } from '../../api/client';
import type { Category, EventItem } from '../../api/types';
import { useAuth } from '../../auth/AuthContext';
import { useCity } from '../../city/CityContext';
import {
  ArrowRightIcon,
  BoltIcon,
  CalendarIcon,
  GridIcon,
  MasksIcon,
  MusicIcon,
  PinIcon,
  PresentationIcon,
  SearchIcon,
  ShieldIcon,
  TicketIcon,
  TrophyIcon,
} from '../../components/icons';
import { ErrorState } from '../../components/ui/States';
import { categoryImage } from '../../lib/eventImages';
import { useNow } from '../../lib/useNow';
import { useResource } from '../../lib/useResource';
import { BookDialog } from '../events/BookDialog';
import { EventCard } from '../events/EventCard';

const CATEGORY_TILES: { value: Category | ''; label: string; icon: ReactNode }[] = [
  { value: '', label: 'All events', icon: <GridIcon size={22} /> },
  { value: 'CONCERT', label: 'Concerts', icon: <MusicIcon size={22} /> },
  { value: 'CONFERENCE', label: 'Conferences', icon: <PresentationIcon size={22} /> },
  { value: 'SPORTS', label: 'Sports', icon: <TrophyIcon size={22} /> },
  { value: 'THEATRE', label: 'Theatre', icon: <MasksIcon size={22} /> },
];

/**
 * Public home page. Anyone can see it; events are only fetched for signed-in
 * visitors because the API requires a login to list them.
 */
export function LandingPage() {
  const { user } = useAuth();
  const { city, openPicker } = useCity();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  function search(e: FormEvent) {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `/events?name=${encodeURIComponent(q)}` : '/events');
  }

  return (
    <>
      {/* Hero */}
      <section className="relative isolate overflow-hidden">
        <img
          src="/images/hero.webp"
          alt=""
          width={1800}
          height={1000}
          fetchPriority="high"
          className="absolute inset-0 -z-10 size-full object-cover object-[70%_center] saturate-150"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-canvas via-canvas/75 to-signal/10" aria-hidden="true" />
        <div className="absolute inset-x-0 bottom-0 -z-10 h-32 bg-gradient-to-t from-canvas to-transparent" aria-hidden="true" />

        <div className="mx-auto max-w-7xl px-4 pb-14 pt-14 sm:px-6 sm:pb-20 sm:pt-20 lg:pb-24 lg:pt-24">
          <div className="max-w-xl">
            <button
              type="button"
              onClick={openPicker}
              className="animate-rise inline-flex min-h-9 items-center gap-1.5 rounded-full border border-signal/40 bg-signal-soft/70 px-3 text-sm font-medium text-ink backdrop-blur"
            >
              <PinIcon size={14} className="text-signal" />
              {city ? `Happening in ${city}` : 'Happening across India'}
              <span className="text-muted">· change</span>
            </button>
            <h1 className="display animate-rise mt-5 text-[42px] [animation-delay:80ms] sm:text-[58px] lg:text-[68px]">
              Find and book <span className="accent">live events</span> near you
            </h1>
            <p className="animate-rise mt-4 max-w-md text-[17px] text-ink-soft [animation-delay:160ms]">
              Concerts, conferences, sport and theatre. Choose how many tickets, see the total, and you're in.
            </p>

            <form
              onSubmit={search}
              role="search"
              className="animate-rise mt-7 flex items-center gap-2 rounded-full bg-ink p-1.5 pl-4 shadow-pop [animation-delay:240ms]"
            >
              <SearchIcon size={19} className="shrink-0 text-subtle" />
              <label htmlFor="hero-search" className="sr-only">
                Search events
              </label>
              <input
                id="hero-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search events by name"
                className="min-h-11 w-full bg-transparent text-[16px] text-canvas outline-none placeholder:text-subtle"
              />
              <button
                type="submit"
                className="inline-flex min-h-11 shrink-0 items-center rounded-full bg-signal px-5 font-semibold text-white transition hover:bg-signal-hover"
              >
                Search
              </button>
            </form>

            <ul className="animate-rise mt-7 grid max-w-md grid-cols-3 gap-3 text-sm [animation-delay:320ms]">
              <Fact icon={<TicketIcon size={18} />} title="Live seats" text="Counts update as you book" />
              <Fact icon={<ShieldIcon size={18} />} title="Secure" text="Signed-in bookings only" />
              <Fact icon={<BoltIcon size={18} />} title="Instant" text="Confirmed in seconds" />
            </ul>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section aria-label="Browse by category" className="mx-auto max-w-7xl px-4 sm:px-6">
        <ul className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-5 sm:overflow-visible sm:px-0">
          {CATEGORY_TILES.map((c, i) => (
            <li key={c.label} className="snap-start">
              <Link
                to={c.value ? `/events?category=${c.value}` : '/events'}
                className={`flex h-24 w-28 flex-col items-center justify-center gap-2 rounded-lg border text-sm font-medium transition hover:-translate-y-0.5 hover:border-signal sm:w-auto ${
                  i === 0 ? 'border-signal bg-signal-soft text-ink' : 'border-line bg-paper text-ink-soft'
                }`}
              >
                <span className={i === 0 ? 'text-signal' : 'text-muted'}>{c.icon}</span>
                {c.label}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {user ? <PopularEvents city={city} /> : <GuestPreview />}

      {/* Banner */}
      <section className="mx-auto mt-16 max-w-7xl px-4 sm:px-6">
        <div className="relative isolate overflow-hidden rounded-lg border border-line">
          <img
            src="/images/banner.webp"
            alt=""
            loading="lazy"
            width={1800}
            height={700}
            className="absolute inset-0 -z-10 size-full object-cover"
          />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-canvas via-canvas/80 to-transparent" aria-hidden="true" />
          <div className="max-w-lg px-6 py-12 sm:px-10 sm:py-16">
            <p className="text-sm font-semibold text-signal">New Year's Eve</p>
            <h2 className="display mt-2 text-[32px] sm:text-[42px]">Ring in the new year somewhere loud</h2>
            <p className="mt-3 text-ink-soft">Concerts and countdown nights go fast. Search the last week of December before seats run out.</p>
            <Link
              to={yearEndLink()}
              className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-full bg-signal px-5 font-semibold text-white shadow-glow transition hover:bg-signal-hover"
            >
              See year-end events
              <ArrowRightIcon size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section aria-labelledby="how" className="mx-auto mt-16 max-w-7xl px-4 sm:px-6">
        <h2 id="how" className="display text-[28px] sm:text-[34px]">
          Booked in three steps
        </h2>
        <ol className="mt-6 grid gap-4 md:grid-cols-3">
          <Step n={1} title="Find it" text="Search by name, venue, category, date or price. Only upcoming events are listed." />
          <Step n={2} title="Pick your tickets" text="Choose how many. You see the total before you confirm, and can't book more than are left." />
          <Step n={3} title="Change your mind?" text="Cancel from My bookings any time before the event starts. The seats go back on sale." />
        </ol>
      </section>
    </>
  );
}

/** Search link for 24 Dec to 1 Jan of the coming (or current) year end. */
function yearEndLink(today = new Date()) {
  const year = today.getFullYear();
  return `/events?from=${year}-12-24&to=${year + 1}-01-01`;
}

function Fact({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return (
    <li>
      <span className="text-signal">{icon}</span>
      <span className="mt-1 block font-semibold">{title}</span>
      <span className="block text-xs text-muted">{text}</span>
    </li>
  );
}

function Step({ n, title, text }: { n: number; title: string; text: string }) {
  return (
    <li className="rounded-lg border border-line bg-paper p-5">
      <span className="tabular inline-flex size-9 items-center justify-center rounded-full bg-signal-soft font-bold text-signal">{n}</span>
      <h3 className="mt-3 text-lg font-bold">{title}</h3>
      <p className="mt-1 text-[15px] text-muted">{text}</p>
    </li>
  );
}

function SectionHead({ title, accent, to }: { title: string; accent?: string; to: string }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <h2 className="display text-[28px] sm:text-[34px]">
        {title} {accent && <span className="accent">{accent}</span>}
      </h2>
      <Link to={to} className="inline-flex min-h-11 shrink-0 items-center gap-1 text-[15px] font-semibold text-signal hover:text-signal-hover">
        View all
        <ArrowRightIcon size={16} />
      </Link>
    </div>
  );
}

/** Signed in: the next events, in the chosen city first. */
function PopularEvents({ city }: { city: string | null }) {
  const events = useResource((signal) => api.listEvents(signal).then((r) => r.events), 'landing');
  const now = useNow();
  const [booking, setBooking] = useState<EventItem | null>(null);

  const { list, inCity } = useMemo(() => {
    const all = [...(events.data ?? [])].sort((a, b) => a.startsAt.localeCompare(b.startsAt));
    const local = city ? all.filter((e) => e.venue.toLowerCase().includes(city.toLowerCase())) : [];
    return local.length ? { list: local.slice(0, 8), inCity: true } : { list: all.slice(0, 8), inCity: false };
  }, [events.data, city]);

  return (
    <section aria-labelledby="popular" className="mx-auto mt-14 max-w-7xl px-4 sm:px-6">
      <div id="popular">
        <SectionHead title={inCity ? 'Coming up in' : 'Coming up'} accent={inCity ? city! : undefined} to="/events" />
      </div>
      {city && !inCity && events.data && events.data.length > 0 && (
        <p className="-mt-3 mb-5 text-[15px] text-muted">Nothing listed in {city} yet, so here's what's on everywhere.</p>
      )}

      {events.status === 'error' && !events.data && (
        <ErrorState title="Events couldn't be loaded" message={events.error.message} onRetry={events.reload} />
      )}
      {events.status === 'loading' && !events.data && <CardSkeletons />}
      {events.data && list.length === 0 && (
        <p className="rounded-lg border border-dashed border-line-strong px-5 py-10 text-center text-muted">
          No upcoming events yet. New ones appear here as soon as they're announced.
        </p>
      )}
      {list.length > 0 && (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {list.map((e, i) => (
            <div key={e.id} className="animate-rise" style={{ animationDelay: `${Math.min(i, 7) * 60}ms` }}>
              <EventCard event={e} now={now} onBook={setBooking} priority={i < 4} />
            </div>
          ))}
        </div>
      )}
      <BookDialog event={booking} onClose={() => setBooking(null)} onBooked={() => events.reload()} />
    </section>
  );
}

/** Signed out: what's on offer, and a way in. */
function GuestPreview() {
  const tiles: { category: Category; title: string; text: string }[] = [
    { category: 'CONCERT', title: 'Concerts', text: 'Gigs, festivals and countdown nights' },
    { category: 'CONFERENCE', title: 'Conferences', text: 'Tech talks, summits and workshops' },
    { category: 'SPORTS', title: 'Sports', text: 'Cricket, football and more, live' },
    { category: 'THEATRE', title: 'Theatre', text: 'Plays, dance and stand-up' },
  ];
  return (
    <section aria-labelledby="whats-on" className="mx-auto mt-14 max-w-7xl px-4 sm:px-6">
      <h2 id="whats-on" className="display mb-5 text-[28px] sm:text-[34px]">
        What's <span className="accent">on</span>
      </h2>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {tiles.map((t, i) => (
          <Link
            key={t.category}
            to={`/events?category=${t.category}`}
            className="group animate-rise relative isolate flex aspect-[4/5] flex-col justify-end overflow-hidden rounded-lg border border-line p-5 transition hover:-translate-y-1 hover:border-signal/60 hover:shadow-glow sm:aspect-[3/4]"
            style={{ animationDelay: `${i * 70}ms` }}
          >
            <img
              src={categoryImage(t.category)}
              alt=""
              loading="lazy"
              width={800}
              height={500}
              className="absolute inset-0 -z-10 size-full object-cover transition duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 -z-10 bg-gradient-to-t from-canvas via-canvas/40 to-transparent" aria-hidden="true" />
            <h3 className="text-xl font-bold">{t.title}</h3>
            <p className="mt-1 text-sm text-ink-soft">{t.text}</p>
            <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-signal">
              Browse
              <ArrowRightIcon size={15} />
            </span>
          </Link>
        ))}
      </div>

      <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-lg border border-line bg-paper p-6 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <CalendarIcon size={22} className="mt-0.5 shrink-0 text-signal" />
          <div>
            <p className="font-semibold">Log in to see dates, seats and prices</p>
            <p className="text-[15px] text-muted">An account takes a minute. You'll need one to book or cancel.</p>
          </div>
        </div>
        <div className="flex w-full gap-2 sm:w-auto">
          <Link to="/login" className="inline-flex min-h-11 flex-1 items-center justify-center rounded-full border border-line-strong px-5 font-semibold hover:bg-raised sm:flex-none">
            Log in
          </Link>
          <Link
            to="/register"
            className="inline-flex min-h-11 flex-1 items-center justify-center rounded-full bg-signal px-5 font-semibold text-white shadow-glow transition hover:bg-signal-hover sm:flex-none"
          >
            Sign up free
          </Link>
        </div>
      </div>
    </section>
  );
}

function CardSkeletons() {
  return (
    <div role="status" aria-label="Loading events" className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="overflow-hidden rounded-lg border border-line bg-paper">
          <div className="aspect-[16/10] animate-pulse bg-raised" />
          <div className="space-y-2 p-4">
            <div className="h-4 w-3/4 animate-pulse rounded bg-raised" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-raised" />
            <div className="h-3 w-2/3 animate-pulse rounded bg-raised" />
          </div>
        </div>
      ))}
    </div>
  );
}
