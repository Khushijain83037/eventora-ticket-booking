import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { api } from '../../api/client';
import { useCity } from '../../city/CityContext';
import type { Category, EventItem, EventSearch } from '../../api/types';
import { CalendarIcon, FilterIcon, PinIcon, SearchIcon } from '../../components/icons';
import { Button } from '../../components/ui/Button';
import { EmptyState, ErrorState, LoadingRows } from '../../components/ui/States';
import { rangeEndIso, rangeStartIso, rupeesToCents } from '../../lib/format';
import { useNow } from '../../lib/useNow';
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

  const { city } = useCity();
  // City is a client-side view over the list; turning it off shows every city.
  const [cityOnly, setCityOnly] = useState(true);
  const byCity = Boolean(city && cityOnly && !filters.venue);
  const visible = useMemo(
    () => (byCity ? (events.data ?? []).filter((e) => e.venue.toLowerCase().includes(city!.toLowerCase())) : (events.data ?? [])),
    [events.data, byCity, city],
  );
  const sorted = useMemo(() => [...visible].sort((a, b) => a.startsAt.localeCompare(b.startsAt)), [visible]);
  const total = visible.length;

  const apply = (v: FilterValues) => {
    const next = new URLSearchParams();
    for (const key of KEYS) if (v[key]) next.set(key, v[key].trim());
    setParams(next);
    setFiltersOpen(false);
  };
  const reset = () => setParams(new URLSearchParams());

  return (
    <div className="mx-auto grid w-full max-w-7xl animate-rise gap-8 px-4 py-8 sm:px-6 sm:py-10 lg:grid-cols-[17rem_minmax(0,1fr)]">
      <aside aria-label="Filters" className="lg:sticky lg:top-24 lg:self-start">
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
        <div id="event-filters" className={`${filtersOpen ? 'mt-4 block' : 'hidden'} rounded-lg border border-line bg-paper p-4 lg:mt-0 lg:block`}>
          {/* Keyed by the URL so Back/Forward refills the form. */}
          <EventFilters key={query} initial={filters} onApply={apply} onReset={reset} active={filtering} />
        </div>
      </aside>

      <section aria-labelledby="events-heading" aria-busy={events.status === 'loading'}>
        <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h1 id="events-heading" className="display text-[34px] sm:text-[40px]">
              {filtering ? 'Search results' : 'Upcoming events'}
            </h1>
            <p className="text-[15px] text-muted" aria-live="polite">
              {!events.data
                ? events.status === 'loading'
                  ? 'Loading events…'
                  : ''
                : `${total} ${total === 1 ? 'event' : 'events'}${filtering ? ' match your search' : ' on sale'}${byCity ? ` in ${city}` : ''}`}
            </p>
          </div>
          {city && !filters.venue && (
            <button
              type="button"
              onClick={() => setCityOnly((v) => !v)}
              aria-pressed={cityOnly}
              className={`inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-colors ${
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

        {events.status === 'loading' && !events.data && <LoadingRows rows={4} label="Loading events" />}

        {events.data && total === 0 && (
          byCity && events.data.length > 0 ? (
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
            className={`grid grid-cols-1 gap-5 transition-opacity sm:grid-cols-2 xl:grid-cols-3 ${events.status === 'loading' ? 'opacity-60' : ''}`}
          >
            {sorted.map((e, i) => (
              <li key={e.id} className="animate-rise" style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
                <EventCard event={e} now={now} onBook={setBooking} priority={i < 3} />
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
