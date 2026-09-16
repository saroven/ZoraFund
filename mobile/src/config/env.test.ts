import { afterEach, describe, expect, it, vi } from 'vitest';
import { Platform } from 'react-native';
import { getApiBaseUrl } from './env';

afterEach(() => {
  vi.unstubAllEnvs();
  (Platform as { OS: string }).OS = 'android';
});

describe('getApiBaseUrl', () => {
  it('throws in dev when the env var is missing', () => {
    vi.stubEnv('EXPO_PUBLIC_API_URL', '');
    expect(() => getApiBaseUrl()).toThrow(/EXPO_PUBLIC_API_URL/);
  });

  it('strips trailing slashes', () => {
    vi.stubEnv('EXPO_PUBLIC_API_URL', 'https://api.example.com///');
    (Platform as { OS: string }).OS = 'ios';
    expect(getApiBaseUrl()).toBe('https://api.example.com');
  });

  it('maps localhost to 10.0.2.2 on android only', () => {
    vi.stubEnv('EXPO_PUBLIC_API_URL', 'http://localhost:8002');
    (Platform as { OS: string }).OS = 'android';
    expect(getApiBaseUrl()).toBe('http://10.0.2.2:8002');

    (Platform as { OS: string }).OS = 'ios';
    expect(getApiBaseUrl()).toBe('http://localhost:8002');
  });
});
