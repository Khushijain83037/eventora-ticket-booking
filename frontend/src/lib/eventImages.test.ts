import { describe, expect, it } from 'vitest';
import type { Category } from '../api/types';
import { makeEvent } from '../test/fixtures';
import { CATEGORIES } from './labels';
import { imageFor, isAllowedImageUrl } from './eventImages';

describe('isAllowedImageUrl', () => {
  it.each(['https://images.unsplash.com/photo-1?w=800', '/images/concert-1.webp'])('accepts %s', (url) => {
    expect(isAllowedImageUrl(url)).toBe(true);
  });

  it.each([
    ['empty', ''],
    ['plain http', 'http://example.com/a.jpg'],
    ['javascript', 'javascript:alert(1)'],
    ['data', 'data:image/png;base64,AAAA'],
    ['protocol-relative', '//evil.example/a.jpg'],
    ['path outside /images', '/api/events'],
    ['path traversal', '/images/../api/x'],
    ['not a URL', 'https://'],
  ])('rejects %s', (_label, url) => {
    expect(isAllowedImageUrl(url)).toBe(false);
  });
});

describe('imageFor', () => {
  it("uses the event's own image when it is allowed", () => {
    expect(imageFor(makeEvent({ imageUrl: 'https://images.unsplash.com/photo-9' }))).toBe('https://images.unsplash.com/photo-9');
  });

  it('falls back to a category photo when the image is missing or not allowed', () => {
    expect(imageFor(makeEvent({ imageUrl: null, category: 'COMEDY' }))).toMatch(/^\/images\/comedy-\d\.webp$/);
    expect(imageFor(makeEvent({ imageUrl: 'javascript:alert(1)', category: 'SPORTS' }))).toMatch(/^\/images\/sports-\d\.webp$/);
  });

  it('gives the same event the same photo every time', () => {
    const e = makeEvent({ id: 7, imageUrl: null });
    expect(imageFor(e)).toBe(imageFor(e));
  });

  it('has a photo for every category', () => {
    for (const { value } of CATEGORIES) {
      expect(imageFor(makeEvent({ category: value as Category, imageUrl: null }))).toMatch(/^\/images\/[a-z]+-\d\.webp$/);
    }
  });
});
