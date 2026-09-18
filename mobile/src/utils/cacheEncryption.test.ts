import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  secureStore: new Map<string, string>(),
}));

// expo-secure-store and expo-crypto both reach into expo-modules-core's
// native JSI installer at import time, which vitest never provides (same
// class of problem documented in client.test.ts). Stub both at the module
// boundary; the in-memory secureStore map lets us assert the key persists
// across calls the same way SecureStore would across app launches.
vi.mock('expo-secure-store', () => ({
  getItemAsync: (k: string) => Promise.resolve(mocks.secureStore.get(k) ?? null),
  setItemAsync: (k: string, v: string) => {
    mocks.secureStore.set(k, v);
    return Promise.resolve();
  },
}));

vi.mock('expo-crypto', () => ({
  getRandomBytesAsync: async (n: number) => {
    const bytes = new Uint8Array(n);
    for (let i = 0; i < n; i++) bytes[i] = Math.floor(Math.random() * 256);
    return bytes;
  },
}));

describe('cacheEncryption', () => {
  // cacheEncryption.ts memoizes its key in a module-level variable — reset
  // the module registry each test so "first use" behavior is actually
  // isolated instead of reusing whatever a prior test already generated.
  let encryptForStorage: typeof import('./cacheEncryption').encryptForStorage;
  let decryptFromStorage: typeof import('./cacheEncryption').decryptFromStorage;

  beforeEach(async () => {
    mocks.secureStore.clear();
    vi.resetModules();
    ({ encryptForStorage, decryptFromStorage } = await import('./cacheEncryption'));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('round-trips a plaintext string through encrypt/decrypt', async () => {
    const plaintext = JSON.stringify({ balance: 125000.5, note: 'রেন্ট পেমেন্ট 🏠' });
    const ciphertext = await encryptForStorage(plaintext);
    expect(ciphertext).not.toBeNull();
    expect(ciphertext).not.toContain('125000');
    expect(ciphertext).not.toContain('balance');

    const decrypted = await decryptFromStorage(ciphertext!);
    expect(decrypted).toBe(plaintext);
  });

  it('generates a random key on first use and persists it to SecureStore', async () => {
    expect(mocks.secureStore.size).toBe(0);
    await encryptForStorage('hello');
    expect(mocks.secureStore.size).toBe(1);
  });

  it('reuses the same key across calls instead of regenerating it', async () => {
    await encryptForStorage('first');
    const keyAfterFirst = Array.from(mocks.secureStore.values())[0];
    await encryptForStorage('second');
    const keyAfterSecond = Array.from(mocks.secureStore.values())[0];
    expect(keyAfterSecond).toBe(keyAfterFirst);
  });

  it('uses a fresh nonce per call, so the same plaintext encrypts differently each time', async () => {
    const a = await encryptForStorage('same input');
    const b = await encryptForStorage('same input');
    expect(a).not.toBe(b);
    expect(await decryptFromStorage(a!)).toBe('same input');
    expect(await decryptFromStorage(b!)).toBe('same input');
  });

  it('returns null instead of throwing on garbage or corrupted input', async () => {
    await expect(decryptFromStorage('not-valid-hex-or-ciphertext')).resolves.toBeNull();
    await expect(decryptFromStorage('')).resolves.toBeNull();
  });

  it('fails to decrypt if the ciphertext is tampered with (GCM auth tag)', async () => {
    const ciphertext = await encryptForStorage('sensitive data');
    expect(ciphertext).not.toBeNull();
    // Flip the last hex character to corrupt the auth tag.
    const lastChar = ciphertext!.slice(-1);
    const flipped = lastChar === '0' ? '1' : '0';
    const tampered = ciphertext!.slice(0, -1) + flipped;

    await expect(decryptFromStorage(tampered)).resolves.toBeNull();
  });
});
