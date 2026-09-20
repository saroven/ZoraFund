import { describe, expect, it } from 'vitest';
import { parseIsoMs, serverShouldWin } from './lwwPure';

describe('parseIsoMs', () => {
  it('parses ISO 8601', () => {
    const ms = parseIsoMs('2026-01-15T00:00:00Z');
    expect(ms).toBe(Date.parse('2026-01-15T00:00:00Z'));
  });
  it('falls back to now on garbage', () => {
    const before = Date.now();
    const ms = parseIsoMs('not-a-date');
    const after = Date.now();
    expect(ms).toBeGreaterThanOrEqual(before);
    expect(ms).toBeLessThanOrEqual(after);
  });
  it('handles null / undefined', () => {
    expect(parseIsoMs(null)).toBeGreaterThan(0);
    expect(parseIsoMs(undefined)).toBeGreaterThan(0);
  });
});

describe('serverShouldWin (LWW)', () => {
  const ISO = '2026-06-01T12:00:00Z';
  const iso_ms = Date.parse(ISO);

  it('server wins when no local row exists', () => {
    expect(serverShouldWin(null, ISO)).toBe(true);
  });

  it('server wins when local row is clean', () => {
    expect(serverShouldWin({ dirty: 0, client_updated_at: iso_ms + 10_000 }, ISO)).toBe(true);
  });

  it('server wins when server timestamp is strictly newer than dirty local', () => {
    expect(serverShouldWin({ dirty: 1, client_updated_at: iso_ms - 10_000 }, ISO)).toBe(true);
  });

  it('local wins when dirty and newer than server', () => {
    expect(serverShouldWin({ dirty: 1, client_updated_at: iso_ms + 10_000 }, ISO)).toBe(false);
  });

  it('local wins on tie (server must be strictly newer)', () => {
    expect(serverShouldWin({ dirty: 1, client_updated_at: iso_ms }, ISO)).toBe(false);
  });
});
