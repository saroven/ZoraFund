/**
 * Utilities for OTP entry, paste-splitting, and navigation across digit boxes.
 */

export function cleanOtpDigits(text: string): string {
  return text.replace(/[^0-9]/g, '');
}

export interface SplitResult {
  nextDigits: string[];
  nextFocusIndex: number;
  isComplete: boolean;
  fullCode: string;
}

export function splitPastedOtp(
  rawPasted: string,
  currentIndex: number,
  currentDigits: string[],
  length = 6
): SplitResult {
  const cleaned = cleanOtpDigits(rawPasted);
  const nextDigits = Array.from({ length }, (_, i) => currentDigits[i] || '');

  // If empty or single character, just place it at currentIndex
  if (cleaned.length <= 1) {
    nextDigits[currentIndex] = cleaned;
    const fullCode = nextDigits.join('');
    return {
      nextDigits,
      nextFocusIndex: cleaned ? Math.min(currentIndex + 1, length - 1) : currentIndex,
      isComplete: fullCode.length === length && nextDigits.every((d) => d.length === 1),
      fullCode,
    };
  }

  // Multi-digit paste: distribute characters starting from currentIndex (or from 0 if full code)
  const startIndex = cleaned.length >= length ? 0 : currentIndex;
  const chars = cleaned.slice(0, length - startIndex).split('');

  for (let i = 0; i < chars.length; i++) {
    nextDigits[startIndex + i] = chars[i];
  }

  const nextFocusIndex = Math.min(startIndex + chars.length, length - 1);
  const fullCode = nextDigits.join('');
  const isComplete = fullCode.length === length && nextDigits.every((d) => d.length === 1);

  return {
    nextDigits,
    nextFocusIndex,
    isComplete,
    fullCode,
  };
}

export function handleBackspaceRetreat(
  currentIndex: number,
  currentDigits: string[],
  length = 6
): { nextDigits: string[]; nextFocusIndex: number } {
  const nextDigits = Array.from({ length }, (_, i) => currentDigits[i] || '');

  if (nextDigits[currentIndex]) {
    nextDigits[currentIndex] = '';
    return { nextDigits, nextFocusIndex: currentIndex };
  }

  if (currentIndex > 0) {
    nextDigits[currentIndex - 1] = '';
    return { nextDigits, nextFocusIndex: currentIndex - 1 };
  }

  return { nextDigits, nextFocusIndex: 0 };
}
