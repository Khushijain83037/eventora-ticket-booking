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
  HeartIcon,
  LaptopIcon,
  LaughIcon,
  MasksIcon,
  MusicIcon,
  PaletteIcon,
  PresentationIcon,
  SearchIcon,
  ShieldIcon,
  SparklesIcon,
  TagIcon,
  TicketIcon,
  TrophyIcon,
} from '../../components/icons';
import { ErrorState } from '../../components/ui/States';
import { categoryImage } from '../../lib/eventImages';
import { useSaved } from '../../lib/saved';
import { useNow } from '../../lib/useNow';
import { useResource } from '../../lib/useResource';
import { BookDialog } from '../events/BookDialog';
import { EventCard } from '../events/EventCard';

const CATEGORY_TILES: { value: Category | ''; label: string; icon: ReactNode }[] = [
  { value: '', label: 'All Events', icon: <GridIcon size={22} /> },
  { value: 'CONCERT', label: 'Music', icon: <MusicIcon size={22} /> },
  { value: 'COMEDY', label: 'Comedy', icon: <LaughIcon size={22} /> },
  { value: 'FESTIVAL', label: 'Festivals', icon: <SparklesIcon size={22} /> },
  { value: 'WORKSHOP', label: 'Workshops', icon: <LaptopIcon size={22} /> },
  { value: 'THEATRE', label: 'Theatre', icon: <MasksIcon size={22} /> },
  { value: 'SPORTS', label: 'Sports', icon: <TrophyIcon size={22} /> },
  { value: 'ART', label: 'Art & Culture', icon: <PaletteIcon size={22} /> },
  { value: 'CONFERENCE', label: 'Conferences', icon: <PresentationIcon size={22} /> },
];

/**
 * Public home page. Anyone can open it; events are fetched only for signed-in
 * visitors because the API requires a login to list them.
 */
