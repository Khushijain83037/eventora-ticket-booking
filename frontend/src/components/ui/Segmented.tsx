interface SegmentedProps<T extends string> {
  label: string;
  value: T;
  options: { value: T; label: string; count?: number }[];
  onChange: (value: T) => void;
}

/** A small set of mutually exclusive views, as toggle buttons in a labelled group. */
export function Segmented<T extends string>({ label, value, options, onChange }: SegmentedProps<T>) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-md border border-line-strong bg-paper p-0.5">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(o.value)}
            className={`min-h-9 rounded-sm px-3 text-sm font-medium transition-colors ${
              active ? 'bg-signal text-white' : 'text-ink-soft hover:bg-raised'
            }`}
          >
            {o.label}
            {o.count !== undefined && <span className={`ml-1.5 tabular ${active ? 'text-white/70' : 'text-subtle'}`}>{o.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
