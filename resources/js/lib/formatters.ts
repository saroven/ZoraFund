/**
 * ZoraFund Production Formatters Suite
 * Centralized formatting helpers for Currencies, Dates, Numbers, and Time.
 */

import { getCurrencyConfig, getCurrencySymbol } from './currency';

export interface ParsedDateParts {
    year: number;
    month: number; // 0-indexed (0 = Jan, 11 = Dec)
    day: number;
}

/**
 * Coerces numbers, numeric strings (e.g. from Laravel decimal:2 casts like "25000.00"),
 * or null/undefined into a valid numeric float, or null if invalid.
 */
export function parseNumeric(val: number | string | null | undefined): number | null {
    if (val === null || val === undefined || val === '') return null;
    if (typeof val === 'number') {
        return isNaN(val) ? null : val;
    }
    const clean = String(val).replace(/,/g, '').trim();
    const num = parseFloat(clean);
    return isNaN(num) ? null : num;
}

/**
 * Robustly parses a date string, Date object, or timestamp into { year, month, day }.
 * Safely extracts date-only values from ISO strings (e.g., "2026-09-04T00:00:00.000000Z")
 * without UTC-to-local timezone offset shifting.
 */
export function parseDateParts(val?: string | Date | number | null): ParsedDateParts | null {
    if (val === null || val === undefined || val === '') return null;

    if (val instanceof Date) {
        if (isNaN(val.getTime())) return null;
        return {
            year: val.getFullYear(),
            month: val.getMonth(),
            day: val.getDate(),
        };
    }

    if (typeof val === 'number') {
        const d = new Date(val);
        if (isNaN(d.getTime())) return null;
        return {
            year: d.getFullYear(),
            month: d.getMonth(),
            day: d.getDate(),
        };
    }

    if (typeof val === 'string') {
        const clean = val.trim();
        if (!clean) return null;

        // Extract the date segment before 'T' or space
        const dateSegment = clean.includes('T')
            ? clean.split('T')[0]
            : clean.includes(' ')
            ? clean.split(' ')[0]
            : clean;

        const parts = dateSegment.split('-');
        if (parts.length >= 3) {
            const y = parseInt(parts[0], 10);
            const m = parseInt(parts[1], 10) - 1; // 0-indexed
            const d = parseInt(parts[2], 10);
            if (
                !isNaN(y) &&
                !isNaN(m) &&
                !isNaN(d) &&
                m >= 0 &&
                m <= 11 &&
                d >= 1 &&
                d <= 31
            ) {
                return { year: y, month: m, day: d };
            }
        }

        // Fallback for non-standard string formats
        const fallback = new Date(clean);
        if (!isNaN(fallback.getTime())) {
            return {
                year: fallback.getFullYear(),
                month: fallback.getMonth(),
                day: fallback.getDate(),
            };
        }
    }

    return null;
}

/**
 * Normalizes any date value into standard YYYY-MM-DD format (ideal for HTML date inputs & DatePicker).
 */
export function formatISODate(val?: string | Date | number | null): string {
    const parsed = parseDateParts(val);
    if (!parsed) return '';
    const m = String(parsed.month + 1).padStart(2, '0');
    const d = String(parsed.day).padStart(2, '0');
    return `${parsed.year}-${m}-${d}`;
}

/**
 * Formats a date into British style display format: "04 Sep 2026" or "4 Sep 2026".
 * Immune to UTC timezone distortion.
 */
export function formatDisplayDate(
    dateStrOrObj?: string | Date | number | null,
    fallback: string = ''
): string {
    if (!dateStrOrObj) return fallback;
    const parsed = parseDateParts(dateStrOrObj);
    if (!parsed) return fallback;

    try {
        const d = new Date(parsed.year, parsed.month, parsed.day);
        return d.toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
        });
    } catch {
        return fallback;
    }
}

/**
 * Formats a YYYY-MM month string (e.g. "2026-09") into display format: "Sep 2026".
 */
export function formatDisplayMonth(monthStr?: string | null, fallback: string = ''): string {
    if (!monthStr) return fallback;
    const parts = monthStr.split('-');
    if (parts.length >= 2) {
        const y = parseInt(parts[0], 10);
        const m = parseInt(parts[1], 10) - 1;
        if (!isNaN(y) && !isNaN(m) && m >= 0 && m <= 11) {
            const d = new Date(y, m, 1);
            return d.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
        }
    }
    return monthStr;
}

/**
 * Formats a date and time into: "04 Sep 2026, 14:30".
 */
export function formatDisplayDateTime(
    dateStrOrObj?: string | Date | number | null,
    fallback: string = ''
): string {
    if (!dateStrOrObj) return fallback;

    let d: Date;
    if (dateStrOrObj instanceof Date) {
        d = dateStrOrObj;
    } else if (typeof dateStrOrObj === 'number') {
        d = new Date(dateStrOrObj);
    } else {
        d = new Date(dateStrOrObj);
    }

    if (isNaN(d.getTime())) {
        const parsed = parseDateParts(dateStrOrObj);
        if (parsed) {
            d = new Date(parsed.year, parsed.month, parsed.day);
        } else {
            return fallback;
        }
    }

    try {
        return d.toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    } catch {
        return fallback;
    }
}

/**
 * Returns a human-friendly relative date label e.g.:
 * "Today", "Tomorrow", "Yesterday", "In 3 days", "3 days ago".
 */
