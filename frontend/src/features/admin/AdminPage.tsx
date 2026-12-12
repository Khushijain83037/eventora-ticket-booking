import { useState, type FormEvent } from 'react';
import { api, ApiError } from '../../api/client';
import type { EventItem } from '../../api/types';
import { CalendarIcon, EditIcon, PlusIcon, SeatIcon, TrashIcon } from '../../components/icons';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { TextField } from '../../components/ui/Field';
import { EmptyState, ErrorState, LoadingRows, Notice } from '../../components/ui/States';
import { useToast } from '../../components/ui/Toast';
import { formatDateTime, formatPrice } from '../../lib/format';
import { categoryLabel } from '../../lib/labels';
import { useResource } from '../../lib/useResource';
import { EventFormDialog } from './EventFormDialog';

export function AdminPage() {
  const events = useResource((signal) => api.listEvents(signal).then((r) => r.events), 'admin-events');
  const { notify } = useToast();
  const [editing, setEditing] = useState<EventItem | null | undefined>(undefined);
  const [adding, setAdding] = useState<EventItem | null>(null);
  const [deleting, setDeleting] = useState<EventItem | null>(null);

  const list = [...(events.data ?? [])].sort((a, b) => a.startsAt.localeCompare(b.startsAt));

  return (
    <div className="mx-auto w-full max-w-7xl animate-rise px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display text-[34px] sm:text-[40px]">Manage events</h1>
          <p className="text-[15px] text-muted">Create events, change details, release more seats or take an event off sale.</p>
        </div>
        <Button variant="primary" icon={<PlusIcon size={16} />} onClick={() => setEditing(null)}>
          New event
        </Button>
      </div>

      {events.status === 'loading' && !events.data && <LoadingRows rows={4} label="Loading events" />}
      {events.status === 'error' && <ErrorState title="Events couldn't be loaded" message={events.error.message} onRetry={events.reload} />}
      {events.data && list.length === 0 && (
        <EmptyState
          icon={<CalendarIcon />}
          title="No upcoming events"
          action={
            <Button variant="primary" icon={<PlusIcon size={16} />} onClick={() => setEditing(null)}>
              Create the first event
            </Button>
          }
        >
          Events you create show up here and on the public listings straight away.
        </EmptyState>
      )}

      {list.length > 0 && (
        <div className="overflow-x-auto rounded-lg border border-line bg-paper">
          <table className="w-full min-w-[760px] text-left text-[15px]">
            <caption className="sr-only">Upcoming events</caption>
            <thead className="border-b border-line-strong text-sm text-muted">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">Event</th>
                <th scope="col" className="px-4 py-3 font-medium">When</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Price</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Seats left</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {list.map((e) => (
                <tr key={e.id} className="hover:bg-raised/60">
                  <td className="px-4 py-3">
                    <p className="font-semibold">{e.name}</p>
                    <p className="text-sm text-muted">
                      <span className="font-mono text-xs">{e.code}</span> · {categoryLabel(e.category)} · {e.venue}
                    </p>
                  </td>
                  <td className="tabular px-4 py-3 whitespace-nowrap">{formatDateTime(e.startsAt)}</td>
                  <td className="tabular px-4 py-3 text-right">{formatPrice(e.priceCents)}</td>
                  <td className={`tabular px-4 py-3 text-right ${e.seatsAvailable === 0 ? 'font-semibold text-danger' : ''}`}>
                    {e.seatsAvailable === 0 ? 'Sold out' : e.seatsAvailable}
                  </td>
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
              ))}
            </tbody>
          </table>
        </div>
      )}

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
        <Button variant="primary" onClick={confirm} loading={submitting} icon={<TrashIcon size={16} />}>
          Delete event
        </Button>
      </div>
    </Dialog>
  );
}
