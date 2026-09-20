/**
 * Device-local YYYY-MM-DD (Intl formatter with 'en-CA' → ISO-like ordering).
 * Use for `transaction_date` and similar user-visible day stamps that must
 * reflect the user's wall clock, not UTC.
 */
export function localDateYmd(date: Date = new Date()): string {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return fmt.format(date);
}

/**
 * Device-local ISO 8601 with tz offset (e.g. 2026-01-15T14:22:03+06:00).
 * Preferred when we want to send a timestamp that survives a round-trip
 * through the server without collapsing to UTC.
 */
export function localIsoWithOffset(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const y = date.getFullYear();
  const M = pad(date.getMonth() + 1);
  const d = pad(date.getDate());
  const h = pad(date.getHours());
  const m = pad(date.getMinutes());
  const s = pad(date.getSeconds());
  const tzMinutes = -date.getTimezoneOffset();
  const sign = tzMinutes >= 0 ? '+' : '-';
  const tzH = pad(Math.floor(Math.abs(tzMinutes) / 60));
  const tzM = pad(Math.abs(tzMinutes) % 60);
  return `${y}-${M}-${d}T${h}:${m}:${s}${sign}${tzH}:${tzM}`;
}

export function deviceTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}
