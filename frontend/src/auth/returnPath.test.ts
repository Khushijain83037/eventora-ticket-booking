import { describe, expect, it } from 'vitest';
import { returnPath } from './guards';

describe('returnPath', () => {
  it('returns to the page that asked for a login', () => {
    expect(returnPath({ from: '/events?category=COMEDY' })).toBe('/events?category=COMEDY');
  });

  it('falls back to the events list when there is no page', () => {
    expect(returnPath(null)).toBe('/events');
    expect(returnPath({})).toBe('/events');
  });

  it('never leaves the app', () => {
    expect(returnPath({ from: 'https://example.com' })).toBe('/events');
    expect(returnPath({ from: '//example.com/phish' })).toBe('/events');
  });
});
