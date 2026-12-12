import { useState } from 'react';
import { CheckIcon, CrosshairIcon, PinIcon } from '../components/icons';
import { Button } from '../components/ui/Button';
import { Dialog } from '../components/ui/Dialog';
import { Notice } from '../components/ui/States';
import { CITIES, nearestCity } from '../lib/cities';

interface Props {
  open: boolean;
  current: string | null;
  onChoose: (city: string | null) => void;
  onClose: () => void;
}

type Locating = { state: 'idle' } | { state: 'busy' } | { state: 'error'; message: string };

/**
 * Asks where the visitor is. "Use my location" asks the browser for a position
 * and matches it to the nearest listed city on the device; nothing is sent anywhere.
 */
export function CityPicker({ open, current, onChoose, onClose }: Props) {
  const [locating, setLocating] = useState<Locating>({ state: 'idle' });

  function locate() {
    if (!('geolocation' in navigator)) {
      setLocating({ state: 'error', message: "This browser can't share your location. Pick a city below." });
      return;
    }
    setLocating({ state: 'busy' });
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating({ state: 'idle' });
        onChoose(nearestCity(pos.coords.latitude, pos.coords.longitude).name);
      },
      (err) =>
        setLocating({
          state: 'error',
          message:
            err.code === err.PERMISSION_DENIED
              ? 'Location access was blocked. Pick your city below instead.'
              : "We couldn't find your location. Pick your city below.",
        }),
      { timeout: 10_000, maximumAge: 600_000 },
    );
  }

  return (
    <Dialog open={open} onClose={onClose} size="md" title="Where are you?" description="We'll show events in your city first. You can change it any time from the header.">
      <Button
        variant="secondary"
        className="w-full"
        onClick={locate}
        loading={locating.state === 'busy'}
        icon={<CrosshairIcon size={18} />}
      >
        {locating.state === 'busy' ? 'Finding your city…' : 'Use my current location'}
      </Button>
      {locating.state === 'error' && (
        <div className="mt-3">
          <Notice tone="error">{locating.message}</Notice>
        </div>
      )}

      <p className="mt-5 mb-2 text-sm font-medium text-muted">Or choose a city</p>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {CITIES.map((c) => {
          const active = c.name === current;
          return (
            <li key={c.name}>
              <button
                type="button"
                onClick={() => onChoose(c.name)}
                aria-pressed={active}
                className={`flex min-h-11 w-full items-center gap-2 rounded-md border px-3 text-left text-[15px] transition-colors ${
                  active ? 'border-signal bg-signal-soft text-ink' : 'border-line-strong hover:border-signal/70 hover:bg-raised'
                }`}
              >
                {active ? <CheckIcon size={16} className="text-signal" /> : <PinIcon size={16} className="text-subtle" />}
                {c.name}
              </button>
            </li>
          );
        })}
      </ul>
      <button
        type="button"
        onClick={() => onChoose(null)}
        className="mt-4 min-h-11 w-full rounded-md text-[15px] text-muted underline-offset-4 hover:text-ink hover:underline"
      >
        Show events in all cities
      </button>
    </Dialog>
  );
}
