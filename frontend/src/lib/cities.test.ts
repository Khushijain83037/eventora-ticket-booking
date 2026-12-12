import { describe, expect, it } from 'vitest';
import { distanceKm, nearestCity } from './cities';

describe('nearestCity', () => {
  it('picks the listed city a position is in', () => {
    expect(nearestCity(17.44, 78.38).name).toBe('Hyderabad'); // HITEC City
    expect(nearestCity(19.0, 72.83).name).toBe('Mumbai');
  });

  it('picks the closest listed city for a town that is not listed', () => {
    expect(nearestCity(18.99, 73.12).name).toBe('Mumbai'); // Panvel
    expect(nearestCity(12.3, 76.64).name).toBe('Bengaluru'); // Mysuru
  });
});

describe('distanceKm', () => {
  it('is zero for the same point and about 1,150 km from Delhi to Mumbai', () => {
    expect(distanceKm(10, 10, 10, 10)).toBe(0);
    expect(distanceKm(28.6139, 77.209, 19.076, 72.8777)).toBeGreaterThan(1100);
    expect(distanceKm(28.6139, 77.209, 19.076, 72.8777)).toBeLessThan(1200);
  });
});
