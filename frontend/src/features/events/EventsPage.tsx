import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { api } from '../../api/client';
import type { Category, EventItem, EventSearch } from '../../api/types';
import { CalendarIcon, FilterIcon, SearchIcon } from '../../components/icons';
import { Button } from '../../components/ui/Button';
import { EmptyState, ErrorState, LoadingRows } from '../../components/ui/States';
import { formatDay, localDayKey, rangeEndIso, rangeStartIso, rupeesToCents } from '../../lib/format';
import { useNow } from '../../lib/useNow';
import { useResource } from '../../lib/useResource';
import { BookDialog } from './BookDialog';
import { EMPTY_FILTERS, EventFilters, type FilterValues } from './EventFilters';
import { EventRow } from './EventRow';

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

function groupByDay(events: EventItem[]) {
  const groups = new Map<string, EventItem[]>();
  for (const e of [...events].sort((a, b) => a.startsAt.localeCompare(b.startsAt))) {
    const key = localDayKey(e.startsAt);
    groups.set(key, [...(groups.get(key) ?? []), e]);
  }
  return [...groups.entries()];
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

  const groups = useMemo(() => groupByDay(events.data ?? []), [events.data]);
  const total = events.data?.length ?? 0;

  const apply = (v: FilterValues) => {
    const next = new URLSearchParams();
    for (const key of KEYS) if (v[key]) next.set(key, v[key].trim());
    setParams(next);
    setFiltersOpen(false);
  };
  const reset = () => setParams(new URLSearchParams());

  return (
    <div className="grid gap-8 lg:grid-cols-[17rem_minmax(0,1fr)]">
      <aside aria-label="Filters" className="lg:sticky lg:top-6 lg:self-start">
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
        <div id="event-filters" className={`${filtersOpen ? 'mt-4 block' : 'hidden'} lg:mt-0 lg:block`}>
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
                : `${total} ${total === 1 ? 'event' : 'events'}${filtering ? ' match your search' : ' on sale'}`}
            </p>
          </div>
        </div>

        {events.status === 'error' && !events.data && (
          <ErrorState title="Events couldn't be loaded" message={events.error.message} onRetry={events.reload} />
        )}

        {events.status === 'loading' && !events.data && <LoadingRows rows={5} label="Loading events" />}

        {events.data && total === 0 && (
          filtering ? (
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

        {groups.length > 0 && (
          <div className={`space-y-6 transition-opacity ${events.status === 'loading' ? 'opacity-60' : ''}`}>
            {groups.map(([day, list]) => (
              <section key={day} aria-labelledby={`day-${day}`}>
                <h2 id={`day-${day}`} className="mb-2 flex items-baseline gap-3 border-b-2 border-ink pb-1.5">
                  <span className="display text-xl">{formatDay(list[0]!.startsAt)}</span>
                  <span className="text-sm text-muted">
                    {list.length} {list.length === 1 ? 'event' : 'events'}
                  </span>
                </h2>
                <ul className="divide-y divide-line border-b border-line bg-paper">
                  {list.map((e) => (
                    <EventRow key={e.id} event={e} now={now} onBook={setBooking} />
                  ))}
                </ul>
              </section>
            ))}
          </div>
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
