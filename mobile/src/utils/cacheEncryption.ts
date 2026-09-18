import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import { gcm } from '@noble/ciphers/aes.js';
import { bytesToHex, hexToBytes, utf8ToBytes, bytesToUtf8, concatBytes } from '@noble/ciphers/utils.js';

const KEY_STORAGE_ID = 'zorafund_cache_encryption_key_v1';
const KEY_BYTES = 32;
const NONCE_BYTES = 12;

/**
 * SecureStore has no web implementation; expo-secure-store no-ops there. The
 * key only needs to survive this tab session on web (worst case the cache
 * re-encrypts under a new key next launch), so sessionStorage is enough —
 * mirrors the same fallback securityStore.ts uses for the PIN credential.
 */
const keyStore = {
  async getItem(key: string): Promise<string | null> {
    if (Platform.OS === 'web') {
      try {
        return typeof window !== 'undefined' && window.sessionStorage
          ? window.sessionStorage.getItem(key)
          : null;
      } catch {
        return null;
      }
    }
    return SecureStore.getItemAsync(key);
  },
  async setItem(key: string, value: string): Promise<void> {
    if (Platform.OS === 'web') {
      try {
        window.sessionStorage?.setItem(key, value);
      } catch {}
      return;
    }
    await SecureStore.setItemAsync(key, value);
  },
};

let cachedKeyPromise: Promise<Uint8Array> | null = null;

async function loadOrCreateKey(): Promise<Uint8Array> {
  const existingHex = await keyStore.getItem(KEY_STORAGE_ID);
  if (existingHex) return hexToBytes(existingHex);
  const key = await Crypto.getRandomBytesAsync(KEY_BYTES);
  await keyStore.setItem(KEY_STORAGE_ID, bytesToHex(key));
  return key;
}

function getKey(): Promise<Uint8Array> {
  if (!cachedKeyPromise) {
    cachedKeyPromise = loadOrCreateKey().catch((e) => {
      cachedKeyPromise = null;
      throw e;
    });
  }
  return cachedKeyPromise;
}

/**
 * AES-256-GCM encrypt a UTF-8 string for on-device storage (AsyncStorage,
 * which is plaintext-on-disk). The key is a random 256-bit value generated
 * once per install and kept in SecureStore (Keychain/Keystore) — never
 * derived from the PIN, so cached data stays readable independent of PIN
 * unlock state. Returns hex-encoded `nonce || ciphertext`, or null if
 * encryption failed (caller should skip persisting rather than throw).
 */
export async function encryptForStorage(plaintext: string): Promise<string | null> {
  try {
    const key = await getKey();
    const nonce = await Crypto.getRandomBytesAsync(NONCE_BYTES);
    const ciphertext = gcm(key, nonce).encrypt(utf8ToBytes(plaintext));
    return bytesToHex(concatBytes(nonce, ciphertext));
  } catch (e) {
    console.warn('[cacheEncryption] encrypt failed:', e);
    return null;
  }
}

/**
 * Reverses encryptForStorage. Returns null on any failure — corrupted data,
 * a pre-encryption plaintext entry left over from before this was added, or
 * (GCM's authentication tag failing to verify) tampering. Callers should
 * treat a null the same as a cache miss.
 */
export async function decryptFromStorage(payload: string): Promise<string | null> {
  try {
    const key = await getKey();
    const combined = hexToBytes(payload);
    const nonce = combined.slice(0, NONCE_BYTES);
    const ciphertext = combined.slice(NONCE_BYTES);
    const plaintext = gcm(key, nonce).decrypt(ciphertext);
    return bytesToUtf8(plaintext);
  } catch {
    return null;
  }
}

/** Test-only: clears the in-memory key so the next call re-reads/regenerates it. */
export function __resetCacheEncryptionKeyForTests(): void {
  cachedKeyPromise = null;
}
