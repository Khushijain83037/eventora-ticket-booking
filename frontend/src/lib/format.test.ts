import { describe, expect, it } from 'vitest';
import {
  formatDay,
  formatPrice,
  formatTime,
  fromDateTimeLocal,
  rangeEndIso,
  rangeStartIso,
  rupeesToCents,
  toDateTimeLocal,
} from './format';

describe('formatPrice', () => {
  it('formats whole rupees with Indian grouping', () => {
    expect(formatPrice(125000000)).toBe('₹12,50,000');
  });

  it('keeps paise when there are any', () => {
    expect(formatPrice(199950)).toBe('₹1,999.50');
  });

  it('shows free events as Free', () => {
    expect(formatPrice(0)).toBe('Free');
  });
});

describe('rupeesToCents', () => {
  it.each([
    ['1500', 150000],
    ['19.99', 1999],
    ['0', 0],
    ['  250.5 ', 25050],
  ])('converts %j without floating-point drift', (input, cents) => {
    expect(rupeesToCents(input)).toBe(cents);
  });

  it.each(['', 'abc', '-5', '1.234', '1e3'])('returns null for %j', (input) => {
    expect(rupeesToCents(input)).toBeNull();
  });
});

describe('date formatting in a fixed time zone', () => {
  const iso = '2026-12-20T14:00:00Z'; // 7:30 pm in India

  it('formats the day', () => {
    expect(formatDay(iso, 'Asia/Kolkata')).toBe('Sun, 20 Dec');
  });

  it('formats the time', () => {
    expect(formatTime(iso, 'Asia/Kolkata')).toBe('7:30 pm');
  });
});

describe('datetime-local conversion', () => {
  it('reads the input as local time, not UTC', () => {
    expect(fromDateTimeLocal('2026-12-20T19:30')).toBe(new Date(2026, 11, 20, 19, 30).toISOString());
  });

  it('round-trips an ISO date back into the input format', () => {
    const iso = new Date(2026, 11, 20, 19, 30).toISOString();
    expect(toDateTimeLocal(iso)).toBe('2026-12-20T19:30');
  });

  it('returns null for an empty input', () => {
    expect(fromDateTimeLocal('')).toBeNull();
  });
});

describe('search date range', () => {
  it('starts at local midnight of the from date', () => {
    expect(rangeStartIso('2026-12-20')).toBe(new Date(2026, 11, 20, 0, 0, 0, 0).toISOString());
  });

  it('ends at the last millisecond of the to date, so events later that day are included', () => {
    expect(rangeEndIso('2026-12-20')).toBe(new Date(2026, 11, 20, 23, 59, 59, 999).toISOString());
  });

  it('returns undefined when no date is chosen', () => {
    expect(rangeStartIso('')).toBeUndefined();
    expect(rangeEndIso('')).toBeUndefined();
  });
});
