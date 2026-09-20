/**
 * ZoraFund Financial Precision Engine & Money Utilities
 * Provides fixed-precision mathematical operations to eliminate floating point rounding drift.
 */

const DEFAULT_DECIMALS = 2;

/** ISO 4217 minor-unit scale. Everything not listed uses 2. */
const ZERO_DECIMAL_CURRENCIES = new Set([
  'BIF', 'CLP', 'DJF', 'GNF', 'ISK', 'JPY', 'KMF', 'KRW', 'PYG', 'RWF', 'UGX', 'UYI', 'VND', 'VUV', 'XAF', 'XOF', 'XPF',
]);
const THREE_DECIMAL_CURRENCIES = new Set(['BHD', 'IQD', 'JOD', 'KWD', 'LYD', 'OMR', 'TND']);

/** Minor-unit decimals for a currency code (0, 2, or 3). */
export function decimalsForCurrency(code?: string | null): number {
  const c = (code || '').toUpperCase();
  if (ZERO_DECIMAL_CURRENCIES.has(c)) return 0;
  if (THREE_DECIMAL_CURRENCIES.has(c)) return 3;
  return DEFAULT_DECIMALS;
}

/**
 * Parses a currency string into a number, safely handling both standard English
 * ("1,234.56") and European ("1.234,56" or "1234,56") decimal/grouping separators.
 */
export function parseCurrencyString(value: string): number {
  let cleaned = value.trim();
  if (!cleaned) return 0;

  // Accounting notation: ($100) / -$100 -> -100
  let negative = false;
  if (/^\(.*\)$/.test(cleaned)) {
    negative = true;
    cleaned = cleaned.slice(1, -1).trim();
  }

  if (cleaned.includes(',') && cleaned.includes('.')) {
    if (cleaned.lastIndexOf(',') > cleaned.lastIndexOf('.')) {
      // European: 1.234,56 -> 1234.56
      cleaned = cleaned.replace(/\./g, '').replace(',', '.');
    } else {
      // Standard: 1,234.56 -> 1234.56
      cleaned = cleaned.replace(/,/g, '');
    }
  } else if (cleaned.includes(',')) {
    // Single separator comma: "1234,56" or "1,234"
    // A comma followed by exactly 3 digits at the end is grouping ("1,234").
    // Otherwise treat a single trailing comma-group as decimal ("1234,56").
    const parts = cleaned.split(',');
    if (parts.length === 2 && /^\d{3}$/.test(parts[1]) && parts[0].length <= 3) {
      cleaned = parts.join('');
    } else if (parts.length === 2 && /^\d{1,2}$/.test(parts[1])) {
      cleaned = cleaned.replace(',', '.');
    } else {
      cleaned = cleaned.replace(/,/g, '');
    }
  }

  cleaned = cleaned.replace(/[^0-9.\-]/g, '');
  // Strict shape: reject "--12", "12.34.56", "-", "." instead of silently truncating.
  if (!/^-?\d+(\.\d+)?$/.test(cleaned)) return 0;

  const num = parseFloat(cleaned);
  if (!Number.isFinite(num)) return 0;
  return negative ? -Math.abs(num) : num;
}

/**
 * Converts a floating point or string currency value into integer minor units (e.g. $10.50 -> 1050 cents).
 */
export function toMinorUnits(value: number | string, decimals = DEFAULT_DECIMALS): number {
  const num = typeof value === 'string' ? parseCurrencyString(value) : value;
  if (!Number.isFinite(num)) return 0;
  const factor = Math.pow(10, decimals);
  const units = Math.round(num * factor);
  if (!Number.isSafeInteger(units)) {
    throw new Error('Amount exceeds safe integer range for minor-unit conversion.');
  }
  return units;
}

/**
 * Converts integer minor units back to a standard floating-point value (e.g. 1050 cents -> 10.50).
 */
export function fromMinorUnits(units: number, decimals = DEFAULT_DECIMALS): number {
  const factor = Math.pow(10, decimals);
  return units / factor;
}

/**
 * Safely adds two monetary amounts without floating-point precision loss.
 */
export function safeAdd(a: number | string, b: number | string, decimals = DEFAULT_DECIMALS): number {
  const minorA = toMinorUnits(a, decimals);
  const minorB = toMinorUnits(b, decimals);
  return fromMinorUnits(minorA + minorB, decimals);
}

/**
 * Safely subtracts amount b from amount a without floating-point precision loss.
 */
export function safeSub(a: number | string, b: number | string, decimals = DEFAULT_DECIMALS): number {
  const minorA = toMinorUnits(a, decimals);
  const minorB = toMinorUnits(b, decimals);
  return fromMinorUnits(minorA - minorB, decimals);
}

/**
 * Multiplies a monetary amount by a scalar (quantity, rate, percentage/100)
 * using integer minor-unit arithmetic. The minor-unit result is rounded
 * half-up via Math.round.
 */
