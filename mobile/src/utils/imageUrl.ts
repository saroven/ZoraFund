import { getApiBaseUrl } from '../config/env';

/**
 * Resolves media/receipt URLs from backend API payload:
 * - Fixes relative paths (e.g. /storage/receipts/x.jpg) to absolute API URL
 * - Corrects host/port mismatches dynamically using getApiBaseUrl() (localhost, 127.0.0.1, 10.0.2.2)
 * - Returns empty string for null/undefined/empty input to avoid RN Image uri warning
 */
export function resolveMediaUrl(url?: string | null): string {
  if (!url || typeof url !== 'string' || !url.trim()) return '';

  const trimmed = url.trim();
  const apiBase = getApiBaseUrl().replace(/\/+$/, '');

  // 1. If relative path, prepend API base URL
  if (trimmed.startsWith('/')) {
    return `${apiBase}${trimmed}`;
  }

  // 2. If localhost or emulator loopback, replace origin with apiBase
  if (/^https?:\/\/(localhost|127\.0\.0\.1|10\.0\.2\.2)(:\d+)?/i.test(trimmed)) {
    const path = trimmed.replace(/^https?:\/\/(localhost|127\.0\.0\.1|10\.0\.2\.2)(:\d+)?/i, '');
    return `${apiBase}${path}`;
  }

  return trimmed;
}