export function LandingPage() {
  const { user } = useAuth();
  const { city } = useCity();
  const [category, setCategory] = useState<Category | ''>('');

  return (
    <>
      <Hero />

      {/* Categories: signed in they filter the lists below; signed out they open the events page. */}
      <section aria-label="Browse by category" className="mx-auto mt-2 max-w-7xl px-4 sm:px-6">
        <ul className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:px-0 lg:grid lg:grid-cols-9">
          {CATEGORY_TILES.map((c) => {
            const active = user ? category === c.value : c.value === '';
            const cls = `flex h-[88px] w-[104px] flex-col items-center justify-center gap-2 rounded-xl border text-[13px] font-semibold transition hover:-translate-y-0.5 lg:w-full ${
              active ? 'border-signal bg-signal-soft/70 text-ink' : 'border-line bg-paper text-ink-soft hover:border-line-strong hover:text-ink'
            }`;
            const icon = <span className={active ? 'text-signal' : 'text-ink-soft'}>{c.icon}</span>;
            return (
              <li key={c.label} className="shrink-0 snap-start">
                {user ? (
                  <button type="button" aria-pressed={active} onClick={() => setCategory(c.value)} className={cls}>
                    {icon}
                    {c.label}
                  </button>
                ) : (
                  <Link to={c.value ? `/events?category=${c.value}` : '/events'} className={cls}>
                    {icon}
                    {c.label}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {user ? <SignedInLists city={city} category={category} userId={user.id} /> : <GuestPreview />}

      <Features />
      <SaveCallout signedIn={Boolean(user)} />
    </>
  );
}

function Hero() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  function search(e: FormEvent) {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `/events?name=${encodeURIComponent(q)}` : '/events');
  }

  return (
    <section className="relative isolate overflow-hidden">
      {/* Photo sits on the right and fades into the page on the left and bottom. */}
      <img
        src="/images/hero.webp"
        alt=""
        width={1800}
        height={900}
        fetchPriority="high"
        className="absolute inset-y-0 right-0 -z-10 h-full w-full object-cover object-center opacity-50 [mask-image:linear-gradient(to_right,transparent,black_40%)] md:w-[70%] md:opacity-100"
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-canvas from-20% via-canvas/40 via-45% to-transparent to-70%" aria-hidden="true" />
      <div className="absolute inset-x-0 bottom-0 -z-10 h-28 bg-gradient-to-t from-canvas to-transparent" aria-hidden="true" />

      <div className="mx-auto max-w-7xl px-4 pb-12 pt-10 sm:px-6 sm:pt-14 lg:pb-16 lg:pt-16">
        <div className="max-w-[540px]">
          <p className="animate-rise inline-flex items-center gap-2 rounded-md border border-signal/30 bg-signal-soft/60 px-3 py-1.5 text-sm font-medium text-signal">
            <SparklesIcon size={14} />
            Discover <span aria-hidden="true">•</span> Book <span aria-hidden="true">•</span> Experience
          </p>
          <h1 className="display animate-rise mt-5 text-[40px] [animation-delay:60ms] sm:text-[52px] lg:text-[60px]">
            Find &amp; Book
            <br />
            Amazing <span className="accent">Events</span>
            <br />
            Near You
          </h1>
          <p className="animate-rise mt-4 max-w-md text-[17px] text-ink-soft [animation-delay:120ms]">
            Concerts, festivals, comedy shows, workshops and more, all in one place.
          </p>

          <form
            onSubmit={search}
            role="search"
            className="animate-rise mt-7 flex items-center gap-2 rounded-full bg-white p-1.5 pl-4 shadow-pop [animation-delay:180ms]"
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
              placeholder="Search events, artists, venues..."
              className="min-h-11 w-full bg-transparent text-[16px] text-canvas outline-none placeholder:text-subtle"
            />
            <button
              type="submit"
              className="inline-flex min-h-11 shrink-0 items-center rounded-full bg-signal px-6 font-semibold text-white transition hover:bg-signal-hover"
            >
              Search
            </button>
          </form>

          <ul className="animate-rise mt-7 grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-4 [animation-delay:240ms]">
            <Fact icon={<CalendarIcon size={22} />} title="Live" text="Seat counts" />
            <Fact icon={<TicketIcon size={22} />} title="Instant" text="Confirmation" />
            <Fact icon={<ShieldIcon size={22} />} title="Secure" text="Booking" />
            <Fact icon={<HeartIcon size={22} />} title="Save" text="For later" />
          </ul>
        </div>
      </div>
    </section>
  );
}

function Fact({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return (
    <li className="flex items-center gap-2.5">
      <span className="text-signal">{icon}</span>
      <span className="leading-tight">
        <span className="block text-sm font-bold">{title}</span>
        <span className="block text-xs text-muted">{text}</span>
      </span>
    </li>
  );
}

function SectionHead({ id, title, accent, to }: { id: string; title: string; accent?: string; to: string }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <h2 id={id} className="text-[22px] font-extrabold tracking-tight sm:text-[26px]">
        {title} {accent && <span className="accent">{accent}</span>}
      </h2>
      <Link to={to} className="inline-flex min-h-11 shrink-0 items-center gap-1 text-sm font-semibold text-signal hover:text-signal-hover">
        View All
        <ArrowRightIcon size={16} />
      </Link>
    </div>
  );
}

/** Signed in: events in the chosen city, a seasonal banner, then everything else coming up. */
function SignedInLists({ city, category, userId }: { city: string | null; category: Category | ''; userId: number }) {
  const events = useResource((signal) => api.listEvents(signal).then((r) => r.events), 'landing');
  const now = useNow();
  const saved = useSaved(userId);
  const [booking, setBooking] = useState<EventItem | null>(null);

  const { featured, inCity, upcoming } = useMemo(() => {
    const all = [...(events.data ?? [])]
      .filter((e) => !category || e.category === category)
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
    const local = city ? all.filter((e) => e.venue.toLowerCase().includes(city.toLowerCase())) : [];
    const featured = (local.length ? local : all).slice(0, 4);
    const shown = new Set(featured.map((e) => e.id));
    return { featured, inCity: local.length > 0, upcoming: all.filter((e) => !shown.has(e.id)).slice(0, 8) };
  }, [events.data, city, category]);

  const viewAll = category ? `/events?category=${category}` : '/events';
  const cardProps = { now, onBook: setBooking, onToggleSave: saved.toggle };

  return (
    <>
      <section aria-labelledby="featured" className="mx-auto mt-12 max-w-7xl px-4 sm:px-6">
        <SectionHead id="featured" title={inCity ? 'Happening in' : 'Happening soon'} accent={inCity ? city! : undefined} to={viewAll} />
        {city && !inCity && featured.length > 0 && (
          <p className="-mt-3 mb-5 text-sm text-muted">Nothing listed in {city} yet, so here's what's on in other cities.</p>
        )}

        {events.status === 'error' && !events.data && (
          <ErrorState title="Events couldn't be loaded" message={events.error.message} onRetry={events.reload} />
        )}
        {events.status === 'loading' && !events.data && <CardSkeletons />}
        {events.data && featured.length === 0 && (
          <p className="rounded-xl border border-dashed border-line-strong px-5 py-10 text-center text-muted">
            {category ? 'No upcoming events in this category yet.' : "No upcoming events yet. New ones appear here as soon as they're announced."}
          </p>
        )}
        {featured.length > 0 && (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((e, i) => (
              <div key={e.id} className="animate-rise" style={{ animationDelay: `${i * 50}ms` }}>
                <EventCard event={e} priority saved={saved.isSaved(e.id)} {...cardProps} />
              </div>
            ))}
          </div>
        )}
      </section>

      <YearEndBanner city={city} />

      {upcoming.length > 0 && (
        <section aria-labelledby="upcoming" className="mx-auto mt-12 max-w-7xl px-4 sm:px-6">
          <SectionHead id="upcoming" title="Upcoming Events" to={viewAll} />
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {upcoming.map((e) => (
              <EventCard key={e.id} event={e} variant="compact" saved={saved.isSaved(e.id)} {...cardProps} />
            ))}
          </div>
        </section>
      )}

      <BookDialog event={booking} onClose={() => setBooking(null)} onBooked={() => events.reload()} />
    </>
  );
}

/** Seasonal banner linking to a real search: 24 Dec to 1 Jan around the coming new year. */
function YearEndBanner({ city }: { city: string | null }) {
  const today = new Date();
  // From July on, the coming new year; in the first half of the year, the one that just happened.
  const year = today.getMonth() >= 6 ? today.getFullYear() : today.getFullYear() - 1;
  const params = new URLSearchParams({ from: `${year}-12-24`, to: `${year + 1}-01-01` });
  if (city) params.set('venue', city);

  return (
    <section className="mx-auto mt-12 max-w-7xl px-4 sm:px-6">
      <div className="relative isolate overflow-hidden rounded-2xl border border-line bg-gradient-to-r from-[#1d1240] to-[#120c26]">
        <img
          src="/images/banner.webp"
          alt=""
          loading="lazy"
          width={1800}
          height={700}
          className="absolute inset-y-0 right-0 -z-10 h-full w-full object-cover opacity-50 sm:w-[62%] sm:opacity-100"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#160e32] from-30% via-[#160e32]/70 via-50% to-transparent" aria-hidden="true" />
        <div className="max-w-lg px-6 py-9 sm:px-10 sm:py-11">
          <p className="flex items-center gap-3">
            <SparklesIcon size={30} className="text-signal" />
            <span className="display text-[28px] sm:text-[34px]">
              New Year
              <br />
              Celebration {year + 1}
            </span>
          </p>
          <p className="mt-3 text-[15px] text-ink-soft">
            Countdown parties, concerts and shows{city ? ` across ${city}` : ''}, from 24 December to 1 January.
          </p>
          <Link
            to={`/events?${params}`}
            className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-md bg-signal px-4 text-sm font-semibold text-white transition hover:bg-signal-hover"
          >
            Explore Events
            <ArrowRightIcon size={15} />
          </Link>
        </div>
      </div>
    </section>
  );
}

/** Signed out: what's on offer by category, and a way in. */
function GuestPreview() {
  const tiles: { category: Category; title: string; text: string }[] = [
    { category: 'CONCERT', title: 'Music', text: 'Gigs, DJ nights and live bands' },
    { category: 'COMEDY', title: 'Comedy', text: 'Stand-up and open mics' },
    { category: 'FESTIVAL', title: 'Festivals', text: 'Holi, food and culture fests' },
    { category: 'WORKSHOP', title: 'Workshops', text: 'Learn something hands-on' },
  ];
  return (
    <section aria-labelledby="whats-on" className="mx-auto mt-12 max-w-7xl px-4 sm:px-6">
      <h2 id="whats-on" className="mb-5 text-[22px] font-extrabold tracking-tight sm:text-[26px]">
        What's <span className="accent">On</span>
      </h2>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {tiles.map((t, i) => (
          <Link
            key={t.category}
            to={`/events?category=${t.category}`}
            className="group animate-rise relative isolate flex aspect-[4/3] flex-col justify-end overflow-hidden rounded-xl border border-line p-5 transition hover:-translate-y-1 hover:border-line-strong sm:aspect-[3/4]"
            style={{ animationDelay: `${i * 60}ms` }}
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
          </Link>
        ))}
      </div>
      <YearEndBanner city={null} />
    </section>
  );
}

function Features() {
  const items = [
    { icon: <BoltIcon size={26} />, title: 'Easy Booking', text: 'Pick tickets, see the total, done' },
    { icon: <ShieldIcon size={26} />, title: 'Verified Events', text: 'Every listing is added by our team' },
    { icon: <TagIcon size={26} />, title: 'Clear Prices', text: 'Price per ticket, shown up front' },
    { icon: <CalendarIcon size={26} />, title: 'Easy Cancellation', text: 'Cancel any time before it starts' },
  ];
  return (
    <section aria-label="Why book with Eventora" className="mx-auto mt-12 max-w-7xl px-4 sm:px-6">
      <ul className="grid grid-cols-1 rounded-xl border border-line bg-paper sm:grid-cols-2 lg:grid-cols-4">
        {items.map((it, i) => (
          <li
            key={it.title}
            className={`flex items-center gap-4 px-6 py-5 ${i > 0 ? 'border-t border-line sm:border-t-0' : ''} ${
              i % 2 === 1 ? 'sm:border-l' : ''
            } ${i >= 2 ? 'sm:border-t lg:border-t-0' : ''} ${i === 2 ? 'lg:border-l' : ''}`}
          >
            <span className="text-signal">{it.icon}</span>
            <span>
              <span className="block font-bold">{it.title}</span>
              <span className="block text-sm text-muted">{it.text}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Closing call to action: save events (signed in) or create an account (signed out). */
function SaveCallout({ signedIn }: { signedIn: boolean }) {
  return (
    <section className="mx-auto mt-6 max-w-7xl px-4 sm:px-6">
      <div className="flex flex-col items-start justify-between gap-5 rounded-xl border border-line bg-gradient-to-r from-signal-soft/50 to-paper px-6 py-6 sm:flex-row sm:items-center sm:px-8">
        <div>
          <h2 className="text-[22px] font-extrabold tracking-tight">Stay in the Loop</h2>
          <p className="mt-1 text-[15px] text-ink-soft">
            {signedIn
              ? 'Tap the heart on any event to save it. Your saved list is one click away in the header.'
              : 'Create a free account to book tickets, save events and manage your bookings.'}
          </p>
        </div>
        <Link
          to={signedIn ? '/events?saved=1' : '/register'}
          className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-md bg-signal px-5 font-semibold text-white transition hover:bg-signal-hover"
        >
          {signedIn ? (
            <>
              <HeartIcon size={17} /> View saved events
            </>
          ) : (
            'Sign up free'
          )}
        </Link>
      </div>
    </section>
  );
}

function CardSkeletons() {
  return (
    <div role="status" aria-label="Loading events" className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="overflow-hidden rounded-xl border border-line bg-paper">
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
