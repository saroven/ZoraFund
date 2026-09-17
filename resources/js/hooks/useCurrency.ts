import { usePage } from '@inertiajs/react';
import { getCurrencyConfig, getCurrencySymbol, DEFAULT_CURRENCY, CurrencyConfig } from '@/lib/currency';
import { formatCurrency, formatCompactNumber, formatNullableCurrency } from '@/lib/formatters';
import { PageProps } from '@/types';

export function useCurrency() {
    const page = usePage<PageProps>();
    const user = page.props?.auth?.user;
    const currency = user?.currency || DEFAULT_CURRENCY;
    const config: CurrencyConfig = getCurrencyConfig(currency);

    const format = (
        val: number | string | null | undefined,
        currencyCode?: string | null,
        fallback?: string,
        customLocale?: string
    ) =>
        formatCurrency(
            val,
            currencyCode || currency,
            customLocale || (currencyCode ? getCurrencyConfig(currencyCode).locale : config.locale),
            fallback
        );

    return {
        currency,
        symbol: config.symbol,
        locale: config.locale,
        compact: config.compact,
        config,
        format,
        formatWith: format, // alias so code using either works seamlessly
        formatCompact: (val: number | string | null | undefined, currencyCode?: string) =>
            formatCompactNumber(val, currencyCode || currency),
        formatNullable: (val: number | string | null | undefined, fallback?: string, currencyCode?: string) =>
            formatNullableCurrency(val, fallback, currencyCode || currency),
        getSymbol: (code?: string) => getCurrencySymbol(code || currency),
        resolveCurrency: (itemCurrency?: string | null) => itemCurrency || currency,
    };
}
