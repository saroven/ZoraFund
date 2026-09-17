import { useAuthStore } from '../store/authStore';
import { useProfile } from '../api/hooks/useProfile';
import {
  getCurrencyConfig,
  DEFAULT_CURRENCY,
  CurrencyConfig,
  formatCurrency,
  formatCompactNumber,
  formatNullableCurrency,
  getCurrencySymbol,
} from '../utils/currency';

export function useCurrency() {
  const userFromStore = useAuthStore((s) => s.user);
  const { data: liveProfile } = useProfile();
  const currency = liveProfile?.currency || userFromStore?.currency || DEFAULT_CURRENCY;
  const config: CurrencyConfig = getCurrencyConfig(currency);

  return {
    currency,
    symbol: config.symbol,
    locale: config.locale,
    compact: config.compact,
    config,
    /**
     * Formats an amount using the active user's currency.
     */
    format: (val: number | string | null | undefined, customLocale?: string, fallback?: string) =>
      formatCurrency(val, currency, customLocale || config.locale, fallback),
    /**
     * Formats an amount with an optional override currency (e.g. specific account or transaction),
     * falling back to the user's preferred currency if not provided.
     */
    formatWith: (
      val: number | string | null | undefined,
      overrideCurrency?: string | null,
      customLocale?: string,
      fallback?: string
    ) => {
      const activeCode = overrideCurrency || currency;
      const activeLocale = customLocale || getCurrencyConfig(activeCode).locale;
      return formatCurrency(val, activeCode, activeLocale, fallback);
    },
    /**
     * Formats an amount in compact notation (e.g. ৳ 1.5L or $ 2.5M).
     */
    formatCompact: (val: number | string | null | undefined, overrideCurrency?: string | null) =>
      formatCompactNumber(val, overrideCurrency || currency),
    /**
     * Formats a nullable currency value.
     */
    formatNullable: (val: number | string | null | undefined, fallback?: string, customLocale?: string) =>
      formatNullableCurrency(val, fallback, currency, customLocale || config.locale),
    /**
     * Resolves the symbol for a given currency or the current active currency.
     */
    getSymbol: (code?: string | null) => getCurrencySymbol(code || currency),
    /**
     * Helper to resolve currency code with fallback to user's currency.
     */
    resolveCurrency: (itemCurrency?: string | null) => itemCurrency || currency,
  };
}
