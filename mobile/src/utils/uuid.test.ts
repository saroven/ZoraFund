import { describe, expect, it } from 'vitest';
import { generateUuid } from './uuid';

const V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('generateUuid', () => {
  it('returns v4-shaped ids', () => {
    for (let i = 0; i < 100; i++) expect(generateUuid()).toMatch(V4);
  });

  it('does not collide over 10k ids', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 10_000; i++) seen.add(generateUuid());
    expect(seen.size).toBe(10_000);
  });
});
