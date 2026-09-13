import { Platform } from 'react-native';

/**
 * Resolves media/receipt URLs from backend API payload:
 * - Fixes relative paths (e.g. /storage/receipts/x.jpg) to absolute API URL
 * - Corrects host/port mismatches (e.g. localhost:8000 -> localhost:8001)
 */
export function resolveMediaUrl(url?: string | null): string {
  if (!url) return '';

  const apiBase = (process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8001').replace(/\/+$/, '');

  // 1. If relative path, prepend API base URL
  if (url.startsWith('/')) {
    return `${apiBase}${url}`;
  }

  // 2. If localhost without port or wrong port, replace origin with apiBase
  if (url.startsWith('http://localhost') || url.startsWith('http://127.0.0.1')) {
    const path = url.replace(/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?/, '');
    return `${apiBase}${path}`;
  }

  return url;
}