export function safeMul(amount: number | string, scalar: number, decimals = DEFAULT_DECIMALS): number {
  if (!Number.isFinite(scalar)) return 0;
  const minor = toMinorUnits(amount, decimals);
  return fromMinorUnits(Math.round(minor * scalar), decimals);
}

/**
 * Divides a monetary amount by a non-zero scalar in minor units.
 * Returns 0 for non-finite or zero divisors instead of Infinity/NaN.
 */
export function safeDiv(amount: number | string, divisor: number, decimals = DEFAULT_DECIMALS): number {
  if (!Number.isFinite(divisor) || divisor === 0) return 0;
  const minor = toMinorUnits(amount, decimals);
  return fromMinorUnits(Math.round(minor / divisor), decimals);
}

/** `pct` percent of `amount` (e.g. safePercentOf(200, 15) -> 30). */
export function safePercentOf(amount: number | string, pct: number, decimals = DEFAULT_DECIMALS): number {
  if (!Number.isFinite(pct)) return 0;
  return safeMul(amount, pct / 100, decimals);
}

export interface CurrencyConfig {
  code: string;
  symbol: string;
  locale: string;
  compact: 'south-asian' | 'western';
  name: string;
  region: string;
}

export const CURRENCY_REGISTRY: Record<string, CurrencyConfig> = {
  // South Asia
  BDT: { code: 'BDT', symbol: '৳', locale: 'en-BD', compact: 'south-asian', name: 'Bangladeshi Taka', region: 'South Asia' },
  INR: { code: 'INR', symbol: '₹', locale: 'en-IN', compact: 'south-asian', name: 'Indian Rupee', region: 'South Asia' },
  PKR: { code: 'PKR', symbol: '₨', locale: 'en-PK', compact: 'south-asian', name: 'Pakistani Rupee', region: 'South Asia' },
  LKR: { code: 'LKR', symbol: 'Rs', locale: 'en-LK', compact: 'south-asian', name: 'Sri Lankan Rupee', region: 'South Asia' },
  NPR: { code: 'NPR', symbol: 'रू', locale: 'ne-NP', compact: 'south-asian', name: 'Nepalese Rupee', region: 'South Asia' },

  // Americas
  USD: { code: 'USD', symbol: '$', locale: 'en-US', compact: 'western', name: 'US Dollar', region: 'Americas' },
  CAD: { code: 'CAD', symbol: 'C$', locale: 'en-CA', compact: 'western', name: 'Canadian Dollar', region: 'Americas' },
  BRL: { code: 'BRL', symbol: 'R$', locale: 'pt-BR', compact: 'western', name: 'Brazilian Real', region: 'Americas' },
  MXN: { code: 'MXN', symbol: 'Mex$', locale: 'es-MX', compact: 'western', name: 'Mexican Peso', region: 'Americas' },
  ARS: { code: 'ARS', symbol: '$', locale: 'es-AR', compact: 'western', name: 'Argentine Peso', region: 'Americas' },
  CLP: { code: 'CLP', symbol: '$', locale: 'es-CL', compact: 'western', name: 'Chilean Peso', region: 'Americas' },
  COP: { code: 'COP', symbol: '$', locale: 'es-CO', compact: 'western', name: 'Colombian Peso', region: 'Americas' },
  PEN: { code: 'PEN', symbol: 'S/', locale: 'es-PE', compact: 'western', name: 'Peruvian Sol', region: 'Americas' },

  // Europe
  EUR: { code: 'EUR', symbol: '€', locale: 'de-DE', compact: 'western', name: 'Euro', region: 'Europe' },
  GBP: { code: 'GBP', symbol: '£', locale: 'en-GB', compact: 'western', name: 'British Pound', region: 'Europe' },
  CHF: { code: 'CHF', symbol: 'CHF', locale: 'de-CH', compact: 'western', name: 'Swiss Franc', region: 'Europe' },
  SEK: { code: 'SEK', symbol: 'kr', locale: 'sv-SE', compact: 'western', name: 'Swedish Krona', region: 'Europe' },
  NOK: { code: 'NOK', symbol: 'kr', locale: 'nb-NO', compact: 'western', name: 'Norwegian Krone', region: 'Europe' },
  DKK: { code: 'DKK', symbol: 'kr', locale: 'da-DK', compact: 'western', name: 'Danish Krone', region: 'Europe' },
  PLN: { code: 'PLN', symbol: 'zł', locale: 'pl-PL', compact: 'western', name: 'Polish Zloty', region: 'Europe' },
  CZK: { code: 'CZK', symbol: 'Kč', locale: 'cs-CZ', compact: 'western', name: 'Czech Koruna', region: 'Europe' },
  HUF: { code: 'HUF', symbol: 'Ft', locale: 'hu-HU', compact: 'western', name: 'Hungarian Forint', region: 'Europe' },
  RON: { code: 'RON', symbol: 'lei', locale: 'ro-RO', compact: 'western', name: 'Romanian Leu', region: 'Europe' },
  TRY: { code: 'TRY', symbol: '₺', locale: 'tr-TR', compact: 'western', name: 'Turkish Lira', region: 'Europe' },

  // East & Southeast Asia
  JPY: { code: 'JPY', symbol: '¥', locale: 'ja-JP', compact: 'western', name: 'Japanese Yen', region: 'East & Southeast Asia' },
  CNY: { code: 'CNY', symbol: '¥', locale: 'zh-CN', compact: 'western', name: 'Chinese Yuan', region: 'East & Southeast Asia' },
  HKD: { code: 'HKD', symbol: 'HK$', locale: 'zh-HK', compact: 'western', name: 'Hong Kong Dollar', region: 'East & Southeast Asia' },
  SGD: { code: 'SGD', symbol: 'S$', locale: 'en-SG', compact: 'western', name: 'Singapore Dollar', region: 'East & Southeast Asia' },
  MYR: { code: 'MYR', symbol: 'RM', locale: 'ms-MY', compact: 'western', name: 'Malaysian Ringgit', region: 'East & Southeast Asia' },
  IDR: { code: 'IDR', symbol: 'Rp', locale: 'id-ID', compact: 'western', name: 'Indonesian Rupiah', region: 'East & Southeast Asia' },
  THB: { code: 'THB', symbol: '฿', locale: 'th-TH', compact: 'western', name: 'Thai Baht', region: 'East & Southeast Asia' },
  VND: { code: 'VND', symbol: '₫', locale: 'vi-VN', compact: 'western', name: 'Vietnamese Dong', region: 'East & Southeast Asia' },
  PHP: { code: 'PHP', symbol: '₱', locale: 'fil-PH', compact: 'western', name: 'Philippine Peso', region: 'East & Southeast Asia' },
  KRW: { code: 'KRW', symbol: '₩', locale: 'ko-KR', compact: 'western', name: 'South Korean Won', region: 'East & Southeast Asia' },
  TWD: { code: 'TWD', symbol: 'NT$', locale: 'zh-TW', compact: 'western', name: 'New Taiwan Dollar', region: 'East & Southeast Asia' },

  // Middle East
  AED: { code: 'AED', symbol: 'AED', locale: 'en-AE', compact: 'western', name: 'UAE Dirham', region: 'Middle East' },
  SAR: { code: 'SAR', symbol: 'SR', locale: 'en-SA', compact: 'western', name: 'Saudi Riyal', region: 'Middle East' },
  QAR: { code: 'QAR', symbol: 'QR', locale: 'en-QA', compact: 'western', name: 'Qatari Riyal', region: 'Middle East' },
  KWD: { code: 'KWD', symbol: 'KD', locale: 'en-KW', compact: 'western', name: 'Kuwaiti Dinar', region: 'Middle East' },
  OMR: { code: 'OMR', symbol: 'OMR', locale: 'en-OM', compact: 'western', name: 'Omani Rial', region: 'Middle East' },
  BHD: { code: 'BHD', symbol: 'BD', locale: 'en-BH', compact: 'western', name: 'Bahraini Dinar', region: 'Middle East' },

  // Africa
  ZAR: { code: 'ZAR', symbol: 'R', locale: 'en-ZA', compact: 'western', name: 'South African Rand', region: 'Africa' },
  NGN: { code: 'NGN', symbol: '₦', locale: 'en-NG', compact: 'western', name: 'Nigerian Naira', region: 'Africa' },
  KES: { code: 'KES', symbol: 'KSh', locale: 'en-KE', compact: 'western', name: 'Kenyan Shilling', region: 'Africa' },
  EGP: { code: 'EGP', symbol: 'E£', locale: 'en-EG', compact: 'western', name: 'Egyptian Pound', region: 'Africa' },
  GHS: { code: 'GHS', symbol: 'GH₵', locale: 'en-GH', compact: 'western', name: 'Ghanaian Cedi', region: 'Africa' },
  MAD: { code: 'MAD', symbol: 'MAD', locale: 'fr-MA', compact: 'western', name: 'Moroccan Dirham', region: 'Africa' },
  TZS: { code: 'TZS', symbol: 'TSh', locale: 'en-TZ', compact: 'western', name: 'Tanzanian Shilling', region: 'Africa' },
  UGX: { code: 'UGX', symbol: 'USh', locale: 'en-UG', compact: 'western', name: 'Ugandan Shilling', region: 'Africa' },
  ETB: { code: 'ETB', symbol: 'Br', locale: 'en-ET', compact: 'western', name: 'Ethiopian Birr', region: 'Africa' },
  RWF: { code: 'RWF', symbol: 'FRw', locale: 'en-RW', compact: 'western', name: 'Rwandan Franc', region: 'Africa' },

  // Oceania
  AUD: { code: 'AUD', symbol: 'A$', locale: 'en-AU', compact: 'western', name: 'Australian Dollar', region: 'Oceania' },
  NZD: { code: 'NZD', symbol: 'NZ$', locale: 'en-NZ', compact: 'western', name: 'New Zealand Dollar', region: 'Oceania' },
};

