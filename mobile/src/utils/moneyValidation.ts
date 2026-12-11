import { parseCurrencyString } from './currency';

/**
 * Shared client-side financial validation.
 *
 * These mirror the backend FormRequest rules (the backend remains
 * authoritative — this exists so users get immediate, clear messages
 * instead of raw 422s). Keep the two in sync:
 *
 * - Transaction/recurring/debt-payment/goal-deposit amount: min 0.01
 * - Goal target: min 1
 * - Debt interest rate: 0–100
 * - Global amount ceiling: 9,999,999,999.99
 */

export const AMOUNT_MAX = 9999999999.99;
export const AMOUNT_MIN = 0.01;

export interface AmountRule {
  /** Human label used in messages, e.g. "Target amount". */
  label?: string;
  /** Inclusive minimum. Defaults to AMOUNT_MIN. */
  min?: number;
  /** Inclusive maximum. Defaults to AMOUNT_MAX. */
  max?: number;
  /** Empty input allowed (treated as "not set"). Defaults to false. */
  optional?: boolean;
}

function isValidAmountFormat(text: string): boolean {
  if (/[a-zA-Z]/.test(text)) return false;
  if (/--|\+\+/.test(text)) return false;

  const s = text.trim();
  const signStripped = s.startsWith('-') || s.startsWith('+') ? s.slice(1).trim() : s;
  if (!/\d/.test(signStripped)) return false;

  if (signStripped.includes(',') && signStripped.includes('.')) {
    const lastComma = signStripped.lastIndexOf(',');
    const lastDot = signStripped.lastIndexOf('.');
    if (lastComma > lastDot) {
      return /^\d{1,3}(\.\d{3})*,\d+$/.test(signStripped);
    } else {
      return /^\d{1,3}(,\d{3})*\.\d+$/.test(signStripped);
    }
  }

  if (signStripped.includes('.')) {
    return /^\d+\.\d+$/.test(signStripped);
  }

  if (signStripped.includes(',')) {
    if (/^\d{1,3}(,\d{3})+$/.test(signStripped)) return true;
    if (/^\d+,\d{1,2}$/.test(signStripped)) return true;
    return false;
  }

  return /^\d+$/.test(signStripped);
}

/**
 * Validates a free-text amount field. Returns an error message or null.
 * Never returns NaN/Infinity — unparseable input is an error, not zero.
 */
export function validateAmountText(raw: string, rule: AmountRule = {}): string | null {
  const label = rule.label ?? 'Amount';
  const min = rule.min ?? AMOUNT_MIN;
  const max = rule.max ?? AMOUNT_MAX;
  const text = raw.trim();

  if (!text) {
    return rule.optional ? null : `${label} is required.`;
  }
  if (!isValidAmountFormat(text)) {
    return `Enter a valid ${label.toLowerCase()}.`;
  }
  const value = parseCurrencyString(text);
  if (!Number.isFinite(value)) {
    return `Enter a valid ${label.toLowerCase()}.`;
  }
  if (value < min) {
    return min <= 0
      ? `${label} cannot be negative.`
      : `${label} must be at least ${min}.`;
  }
  if (value > max) {
    return `${label} exceeds the maximum of ${max.toLocaleString()}.`;
  }
  return null;
}

/** Parses after `validateAmountText` succeeded; 0 when optional-and-empty. */
export function parseValidatedAmount(raw: string): number {
  const text = raw.trim();
  if (!text) return 0;
  return Math.round(parseCurrencyString(text) * 100) / 100;
}

export interface IntRule {
  label?: string;
  min?: number;
  max?: number;
  optional?: boolean;
}

/** Validates a whole-number field (counts, days, cycles). */
export function validateIntText(raw: string, rule: IntRule = {}): string | null {
  const label = rule.label ?? 'Value';
  const text = raw.trim();
  if (!text) {
    return rule.optional ? null : `${label} is required.`;
  }
  const n = Number(text);
  if (!Number.isInteger(n) || !Number.isFinite(n)) {
    return `${label} must be a whole number.`;
  }
  if (rule.min !== undefined && n < rule.min) {
    return `${label} must be ${rule.min} or more.`;
  }
  if (rule.max !== undefined && n > rule.max) {
    return `${label} must be ${rule.max} or less.`;
  }
  return null;
}

/**
 * Validates a transfer's account pair. Returns an error message or null.
 * Backend requires to_account_id + different:account_id with owner scoping.
 */
export function validateTransferAccounts(
  fromAccountId: string,
  toAccountId: string | undefined,
  isTransfer: boolean
): string | null {
  if (!isTransfer) return null;
  if (!toAccountId) {
    return 'Please select a destination (To) account for transfer.';
  }
  if (toAccountId === fromAccountId) {
    return 'Source and destination accounts must be different.';
  }
  return null;
}
/**
 * Compares two `YYYY-MM-DD` dates. Returns an error when `end` is before
 * `start`, null otherwise (or when either is blank — presence is validated
 * separately).
 */
export function validateDateOrder(startYmd: string, endYmd: string, label = 'End date'): string | null {
  if (!startYmd || !endYmd) return null;
  if (endYmd < startYmd) {
    return `${label} cannot be before the start date.`;
  }
  return null;
}
