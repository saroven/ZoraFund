import { Alert, Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useNetworkStore } from '../store/networkStore';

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

/**
 * Standard receipt attachment prompt across all screens.
 * Enforces offline checks, Pro entitlement, permissions, and file size limits.
 */
export async function promptReceiptPicker(options: PromptReceiptPickerOptions): Promise<void> {
  // 1. Connectivity check
  if (!useNetworkStore.getState().isConnected) {
    Alert.alert(
      'Offline Mode',
      'Receipt image upload requires an active internet connection. You can attach a receipt anytime once reconnected.'
    );
    return;
  }

  // 2. Pro entitlement check
  if (options.canUploadReceipt === false) {
    Alert.alert(
      'Pro Feature Required',
      'Receipt and invoice attachment is a Pro tier feature. Please upgrade your subscription to attach receipts.'
    );
    return;
  }

  // 3. Selection prompt
  Alert.alert(
    options.title || 'Attach Receipt / Invoice',
    options.message || 'Choose an option to attach your receipt:',
    [
      {
        text: 'Take Photo',
        // Directs to in-app camera (expo-camera) avoiding OEM camera intent freeze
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
              Alert.alert('Permission Required', 'Photo library permission is required to choose a receipt image.');
              return;
            }

            const res = await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ['images'],
              allowsEditing: true,
              quality: 0.8,
            });

            if (!res.canceled && res.assets?.[0]) {
              const asset = res.assets[0];

              // Client-side file size pre-check
              if (asset.fileSize && asset.fileSize > MAX_FILE_SIZE_BYTES) {
                Alert.alert('File Too Large', 'Selected image exceeds the 10MB limit. Please choose a smaller photo.');
                return;
              }

              const filename = asset.fileName || asset.uri.split('/').pop() || 'receipt.jpg';
              const mimeType = asset.mimeType || 'image/jpeg';

              options.onSelect({
                uri: asset.uri,
                filename,
                mimeType,
                fileSize: asset.fileSize,
              });
            }
          } catch (e: any) {
            Alert.alert('Error', e.message || 'Could not access photo library.');
          }
        },
      },
      { text: 'Cancel', style: 'cancel' },
    ]
  );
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
      formData.append(fieldName, {
        uri: file.uri,
        name: filename,
        type: mimeType,
      } as any);
    }
  } else {
    formData.append(fieldName, {
      uri: file.uri,
      name: filename,
      type: mimeType,
    } as any);
  }
}
