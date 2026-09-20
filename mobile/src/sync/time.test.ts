import { describe, expect, it } from 'vitest';
import { deviceTimezone, localDateYmd, localIsoWithOffset } from './time';

describe('localDateYmd', () => {
  it('produces YYYY-MM-DD', () => {
    const s = localDateYmd(new Date(2026, 5, 3));
    expect(s).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe('localIsoWithOffset', () => {
  it('includes offset', () => {
    const s = localIsoWithOffset(new Date(2026, 5, 3, 15, 30, 0));
    expect(s).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{2}:\d{2}$/);
  });
});

describe('deviceTimezone', () => {
  it('returns a non-empty string', () => {
    expect(deviceTimezone().length).toBeGreaterThan(0);
  });
});
