import { describe, it, expect, vi, beforeEach } from 'vitest';
import { downloadTransactionsExport } from './reportExport';
import { api } from '../api/client';
import { useToastStore } from '../store/toastStore';

vi.mock('../api/client', () => ({
  api: {
    exportTransactionsCsv: vi.fn(),
  },
}));

vi.mock('expo-file-system', () => ({
  cacheDirectory: 'file:///cache/',
  writeAsStringAsync: vi.fn().mockResolvedValue(undefined),
  EncodingType: { UTF8: 'utf8' },
}));

vi.mock('react-native', () => ({
  Platform: { OS: 'web' },
  Share: {
    share: vi.fn().mockResolvedValue({ action: 'sharedAction' }),
  },
}));

describe('downloadTransactionsExport', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('triggers web download successfully when csv is returned', async () => {
    vi.mocked(api.exportTransactionsCsv).mockResolvedValueOnce('ID,Date,Amount\n1,2025-01-01,100');

    const mockAnchor = {
      href: '',
      download: '',
      click: vi.fn(),
      setAttribute: vi.fn(),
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

  it('shows error toast when export fails', async () => {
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

