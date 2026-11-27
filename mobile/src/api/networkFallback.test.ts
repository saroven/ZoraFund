import { describe, expect, it, vi, beforeEach } from 'vitest';

const mockState = { isConnected: true };
vi.mock('../store/networkStore', () => ({
  useNetworkStore: {
    getState: () => mockState,
  },
}));

import { shouldFallbackToOutbox } from './networkFallback';

describe('shouldFallbackToOutbox', () => {
  beforeEach(() => {
    mockState.isConnected = true;
  });

  it('falls back when device is offline', () => {
    mockState.isConnected = false;
    expect(shouldFallbackToOutbox({ status: 422 })).toBe(true);
  });

  it('does NOT fall back on client validation or auth errors (4xx)', () => {
    expect(shouldFallbackToOutbox({ status: 422 })).toBe(false);
    expect(shouldFallbackToOutbox({ status: 401 })).toBe(false);
    expect(shouldFallbackToOutbox({ status: 403 })).toBe(false);
    expect(shouldFallbackToOutbox({ status: 404 })).toBe(false);
  });

  it('falls back on 5xx, 408, or network errors without status', () => {
    expect(shouldFallbackToOutbox({ status: 500 })).toBe(true);
    expect(shouldFallbackToOutbox({ status: 503 })).toBe(true);
    expect(shouldFallbackToOutbox({ status: 408 })).toBe(true);
    expect(shouldFallbackToOutbox(new TypeError('Network request failed'))).toBe(true);
  });
});
