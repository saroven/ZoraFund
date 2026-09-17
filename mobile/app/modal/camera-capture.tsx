import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { X, Camera, RotateCcw, Check } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../src/theme/colors';
import { radii } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';
import { useReceiptCaptureStore } from '../../src/store/receiptCaptureStore';

/**
 * In-app receipt camera. The system camera intent (expo-image-picker
 * launchCameraAsync) freezes on several OEM devices — photo taken, result
 * never returns. Capturing inside the app avoids the intent round-trip
 * entirely.
 */
export default function CameraCaptureModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const cameraRef = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [capturing, setCapturing] = useState(false);

  const takePhoto = async () => {
    if (!cameraRef.current || capturing) return;
    setCapturing(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.8,
        exif: true,
        skipProcessing: false,
      });
      if (photo?.uri) setPhotoUri(photo.uri);
    } finally {
      setCapturing(false);
    }
  };

  const usePhoto = () => {
    if (!photoUri) return;
    useReceiptCaptureStore.getState().setPendingUri(photoUri);
    router.back();
  };

  // Permission still loading
  if (!permission) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  // Permission denied — explain and offer a way to grant it
  if (!permission.granted) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.deniedBox}>
          <Camera size={28} color={colors.textMuted} />
          <Text style={styles.deniedTitle}>CAMERA ACCESS NEEDED</Text>
          <Text style={styles.deniedText}>
            Allow camera access to photograph receipts and documents.
          </Text>
          <TouchableOpacity
            style={[styles.primaryBtn, styles.deniedBtn]}
            onPress={requestPermission}
            activeOpacity={0.8}
          >
            <Text style={styles.primaryBtnText}>GRANT CAMERA ACCESS</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.ghostBtn}
            onPress={() => router.back()}
            activeOpacity={0.8}
          >
            <Text style={styles.ghostBtnText}>GO BACK</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // Review the captured photo
  if (photoUri) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.topBar}>
          <Text style={styles.topBarTitle}>REVIEW RECEIPT</Text>
          <TouchableOpacity
            onPress={() => router.back()}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            accessibilityRole="button"
            accessibilityLabel="Close receipt review"
          >
            <X size={22} color={colors.textMuted} />
          </TouchableOpacity>
        </View>
        <Image source={{ uri: photoUri }} style={styles.preview} resizeMode="contain" />
        <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <TouchableOpacity
            style={styles.secondaryBtn}
            onPress={() => setPhotoUri(null)}
            activeOpacity={0.8}
          >
            <RotateCcw size={15} color={colors.primary} />
            <Text style={styles.secondaryBtnText}>RETAKE</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.primaryBtn} onPress={usePhoto} activeOpacity={0.8}>
            <Check size={15} color={colors.white} />
            <Text style={styles.primaryBtnText}>USE PHOTO</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // Live viewfinder
  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.topBar}>
        <Text style={styles.topBarTitle}>CAPTURE RECEIPT</Text>
        <TouchableOpacity
          onPress={() => router.back()}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          accessibilityRole="button"
          accessibilityLabel="Close camera"
        >
          <X size={22} color={colors.textMuted} />
        </TouchableOpacity>
      </View>
      <View style={styles.viewfinder}>
        <CameraView ref={cameraRef} style={styles.camera} facing="back" />
      </View>
      <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <TouchableOpacity
          style={[styles.shutter, capturing && styles.shutterBusy]}
          onPress={takePhoto}
          activeOpacity={0.8}
          disabled={capturing}
          accessibilityLabel="Capture photo"
        >
          {capturing ? (
            <ActivityIndicator size="small" color={colors.white} />
          ) : (
            <View style={styles.shutterInner} />
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 2,
    borderBottomColor: colors.borderStrong,
  },
  topBarTitle: {
    ...typography.monoPrimary.label,
    fontSize: 11,
    color: colors.textPrimary,
    letterSpacing: 1.2,
  },
  viewfinder: {
    flex: 1,
    margin: 16,
    borderRadius: radii.sharp,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    backgroundColor: colors.black,
  },
  camera: {
    flex: 1,
  },
  preview: {
    flex: 1,
    margin: 16,
    borderRadius: radii.sharp,
    backgroundColor: colors.black,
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
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: `${colors.primary}15`,
  },
  shutterBusy: {
    opacity: 0.6,
  },
  shutterInner: {
    width: 54,
    height: 54,
    borderRadius: radii.circle,
    backgroundColor: colors.primary,
  },
  primaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    paddingVertical: 12,
    borderRadius: radii.sharp,
  },
  primaryBtnText: {
    ...typography.monoPrimary.label,
    fontSize: 11,
    color: colors.white,
    fontWeight: '800',
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: `${colors.primary}15`,
    borderWidth: 1,
    borderColor: `${colors.primary}40`,
    paddingVertical: 12,
    borderRadius: radii.sharp,
  },
  secondaryBtnText: {
    ...typography.monoPrimary.label,
    fontSize: 11,
    color: colors.primary,
    fontWeight: '700',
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
    ...typography.monoPrimary.label,
    fontSize: 11,
    color: colors.textMuted,
  },
  deniedBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 32,
  },
  deniedTitle: {
    ...typography.monoPrimary.label,
    fontSize: 12,
    color: colors.textPrimary,
    marginTop: 8,
  },
  deniedText: {
    ...typography.body.sm,
    color: colors.textMuted,
    textAlign: 'center',
    marginBottom: 8,
  },
});
