import { describe, expect, it } from 'vitest';
import { unwrapList } from './normalize';

describe('unwrapList', () => {
  it('returns a bare array unchanged', () => {
    expect(unwrapList<number>([1, 2, 3], 'items')).toEqual([1, 2, 3]);
  });

  it('unwraps a container object keyed by the given key', () => {
    expect(unwrapList<number>({ items: [1, 2, 3] }, 'items')).toEqual([1, 2, 3]);
  });

  it('ignores other keys on the container', () => {
    expect(unwrapList<number>({ items: [1], total: 1 }, 'items')).toEqual([1]);
  });

  it('returns an empty array when the key is missing', () => {
    expect(unwrapList<number>({ total: 1 }, 'items')).toEqual([]);
  });

  it('returns an empty array when the keyed value is not an array', () => {
    expect(unwrapList<number>({ items: 'not-a-list' }, 'items')).toEqual([]);
  });

  it('returns an empty array for null, undefined, and non-object input', () => {
    expect(unwrapList<number>(null, 'items')).toEqual([]);
    expect(unwrapList<number>(undefined, 'items')).toEqual([]);
    expect(unwrapList<number>('unexpected', 'items')).toEqual([]);
  });
});
