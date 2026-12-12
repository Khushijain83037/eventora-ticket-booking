import { useCallback, useSyncExternalStore } from 'react';

/**
 * Events a visitor has hearted, kept in this browser per account. It is a
 * bookmark list only: nothing is sent to the server.
 */
const CHANGE = 'eventora:saved';
const keyFor = (userId: number | null) => `eventora.saved.${userId ?? 'guest'}`;

function read(key: string): number[] {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? '[]') as unknown;
    return Array.isArray(value) ? value.filter((n): n is number => Number.isInteger(n)) : [];
  } catch {
    return [];
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE, onChange);
  window.addEventListener('storage', onChange); // other tabs
  return () => {
    window.removeEventListener(CHANGE, onChange);
    window.removeEventListener('storage', onChange);
  };
}

export function useSaved(userId: number | null) {
  const key = keyFor(userId);
  // Snapshot as a string so React compares by value.
  const raw = useSyncExternalStore(subscribe, () => JSON.stringify(read(key)));
  const ids: number[] = JSON.parse(raw);

  const toggle = useCallback(
    (id: number) => {
      const current = read(key);
      const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        // Storage full or disabled: the heart just won't stick.
      }
      window.dispatchEvent(new Event(CHANGE));
    },
    [key],
  );

  return { ids, isSaved: (id: number) => ids.includes(id), toggle };
}
