import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useSaved } from './saved';

describe('useSaved', () => {
  it('saves and unsaves an event', () => {
    const { result } = renderHook(() => useSaved(1));
    expect(result.current.ids).toEqual([]);

    act(() => result.current.toggle(5));
    expect(result.current.isSaved(5)).toBe(true);

    act(() => result.current.toggle(5));
    expect(result.current.isSaved(5)).toBe(false);
  });

  it('keeps each account’s saved list separate', () => {
    const a = renderHook(() => useSaved(1));
    const b = renderHook(() => useSaved(2));

    act(() => a.result.current.toggle(9));

    expect(a.result.current.ids).toEqual([9]);
    expect(b.result.current.ids).toEqual([]);
  });

  it('ignores a corrupted stored value', () => {
    localStorage.setItem('eventora.saved.1', '{not json');
    const { result } = renderHook(() => useSaved(1));
    expect(result.current.ids).toEqual([]);
  });
});
