import { describe, expect, it } from 'vitest';
import { extractUser } from './extractUser';

describe('extractUser', () => {
  it('returns a flat user object unchanged', () => {
    expect(extractUser({ id: '1', name: 'Alice' })).toEqual({ id: '1', name: 'Alice' });
  });

  it('unwraps a { user } container', () => {
    expect(extractUser({ user: { id: '1', name: 'Alice' } })).toEqual({ id: '1', name: 'Alice' });
  });

  it('unwraps a { profile } container', () => {
    expect(extractUser({ profile: { id: '1', name: 'Alice' } })).toEqual({ id: '1', name: 'Alice' });
  });

  it('prefers { user } over { profile } when both are present', () => {
    expect(
      extractUser({ user: { id: 'from-user' }, profile: { id: 'from-profile' } })
    ).toEqual({ id: 'from-user' });
  });

  it('returns null for null, undefined, and primitive input', () => {
    expect(extractUser(null)).toBeNull();
    expect(extractUser(undefined)).toBeNull();
    expect(extractUser('not-an-object')).toBeNull();
    expect(extractUser(42)).toBeNull();
  });

  it('returns null when the container key holds a non-object', () => {
    expect(extractUser({ user: 'not-an-object' })).toBeNull();
  });
});
