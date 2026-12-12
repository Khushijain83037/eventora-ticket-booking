import { describe, expect, it } from 'vitest';
import { makeEvent } from '../test/fixtures';
import { isThisWeekend, weekendRange } from './weekend';

// Local-time dates; the helpers work in the visitor's own time zone.
const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h);
const iso = (y: number, m: number, d: number, h = 19) => at(y, m, d, h).toISOString();

describe('weekendRange', () => {
  it('on a weekday, is the coming Saturday and Sunday', () => {
    expect(weekendRange(at(2026, 12, 16))).toEqual({ from: '2026-12-19', to: '2026-12-20' }); // Wednesday
  });

  it('on Saturday, is today and tomorrow', () => {
    expect(weekendRange(at(2026, 12, 19))).toEqual({ from: '2026-12-19', to: '2026-12-20' });
  });

  it('on Sunday, is the weekend already under way', () => {
    expect(weekendRange(at(2026, 12, 20))).toEqual({ from: '2026-12-19', to: '2026-12-20' });
  });

  it('crosses month and year ends', () => {
    expect(weekendRange(at(2026, 12, 31))).toEqual({ from: '2027-01-02', to: '2027-01-03' });
  });
});

describe('isThisWeekend', () => {
  const wednesday = at(2026, 12, 16);

  it('includes events on Saturday and Sunday', () => {
    expect(isThisWeekend(makeEvent({ startsAt: iso(2026, 12, 19) }), wednesday)).toBe(true);
    expect(isThisWeekend(makeEvent({ startsAt: iso(2026, 12, 20, 23) }), wednesday)).toBe(true);
  });

  it('leaves out Friday and the Monday after', () => {
    expect(isThisWeekend(makeEvent({ startsAt: iso(2026, 12, 18) }), wednesday)).toBe(false);
    expect(isThisWeekend(makeEvent({ startsAt: iso(2026, 12, 21) }), wednesday)).toBe(false);
  });
});