export function formatRelativeDate(dateStrOrObj?: string | Date | number | null): string {
    const parsed = parseDateParts(dateStrOrObj);
    if (!parsed) return '';

    const today = new Date();
    const target = new Date(parsed.year, parsed.month, parsed.day);
    const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());

    const diffDays = Math.round((target.getTime() - startOfToday.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Tomorrow';
    if (diffDays === -1) return 'Yesterday';
    if (diffDays > 1) return `In ${diffDays} days`;
    return `${Math.abs(diffDays)} days ago`;
}

/**
 * Formats numbers into currency format (defaults to user currency, no decimals).
 * Accepts both numbers and numeric strings (e.g. Laravel decimal:2 casts like "25000.00").
 */
export function formatCurrency(
    val: number | string | null | undefined,
    currency: string = 'BDT',
    locale?: string,
    fallback?: string
): string {
    const num = parseNumeric(val);
    if (num === null) return fallback !== undefined ? fallback : `${getCurrencySymbol(currency)} 0`;

    const effectiveLocale = locale || getCurrencyConfig(currency).locale;

    const formatted = new Intl.NumberFormat(effectiveLocale, {
        style: 'currency',
        currency: currency,
        currencyDisplay: 'narrowSymbol',
        maximumFractionDigits: 0,
    }).format(num);

    if (currency.toUpperCase() === 'BDT' && formatted.includes('BDT')) {
        return formatted.replace(/BDT[\s\u00A0]?/g, '৳');
    }
    return formatted;
}

/**
 * Formats nullable currency values. If the value is null, undefined, or empty string,
 * returns the fallback string (defaults to '—'), preserving real zeros as formatted currency (e.g. "BDT 0").
 */
export function formatNullableCurrency(
    val: number | string | null | undefined,
    fallback: string = '—',
    currency: string = 'BDT',
    locale?: string
): string {
    return formatCurrency(val, currency, locale, fallback);
}

/**
 * Formats a nullable percentage (e.g. interest rate or APR).
 * Returns fallback (defaults to '—') when null/undefined/empty,
 * but formats real zeros (e.g. 0 -> '0%').
 */
export function formatNullablePercent(
    val: number | string | null | undefined,
    fallback: string = '—',
    suffix: string = '%'
): string {
    const num = parseNumeric(val);
    if (num === null) return fallback;
    return `${num}${suffix}`;
}

/**
 * Convenience wrapper for BDT formatting.
 */
export function formatBDT(val: number | string | null | undefined): string {
    return formatCurrency(val, 'BDT', 'en-BD');
}

/**
 * Formats BDT values into Lakh notation (1 Lakh = 100,000 BDT).
 */
export function formatLakhs(val: number | string | null | undefined): string {
    const num = parseNumeric(val);
    if (num === null) return '৳ 0.0L';

    const lakhs = num / 100000;
    return `৳ ${lakhs.toLocaleString('en-BD', { minimumFractionDigits: 1, maximumFractionDigits: 2 })}L`;
}

/**
 * Formats large amounts into compact financial notations:
 * - South-Asian style (BDT, INR):
 *     >= 1 Crore (10,000,000) -> ৳ 1.5Cr
 *     >= 1 Lakh (100,000)     -> ৳ 2.5L
 *     >= 1 Thousand (1,000)   -> ৳ 15k
 * - Western style (USD, EUR, GBP, etc.):
 *     >= 1 Billion (1,000,000,000) -> $ 1.5B
 *     >= 1 Million (1,000,000)     -> $ 2.5M
 *     >= 1 Thousand (1,000)        -> $ 15k
 */
export function formatCompactNumber(
    val: number | string | null | undefined,
    currencyOrPrefix: string = 'BDT'
): string {
    const num = parseNumeric(val);
    const config = getCurrencyConfig(currencyOrPrefix);
    const prefix = config.symbol.length > 1 ? `${config.symbol} ` : config.symbol;

    if (num === null) return `${prefix}0`;

    const absVal = Math.abs(num);
    const sign = num < 0 ? '-' : '';

    if (config.compact === 'south-asian') {
        if (absVal >= 10000000) {
            const cr = absVal / 10000000;
            return `${sign}${prefix}${cr % 1 === 0 ? cr.toFixed(0) : cr.toFixed(2)}Cr`;
        }
        if (absVal >= 100000) {
            const l = absVal / 100000;
            return `${sign}${prefix}${l % 1 === 0 ? l.toFixed(0) : l.toFixed(1)}L`;
        }
        if (absVal >= 1000) {
            const k = absVal / 1000;
            return `${sign}${prefix}${k % 1 === 0 ? k.toFixed(0) : k.toFixed(0)}k`;
        }
        return `${sign}${prefix}${Math.round(absVal).toLocaleString(config.locale)}`;
    }

    if (absVal >= 1000000000) {
        const b = absVal / 1000000000;
        return `${sign}${prefix}${b % 1 === 0 ? b.toFixed(0) : b.toFixed(2)}B`;
    }
    if (absVal >= 1000000) {
        const m = absVal / 1000000;
        return `${sign}${prefix}${m % 1 === 0 ? m.toFixed(0) : m.toFixed(2)}M`;
    }
    if (absVal >= 1000) {
        const k = absVal / 1000;
        return `${sign}${prefix}${k % 1 === 0 ? k.toFixed(0) : k.toFixed(0)}k`;
    }

    return `${sign}${prefix}${Math.round(absVal).toLocaleString(config.locale)}`;
}

/**
 * Formats percentage numbers e.g. 12.5% or 100%
 */
export function formatPercentage(val: number | string | null | undefined, decimals: number = 1): string {
    const num = parseNumeric(val);
    if (num === null) return '0%';
    return `${num.toFixed(decimals)}%`;
}

/**
 * Formats a plain number with locale grouping.
 */
export function formatNumber(
    val: number | string | null | undefined,
    decimals: number = 0,
    locale: string = 'en-BD'
): string {
    const num = parseNumeric(val);
    if (num === null) return '0';

    return new Intl.NumberFormat(locale, {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
    }).format(num);
}