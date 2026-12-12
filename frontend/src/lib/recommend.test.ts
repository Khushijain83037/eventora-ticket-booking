import { describe, expect, it } from 'vitest';
import { makeEvent } from '../test/fixtures';
import { recommend } from './recommend';

const now = new Date('2026-12-15T12:00:00Z');
const at = (day: number) => `2026-12-${day}T15:00:00Z`;

describe('recommend', () => {
  const comedyA = makeEvent({ id: 1, category: 'COMEDY', startsAt: at(20) });
  const comedyB = makeEvent({ id: 2, category: 'COMEDY', startsAt: at(21) });
  const comedyC = makeEvent({ id: 3, category: 'COMEDY', startsAt: at(18) });
  const theatre = makeEvent({ id: 4, category: 'THEATRE', startsAt: at(19) });
  const theatreSoldOut = makeEvent({ id: 5, category: 'THEATRE', startsAt: at(22), seatsAvailable: 0 });
  const sports = makeEvent({ id: 6, category: 'SPORTS', startsAt: at(17) });
  const all = [comedyA, comedyB, comedyC, theatre, theatreSoldOut, sports];

  it('needs at least two saved upcoming events before it suggests anything', () => {
    expect(recommend(all, [1], now, 3)).toEqual([]);
  });

  it('suggests bookable, unsaved events in the saved categories, soonest first', () => {
    expect(recommend(all, [1, 4], now, 3).map((e) => e.id)).toEqual([3, 2]);
  });

  it('ignores saved events that have already started', () => {
    const past = makeEvent({ id: 7, category: 'SPORTS', startsAt: '2026-12-01T15:00:00Z' });
    expect(recommend([...all, past], [1, 7], now, 3)).toEqual([]);
  });
});
