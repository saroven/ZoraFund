import { describe, expect, it } from 'vitest';
import { formatDate, formatDateTime, formatRelativeTime } from './dates';

describe('Date & Time Utilities', () => {
  describe('formatDate', () => {
    it('formats ISO date string into readable date', () => {
      const formatted = formatDate('2026-09-16T12:00:00Z');
      expect(formatted).toContain('2026');
      expect(formatted).toContain('Sep');
      expect(formatted).toContain('16');
    });

    it('returns original string for invalid date', () => {
      expect(formatDate('invalid-date')).toBe('invalid-date');
    });
  });

  describe('formatRelativeTime', () => {
    it('returns "Just now" for current or very recent past timestamps', () => {
      const now = new Date().toISOString();
      expect(formatRelativeTime(now)).toBe('Just now');
    });

    it('returns minutes and hours ago for past timestamps', () => {
      const fiveMinsAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
      expect(formatRelativeTime(fiveMinsAgo)).toBe('5m ago');

      const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
      expect(formatRelativeTime(twoHoursAgo)).toBe('2h ago');
    });

    it('correctly handles future timestamps instead of returning "Just now"', () => {
      const inFiveMins = new Date(Date.now() + 5 * 60 * 1000).toISOString();
      expect(formatRelativeTime(inFiveMins)).toBe('In 5m');

      const inTwoHours = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
      expect(formatRelativeTime(inTwoHours)).toBe('In 2h');

      const inThreeDays = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString();
      expect(formatRelativeTime(inThreeDays)).toBe('In 3d');
    });
  });
});

