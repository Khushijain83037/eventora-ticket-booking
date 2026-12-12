import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { api } from '../../api/client';
import { useAuth } from '../../auth/AuthContext';
import { useCity } from '../../city/CityContext';
import type { Category, EventItem, EventSearch } from '../../api/types';
import { CalendarIcon, FilterIcon, HeartIcon, PinIcon, SearchIcon } from '../../components/icons';
import { Button } from '../../components/ui/Button';
import { LoadingGrid } from '../../components/ui/Skeleton';
import { EmptyState, ErrorState } from '../../components/ui/States';
import { rangeEndIso, rangeStartIso, rupeesToCents } from '../../lib/format';
import { CATEGORIES } from '../../lib/labels';
import { useSaved } from '../../lib/saved';
import { useNow } from '../../lib/useNow';
import { usePageTitle } from '../../lib/usePageTitle';
import { useResource } from '../../lib/useResource';
import { BookDialog } from './BookDialog';
import { EMPTY_FILTERS, EventFilters, type FilterValues } from './EventFilters';
import { EventCard } from './EventCard';

const KEYS = Object.keys(EMPTY_FILTERS) as (keyof FilterValues)[];

function readFilters(params: URLSearchParams): FilterValues {
  const values = { ...EMPTY_FILTERS };
  for (const key of KEYS) (values as Record<string, string>)[key] = params.get(key) ?? '';
  return values;
}

function toSearch(v: FilterValues): EventSearch {
  return {
    name: v.name.trim() || undefined,
    venue: v.venue.trim() || undefined,
    category: (v.category || undefined) as Category | undefined,
    from: rangeStartIso(v.from),
    to: rangeEndIso(v.to),
    minPriceCents: v.min ? (rupeesToCents(v.min) ?? undefined) : undefined,
    maxPriceCents: v.max ? (rupeesToCents(v.max) ?? undefined) : undefined,
  };
}

