import { describe, it, expect, vi, beforeEach } from 'vitest';
import { downloadTransactionsExport } from './reportExport';
import { api } from '../api/client';
import { useToastStore } from '../store/toastStore';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system';
import { Platform } from 'react-native';

vi.mock('../api/client', () => ({
  api: {
    exportTransactionsCsv: vi.fn(),
  },
}));

vi.mock('expo-file-system', () => ({
  cacheDirectory: 'file:///cache/',
  documentDirectory: 'file:///documents/',
  writeAsStringAsync: vi.fn().mockResolvedValue(undefined),
  EncodingType: { UTF8: 'utf8' },
  StorageAccessFramework: {
    getUriForDirectoryInRoot: vi.fn().mockReturnValue('content://tree/primary:Download'),
    requestDirectoryPermissionsAsync: vi.fn().mockResolvedValue({ granted: false }),
    createFileAsync: vi.fn().mockResolvedValue('content://test'),
  },
}));

vi.mock('expo-sharing', () => ({
  isAvailableAsync: vi.fn().mockResolvedValue(true),
  shareAsync: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('react-native', () => ({
  Platform: { OS: 'web' },
}));

describe('downloadTransactionsExport', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('triggers web download successfully when csv is returned', async () => {
    (Platform as any).OS = 'web';
    vi.mocked(api.exportTransactionsCsv).mockResolvedValueOnce('ID,Date,Amount\n1,2025-01-01,100');

    const mockAnchor = {
      href: '',
      setAttribute: vi.fn(),
      click: vi.fn(),
    };
    const originalDocument = (globalThis as any).document;
    const originalWindow = (globalThis as any).window;

    (globalThis as any).document = {
      createElement: vi.fn().mockReturnValue(mockAnchor),
      body: {
        appendChild: vi.fn(),
        removeChild: vi.fn(),
      },
    };
    (globalThis as any).window = {
      URL: {
        createObjectURL: vi.fn().mockReturnValue('blob:mock-url'),
        revokeObjectURL: vi.fn(),
      },
    };

    await downloadTransactionsExport({ tax_year: '2024-2025' });

    expect(api.exportTransactionsCsv).toHaveBeenCalledWith({
      tax_year: '2024-2025',
      date_from: undefined,
      date_to: undefined,
    });
    expect(mockAnchor.click).toHaveBeenCalled();
    expect((globalThis as any).window.URL.createObjectURL).toHaveBeenCalled();
    expect((globalThis as any).window.URL.revokeObjectURL).toHaveBeenCalledWith('blob:mock-url');

    (globalThis as any).document = originalDocument;
    (globalThis as any).window = originalWindow;
  });

  it('directly saves file to selected folder on Android via SAF without opening share sheet', async () => {
    (Platform as any).OS = 'android';
    vi.mocked(FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync).mockResolvedValueOnce({
      granted: true,
      directoryUri: 'content://tree/primary:Download',
    });
    vi.mocked(FileSystem.StorageAccessFramework.createFileAsync).mockResolvedValueOnce(
      'content://tree/primary:Download/test.csv'
    );
    vi.mocked(api.exportTransactionsCsv).mockResolvedValueOnce('ID,Date,Amount\n1,2025-01-01,100');
    const toastSpy = vi.spyOn(useToastStore.getState(), 'showToast');

    await downloadTransactionsExport({ filename: 'test.csv' });

    expect(FileSystem.StorageAccessFramework.createFileAsync).toHaveBeenCalledWith(
      'content://tree/primary:Download',
      'test',
      'text/csv'
    );
    expect(FileSystem.writeAsStringAsync).toHaveBeenCalledWith(
      'content://tree/primary:Download/test.csv',
      'ID,Date,Amount\n1,2025-01-01,100',
      { encoding: 'utf8' }
    );
    // Crucial: Android does NOT open the social share sheet when SAF succeeds
    expect(Sharing.shareAsync).not.toHaveBeenCalled();
    expect(toastSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'success',
        title: 'Download Complete',
      })
    );
  });

  it('handles folder selection cancellation gracefully on Android', async () => {
    (Platform as any).OS = 'android';
    vi.mocked(FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync).mockResolvedValueOnce({
      granted: false,
    });
    vi.mocked(api.exportTransactionsCsv).mockResolvedValueOnce('ID,Date,Amount\n1,2025-01-01,100');
    const toastSpy = vi.spyOn(useToastStore.getState(), 'showToast');

    await downloadTransactionsExport({ filename: 'test.csv' });

    expect(FileSystem.StorageAccessFramework.createFileAsync).not.toHaveBeenCalled();
    expect(toastSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'info',
        title: 'Download Cancelled',
      })
    );
  });

  it('shares real file stream on iOS using expo-sharing', async () => {
    (Platform as any).OS = 'ios';
    vi.mocked(api.exportTransactionsCsv).mockResolvedValueOnce('ID,Date,Amount\n1,2025-01-01,100');

    await downloadTransactionsExport({ filename: 'test-export.csv' });

    expect(FileSystem.writeAsStringAsync).toHaveBeenCalledWith(
      'file:///documents/test-export.csv',
      'ID,Date,Amount\n1,2025-01-01,100',
      { encoding: 'utf8' }
    );
    expect(Sharing.shareAsync).toHaveBeenCalledWith(
      'file:///documents/test-export.csv',
      expect.objectContaining({
        mimeType: 'text/csv',
        dialogTitle: 'test-export.csv',
      })
    );
  });

  it('shows error toast when export fails', async () => {
    (Platform as any).OS = 'web';
    vi.mocked(api.exportTransactionsCsv).mockRejectedValueOnce(new Error('Network error'));
    const toastSpy = vi.spyOn(useToastStore.getState(), 'showToast');

    await downloadTransactionsExport();

    expect(toastSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'error',
        title: 'Export Failed',
      })
    );
  });
});
