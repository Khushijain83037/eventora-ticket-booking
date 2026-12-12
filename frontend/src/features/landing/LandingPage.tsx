import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { api } from '../../api/client';
import type { Category, EventItem } from '../../api/types';
import { useAuth } from '../../auth/AuthContext';
import { useCity } from '../../city/CityContext';
import {
  ArrowRightIcon,
  CalendarIcon,
  LaptopIcon,
  LaughIcon,
  MasksIcon,
  MusicIcon,
  PaletteIcon,
  PinIcon,
  SearchIcon,
  SparklesIcon,
  TrophyIcon,
} from '../../components/icons';
import { ErrorState } from '../../components/ui/States';
import { CITIES } from '../../lib/cities';
import { categoryImage } from '../../lib/eventImages';
import { formatDay, formatTime } from '../../lib/format';
import { categoryLabel } from '../../lib/labels';
import { useSaved } from '../../lib/saved';
import { useNow } from '../../lib/useNow';
import { useResource } from '../../lib/useResource';
import { isThisWeekend, weekendRange } from '../../lib/weekend';
import { BookDialog } from '../events/BookDialog';
import { EventCard } from '../events/EventCard';

const CATEGORY_LINKS: { value: Category; label: string; icon: ReactNode }[] = [
  { value: 'CONCERT', label: 'Music', icon: <MusicIcon size={17} /> },
  { value: 'COMEDY', label: 'Comedy', icon: <LaughIcon size={17} /> },
  { value: 'FESTIVAL', label: 'Festivals', icon: <SparklesIcon size={17} /> },
  { value: 'WORKSHOP', label: 'Workshops', icon: <LaptopIcon size={17} /> },
  { value: 'THEATRE', label: 'Theatre', icon: <MasksIcon size={17} /> },
  { value: 'SPORTS', label: 'Sports', icon: <TrophyIcon size={17} /> },
  { value: 'ART', label: 'Art & Culture', icon: <PaletteIcon size={17} /> },
];

const wrap = 'mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-12';
const inCityOf = (city: string) => (e: EventItem) => e.venue.toLowerCase().includes(city.toLowerCase());

/**
 * Home page. Anyone can open it. The API only lists events to signed-in
 * visitors, so guests see the search, categories and cities, and one prompt
 * to log in where the event lists would be.
 */
export function LandingPage() {
  const { user } = useAuth();
  const { city } = useCity();
  const events = useResource(
    (signal) => (user ? api.listEvents(signal).then((r) => r.events) : Promise.resolve(null)),
    user ? `home-${user.id}` : 'home-guest',
  );
  const all = useMemo(
    () => [...(events.data ?? [])].sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
    [events.data],
  );
  const next = city ? all.find(inCityOf(city)) ?? all[0] : all[0];

  return (
    <>
      {/* Keyed by city so the search's city field follows a new choice. */}
      <Hero key={city ?? ''} city={city} next={next} />
      <CategoryStrip />
      {user ? (
        <SignedInSections events={events} all={all} city={city} userId={user.id} />
      ) : (
        <GuestPrompt city={city} />
      )}
      <YearEndBanner city={city} />
      {/* When the city band is last, it meets the footer with no gap. */}
      <Cities all={all} signedIn={Boolean(user)} last={!user || !events.data} />
      {user && events.data && <Discover all={all} userId={user.id} onReload={events.reload} />}
    </>
  );
}

/* ---------- Hero ---------- */

