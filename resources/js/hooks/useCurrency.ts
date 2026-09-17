import { usePage } from '@inertiajs/react';
import { getCurrencyConfig, DEFAULT_CURRENCY, CurrencyConfig } from '@/lib/currency';
import { formatCurrency, formatCompactNumber, formatNullableCurrency } from '@/lib/formatters';
import { PageProps } from '@/types';

export function useCurrency() {
    const page = usePage<PageProps>();
    const user = page.props?.auth?.user;
    const currency = user?.currency || DEFAULT_CURRENCY;
    const config: CurrencyConfig = getCurrencyConfig(currency);

    return {
        currency,
        symbol: config.symbol,
        locale: config.locale,
        compact: config.compact,
        config,
        format: (val: number | string | null | undefined, customLocale?: string, fallback?: string) =>
            formatCurrency(val, currency, customLocale || config.locale, fallback),
        formatCompact: (val: number | string | null | undefined) =>
            formatCompactNumber(val, currency),
        formatNullable: (val: number | string | null | undefined, fallback?: string, customLocale?: string) =>
            formatNullableCurrency(val, fallback, currency, customLocale || config.locale),
    };
}
