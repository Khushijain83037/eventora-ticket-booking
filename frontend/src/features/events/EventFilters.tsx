import { useState, type FormEvent } from 'react';
import type { Category } from '../../api/types';
import { SearchIcon } from '../../components/icons';
import { Button } from '../../components/ui/Button';
import { SelectField, TextField } from '../../components/ui/Field';
import { rupeesToCents } from '../../lib/format';
import { CATEGORIES } from '../../lib/labels';

export interface FilterValues {
  name: string;
  venue: string;
  category: Category | '';
  from: string;
  to: string;
  min: string;
  max: string;
}

export const EMPTY_FILTERS: FilterValues = { name: '', venue: '', category: '', from: '', to: '', min: '', max: '' };

type Errors = Partial<Record<keyof FilterValues, string>>;

function validate(v: FilterValues): Errors {
  const errors: Errors = {};
  if (v.from && v.to && v.from > v.to) errors.to = 'End date is before the start date';
  const min = v.min ? rupeesToCents(v.min) : 0;
  const max = v.max ? rupeesToCents(v.max) : null;
  if (v.min && min === null) errors.min = 'Enter an amount like 500';
  if (v.max && max === null) errors.max = 'Enter an amount like 2000';
  if (min !== null && max !== null && v.max && min > max) errors.max = 'Max is below min';
  return errors;
}

interface EventFiltersProps {
  initial: FilterValues;
  onApply: (values: FilterValues) => void;
  onReset: () => void;
  active: boolean;
}

/** Search form. Values are applied on submit so typing doesn't fire a request per keystroke. */
export function EventFilters({ initial, onApply, onReset, active }: EventFiltersProps) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Errors>({});

  const set = (key: keyof FilterValues) => (e: { target: { value: string } }) =>
    setValues((v) => ({ ...v, [key]: e.target.value }));

  function submit(e: FormEvent) {
    e.preventDefault();
    const found = validate(values);
    setErrors(found);
    if (!Object.keys(found).length) onApply(values);
  }

  return (
    <form onSubmit={submit} noValidate aria-label="Search events" className="space-y-4">
      <div className="relative">
        <TextField
          label="Event name"
          value={values.name}
          onChange={set('name')}
          placeholder="Search by name"
          className="pl-9"
          type="search"
        />
        <SearchIcon size={16} className="pointer-events-none absolute left-3 top-[42px] text-subtle" />
      </div>
      <TextField label="Venue or city" value={values.venue} onChange={set('venue')} placeholder="e.g. Mumbai" />
      <SelectField label="Category" value={values.category} onChange={set('category')}>
        <option value="">All categories</option>
        {CATEGORIES.map((c) => (
          <option key={c.value} value={c.value}>
            {c.label}
          </option>
        ))}
      </SelectField>

      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">Dates</legend>
        <div className="grid grid-cols-2 gap-2">
          <TextField label="From" type="date" value={values.from} onChange={set('from')} error={errors.from} />
          <TextField label="To" type="date" value={values.to} onChange={set('to')} error={errors.to} />
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">Price per ticket (₹)</legend>
        <div className="grid grid-cols-2 gap-2">
          <TextField label="Min" inputMode="decimal" value={values.min} onChange={set('min')} error={errors.min} placeholder="0" />
          <TextField label="Max" inputMode="decimal" value={values.max} onChange={set('max')} error={errors.max} placeholder="Any" />
        </div>
      </fieldset>

      <div className="flex gap-2 pt-1">
        <Button type="submit" variant="primary" className="flex-1" icon={<SearchIcon size={16} />}>
          Search
        </Button>
        {active && (
          <Button
            onClick={() => {
              setValues(EMPTY_FILTERS);
              setErrors({});
              onReset();
            }}
          >
            Clear
          </Button>
        )}
      </div>
    </form>
  );
}
