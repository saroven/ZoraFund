import { beforeEach, describe, expect, it, vi } from 'vitest';

const store = new Map<string, string>();
vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: (k: string) => Promise.resolve(store.get(k) ?? null),
    setItem: (k: string, v: string) => {
      store.set(k, v);
      return Promise.resolve();
    },
    removeItem: (k: string) => {
      store.delete(k);
      return Promise.resolve();
    },
  },
}));

const sent: unknown[] = [];
vi.mock('../api/client', () => ({
  api: {
    registerDevice: (payload: unknown) => {
      sent.push(payload);
      return Promise.resolve({ success: true });
    },
  },
}));

import { getOrCreateDeviceId, registerDeviceToken } from './notifications';

describe('device registration (no fabricated push tokens)', () => {
  beforeEach(() => {
    store.clear();
    sent.length = 0;
  });

  it('generates a stable UUID device id (no Math.random short-ids)', async () => {
    const first = await getOrCreateDeviceId();
    const second = await getOrCreateDeviceId();
    expect(first).toBe(second);
    expect(first).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
    expect(first.startsWith('df-')).toBe(false);
  });

  it('omits fcm_token when no real token exists (heartbeat only)', async () => {
    // Platform stub reports android.
    const ok = await registerDeviceToken();
    expect(ok).toBe(true);
    expect(sent).toHaveLength(1);
    const payload = sent[0] as Record<string, unknown>;
    expect(payload.platform).toBe('android');
    expect('fcm_token' in payload).toBe(false);
  });

  it('sends a real token through when supplied', async () => {
    await registerDeviceToken('fcm-real-token-123');
    const payload = sent[0] as Record<string, unknown>;
    expect(payload.fcm_token).toBe('fcm-real-token-123');
  });
});
