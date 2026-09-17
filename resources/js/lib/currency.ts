export interface CurrencyConfig {
    code: string;
    symbol: string;
    locale: string;
    compact: 'south-asian' | 'western';
    name: string;
    region: string;
}

export const CURRENCY_REGISTRY: Record<string, CurrencyConfig> = {
    // ─── South Asia ───────────────────────────────────────────
    BDT: { code: 'BDT', symbol: '৳', locale: 'en-BD', compact: 'south-asian', name: 'Bangladeshi Taka', region: 'South Asia' },
    INR: { code: 'INR', symbol: '₹', locale: 'en-IN', compact: 'south-asian', name: 'Indian Rupee', region: 'South Asia' },
    PKR: { code: 'PKR', symbol: '₨', locale: 'en-PK', compact: 'south-asian', name: 'Pakistani Rupee', region: 'South Asia' },
    LKR: { code: 'LKR', symbol: 'Rs', locale: 'en-LK', compact: 'south-asian', name: 'Sri Lankan Rupee', region: 'South Asia' },
    NPR: { code: 'NPR', symbol: 'रू', locale: 'ne-NP', compact: 'south-asian', name: 'Nepalese Rupee', region: 'South Asia' },

    // ─── Americas ─────────────────────────────────────────────
    USD: { code: 'USD', symbol: '$', locale: 'en-US', compact: 'western', name: 'US Dollar', region: 'Americas' },
    CAD: { code: 'CAD', symbol: 'C$', locale: 'en-CA', compact: 'western', name: 'Canadian Dollar', region: 'Americas' },
    BRL: { code: 'BRL', symbol: 'R$', locale: 'pt-BR', compact: 'western', name: 'Brazilian Real', region: 'Americas' },
    MXN: { code: 'MXN', symbol: 'Mex$', locale: 'es-MX', compact: 'western', name: 'Mexican Peso', region: 'Americas' },
    ARS: { code: 'ARS', symbol: '$', locale: 'es-AR', compact: 'western', name: 'Argentine Peso', region: 'Americas' },
    CLP: { code: 'CLP', symbol: '$', locale: 'es-CL', compact: 'western', name: 'Chilean Peso', region: 'Americas' },
    COP: { code: 'COP', symbol: '$', locale: 'es-CO', compact: 'western', name: 'Colombian Peso', region: 'Americas' },
    PEN: { code: 'PEN', symbol: 'S/', locale: 'es-PE', compact: 'western', name: 'Peruvian Sol', region: 'Americas' },

    // ─── Europe ───────────────────────────────────────────────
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

    // ─── East & Southeast Asia ────────────────────────────────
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

    // ─── Middle East ──────────────────────────────────────────
    AED: { code: 'AED', symbol: 'AED', locale: 'en-AE', compact: 'western', name: 'UAE Dirham', region: 'Middle East' },
    SAR: { code: 'SAR', symbol: 'SR', locale: 'en-SA', compact: 'western', name: 'Saudi Riyal', region: 'Middle East' },
    QAR: { code: 'QAR', symbol: 'QR', locale: 'en-QA', compact: 'western', name: 'Qatari Riyal', region: 'Middle East' },
    KWD: { code: 'KWD', symbol: 'KD', locale: 'en-KW', compact: 'western', name: 'Kuwaiti Dinar', region: 'Middle East' },
    OMR: { code: 'OMR', symbol: 'OMR', locale: 'en-OM', compact: 'western', name: 'Omani Rial', region: 'Middle East' },
    BHD: { code: 'BHD', symbol: 'BD', locale: 'en-BH', compact: 'western', name: 'Bahraini Dinar', region: 'Middle East' },

    // ─── Africa ───────────────────────────────────────────────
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

    // ─── Oceania ──────────────────────────────────────────────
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

export function getCurrencySymbol(code?: string | null): string {
    return getCurrencyConfig(code).symbol;
}

export interface CurrencyGroup {
    region: string;
    currencies: CurrencyConfig[];
}

export function getGroupedCurrencies(): CurrencyGroup[] {
    const groupsMap = new Map<string, CurrencyConfig[]>();

    for (const config of Object.values(CURRENCY_REGISTRY)) {
        const list = groupsMap.get(config.region) || [];
        list.push(config);
        groupsMap.set(config.region, list);
    }

    return Array.from(groupsMap.entries()).map(([region, currencies]) => ({
        region,
        currencies,
    }));
}
