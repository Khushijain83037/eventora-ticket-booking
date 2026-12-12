import { useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { api, ApiError } from '../../api/client';
import type { Category, EventItem } from '../../api/types';
import { CalendarIcon, EditIcon, PlusIcon, SeatIcon, TrashIcon } from '../../components/icons';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { SelectField, TextField } from '../../components/ui/Field';
import { EmptyState, ErrorState, LoadingRows, Notice } from '../../components/ui/States';
import { useToast } from '../../components/ui/Toast';
import { formatDateTime, formatPrice } from '../../lib/format';
import { adminStats, eventStatus, filterEvents, paginate, type EventStatus } from '../../lib/adminTable';
import { CATEGORIES, categoryLabel } from '../../lib/labels';
import { useNow } from '../../lib/useNow';
import { useResource } from '../../lib/useResource';
import { EventFormDialog } from './EventFormDialog';
import { usePageTitle } from '../../lib/usePageTitle';

const PAGE_SIZE = 10;

const statusBadge: Record<EventStatus, { tone: 'ok' | 'neutral' | 'danger'; label: string }> = {
  'on-sale': { tone: 'ok', label: 'On sale' },
  'sold-out': { tone: 'danger', label: 'Sold out' },
  started: { tone: 'neutral', label: 'Started' },
};

export function AdminPage() {
  usePageTitle('Manage events');
  const events = useResource((signal) => api.listEvents(signal).then((r) => r.events), 'admin-events');
  const { notify } = useToast();
  const now = useNow();
  const [editing, setEditing] = useState<EventItem | null | undefined>(undefined);
  const [adding, setAdding] = useState<EventItem | null>(null);
  const [deleting, setDeleting] = useState<EventItem | null>(null);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<Category | ''>('');
  const [page, setPage] = useState(1);

  const all = useMemo(() => [...(events.data ?? [])].sort((a, b) => a.startsAt.localeCompare(b.startsAt)), [events.data]);
  const stats = adminStats(all, now);
  const filtered = filterEvents(all, { query, category: category || undefined });
  const shown = paginate(filtered, page, PAGE_SIZE);
  const filtering = query.trim() !== '' || category !== '';

  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 py-8 sm:px-6 sm:py-10 lg:px-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display text-[28px] sm:text-[32px]">Manage events</h1>
          <p className="text-[15px] text-muted">Create events, change details, release more seats or take an event off sale.</p>
        </div>
        <Button variant="primary" icon={<PlusIcon size={16} />} onClick={() => setEditing(null)}>
          New event
        </Button>
      </div>

      {events.data && (
        <dl className="mt-8 grid grid-cols-3 divide-x divide-line border-y border-line">
          {[
            { label: 'Total events', value: stats.total },
            { label: 'Upcoming', value: stats.upcoming },
            { label: 'Seats on sale', value: stats.seatsOnSale.toLocaleString('en-IN') },
          ].map((s) => (
            <div key={s.label} className="px-4 py-4 first:pl-0 sm:px-6">
              <dt className="text-[13px] text-muted">{s.label}</dt>
              <dd className="tabular display mt-1 text-[26px]">{s.value}</dd>
            </div>
          ))}
        </dl>
      )}

      {events.data && all.length > 0 && (
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-end">
          <TextField
            label="Search"
            type="search"
            placeholder="Name, code or venue"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            wrapperClassName="sm:w-80"
          />
          <SelectField
            label="Category"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value as Category | '');
              setPage(1);
            }}
            wrapperClassName="sm:w-56"
          >
            <option value="">All categories</option>
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </SelectField>
          <p className="text-sm text-muted sm:ml-auto sm:pb-3" aria-live="polite">
            {filtered.length} of {all.length} events
          </p>
        </div>
      )}

      <div className="mt-4">
        {events.status === 'loading' && !events.data && <LoadingRows rows={4} label="Loading events" />}
        {events.status === 'error' && <ErrorState title="Events couldn't be loaded" message={events.error.message} onRetry={events.reload} />}
        {events.data && all.length === 0 && (
          <EmptyState
            icon={<CalendarIcon />}
            title="No upcoming events"
            action={
              <Button variant="primary" icon={<PlusIcon size={16} />} onClick={() => setEditing(null)}>
                Create the first event
              </Button>
            }
          >
            Events you create show up in the listings straight away.
          </EmptyState>
        )}
        {events.data && all.length > 0 && filtered.length === 0 && (
          <EmptyState icon={<CalendarIcon />} title="No events match">
            Try another name, code or venue{filtering && category ? ', or pick a different category' : ''}.
          </EmptyState>
        )}

        {shown.items.length > 0 && (
          <div className="relative overflow-x-auto rounded-lg bg-paper shadow-card">
            <table className="w-full min-w-[820px] text-left text-[15px]">
              <caption className="sr-only">Events</caption>
              <thead className="border-b border-line-strong text-[13px] text-muted">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">Event</th>
                  <th scope="col" className="px-4 py-3 font-medium">When</th>
                  <th scope="col" className="px-4 py-3 font-medium">Status</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">Price</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">Seats left</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {shown.items.map((e) => {
                  const badge = statusBadge[eventStatus(e, now)];
                  return (
                    <tr key={e.id} className="transition-colors duration-150 hover:bg-raised/60">
                      <td className="px-4 py-3">
                        <Link to={`/events/${e.id}`} className="font-semibold hover:underline hover:underline-offset-4">
                          {e.name}
                        </Link>
                        <p className="text-[13px] text-muted">
                          <span className="font-mono text-xs">{e.code}</span> · {categoryLabel(e.category)} · {e.venue}
                        </p>
                      </td>
                      <td className="tabular px-4 py-3 text-sm whitespace-nowrap">{formatDateTime(e.startsAt)}</td>
                      <td className="px-4 py-3">
                        <Badge tone={badge.tone}>{badge.label}</Badge>
                      </td>
                      <td className="tabular px-4 py-3 text-right">{formatPrice(e.priceCents)}</td>
                      <td className="tabular px-4 py-3 text-right">{e.seatsAvailable}</td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <Button size="sm" variant="ghost" icon={<SeatIcon size={16} />} onClick={() => setAdding(e)} aria-label={`Add seats to ${e.name}`}>
                            Add seats
                          </Button>
                          <IconAction label={`Edit ${e.name}`} onClick={() => setEditing(e)}>
                            <EditIcon size={16} />
                          </IconAction>
                          <IconAction label={`Delete ${e.name}`} onClick={() => setDeleting(e)} danger>
                            <TrashIcon size={16} />
                          </IconAction>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {shown.pageCount > 1 && (
          <nav aria-label="Pages" className="mt-4 flex items-center justify-between gap-4">
            <p className="text-sm text-muted">
              Page {shown.page} of {shown.pageCount}
            </p>
            <div className="flex gap-2">
              <Button size="sm" onClick={() => setPage(shown.page - 1)} disabled={shown.page === 1}>
                Previous
              </Button>
              <Button size="sm" onClick={() => setPage(shown.page + 1)} disabled={shown.page === shown.pageCount}>
                Next
              </Button>
            </div>
          </nav>
        )}
      </div>

      <EventFormDialog
        editing={editing}
        onClose={() => setEditing(undefined)}
        onSaved={(saved, isNew) => {
          setEditing(undefined);
          notify(isNew ? `${saved.name} is on sale` : `${saved.name} updated`);
          events.reload();
        }}
      />
      <AddSeatsDialog
        event={adding}
        onClose={() => setAdding(null)}
        onDone={(updated) => {
          setAdding(null);
          notify(`${updated.name} now has ${updated.seatsAvailable} seats left`);
          events.reload();
        }}
      />
      <DeleteDialog
        event={deleting}
        onClose={() => setDeleting(null)}
        onDone={(name) => {
          setDeleting(null);
          notify(`${name} deleted`);
          events.reload();
        }}
      />
    </div>
  );
}

function IconAction({ label, onClick, danger, children }: { label: string; onClick: () => void; danger?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label.split(' ')[0]}
      className={`inline-flex size-9 items-center justify-center rounded-md text-muted hover:bg-raised ${danger ? 'hover:text-danger' : 'hover:text-ink'}`}
    >
      {children}
    </button>
  );
}

function AddSeatsDialog({ event, onClose, onDone }: { event: EventItem | null; onClose: () => void; onDone: (e: EventItem) => void }) {
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const close = () => {
    setValue('');
    setError(null);
    onClose();
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!event || submitting) return;
    if (!/^\d+$/.test(value.trim()) || Number(value) < 1) {
      setError('Enter a whole number of at least 1');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const { event: updated } = await api.addSeats(event.id, Number(value));
      setValue('');
      onDone(updated);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Adding seats failed. Try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog
      open={event !== null}
      onClose={close}
      busy={submitting}
      title="Add seats"
      description={event ? `${event.name} has ${event.seatsAvailable} seats left.` : undefined}
    >
      <form onSubmit={submit} noValidate>
        <TextField label="Seats to add" inputMode="numeric" value={value} onChange={(e) => setValue(e.target.value)} error={error ?? undefined} autoFocus />
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button onClick={close} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={submitting}>
            Add seats
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

function DeleteDialog({ event, onClose, onDone }: { event: EventItem | null; onClose: () => void; onDone: (name: string) => void }) {
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const close = () => {
    setError(null);
    onClose();
  };

  async function confirm() {
    if (!event || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      await api.deleteEvent(event.id);
      onDone(event.name);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Deleting failed. Try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={event !== null} onClose={close} busy={submitting} title={`Delete ${event?.name ?? 'event'}?`}>
      <p className="text-[15px]">
        The event comes off sale and is removed for everyone. An event that already has bookings can't be deleted, so
        booking history is kept; you'll see a message if that applies.
      </p>
      {error && (
        <div className="mt-4">
          <Notice tone="error">{error}</Notice>
        </div>
      )}
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button onClick={close} disabled={submitting}>
          Keep event
        </Button>
        <Button variant="danger" onClick={confirm} loading={submitting} icon={<TrashIcon size={16} />}>
          Delete event
        </Button>
      </div>
    </Dialog>
  );
}
