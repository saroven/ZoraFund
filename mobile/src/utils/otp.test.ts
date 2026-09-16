import { describe, it, expect } from 'vitest';
import { cleanOtpDigits, splitPastedOtp, handleBackspaceRetreat } from './otp';

describe('OTP Utilities', () => {
  describe('cleanOtpDigits', () => {
    it('strips spaces, letters, and special characters', () => {
      expect(cleanOtpDigits(' 123-456 ')).toBe('123456');
      expect(cleanOtpDigits('abc12d3e4')).toBe('1234');
      expect(cleanOtpDigits('987 654')).toBe('987654');
    });
  });

  describe('splitPastedOtp', () => {
    it('handles single digit entry correctly', () => {
      const result = splitPastedOtp('5', 0, ['', '', '', '', '', '']);
      expect(result.nextDigits).toEqual(['5', '', '', '', '', '']);
      expect(result.nextFocusIndex).toBe(1);
      expect(result.isComplete).toBe(false);
      expect(result.fullCode).toBe('5');
    });

    it('pastes full 6-digit code into first box', () => {
      const result = splitPastedOtp('123456', 0, ['', '', '', '', '', '']);
      expect(result.nextDigits).toEqual(['1', '2', '3', '4', '5', '6']);
      expect(result.nextFocusIndex).toBe(5);
      expect(result.isComplete).toBe(true);
      expect(result.fullCode).toBe('123456');
    });

    it('pastes full 6-digit code with formatting into any middle box', () => {
      // Even if user clicked on box 2 and pasted formatted "849-201"
      const result = splitPastedOtp('849-201', 2, ['', '', '', '', '', '']);
      expect(result.nextDigits).toEqual(['8', '4', '9', '2', '0', '1']);
      expect(result.nextFocusIndex).toBe(5);
      expect(result.isComplete).toBe(true);
      expect(result.fullCode).toBe('849201');
    });

    it('pastes partial code starting from currentIndex', () => {
      const result = splitPastedOtp('789', 2, ['1', '2', '', '', '', '']);
      expect(result.nextDigits).toEqual(['1', '2', '7', '8', '9', '']);
      expect(result.nextFocusIndex).toBe(5);
      expect(result.isComplete).toBe(false);
      expect(result.fullCode).toBe('12789');
    });

    it('truncates pasted input longer than 6 digits', () => {
      const result = splitPastedOtp('123456789999', 0, ['', '', '', '', '', '']);
      expect(result.nextDigits).toEqual(['1', '2', '3', '4', '5', '6']);
      expect(result.nextFocusIndex).toBe(5);
      expect(result.isComplete).toBe(true);
      expect(result.fullCode).toBe('123456');
    });
  });

  describe('handleBackspaceRetreat', () => {
    it('clears current box if it has a digit', () => {
      const result = handleBackspaceRetreat(3, ['1', '2', '3', '4', '', '']);
      expect(result.nextDigits).toEqual(['1', '2', '3', '', '', '']);
      expect(result.nextFocusIndex).toBe(3);
    });

    it('retreats to previous box if current box is already empty', () => {
      const result = handleBackspaceRetreat(3, ['1', '2', '3', '', '', '']);
      expect(result.nextDigits).toEqual(['1', '2', '', '', '', '']);
      expect(result.nextFocusIndex).toBe(2);
    });

    it('stays at 0 when backspacing on first empty box', () => {
      const result = handleBackspaceRetreat(0, ['', '', '', '', '', '']);
      expect(result.nextDigits).toEqual(['', '', '', '', '', '']);
      expect(result.nextFocusIndex).toBe(0);
    });
  });
});
