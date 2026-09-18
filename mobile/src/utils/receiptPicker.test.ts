import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Platform } from 'react-native';

const mocks = vi.hoisted(() => ({
  resize: vi.fn(),
  renderAsync: vi.fn(),
  saveAsync: vi.fn(),
  manipulate: vi.fn(),
  deleteAsync: vi.fn(),
}));

vi.mock('expo-file-system', () => ({
  cacheDirectory: 'file:///cache/',
  documentDirectory: 'file:///documents/',
  deleteAsync: mocks.deleteAsync,
}));

vi.mock('expo-image-manipulator', () => ({
  ImageManipulator: { manipulate: mocks.manipulate },
  SaveFormat: { JPEG: 'jpeg', PNG: 'png', WEBP: 'webp' },
}));

vi.mock('expo-image-picker', () => ({
  requestMediaLibraryPermissionsAsync: vi.fn(),
  launchImageLibraryAsync: vi.fn(),
}));
vi.mock('../store/networkStore', () => ({ useNetworkStore: { getState: () => ({ isConnected: true }) } }));
vi.mock('../store/toastStore', () => ({ useToastStore: { getState: () => ({ showToast: vi.fn(), showConfirm: vi.fn() }) } }));

import { downscaleReceiptImage, discardLocalReceipt } from './receiptPicker';

const ORIGINAL_URI = 'file:///cache/camera/raw-4000x3000.jpg';
const RESIZED_URI = 'file:///cache/ImageManipulator/resized.jpg';

describe('downscaleReceiptImage', () => {
  let manipulateContext: { resize: typeof mocks.resize };

  beforeEach(() => {
    vi.clearAllMocks();
    Platform.OS = 'android';

    manipulateContext = { resize: mocks.resize };
    mocks.resize.mockReturnValue({ renderAsync: mocks.renderAsync });
    mocks.manipulate.mockReturnValue(manipulateContext);
    mocks.renderAsync.mockResolvedValue({ saveAsync: mocks.saveAsync });
    mocks.saveAsync.mockResolvedValue({ uri: RESIZED_URI, width: 1600, height: 1200 });
    mocks.deleteAsync.mockResolvedValue(undefined);
  });

  afterEach(() => {
    Platform.OS = 'android';
  });

  it('passes an image already under the size cap straight through, untouched', async () => {
    const result = await downscaleReceiptImage(ORIGINAL_URI, 1200, 900);

    expect(result).toEqual({ uri: ORIGINAL_URI, width: 1200, height: 900 });
    expect(mocks.manipulate).not.toHaveBeenCalled();
  });

  it('passes an image exactly at the size cap straight through', async () => {
    const result = await downscaleReceiptImage(ORIGINAL_URI, 1600, 900);

    expect(result.uri).toBe(ORIGINAL_URI);
    expect(mocks.manipulate).not.toHaveBeenCalled();
  });

  it('constrains height for a portrait photo whose long edge is height', async () => {
    await downscaleReceiptImage(ORIGINAL_URI, 3000, 4000);

    expect(mocks.manipulate).toHaveBeenCalledWith(ORIGINAL_URI);
    expect(mocks.resize).toHaveBeenCalledWith({ height: 1600 });
  });

  it('constrains width for a landscape photo whose long edge is width', async () => {
    await downscaleReceiptImage(ORIGINAL_URI, 4000, 3000);

    expect(mocks.resize).toHaveBeenCalledWith({ width: 1600 });
  });

  it('constrains width when dimensions are unknown rather than skipping resize entirely', async () => {
    await downscaleReceiptImage(ORIGINAL_URI, undefined, undefined);

    expect(mocks.manipulate).toHaveBeenCalledWith(ORIGINAL_URI);
    expect(mocks.resize).toHaveBeenCalledWith({ width: 1600 });
  });

  it('returns the resized file and deletes the pre-resize original', async () => {
    const result = await downscaleReceiptImage(ORIGINAL_URI, 4000, 3000);

    expect(result).toEqual({ uri: RESIZED_URI, width: 1600, height: 1200 });
    expect(mocks.saveAsync).toHaveBeenCalledWith({ compress: 0.8, format: 'jpeg' });
    // The raw camera/picker frame is now orphaned once the resized copy exists.
    expect(mocks.deleteAsync).toHaveBeenCalledWith(ORIGINAL_URI, { idempotent: true });
  });

  it('falls back to the original file instead of losing the photo when manipulation throws', async () => {
    mocks.renderAsync.mockRejectedValue(new Error('native module exploded'));

    const result = await downscaleReceiptImage(ORIGINAL_URI, 4000, 3000);

    expect(result).toEqual({ uri: ORIGINAL_URI, width: 4000, height: 3000 });
  });

  it('does not touch the native manipulator on web', async () => {
    Platform.OS = 'web';

    const result = await downscaleReceiptImage(ORIGINAL_URI, 4000, 3000);

    expect(result).toEqual({ uri: ORIGINAL_URI, width: 4000, height: 3000 });
    expect(mocks.manipulate).not.toHaveBeenCalled();
  });
});

describe('discardLocalReceipt', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Platform.OS = 'android';
    mocks.deleteAsync.mockResolvedValue(undefined);
  });

  afterEach(() => {
    Platform.OS = 'android';
  });

  it('deletes a file under the cache directory', async () => {
    await discardLocalReceipt('file:///cache/receipt.jpg');

    expect(mocks.deleteAsync).toHaveBeenCalledWith('file:///cache/receipt.jpg', {
      idempotent: true,
    });
  });

  it('deletes a file under the document directory', async () => {
    await discardLocalReceipt('file:///documents/receipt.jpg');

    expect(mocks.deleteAsync).toHaveBeenCalledTimes(1);
  });

  it('refuses to delete a path outside the app sandbox', async () => {
    // If a platform ever hands back a direct photo-library path, deleting it
    // would destroy the user's original photo, not just our cached copy.
    await discardLocalReceipt('content://media/external/images/media/42');

    expect(mocks.deleteAsync).not.toHaveBeenCalled();
  });

  it('is a no-op for a missing uri', async () => {
    await discardLocalReceipt(undefined);
    await discardLocalReceipt(null);

    expect(mocks.deleteAsync).not.toHaveBeenCalled();
  });

  it('does nothing on web', async () => {
    Platform.OS = 'web';

    await discardLocalReceipt('file:///cache/receipt.jpg');

    expect(mocks.deleteAsync).not.toHaveBeenCalled();
  });

  it('swallows a failed delete instead of throwing', async () => {
    mocks.deleteAsync.mockRejectedValue(new Error('file busy'));

    await expect(discardLocalReceipt('file:///cache/receipt.jpg')).resolves.toBeUndefined();
  });
});
