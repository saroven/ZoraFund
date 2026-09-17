import { Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useNetworkStore } from '../store/networkStore';
import { useToastStore } from '../store/toastStore';
import { getErrorMessage } from './errorMessage';

/** React Native `FormData` file descriptor (no Blob on native). */
interface ReactNativeFormFile {
  uri: string;
  name: string;
  type: string;
}

export interface ReceiptFile {
  uri: string;
  filename: string;
  mimeType: string;
  fileSize?: number;
}

export interface PromptReceiptPickerOptions {
  /**
   * Whether receipt upload feature is enabled for the current user's subscription tier.
   */
  canUploadReceipt?: boolean;
  /** Callback when photo is picked from library */
  onSelect: (file: ReceiptFile) => void;
  /** Callback to navigate to in-app camera */
  onCameraPress: () => void;
  /** Custom modal title */
  title?: string;
  /** Custom modal message */
  message?: string;
}

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB limit (matches backend validation)
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
  'application/pdf',
]);

/**
 * Standard receipt attachment prompt across all screens.
 * Enforces offline checks, Pro entitlement, permissions, and file size limits.
 */
export async function promptReceiptPicker(options: PromptReceiptPickerOptions): Promise<void> {
  // 1. Connectivity check
  if (!useNetworkStore.getState().isConnected) {
    useToastStore.getState().showToast({
      type: 'warning',
      title: 'Offline Mode',
      message: 'Receipt image upload requires an active internet connection. You can attach a receipt anytime once reconnected.',
    });
    return;
  }

  // 2. Pro entitlement check
  if (options.canUploadReceipt === false) {
    useToastStore.getState().showToast({
      type: 'warning',
      title: 'Pro Feature Required',
      message: 'Receipt and invoice attachment is a Pro tier feature. Please upgrade your subscription to attach receipts.',
    });
    return;
  }

  // 3. Selection prompt
  useToastStore.getState().showConfirm({
    title: options.title || 'Attach Receipt / Invoice',
    message: options.message || 'Choose an option to attach your receipt:',
    confirmText: 'Choose from Photo Library',
    cancelText: 'Cancel',
    onConfirm: async () => {
      try {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          useToastStore.getState().showToast({
            type: 'error',
            title: 'Permission Required',
            message: 'Photo library permission is required to choose a receipt image.',
          });
          return;
        }

        const res = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          allowsEditing: true,
          quality: 0.8,
        });

        if (!res.canceled && res.assets?.[0]) {
          const asset = res.assets[0];

          let fileSize = asset.fileSize;
          if (fileSize == null && asset.uri) {
            try {
              const resp = await fetch(asset.uri);
              const blob = await resp.blob();
              fileSize = blob.size;
            } catch {
              // Intentionally ignored: fileSize stays undefined and the
              // client-side pre-check below is skipped; the backend still
              // enforces the size limit on upload.
            }
          }

          // Client-side file size pre-check
          if (fileSize && fileSize > MAX_FILE_SIZE_BYTES) {
            useToastStore.getState().showToast({
              type: 'error',
              title: 'File Too Large',
              message: 'Selected image exceeds the 10MB limit. Please choose a smaller photo.',
            });
            return;
          }

          const filename = asset.fileName || asset.uri.split('/').pop() || 'receipt.jpg';
          const mimeType = asset.mimeType || 'image/jpeg';

          if (!ALLOWED_MIME_TYPES.has(mimeType.toLowerCase())) {
            useToastStore.getState().showToast({
              type: 'error',
              title: 'Unsupported File Format',
              message: 'Only JPG, PNG, WEBP, and PDF receipts are supported.',
            });
            return;
          }

          options.onSelect({
            uri: asset.uri,
            filename,
            mimeType,
            fileSize,
          });
        }
      } catch (e: unknown) {
        useToastStore.getState().showToast({
          type: 'error',
          title: 'Error',
          message: getErrorMessage(e, 'Could not access photo library.'),
        });
      }
    },
    options: [
      {
        text: 'Take Photo',
        onPress: () => {
          options.onCameraPress();
        },
      },
      {
        text: 'Choose from Photo Library',
        onPress: async () => {
          try {
            const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (!perm.granted) {
              useToastStore.getState().showToast({
                type: 'error',
                title: 'Permission Required',
                message: 'Photo library permission is required to choose a receipt image.',
              });
              return;
            }

            const res = await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ['images'],
              allowsEditing: true,
              quality: 0.8,
            });

            if (!res.canceled && res.assets?.[0]) {
              const asset = res.assets[0];

              let fileSize = asset.fileSize;
              if (fileSize == null && asset.uri) {
                try {
                  const resp = await fetch(asset.uri);
                  const blob = await resp.blob();
                  fileSize = blob.size;
                } catch {
                  // Intentionally ignored: fileSize stays undefined and the
                  // client-side pre-check below is skipped; the backend still
                  // enforces the size limit on upload.
                }
              }

              // Client-side file size pre-check
              if (fileSize && fileSize > MAX_FILE_SIZE_BYTES) {
                useToastStore.getState().showToast({
                  type: 'error',
                  title: 'File Too Large',
                  message: 'Selected image exceeds the 10MB limit. Please choose a smaller photo.',
                });
                return;
              }

              const filename = asset.fileName || asset.uri.split('/').pop() || 'receipt.jpg';
              const mimeType = asset.mimeType || 'image/jpeg';

              if (!ALLOWED_MIME_TYPES.has(mimeType.toLowerCase())) {
                useToastStore.getState().showToast({
                  type: 'error',
                  title: 'Unsupported File Format',
                  message: 'Only JPG, PNG, WEBP, and PDF receipts are supported.',
                });
                return;
              }

              options.onSelect({
                uri: asset.uri,
                filename,
                mimeType,
                fileSize,
              });
            }
          } catch (e: unknown) {
            useToastStore.getState().showToast({
              type: 'error',
              title: 'Error',
              message: getErrorMessage(e, 'Could not access photo library.'),
            });
          }
        },
      },
      { text: 'Cancel', style: 'cancel' },
    ],
  });
}

/**
 * Appends a receipt file to FormData uniformly across Web and native environments.
 * Converts local URIs to Blob/File on Web, and React Native file object on mobile.
 */
export async function appendReceiptToFormData(
  formData: FormData,
  file: { uri: string; filename?: string; mimeType?: string },
  fieldName = 'receipt'
): Promise<void> {
  const filename = file.filename || 'receipt.jpg';
  const mimeType = file.mimeType || 'image/jpeg';

  if (Platform.OS === 'web') {
    try {
      const response = await fetch(file.uri);
      const blob = await response.blob();
      const webFile = new File([blob], filename, { type: mimeType || blob.type || 'image/jpeg' });
      formData.append(fieldName, webFile);
    } catch {
      // Blob fetch can fail for object-URL lifecycle reasons; fall back to
      // the descriptor form so the upload is still attempted server-side.
      const fallbackFile: ReactNativeFormFile = {
        uri: file.uri,
        name: filename,
        type: mimeType,
      };
      formData.append(fieldName, fallbackFile as unknown as Blob);
    }
  } else {
    const nativeFile: ReactNativeFormFile = {
      uri: file.uri,
      name: filename,
      type: mimeType,
    };
    formData.append(fieldName, nativeFile as unknown as Blob);
  }
}
