import { Platform, Share } from 'react-native';
import * as FileSystem from 'expo-file-system';
import { api } from '../api/client';
import { useToastStore } from '../store/toastStore';
import { getErrorMessage } from './errorMessage';

export interface ExportReportOptions {
  tax_year?: string;
  date_from?: string;
  date_to?: string;
  filename?: string;
}

/**
 * Downloads transactions CSV using authenticated request and handles platform-specific saving/sharing.
 * Works seamlessly across Web (browser download trigger) and Native (FileSystem + Share).
 */
export async function downloadTransactionsExport(options: ExportReportOptions = {}): Promise<void> {
  const filename =
    options.filename ||
    (options.tax_year ? `transactions-tax-${options.tax_year}.csv` : `transactions-export-${new Date().toISOString().slice(0, 10)}.csv`);

  useToastStore.getState().showToast({
    type: 'info',
    title: 'Exporting CSV',
    message: 'Generating transactions export...',
  });

  try {
    const csvContent = await api.exportTransactionsCsv({
      tax_year: options.tax_year,
      date_from: options.date_from,
      date_to: options.date_to,
    });

    if (Platform.OS === 'web') {
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } else {
      const fileUri = `${FileSystem.cacheDirectory}${filename}`;
      await FileSystem.writeAsStringAsync(fileUri, csvContent, {
        encoding: FileSystem.EncodingType.UTF8,
      });

      await Share.share({
        title: filename,
        url: fileUri,
        message: 'ZoraFund Transactions Ledger Export',
      });
    }

    useToastStore.getState().showToast({
      type: 'success',
      title: 'Export Ready',
      message: `${filename} downloaded successfully.`,
    });
  } catch (error: unknown) {
    useToastStore.getState().showToast({
      type: 'error',
      title: 'Export Failed',
      message: getErrorMessage(error, 'Could not export transactions at this time.'),
    });
  }
}

