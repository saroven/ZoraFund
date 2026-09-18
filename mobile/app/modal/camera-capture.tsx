import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { X, Camera, RotateCcw, Check } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../src/theme/useTheme';
import { radii } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';
import { useReceiptCaptureStore } from '../../src/store/receiptCaptureStore';
import { downscaleReceiptImage } from '../../src/utils/receiptPicker';

/**
 * In-app receipt camera. The system camera intent (expo-image-picker
 * launchCameraAsync) freezes on several OEM devices — photo taken, result
 * never returns. Capturing inside the app avoids the intent round-trip
 * entirely.
 */
export default function CameraCaptureModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const cameraRef = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [photo, setPhoto] = useState<{ uri: string; width?: number; height?: number } | null>(null);
  const [capturing, setCapturing] = useState(false);
  const [processing, setProcessing] = useState(false);

  const takePhoto = async () => {
    if (!cameraRef.current || capturing) return;
    setCapturing(true);
    try {
      const captured = await cameraRef.current.takePictureAsync({
        quality: 0.8,
        exif: true,
        skipProcessing: false,
      });
      if (captured?.uri) {
        setPhoto({ uri: captured.uri, width: captured.width, height: captured.height });
      }
    } finally {
      setCapturing(false);
    }
  };

  const usePhoto = async () => {
    if (!photo || processing) return;
    setProcessing(true);
    try {
      // Full sensor resolution (often 3000px+) is wasted on a receipt photo —
      // downscale before it ever reaches the pending-upload store.
      const resized = await downscaleReceiptImage(photo.uri, photo.width, photo.height);
      useReceiptCaptureStore.getState().setPendingUri(resized.uri);
      router.back();
    } finally {
      setProcessing(false);
    }
  };

  // Permission still loading
  if (!permission) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  // Permission denied — explain and offer a way to grant it
  if (!permission.granted) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top }]}>
        <View style={styles.deniedBox}>
          <Camera size={28} color={colors.textMuted} />
          <Text style={[styles.deniedTitle, { color: colors.textPrimary }]}>Camera access needed</Text>
          <Text style={[styles.deniedText, { color: colors.textMuted }]}>
            Allow camera access to photograph receipts and documents.
          </Text>
          <TouchableOpacity
            style={[styles.primaryBtn, styles.deniedBtn, { backgroundColor: colors.primary }]}
            onPress={requestPermission}
            activeOpacity={0.8}
          >
            <Text style={[styles.primaryBtnText, { color: colors.white }]}>Grant camera access</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.ghostBtn}
            onPress={() => router.back()}
            activeOpacity={0.8}
          >
            <Text style={[styles.ghostBtnText, { color: colors.textMuted }]}>Go back</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // Review the captured photo
  if (photo) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top }]}>
        <View style={[styles.topBar, { borderBottomColor: colors.borderSubtle }]}>
          <Text style={[styles.topBarTitle, { color: colors.textPrimary }]}>Review receipt</Text>
          <TouchableOpacity
            onPress={() => router.back()}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            accessibilityRole="button"
            accessibilityLabel="Close receipt review"
          >
            <X size={22} color={colors.textMuted} />
          </TouchableOpacity>
        </View>
        <Image
          source={{ uri: photo.uri }}
          style={[styles.preview, { backgroundColor: colors.black }]}
          contentFit="contain"
        />
        <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <TouchableOpacity
            style={[
              styles.secondaryBtn,
              { backgroundColor: `${colors.primary}15`, borderColor: `${colors.primary}40` },
              processing && { opacity: 0.5 },
            ]}
            onPress={() => setPhoto(null)}
            activeOpacity={0.8}
            disabled={processing}
          >
            <RotateCcw size={15} color={colors.primary} />
            <Text style={[styles.secondaryBtnText, { color: colors.primary }]}>Retake</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
            onPress={usePhoto}
            activeOpacity={0.8}
            disabled={processing}
          >
            {processing ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <>
                <Check size={15} color={colors.white} />
                <Text style={[styles.primaryBtnText, { color: colors.white }]}>Use photo</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // Live viewfinder
  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <View style={[styles.topBar, { borderBottomColor: colors.borderSubtle }]}>
        <Text style={[styles.topBarTitle, { color: colors.textPrimary }]}>Capture receipt</Text>
        <TouchableOpacity
          onPress={() => router.back()}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          accessibilityRole="button"
          accessibilityLabel="Close camera"
        >
          <X size={22} color={colors.textMuted} />
        </TouchableOpacity>
      </View>
      <View style={[styles.viewfinder, { borderColor: colors.borderSubtle, backgroundColor: colors.black }]}>
        <CameraView ref={cameraRef} style={styles.camera} facing="back" />
      </View>
      <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <TouchableOpacity
          style={[
            styles.shutter,
            { borderColor: colors.primary, backgroundColor: `${colors.primary}15` },
            capturing && styles.shutterBusy,
          ]}
          onPress={takePhoto}
          activeOpacity={0.8}
          disabled={capturing}
          accessibilityLabel="Capture photo"
        >
          {capturing ? (
            <ActivityIndicator size="small" color={colors.white} />
          ) : (
            <View style={[styles.shutterInner, { backgroundColor: colors.primary }]} />
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  topBarTitle: {
    ...typography.heading.card,
    fontSize: 15,
  },
  viewfinder: {
    flex: 1,
    margin: 16,
    borderRadius: radii.md,
    overflow: 'hidden',
    borderWidth: 1,
  },
  camera: {
    flex: 1,
  },
  preview: {
    flex: 1,
    margin: 16,
    borderRadius: radii.md,
  },
  bottomBar: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  shutter: {
    width: 72,
    height: 72,
    borderRadius: radii.circle,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterBusy: {
    opacity: 0.6,
  },
  shutterInner: {
    width: 54,
    height: 54,
    borderRadius: radii.circle,
  },
  primaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: radii.md,
  },
  primaryBtnText: {
    ...typography.body.sm,
    fontSize: 13,
    fontWeight: '700',
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    paddingVertical: 12,
    borderRadius: radii.md,
  },
  secondaryBtnText: {
    ...typography.body.sm,
    fontSize: 13,
    fontWeight: '600',
  },
  ghostBtn: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  deniedBtn: {
    // primaryBtn uses flex:1 for the side-by-side review row; in the
    // vertical denied layout that would stretch it full-height.
    flex: 0,
    flexGrow: 0,
    flexShrink: 0,
    width: '100%',
  },
  ghostBtnText: {
    ...typography.body.sm,
    fontSize: 13,
    fontWeight: '600',
  },
  deniedBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 32,
  },
  deniedTitle: {
    ...typography.heading.card,
    fontSize: 15,
    marginTop: 8,
  },
  deniedText: {
    ...typography.body.sm,
    textAlign: 'center',
    marginBottom: 8,
  },
});
