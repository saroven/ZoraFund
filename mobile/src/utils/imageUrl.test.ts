import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { resolveMediaUrl } from './imageUrl';

describe('resolveMediaUrl', () => {
  const originalEnv = process.env.EXPO_PUBLIC_API_URL;

  beforeEach(() => {
    process.env.EXPO_PUBLIC_API_URL = 'https://api.zorafund.com';
  });

  afterEach(() => {
    process.env.EXPO_PUBLIC_API_URL = originalEnv;
  });

  it('returns empty string for null, undefined, or empty string', () => {
    expect(resolveMediaUrl(null)).toBe('');
    expect(resolveMediaUrl(undefined)).toBe('');
    expect(resolveMediaUrl('')).toBe('');
    expect(resolveMediaUrl('   ')).toBe('');
  });

  it('prepends apiBase for relative paths', () => {
    expect(resolveMediaUrl('/storage/receipts/1.jpg')).toBe('https://api.zorafund.com/storage/receipts/1.jpg');
  });

  it('rewrites localhost to current apiBase', () => {
    expect(resolveMediaUrl('http://localhost:8000/storage/receipts/2.png')).toBe('https://api.zorafund.com/storage/receipts/2.png');
    expect(resolveMediaUrl('http://127.0.0.1:8000/storage/receipts/3.png')).toBe('https://api.zorafund.com/storage/receipts/3.png');
  });

  it('rewrites Android emulator 10.0.2.2 loopback to current apiBase', () => {
    expect(resolveMediaUrl('http://10.0.2.2:8000/storage/receipts/4.webp')).toBe('https://api.zorafund.com/storage/receipts/4.webp');
  });

  it('leaves external remote URLs intact', () => {
    expect(resolveMediaUrl('https://s3.amazonaws.com/bucket/doc.pdf')).toBe('https://s3.amazonaws.com/bucket/doc.pdf');
  });
});
