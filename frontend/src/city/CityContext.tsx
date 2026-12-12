import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { CityPicker } from './CityPicker';

const KEY = 'eventora.city';
/** Stored when the visitor chooses to see every city, so the picker doesn't ask again. */
const ALL = '*';

interface CityState {
  /** The chosen city, or null for all cities. */
  city: string | null;
  setCity: (city: string | null) => void;
  openPicker: () => void;
  /** False until the visitor has chosen a city or all cities. */
  asked: boolean;
}

const CityContext = createContext<CityState | null>(null);

function read(): string | null | undefined {
  try {
    const v = localStorage.getItem(KEY);
    if (v === null) return undefined; // never asked
    return v === ALL ? null : v;
  } catch {
    return null;
  }
}

/** Remembers the visitor's city. The site layout asks for it on the first visit. */
export function CityProvider({ children }: { children: ReactNode }) {
  const [stored, setStored] = useState<string | null | undefined>(read);
  const [pickerOpen, setPickerOpen] = useState(false);

  const setCity = useCallback((city: string | null) => {
    try {
      localStorage.setItem(KEY, city ?? ALL);
    } catch {
      // Storage disabled: the choice lasts until the page closes.
    }
    setStored(city);
    setPickerOpen(false);
  }, []);

  const value = useMemo<CityState>(
    () => ({ city: stored ?? null, setCity, openPicker: () => setPickerOpen(true), asked: stored !== undefined }),
    [stored, setCity],
  );

  return (
    <CityContext.Provider value={value}>
      {children}
      <CityPicker
        open={pickerOpen}
        current={stored ?? null}
        onChoose={setCity}
        onClose={() => (stored === undefined ? setCity(null) : setPickerOpen(false))}
      />
    </CityContext.Provider>
  );
}

export function useCity(): CityState {
  const ctx = useContext(CityContext);
  if (!ctx) throw new Error('useCity must be used inside CityProvider');
  return ctx;
}
