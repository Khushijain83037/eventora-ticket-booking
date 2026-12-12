import { useState, type FormEvent } from 'react';
import { api, ApiError } from '../../api/client';
import type { Category, EventInput, EventItem } from '../../api/types';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { SelectField, TextField } from '../../components/ui/Field';
import { Notice } from '../../components/ui/States';
import { centsToRupees, fromDateTimeLocal, rupeesToCents, toDateTimeLocal } from '../../lib/format';
import { isAllowedImageUrl } from '../../lib/eventImages';
import { CATEGORIES } from '../../lib/labels';

interface Props {
  /** undefined = closed, null = new event, an event = edit it. */
  editing: EventItem | null | undefined;
  onClose: () => void;
  onSaved: (event: EventItem, isNew: boolean) => void;
}

export function EventFormDialog({ editing, onClose, onSaved }: Props) {
  const open = editing !== undefined;
  const [busy, setBusy] = useState(false);
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="md"
      busy={busy}
      title={editing ? `Edit ${editing.name}` : 'New event'}
      description={editing ? `Event code ${editing.code}` : 'It goes on sale as soon as you save it.'}
    >
      {open && <EventForm key={editing?.id ?? 'new'} event={editing ?? null} onClose={onClose} onSaved={onSaved} onBusy={setBusy} />}
    </Dialog>
  );
}

type Fields = {
  code: string;
  name: string;
  venue: string;
  category: Category | '';
  startsAt: string;
  price: string;
  seats: string;
  imageUrl: string;
};
type Errors = Partial<Record<keyof Fields, string>>;

const fromEvent = (e: EventItem | null): Fields =>
  e
    ? {
        code: e.code,
        name: e.name,
        venue: e.venue,
        category: e.category,
        startsAt: toDateTimeLocal(e.startsAt),
        price: centsToRupees(e.priceCents),
        seats: String(e.seatsAvailable),
        imageUrl: e.imageUrl ?? '',
      }
    : { code: '', name: '', venue: '', category: '', startsAt: '', price: '', seats: '', imageUrl: '' };

function validate(f: Fields): { errors: Errors; input?: EventInput } {
  const errors: Errors = {};
  const code = f.code.trim().toUpperCase();
  if (!/^[A-Z0-9-]{3,20}$/.test(code)) errors.code = '3 to 20 letters, digits or hyphens';
  if (!f.name.trim()) errors.name = 'Enter the event name';
  if (!f.venue.trim()) errors.venue = 'Enter the venue';
  if (!f.category) errors.category = 'Choose a category';
  const startsAt = fromDateTimeLocal(f.startsAt);
  if (!startsAt) errors.startsAt = 'Choose the date and time';
  else if (new Date(startsAt) <= new Date()) errors.startsAt = 'Choose a time in the future';
  const priceCents = rupeesToCents(f.price);
  if (priceCents === null) errors.price = 'Enter a price like 1500 or 999.50';
  if (!/^\d+$/.test(f.seats.trim())) errors.seats = 'Enter a whole number of seats';
  const imageUrl = f.imageUrl.trim();
  if (imageUrl && !isAllowedImageUrl(imageUrl)) errors.imageUrl = 'Use an https:// link to an image, or leave it empty';

  if (Object.keys(errors).length) return { errors };
  return {
    errors,
    input: {
      code,
      name: f.name.trim(),
      venue: f.venue.trim(),
      category: f.category as Category,
      startsAt: startsAt!,
      priceCents: priceCents!,
      seatsAvailable: Number(f.seats.trim()),
      imageUrl: imageUrl || null,
    },
  };
}

function EventForm({
  event,
  onClose,
  onSaved,
  onBusy,
}: {
  event: EventItem | null;
  onClose: () => void;
  onSaved: Props['onSaved'];
  onBusy: (busy: boolean) => void;
}) {
  const [fields, setFields] = useState<Fields>(() => fromEvent(event));
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const set = (key: keyof Fields) => (e: { target: { value: string } }) => setFields((f) => ({ ...f, [key]: e.target.value }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (submitting) return;
    const { errors: found, input } = validate(fields);
    setErrors(found);
    setFormError(null);
    if (!input) return;

    setSubmitting(true);
    onBusy(true);
    try {
      const { event: saved } = event ? await api.updateEvent(event.id, input) : await api.createEvent(input);
      onSaved(saved, !event);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setErrors({ code: 'Another event already uses this code' });
      } else if (err instanceof ApiError && err.details.length) {
        const map: Record<string, keyof Fields> = { priceCents: 'price', seatsAvailable: 'seats' };
        setErrors(Object.fromEntries(err.details.map((d) => [map[d.field] ?? d.field, d.message])));
      } else {
        setFormError(err instanceof ApiError ? err.message : 'Saving failed. Try again.');
      }
    } finally {
      setSubmitting(false);
      onBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      {formError && (
        <div className="mb-4">
          <Notice tone="error">{formError}</Notice>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Event code"
          value={fields.code}
          onChange={set('code')}
          error={errors.code}
          hint="Unique, e.g. ROCK-DEC26"
          className="font-mono uppercase"
          autoCapitalize="characters"
        />
        <SelectField label="Category" value={fields.category} onChange={set('category')} error={errors.category}>
          <option value="">Choose…</option>
          {CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </SelectField>
        <TextField label="Name" value={fields.name} onChange={set('name')} error={errors.name} wrapperClassName="sm:col-span-2" />
        <TextField label="Venue" value={fields.venue} onChange={set('venue')} error={errors.venue} wrapperClassName="sm:col-span-2" />
        <TextField
          label="Date and time"
          type="datetime-local"
          value={fields.startsAt}
          onChange={set('startsAt')}
          error={errors.startsAt}
          hint="Your local time"
          wrapperClassName="sm:col-span-2"
        />
        <TextField label="Ticket price (₹)" inputMode="decimal" value={fields.price} onChange={set('price')} error={errors.price} />
        <TextField
          label="Seats available"
          inputMode="numeric"
          value={fields.seats}
          onChange={set('seats')}
          error={errors.seats}
          // Saving an edit never changes seats, so tickets sold while the form is open stay sold.
          readOnly={event !== null}
          className={event ? 'bg-raised text-muted' : ''}
          hint={event ? 'Seats change only through bookings and Add seats' : undefined}
        />
        <TextField
          label="Poster image link (optional)"
          type="url"
          inputMode="url"
          value={fields.imageUrl}
          onChange={set('imageUrl')}
          error={errors.imageUrl}
          placeholder="https://…"
          hint="Leave empty to use a photo for the category"
          wrapperClassName="sm:col-span-2"
        />
      </div>
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button onClick={onClose} disabled={submitting}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" loading={submitting}>
          {event ? 'Save changes' : 'Create event'}
        </Button>
      </div>
    </form>
  );
}