export const DEFAULT_CURRENCY = 'BDT';

export function getCurrencyConfig(code?: string | null): CurrencyConfig {
  if (!code) return CURRENCY_REGISTRY[DEFAULT_CURRENCY];
  const upper = code.toUpperCase();
  return (
    CURRENCY_REGISTRY[upper] || {
      code: upper,
      symbol: upper,
      locale: 'en-US',
      compact: 'western',
      name: upper,
      region: 'Other',
    }
  );
}

export function getGroupedCurrencies(): Record<string, CurrencyConfig[]> {
  const groups: Record<string, CurrencyConfig[]> = {};
  for (const curr of Object.values(CURRENCY_REGISTRY)) {
    if (!groups[curr.region]) {
      groups[curr.region] = [];
    }
    groups[curr.region].push(curr);
  }
  return groups;
}

/**
 * Resolves the currency symbol (e.g. $, €, £, ৳) for a given currency code.
 */
export function getCurrencySymbol(currencyCode = 'BDT', locale = 'en-US'): string {
  const code = currencyCode.toUpperCase();
  if (CURRENCY_REGISTRY[code]) {
    return CURRENCY_REGISTRY[code].symbol;
  }

  try {
    const parts = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: currencyCode,
      currencyDisplay: 'narrowSymbol',
    }).formatToParts(0);
    const symbolPart = parts.find((p) => p.type === 'currency');
    if (symbolPart?.value) return symbolPart.value;
  } catch {
    // fallback below
  }

  return currencyCode;
}

