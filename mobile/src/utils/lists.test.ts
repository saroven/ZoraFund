import { describe, expect, it } from 'vitest';
import { unwrapList } from './lists';

describe('unwrapList', () => {
  it('passes bare arrays through', () => {
    expect(unwrapList([1, 2], 'debts')).toEqual([1, 2]);
  });

  it('unwraps wrapped collections', () => {
    expect(unwrapList({ debts: [1], summary: {} }, 'debts')).toEqual([1]);
    expect(unwrapList({ goals: [2] }, 'goals')).toEqual([2]);
  });

  it('returns [] for missing or malformed payloads', () => {
    expect(unwrapList(undefined, 'debts')).toEqual([]);
    expect(unwrapList(null, 'debts')).toEqual([]);
    expect(unwrapList({}, 'debts')).toEqual([]);
    expect(unwrapList({ debts: 'nope' }, 'debts')).toEqual([]);
  });
});
