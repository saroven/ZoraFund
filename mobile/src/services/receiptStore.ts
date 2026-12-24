import * as FileSystem from 'expo-file-system';
import { eq } from 'drizzle-orm';
import { api } from '../api/client';
import { getDb } from '../db/client';
import { transactions } from '../db/schema';

const RECEIPTS_DIR = (FileSystem.cacheDirectory ?? '') + 'receipts/';
const REMOTE_CACHE_DIR = RECEIPTS_DIR + 'remote/';
const MAX_CACHE_BYTES = 100 * 1024 * 1024; // 100 MB

async function ensureDir(dir: string): Promise<void> {
  try {
    const info = await FileSystem.getInfoAsync(dir);
    if (!info.exists) {
      await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
    }
  } catch {
    // best-effort — a genuine failure surfaces the next time we read/write.
  }
}

function guessFilename(uri: string, transactionId: string): string {
  const ext = (uri.split('.').pop() ?? 'jpg').toLowerCase().split('?')[0];
  return `${transactionId}.${ext.length > 5 ? 'jpg' : ext}`;
}

function guessMimeType(filename: string): string {
  const ext = (filename.split('.').pop() ?? '').toLowerCase();
  if (ext === 'png') return 'image/png';
  if (ext === 'heic' || ext === 'heif') return 'image/heic';
  if (ext === 'pdf') return 'application/pdf';
  return 'image/jpeg';
}

/**
 * Copy the picker's temp URI into our own cache directory so it survives
 * app relaunches until the outbox uploads it.
 */
export async function stageLocalReceipt(sourceUri: string, transactionId: string): Promise<string> {
  await ensureDir(RECEIPTS_DIR);
  const filename = guessFilename(sourceUri, transactionId);
  const dest = RECEIPTS_DIR + filename;
  try {
    await FileSystem.copyAsync({ from: sourceUri, to: dest });
    return dest;
  } catch (e) {
    console.warn('stageLocalReceipt: falling back to source URI:', e);
    return sourceUri;
  }
}

/**
 * Upload a locally-staged receipt to the server for the given transaction.
 * On success clears the local file and marks the row uploaded with the
 * server's public URL.
 */
export async function uploadReceipt(transactionId: string, localUri: string): Promise<void> {
  const filename = guessFilename(localUri, transactionId);
  const mimeType = guessMimeType(filename);
  const response = await api.uploadReceipt(transactionId, localUri, filename, mimeType);

  const remoteUrl =
    (response.data as { receipt_url?: string; metadata?: { receipt_url?: string } } | undefined)?.receipt_url ??
    (response.data as { metadata?: { receipt_url?: string } } | undefined)?.metadata?.receipt_url ??
    null;

  if (!remoteUrl) {
    throw new Error('Receipt upload succeeded without returning a receipt URL');
  }

  await getDb()
    .update(transactions)
    .set({
      receipt_local_uri: null,
      receipt_remote_url: remoteUrl,
      receipt_status: 'uploaded',
    })
    .where(eq(transactions.id, transactionId))
    .run();

  try {
    await FileSystem.deleteAsync(localUri, { idempotent: true });
  } catch {
    // ignore
  }
}

/**
 * Resolve where to load a receipt image from. Prefers the local staged copy
 * (offline / pending upload), then a cached remote copy, then the remote URL.
 */
export function resolveReceiptSource(row: {
  receipt_local_uri: string | null;
  receipt_remote_url: string | null;
  receipt_status: string;
}): string | null {
  if (row.receipt_local_uri) return row.receipt_local_uri;
  if (row.receipt_remote_url) return row.receipt_remote_url;
  return null;
}

/**
 * Download a remote receipt once, cache it locally, and return the local path.
 * Best-effort — falls back to returning the remote URL on failure.
 */
export async function cacheRemoteReceipt(transactionId: string, remoteUrl: string): Promise<string> {
  await ensureDir(REMOTE_CACHE_DIR);
  const filename = guessFilename(remoteUrl, transactionId);
  const dest = REMOTE_CACHE_DIR + filename;
  const info = await FileSystem.getInfoAsync(dest);
  if (info.exists) return dest;
  try {
    const res = await FileSystem.downloadAsync(remoteUrl, dest);
    void evictOverflow();
    return res.uri;
  } catch (e) {
    console.warn('cacheRemoteReceipt failed:', e);
    return remoteUrl;
  }
}

/**
 * LRU eviction: if the cached remote receipts exceed the cap, delete oldest
 * files by modification time until under budget.
 */
async function evictOverflow(): Promise<void> {
  try {
    const dirInfo = await FileSystem.getInfoAsync(REMOTE_CACHE_DIR);
    if (!dirInfo.exists) return;
    const names = await FileSystem.readDirectoryAsync(REMOTE_CACHE_DIR);
    const entries = await Promise.all(
      names.map(async (name) => {
        const uri = REMOTE_CACHE_DIR + name;
        const info = (await FileSystem.getInfoAsync(uri, { size: true })) as {
          exists: boolean;
          size?: number;
          modificationTime?: number;
        };
        return { uri, size: info.size ?? 0, mtime: info.modificationTime ?? 0 };
      })
    );
    const total = entries.reduce((sum, e) => sum + e.size, 0);
    if (total <= MAX_CACHE_BYTES) return;
    entries.sort((a, b) => a.mtime - b.mtime);
    let toEvict = total - MAX_CACHE_BYTES;
    for (const e of entries) {
      if (toEvict <= 0) break;
      try {
        await FileSystem.deleteAsync(e.uri, { idempotent: true });
        toEvict -= e.size;
      } catch {
        // ignore
      }
    }
  } catch {
    // best-effort
  }
}

export async function clearAllReceipts(): Promise<void> {
  try {
    await FileSystem.deleteAsync(RECEIPTS_DIR, { idempotent: true });
  } catch {
    // best-effort
  }
}