/**
 * Formats a monetary value for UI display with currency symbol and localized grouping.
 */
export function formatCurrency(
  amount: number | string | null | undefined,
  currencyCode = 'BDT',
  customLocale?: string,
  fallback?: string
): string {
  if (amount === null || amount === undefined || amount === '') {
    return fallback !== undefined ? fallback : `${getCurrencySymbol(currencyCode)}0.00`;
  }
  const numericVal = typeof amount === 'string' ? parseCurrencyString(amount) : amount;
  if (isNaN(numericVal)) {
    return fallback !== undefined ? fallback : `${getCurrencySymbol(currencyCode)}0.00`;
  }

  const config = getCurrencyConfig(currencyCode);
  const locale = customLocale || config.locale || 'en-US';

  try {
    const fractionDigits = decimalsForCurrency(currencyCode);
    const formatted = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: currencyCode,
      currencyDisplay: 'narrowSymbol',
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    }).format(numericVal);

    if (currencyCode.toUpperCase() === 'BDT' && formatted.includes('BDT')) {
      return formatted.replace(/BDT[\s\u00A0]?/g, '৳');
    }
    return formatted;
  } catch {
    const fractionDigits = decimalsForCurrency(currencyCode);
    const symbol = config.symbol || getCurrencySymbol(currencyCode, locale);
    return `${symbol}${numericVal.toLocaleString(locale, { minimumFractionDigits: fractionDigits, maximumFractionDigits: fractionDigits })}`;
  }
}

/**
 * Formats nullable currency values. Returns fallback (defaults to '—') when null/undefined/empty.
 */
export function formatNullableCurrency(
  val: number | string | null | undefined,
  fallback: string = '—',
  currencyCode = 'BDT',
  customLocale?: string
): string {
  return formatCurrency(val, currencyCode, customLocale, fallback);
}

/**
 * Formats large amounts into compact financial notations:
 * - South-Asian style (BDT, INR, PKR, LKR, NPR):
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
  if (val === null || val === undefined || val === '') {
    const config = getCurrencyConfig(currencyOrPrefix);
    return `${config.symbol}0`;
  }
  const num = typeof val === 'string' ? parseCurrencyString(val) : val;
  if (isNaN(num)) {
    const config = getCurrencyConfig(currencyOrPrefix);
    return `${config.symbol}0`;
  }

  const config = getCurrencyConfig(currencyOrPrefix);
  const prefix = config.symbol.length > 1 ? `${config.symbol} ` : config.symbol;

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
      return `${sign}${prefix}${k % 1 === 0 ? k.toFixed(0) : k.toFixed(1)}k`;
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
    return `${sign}${prefix}${k % 1 === 0 ? k.toFixed(0) : k.toFixed(1)}k`;
  }

  return `${sign}${prefix}${Math.round(absVal).toLocaleString(config.locale)}`;
}

