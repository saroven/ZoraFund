import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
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
 * Works seamlessly across Web (browser download trigger) and Native (FileSystem + Expo Sharing file stream).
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
      const baseDir = FileSystem.documentDirectory || FileSystem.cacheDirectory;
      const fileUri = `${baseDir}${filename}`;
      await FileSystem.writeAsStringAsync(fileUri, csvContent, {
        encoding: FileSystem.EncodingType.UTF8,
      });

      const isSharingAvailable = await Sharing.isAvailableAsync().catch(() => false);
      let exported = true;
      if (isSharingAvailable) {
        // Native file stream share (sends real .csv file, not plain text)
        await Sharing.shareAsync(fileUri, {
          mimeType: 'text/csv',
          dialogTitle: filename,
          UTI: 'public.comma-separated-values-text',
        });
      } else if (Platform.OS === 'android' && FileSystem.StorageAccessFramework) {
        // Fallback for Android if native sharing module is not linked:
        // Allows user to pick Downloads/Documents folder and saves real .csv file directly
        const permissions = await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();
        if (permissions.granted) {
          const baseName = filename.replace(/\.csv$/i, '');
          const createdUri = await FileSystem.StorageAccessFramework.createFileAsync(
            permissions.directoryUri,
            baseName,
            'text/csv'
          );
          await FileSystem.writeAsStringAsync(createdUri, csvContent, {
            encoding: FileSystem.EncodingType.UTF8,
          });
        } else {
          exported = false;
        }
      } else {
        exported = false;
      }

      if (!exported) {
        return;
      }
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