export function EventsPage() {
  const [params, setParams] = useSearchParams();
  usePageTitle(params.has('saved') ? 'Saved events' : 'Events');
  const filters = readFilters(params);
  const filtering = KEYS.some((k) => filters[k]);
  const query = params.toString();

  const events = useResource(
    (signal) => (filtering ? api.searchEvents(toSearch(filters), signal) : api.listEvents(signal)).then((r) => r.events),
    query,
  );
  const now = useNow();
  const [booking, setBooking] = useState<EventItem | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const { user } = useAuth();
  const saved = useSaved(user?.id ?? null);
  const savedOnly = params.has('saved');
  const { city } = useCity();
  // City and Saved are client-side views over the list; the city one can be switched off.
  const [cityOnly, setCityOnly] = useState(true);
  const byCity = Boolean(city && cityOnly && !filters.venue && !savedOnly);
  const visible = useMemo(() => {
    let list = events.data ?? [];
    if (savedOnly) list = list.filter((e) => saved.ids.includes(e.id));
    if (byCity) list = list.filter((e) => e.venue.toLowerCase().includes(city!.toLowerCase()));
    return list;
  }, [events.data, byCity, city, savedOnly, saved.ids]);
  const sorted = useMemo(() => [...visible].sort((a, b) => a.startsAt.localeCompare(b.startsAt)), [visible]);
  const total = visible.length;

  const apply = (v: FilterValues) => {
    const next = new URLSearchParams();
    for (const key of KEYS) if (v[key]) next.set(key, v[key].trim());
    setParams(next);
    setFiltersOpen(false);
  };
  const reset = () => setParams(new URLSearchParams());
  const pickCategory = (category: string) => {
    const next = new URLSearchParams(params);
    next.delete('saved');
    if (category) next.set('category', category);
    else next.delete('category');
    setParams(next);
  };

  return (
    <div className="mx-auto grid w-full max-w-[1280px] gap-x-10 gap-y-6 px-4 py-8 sm:px-6 sm:py-10 lg:grid-cols-[16rem_minmax(0,1fr)] lg:px-12">
      <nav aria-label="Categories" className="-mx-4 overflow-x-auto border-b border-line px-4 [scrollbar-width:none] sm:mx-0 sm:px-0 lg:col-span-2">
        <ul className="flex gap-1">
          {[{ value: '', label: 'All' }, ...CATEGORIES].map((c) => {
            const active = !savedOnly && filters.category === c.value;
            return (
              <li key={c.label} className="shrink-0">
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => pickCategory(c.value)}
                  className={`-mb-px inline-flex min-h-12 items-center border-b-2 px-3 text-sm transition-colors duration-150 ${
                    active ? 'border-ink font-semibold text-ink' : 'border-transparent font-medium text-muted hover:text-ink'
                  }`}
                >
                  {c.label}
                </button>
              </li>
            );
          })}
          {user && (
            <li className="shrink-0">
              <button
                type="button"
                aria-pressed={savedOnly}
                onClick={() => setParams(savedOnly ? new URLSearchParams() : new URLSearchParams({ saved: '1' }))}
                className={`-mb-px inline-flex min-h-12 items-center gap-1.5 border-b-2 px-3 text-sm transition-colors duration-150 ${
                  savedOnly ? 'border-ink font-semibold text-ink' : 'border-transparent font-medium text-muted hover:text-ink'
                }`}
              >
                <HeartIcon size={15} filled={savedOnly} />
                Saved
              </button>
            </li>
          )}
        </ul>
      </nav>

      <aside aria-label="Filters" className="lg:sticky lg:top-20 lg:self-start">
        <button
          type="button"
          onClick={() => setFiltersOpen((o) => !o)}
          aria-expanded={filtersOpen}
          aria-controls="event-filters"
          className="flex min-h-11 w-full items-center justify-between rounded-md border border-line-strong bg-paper px-4 font-medium lg:hidden"
        >
          <span className="inline-flex items-center gap-2">
            <FilterIcon size={16} />
            Search and filters
          </span>
          {filtering && <span className="text-sm text-signal">Active</span>}
        </button>
        <div id="event-filters" className={`${filtersOpen ? 'mt-4 block' : 'hidden'} rounded-lg bg-paper p-4 shadow-card lg:mt-0 lg:block`}>
          {/* Keyed by the URL so Back/Forward refills the form. */}
          <EventFilters key={query} initial={filters} onApply={apply} onReset={reset} active={filtering} />
        </div>
      </aside>

      <section aria-labelledby="events-heading" aria-busy={events.status === 'loading'}>
        <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h1 id="events-heading" className="display text-[28px] sm:text-[32px]">
              {savedOnly ? 'Saved events' : filtering ? 'Search results' : 'Upcoming events'}
            </h1>
            <p className="text-[15px] text-muted" aria-live="polite">
              {!events.data
                ? events.status === 'loading'
                  ? 'Loading events…'
                  : ''
                : `${total} ${total === 1 ? 'event' : 'events'}${filtering ? ' match your search' : ''}${byCity ? ` in ${city}` : ''}`}
            </p>
          </div>
          {city && !filters.venue && (
            <button
              type="button"
              onClick={() => setCityOnly((v) => !v)}
              aria-pressed={cityOnly}
              className={`inline-flex min-h-10 items-center gap-1.5 rounded-md border px-3.5 text-sm font-medium transition-colors duration-150 ${
                cityOnly ? 'border-signal bg-signal-soft' : 'border-line-strong text-muted hover:text-ink'
              }`}
            >
              <PinIcon size={15} className="text-signal" />
              Only {city}
            </button>
          )}
        </div>

        {events.status === 'error' && !events.data && (
          <ErrorState title="Events couldn't be loaded" message={events.error.message} onRetry={events.reload} />
        )}

        {events.status === 'loading' && !events.data && <LoadingGrid label="Loading events" count={6} className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 xl:grid-cols-3" />}

        {events.data && total === 0 && (
          savedOnly ? (
            <EmptyState icon={<HeartIcon />} title="No saved events yet" action={<Button onClick={reset}>Browse events</Button>}>
              Tap the heart on any event to keep it here.
            </EmptyState>
          ) : byCity && events.data.length > 0 ? (
            <EmptyState
              icon={<PinIcon />}
              title={`Nothing in ${city} right now`}
              action={<Button onClick={() => setCityOnly(false)}>Show all cities</Button>}
            >
              {events.data.length} {events.data.length === 1 ? 'event is' : 'events are'} on in other cities.
            </EmptyState>
          ) : filtering ? (
            <EmptyState
              icon={<SearchIcon />}
              title="No events match"
              action={<Button onClick={reset}>Clear search</Button>}
            >
              Try a different name or venue, widen the dates or raise the price limit.
            </EmptyState>
          ) : (
            <EmptyState icon={<CalendarIcon />} title="Nothing on sale yet">
              New events appear here as soon as they're announced. Check back soon.
            </EmptyState>
          )
        )}

        {events.status === 'error' && events.data && (
          <div className="mb-4">
            <ErrorState title="Couldn't refresh" message={events.error.message} onRetry={events.reload} />
          </div>
        )}

        {sorted.length > 0 && (
          <ul
            className={`grid grid-cols-1 gap-x-6 gap-y-10 transition-opacity sm:grid-cols-2 xl:grid-cols-3 ${events.status === 'loading' ? 'opacity-60' : ''}`}
          >
            {sorted.map((e, i) => (
              <li key={e.id}>
                <EventCard
                  event={e}
                  now={now}
                  onBook={setBooking}
                  priority={i < 3}
                  saved={saved.isSaved(e.id)}
                  onToggleSave={user ? saved.toggle : undefined}
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      <BookDialog
        event={booking}
        onClose={() => setBooking(null)}
        // The dialog shows the confirmation; the list refreshes so seat counts are current.
        onBooked={() => events.reload()}
      />
    </div>
  );
}