function Hero({ city, next }: { city: string | null; next?: EventItem }) {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [where, setWhere] = useState(city ?? '');
  const [date, setDate] = useState('');

  function search(e: FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (name.trim()) params.set('name', name.trim());
    if (where) params.set('venue', where);
    if (date) {
      params.set('from', date);
      params.set('to', date);
    }
    const q = params.toString();
    navigate(q ? `/events?${q}` : '/events');
  }

  const field = 'min-h-12 w-full bg-transparent px-3 text-[15px] text-ink outline-none placeholder:text-subtle';

  return (
    <section className={`${wrap} grid grid-cols-1 items-center gap-8 pb-10 pt-8 lg:grid-cols-12 lg:gap-12 lg:pb-14 lg:pt-12`}>
      <div className="lg:col-span-6 xl:col-span-5">
        <h1 className="display text-[34px] sm:text-[44px] lg:text-[48px]">
          Tonight's gig, Saturday's stand-up, next month's festival.
        </h1>
        <p className="mt-4 max-w-[46ch] text-base text-muted">
          Live events across India with real-time seat counts. Pick your tickets, see the total, and you're booked.
        </p>

        <form
          onSubmit={search}
          role="search"
          aria-label="Search events"
          className="mt-8 rounded-lg border border-line bg-paper p-2 shadow-lift"
        >
          <div className="grid gap-1 sm:grid-cols-[1.4fr_1fr] lg:grid-cols-1 xl:grid-cols-[1.4fr_1fr]">
            <label className="flex items-center rounded-md pl-3 focus-within:bg-raised">
              <SearchIcon size={17} className="shrink-0 text-muted" />
              <span className="sr-only">Event or artist</span>
              <input type="search" value={name} onChange={(e) => setName(e.target.value)} placeholder="Event or artist" className={field} />
            </label>
            <label className="flex items-center rounded-md border-line pl-3 focus-within:bg-raised sm:border-l xl:border-l">
              <PinIcon size={17} className="shrink-0 text-muted" />
              <span className="sr-only">City</span>
              <select value={where} onChange={(e) => setWhere(e.target.value)} className={`${field} cursor-pointer appearance-none`}>
                <option value="">Any city</option>
                {CITIES.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="mt-1 flex flex-col gap-2 border-t border-line pt-2 sm:flex-row">
            <label className="flex flex-1 items-center rounded-md pl-3 focus-within:bg-raised">
              <CalendarIcon size={17} className="shrink-0 text-muted" />
              <span className="sr-only">Date</span>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={`${field} ${date ? '' : 'text-subtle'}`} />
            </label>
            <button
              type="submit"
              className="inline-flex min-h-12 items-center justify-center rounded-md bg-signal px-7 text-[15px] font-semibold text-white shadow-button transition duration-150 hover:bg-signal-hover active:translate-y-px"
            >
              Find events
            </button>
          </div>
        </form>
      </div>

      {/* Photo: wide on desktop, cropped tighter on phones. A yellow block offsets it for the brand. */}
      <div className="relative lg:col-span-6 xl:col-span-7">
        <div aria-hidden="true" className="absolute -bottom-3 -left-3 hidden h-2/3 w-1/2 rounded-lg bg-sun lg:block" />
        <figure className="relative overflow-hidden rounded-lg bg-raised">
          <img
            src="/images/hero.webp"
            alt="Confetti falling over a festival crowd in front of the main stage"
            width={1400}
            height={1050}
            fetchPriority="high"
            className="aspect-[16/11] w-full object-cover sm:aspect-[16/10] lg:aspect-[5/4] xl:aspect-[4/3]"
          />
          {next && (
            <figcaption className="absolute bottom-3 left-3 right-3 max-w-[340px] rounded-md bg-paper/95 px-4 py-3 shadow-lift sm:bottom-4 sm:left-4">
              <p className="kicker text-signal">Next up{city ? ` in ${city}` : ''}</p>
              <p className="mt-0.5 truncate text-[15px] font-semibold text-ink">{next.name}</p>
              <p className="truncate text-[13px] text-muted">
                {formatDay(next.startsAt)}, {formatTime(next.startsAt)} · {next.venue}
              </p>
            </figcaption>
          )}
        </figure>
      </div>
    </section>
  );
}

/* ---------- Categories ---------- */

function CategoryStrip() {
  return (
    <nav aria-label="Categories" className="border-y border-line bg-paper">
      <ul className={`${wrap} flex gap-1 overflow-x-auto [scrollbar-width:none]`}>
        <li className="shrink-0">
          <Link
            to="/events"
            className="inline-flex min-h-14 items-center gap-2 border-b-2 border-ink px-3 text-sm font-semibold text-ink"
          >
            All events
          </Link>
        </li>
        {CATEGORY_LINKS.map((c) => (
          <li key={c.value} className="shrink-0">
            <Link
              to={`/events?category=${c.value}`}
              className="inline-flex min-h-14 items-center gap-2 border-b-2 border-transparent px-3 text-sm font-medium text-muted transition-colors duration-150 hover:border-line-strong hover:text-ink"
            >
              {c.icon}
              {c.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/* ---------- Signed-in event sections ---------- */

interface SectionHeadProps {
  title: string;
  note?: ReactNode;
  to?: string;
  linkLabel?: string;
}

function SectionHead({ title, note, to, linkLabel = 'See all' }: SectionHeadProps) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
      <div>
        <h2 className="display text-[26px] sm:text-[30px]">{title}</h2>
        {note && <p className="mt-1 text-sm text-muted">{note}</p>}
      </div>
      {to && (
        <Link to={to} className="inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-ink underline-offset-4 hover:underline">
          {linkLabel}
          <ArrowRightIcon size={15} />
        </Link>
      )}
    </div>
  );
}

type EventsResource = ReturnType<typeof useResource<EventItem[] | null>>;

function SignedInSections({ events, all, city, userId }: { events: EventsResource; all: EventItem[]; city: string | null; userId: number }) {
  const now = useNow();
  const saved = useSaved(userId);
  const [booking, setBooking] = useState<EventItem | null>(null);
  const card = { now, onBook: setBooking, onToggleSave: saved.toggle };

  const sections = useMemo(() => {
    const local = city ? all.filter(inCityOf(city)) : [];
    const near = (local.length ? local : all).slice(0, 4);
    // "Going fast": upcoming events with 30 or fewer seats left, fewest first.
    const fast = all
      .filter((e) => e.seatsAvailable > 0 && e.seatsAvailable <= 30 && new Date(e.startsAt) > now)
      .sort((a, b) => a.seatsAvailable - b.seatsAvailable)
      .slice(0, 4);
    const weekend = all.filter((e) => isThisWeekend(e, now)).slice(0, 6);
    return { near, nearIsLocal: local.length > 0, fast, weekend };
  }, [all, city, now]);

  if (events.status === 'error' && !events.data) {
    return (
      <div className={`${wrap} mt-12`}>
        <ErrorState title="We couldn't load events" message={events.error.message} onRetry={events.reload} />
      </div>
    );
  }
  if (!events.data) return <SectionsSkeleton />;
  if (all.length === 0) {
    return (
      <div className={`${wrap} mt-12`}>
        <div className="rounded-lg bg-raised px-6 py-14 sm:px-12">
          <h2 className="display text-2xl">Nothing on sale right now</h2>
          <p className="mt-2 max-w-[52ch] text-muted">New events show up here as soon as they're announced. Check back soon, or save a search on the events page.</p>
        </div>
      </div>
    );
  }

  const { from, to } = weekendRange(now);
  const [featured, ...rest] = sections.fast;

  return (
    <>
      <section aria-labelledby="near-you" className={`${wrap} mt-12 lg:mt-14`}>
        <div id="near-you">
          <SectionHead
            title={sections.nearIsLocal ? `Near you in ${city}` : 'Coming up soon'}
            note={city && !sections.nearIsLocal ? `Nothing listed in ${city} yet, so here's what's next elsewhere.` : undefined}
            to="/events"
          />
        </div>
        <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {sections.near.map((e) => (
            <EventCard key={e.id} event={e} priority saved={saved.isSaved(e.id)} {...card} />
          ))}
        </div>
      </section>

      {featured && (
        <section aria-labelledby="going-fast" className={`${wrap} mt-16 lg:mt-20`}>
          <div id="going-fast">
            <SectionHead title="Going fast" note="Fewest seats left, across all cities." />
          </div>
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-7">
              <EventCard event={featured} variant="feature" saved={saved.isSaved(featured.id)} {...card} />
            </div>
            {rest.length > 0 && (
              <ul className="min-w-0 divide-y divide-line lg:col-span-5">
                {rest.map((e) => (
                  <li key={e.id} className="py-2 first:pt-0">
                    <EventCard event={e} variant="compact" saved={saved.isSaved(e.id)} {...card} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}

      <section aria-labelledby="weekend" className={`${wrap} mt-16 grid grid-cols-1 gap-6 lg:mt-20 lg:grid-cols-12 lg:gap-12`}>
        <div className="lg:col-span-4">
          <h2 id="weekend" className="display text-[26px] sm:text-[30px]">
            This weekend
          </h2>
          <p className="mt-2 text-sm text-muted">
            {formatDay(`${from}T12:00:00`)} – {formatDay(`${to}T12:00:00`)}
          </p>
          <Link
            to={`/events?from=${from}&to=${to}`}
            className="mt-4 inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-ink underline-offset-4 hover:underline"
          >
            Everything this weekend
            <ArrowRightIcon size={15} />
          </Link>
        </div>
        <div className="min-w-0 lg:col-span-8">
          {sections.weekend.length > 0 ? (
            <ul className="grid grid-cols-1 gap-x-6 sm:grid-cols-2">
              {sections.weekend.map((e) => (
                <li key={e.id} className="border-b border-line py-2">
                  <EventCard event={e} variant="compact" saved={saved.isSaved(e.id)} {...card} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-lg bg-raised px-5 py-6 text-[15px] text-muted">
              Nothing listed for this weekend yet. The weekend after is often busier, so try the full calendar.
            </p>
          )}
        </div>
      </section>

      <BookDialog event={booking} onClose={() => setBooking(null)} onBooked={() => events.reload()} />
    </>
  );
}

function SectionsSkeleton() {
  return (
    <div role="status" aria-label="Loading events" className={`${wrap} mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4`}>
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} aria-hidden="true">
          <div className="aspect-[4/3] animate-pulse rounded-lg bg-raised" />
          <div className="mt-3 h-3 w-1/3 animate-pulse rounded bg-raised" />
          <div className="mt-2 h-4 w-3/4 animate-pulse rounded bg-raised" />
          <div className="mt-2 h-3 w-1/2 animate-pulse rounded bg-raised" />
        </div>
      ))}
    </div>
  );
}

/* ---------- Guest prompt ---------- */

function GuestPrompt({ city }: { city: string | null }) {
  const tiles: { category: Category; text: string; className: string }[] = [
    { category: 'CONCERT', text: 'Gigs and DJ nights', className: 'col-span-2 row-span-2 aspect-[4/3] sm:aspect-auto' },
    { category: 'COMEDY', text: 'Stand-up and open mics', className: 'aspect-square sm:aspect-[4/3]' },
    { category: 'WORKSHOP', text: 'Hands-on classes', className: 'aspect-square sm:aspect-[4/3]' },
  ];
  return (
    <section className={`${wrap} mt-12 grid grid-cols-1 gap-8 lg:mt-14 lg:grid-cols-12 lg:items-center lg:gap-12`}>
      <div className="lg:col-span-5">
        <h2 className="display text-[26px] sm:text-[30px]">See what's on{city ? ` in ${city}` : ' near you'}</h2>
        <p className="mt-3 max-w-[44ch] text-[15px] text-muted">
          Log in to see dates, prices and seats left, save events for later and book in a couple of taps.
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          <Link
            to="/register"
            className="inline-flex min-h-11 items-center rounded-md bg-signal px-5 text-[15px] font-semibold text-white shadow-button transition duration-150 hover:bg-signal-hover active:translate-y-px"
          >
            Create an account
          </Link>
          <Link to="/login" className="inline-flex min-h-11 items-center rounded-md border border-line-strong bg-paper px-5 text-[15px] font-semibold hover:border-ink/40">
            Log in
          </Link>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:grid-rows-2 lg:col-span-7">
        {tiles.map((t) => (
          <Link key={t.category} to={`/events?category=${t.category}`} className={`group relative overflow-hidden rounded-lg bg-raised ${t.className}`}>
            <img
              src={categoryImage(t.category)}
              alt=""
              loading="lazy"
              width={800}
              height={500}
              className="absolute inset-0 size-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
            />
            <span className="absolute bottom-2 left-2 rounded-md bg-paper px-2.5 py-1.5 text-[13px] font-semibold text-ink shadow-card">
              {categoryLabel(t.category)} <span className="font-normal text-muted">· {t.text}</span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

/* ---------- New Year banner ---------- */

/** Links to a real search for 24 Dec – 1 Jan around the coming new year. */
function YearEndBanner({ city }: { city: string | null }) {
  const today = new Date();
  // From July on, the coming new year; in the first half, the one that just happened.
  const year = today.getMonth() >= 6 ? today.getFullYear() : today.getFullYear() - 1;
  const params = new URLSearchParams({ from: `${year}-12-24`, to: `${year + 1}-01-01` });
  if (city) params.set('venue', city);

  return (
    <section className={`${wrap} mt-16 lg:mt-20`}>
      <div className="grid overflow-hidden rounded-lg bg-sun md:grid-cols-12">
        <div className="px-6 py-8 sm:px-10 sm:py-10 md:col-span-6 lg:col-span-5">
          <p className="kicker text-ink/70">24 December – 1 January</p>
          <h2 className="display mt-2 text-[30px] leading-[1.05] sm:text-[36px]">New Year's Eve {year + 1}</h2>
          <p className="mt-3 max-w-[38ch] text-[15px] text-ink/80">
            Countdown parties, rooftop gigs and late shows{city ? ` in ${city}` : ''}. The good ones sell out in the last week.
          </p>
          <Link
            to={`/events?${params}`}
            className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-md bg-signal px-5 text-[15px] font-semibold text-white shadow-button transition duration-150 hover:bg-signal-hover active:translate-y-px"
          >
            See New Year events
            <ArrowRightIcon size={16} />
          </Link>
        </div>
        <div className="relative min-h-56 md:col-span-6 lg:col-span-7">
          <img
            src="/images/banner.webp"
            alt="Fireworks over a city skyline at night"
            loading="lazy"
            width={1800}
            height={700}
            className="absolute inset-0 size-full object-cover"
          />
        </div>
      </div>
    </section>
  );
}

/* ---------- Cities (dark band) ---------- */

function Cities({ all, signedIn, last }: { all: EventItem[]; signedIn: boolean; last: boolean }) {
  const { city: current, setCity } = useCity();
  const navigate = useNavigate();
  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of CITIES) map.set(c.name, all.filter(inCityOf(c.name)).length);
    return map;
  }, [all]);

  return (
    <section aria-labelledby="cities" className={`mt-16 bg-night text-white lg:mt-20 ${last ? '-mb-20' : ''}`}>
      <div className={`${wrap} grid grid-cols-1 gap-8 py-12 lg:grid-cols-12 lg:py-16`}>
        <div className="lg:col-span-4">
          <h2 id="cities" className="display text-[26px] sm:text-[30px]">
            Browse by city
          </h2>
          <p className="mt-2 max-w-[34ch] text-sm text-white/65">Pick a city to see only what's on there. You can change it any time from the top bar.</p>
        </div>
        <ul className="grid grid-cols-2 gap-x-8 sm:grid-cols-3 lg:col-span-8 lg:grid-cols-4">
          {CITIES.map((c) => {
            const count = counts.get(c.name) ?? 0;
            const active = c.name === current;
            return (
              <li key={c.name} className="border-b border-white/12">
                <button
                  type="button"
                  onClick={() => {
                    setCity(c.name);
                    navigate('/events');
                  }}
                  className="group flex min-h-14 w-full items-center justify-between gap-2 text-left"
                >
                  <span className={`text-[15px] font-medium transition-colors duration-150 ${active ? 'text-sun' : 'group-hover:text-sun'}`}>
                    {c.name}
                  </span>
                  {signedIn && <span className="tabular text-[13px] text-white/55">{count === 0 ? '—' : `${count} ${count === 1 ? 'event' : 'events'}`}</span>}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/* ---------- Recommendations ---------- */

/**
 * Picks based on saved events when there are any (same categories, not
 * already saved); otherwise one upcoming event from each category.
 */
function Discover({ all, userId, onReload }: { all: EventItem[]; userId: number; onReload: () => void }) {
  const now = useNow();
  const saved = useSaved(userId);
  const [booking, setBooking] = useState<EventItem | null>(null);

  const { title, note, picks } = useMemo(() => {
    const upcoming = all.filter((e) => new Date(e.startsAt) > now);
    const savedEvents = upcoming.filter((e) => saved.ids.includes(e.id));
    if (savedEvents.length) {
      const liked = new Set(savedEvents.map((e) => e.category));
      const picks = upcoming.filter((e) => liked.has(e.category) && !saved.ids.includes(e.id)).slice(0, 4);
      if (picks.length) {
        return { title: 'Picked for you', note: `Because you saved ${savedEvents[0]!.name}${savedEvents.length > 1 ? ' and others' : ''}.`, picks };
      }
    }
    const seen = new Set<Category>();
    const picks = upcoming.filter((e) => !seen.has(e.category) && seen.add(e.category)).slice(0, 4);
    return { title: 'Discover something new', note: 'One upcoming pick from each category.', picks };
  }, [all, now, saved.ids]);

  if (picks.length === 0) return null;

  return (
    <section aria-labelledby="discover" className={`${wrap} mt-16 lg:mt-20`}>
      <div id="discover">
        <SectionHead title={title} note={note} to="/events" linkLabel="Browse all events" />
      </div>
      <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
        {picks.map((e) => (
          <EventCard key={e.id} event={e} now={now} onBook={setBooking} saved={saved.isSaved(e.id)} onToggleSave={saved.toggle} />
        ))}
      </div>
      <BookDialog event={booking} onClose={() => setBooking(null)} onBooked={onReload} />
    </section>
  );
}
