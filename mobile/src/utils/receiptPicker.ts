import { Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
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
// NOTE: `application/pdf` is deliberately absent. The system photo library
// picker (`mediaTypes: ['images']`) can only return images — listing PDF as
// allowed would promise a flow that cannot be completed. If PDF upload is
// needed, add a document picker (expo-document-picker) first.
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
]);

/**
 * Single implementation of the "choose from library" flow: permission →
 * pick → size probe → size/mime validation → onSelect. Called from both the
 * dialog's confirm button and its options list (they are two entry points
 * to the same action, not two implementations).
 */
async function pickFromLibrary(options: PromptReceiptPickerOptions): Promise<void> {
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
      // No square crop: receipts are tall documents, cropping destroys data.
      allowsEditing: false,
      quality: 0.8,
    });

    if (res.canceled || !res.assets?.[0]) return;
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

    let filename = asset.fileName || asset.uri.split('/').pop() || 'receipt.jpg';
    let mimeType = asset.mimeType || 'image/jpeg';

    if (!ALLOWED_MIME_TYPES.has(mimeType.toLowerCase())) {
      useToastStore.getState().showToast({
        type: 'error',
        title: 'Unsupported File Format',
        message: 'Only JPG, PNG, WEBP, and HEIC receipt photos are supported.',
      });
      return;
    }

    const resized = await downscaleReceiptImage(asset.uri, asset.width, asset.height);
    const wasResized = resized.uri !== asset.uri;
    if (wasResized) {
      // Re-encoded as JPEG during resize — the original name/type no longer
      // describe the file actually being attached.
      filename = filename.replace(/\.\w+$/, '') + '.jpg';
      mimeType = 'image/jpeg';
    }

    options.onSelect({
      uri: resized.uri,
      filename,
      mimeType,
      // Stale after resize — the pre-check above already ran against the
      // original file, and the backend enforces the real limit on upload.
      fileSize: wasResized ? undefined : fileSize,
    });
  } catch (e: unknown) {
    useToastStore.getState().showToast({
      type: 'error',
      title: 'Error',
      message: getErrorMessage(e, 'Could not access photo library.'),
    });
  }
}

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
    onConfirm: () => {
      void pickFromLibrary(options);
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
        onPress: () => {
          void pickFromLibrary(options);
        },
      },
      { text: 'Cancel', style: 'cancel' },
    ],
  });
}

/**
 * A receipt only needs to be legible, not print resolution. A modern phone
 * camera or library photo is routinely 3000px+ on the long edge — uploading
 * that wastes mobile data, and RN's Image still has to decode the full
 * bitmap into memory just to shrink it for a small preview box.
 *
 * Downscales the long edge to RECEIPT_MAX_DIMENSION and re-compresses.
 * Images already at or under that size pass through untouched: resizing
 * them would only add a redundant re-encode with no size benefit.
 */
const RECEIPT_MAX_DIMENSION = 1600;
const RECEIPT_JPEG_QUALITY = 0.8;

export interface ResizedReceipt {
  uri: string;
  width?: number;
  height?: number;
}

export async function downscaleReceiptImage(
  uri: string,
  originalWidth?: number,
  originalHeight?: number
): Promise<ResizedReceipt> {
  // expo-image-manipulator's native module isn't available on web; the
  // browser already sends whatever the file input handed it.
  if (Platform.OS === 'web') return { uri, width: originalWidth, height: originalHeight };

  const longEdge =
    originalWidth && originalHeight ? Math.max(originalWidth, originalHeight) : undefined;
  if (longEdge !== undefined && longEdge <= RECEIPT_MAX_DIMENSION) {
    return { uri, width: originalWidth, height: originalHeight };
  }

  try {
    // Constrain whichever dimension is the long edge; expo-image-manipulator
    // derives the other one automatically to preserve aspect ratio. Default
    // to constraining width when the source dimensions are unknown — most
    // receipts are portrait, and this still caps memory/upload cost even if
    // it isn't the true long edge in a landscape shot.
    const constrainHeight =
      originalWidth !== undefined &&
      originalHeight !== undefined &&
      originalHeight >= originalWidth;

    const rendered = await ImageManipulator.manipulate(uri)
      .resize(
        constrainHeight ? { height: RECEIPT_MAX_DIMENSION } : { width: RECEIPT_MAX_DIMENSION }
      )
      .renderAsync();
    const saved = await rendered.saveAsync({
      compress: RECEIPT_JPEG_QUALITY,
      format: SaveFormat.JPEG,
    });

    // The pre-resize file (camera cache frame / picker temp copy) is now
    // orphaned — drop it rather than leaving two copies of the same receipt
    // photo on disk until the OS reclaims them.
    void discardLocalReceipt(uri);

    return { uri: saved.uri, width: saved.width, height: saved.height };
  } catch {
    // Manipulation failing must not block attaching the receipt — fall back
    // to the original file rather than losing the user's photo.
    return { uri, width: originalWidth, height: originalHeight };
  }
}

/**
 * Drops the app's own cached copy of a receipt once the upload has succeeded.
 * Both the in-app camera and the library picker write a copy into app storage,
 * so without this, images of financial documents accumulate on disk for as
 * long as the OS feels like keeping them.
 *
 * Paths outside the app's own sandbox are ignored on purpose: if a platform
 * ever hands back a direct path into the user's photo library, cleaning up
 * after ourselves must never delete their original.
 */
export async function discardLocalReceipt(uri?: string | null): Promise<void> {
  if (!uri || Platform.OS === 'web') return;

  const ownedRoots = [FileSystem.cacheDirectory, FileSystem.documentDirectory].filter(
    (root): root is string => Boolean(root)
  );
  if (!ownedRoots.some((root) => uri.startsWith(root))) return;

  try {
    await FileSystem.deleteAsync(uri, { idempotent: true });
  } catch {
    // Best-effort: the upload already succeeded and the OS reclaims its own
    // cache, so a failed cleanup must never surface to the user.
  }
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
