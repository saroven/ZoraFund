import type React from 'react';
import { useRef } from 'react';
import {
  Animated,
  Dimensions,
  PanResponder,
  Platform,
  type PanResponderInstance,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme/useTheme';

// Drag down this far (px) to dismiss, or flick down fast past the velocity threshold.
const DISMISS_DISTANCE = 100;
const DISMISS_VELOCITY = 0.9;
// Ignore tiny/diagonal movements so taps and horizontal swipes fall through.
const DRAG_ACTIVATION = 8;
// react-native-web has no native animated module — using the native driver
// there logs "useNativeDriver is not supported..." on every gesture.
const USE_NATIVE_DRIVER = Platform.OS !== 'web';

/**
 * Hook that drives pull-down-to-close for expo-router modal screens.
 *
 * Attach `handleResponders` to <ModalDragHandle/> and `sheetStyle` to the
 * screen's root Animated.View. Dragging the handle slides the whole sheet
 * down; releasing past the threshold (or flicking) fires `onClose`
 * (normally `() => router.back()`), otherwise the sheet springs back.
 *
 * The gesture only activates for downward-dominant drags starting on the
 * handle, so ScrollViews and form inputs below are unaffected. No extra
 * dependencies — built on PanResponder.
 */
export function useSheetDragToClose(onClose: () => void): {
  sheetStyle: { transform: [{ translateY: Animated.Value }] };
  handleResponders: PanResponderInstance['panHandlers'];
} {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const firedRef = useRef(false);
  const dragY = useRef(new Animated.Value(0)).current;

  const finishClose = () => {
    // Guard against double-fire (e.g. release + terminate, or a concurrent
    // native iOS swipe-dismiss unmounting the screen mid-gesture).
    if (firedRef.current) return;
    firedRef.current = true;
    onCloseRef.current();
  };

  const snapBack = () => {
    Animated.spring(dragY, {
      toValue: 0,
      useNativeDriver: USE_NATIVE_DRIVER,
      tension: 260,
      friction: 26,
    }).start();
  };

  const responders = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gesture) =>
        gesture.dy > DRAG_ACTIVATION && Math.abs(gesture.dy) > Math.abs(gesture.dx),
      onPanResponderMove: (_, gesture) => {
        if (gesture.dy > 0) {
          dragY.setValue(gesture.dy);
        }
      },
      onPanResponderRelease: (_, gesture) => {
        if (gesture.dy > DISMISS_DISTANCE || (gesture.vy > DISMISS_VELOCITY && gesture.dy > 20)) {
          Animated.timing(dragY, {
            toValue: Dimensions.get('window').height,
            duration: 180,
            useNativeDriver: USE_NATIVE_DRIVER,
          }).start(({ finished }) => {
            if (finished) finishClose();
          });
        } else {
          snapBack();
        }
      },
      onPanResponderTerminate: snapBack,
    })
  ).current;

  return {
    sheetStyle: { transform: [{ translateY: dragY }] },
    handleResponders: responders.panHandlers,
  };
}

interface ModalDragHandleProps {
  handlers: PanResponderInstance['panHandlers'];
}

/**
 * Bottom-sheet grabber pill with a generous touch zone.
 * Drop-in replacement for `<View style={styles.handle} />`.
 */
export function ModalDragHandle({ handlers }: ModalDragHandleProps) {
  const { colors } = useTheme();
  return (
    <View
      {...handlers}
      style={{
        alignSelf: 'stretch',
        alignItems: 'center',
        paddingVertical: 10,
        marginTop: 2,
      }}
      accessible
      accessibilityLabel="Drag down to close this screen"
    >
      <View
        style={{
          width: 40,
          height: 4,
          borderRadius: 2,
          backgroundColor: colors.borderSubtle,
        }}
      />
    </View>
  );
}

interface ModalSheetProps {
  children: React.ReactNode;
  /** Outer sheet style — pass the screen's `styles.container`. */
  style?: StyleProp<ViewStyle>;
  /** Defaults to `router.back()`. */
  onClose?: () => void;
}

/**
 * Pull-down-to-close sheet wrapper for expo-router modal screens.
 *
 * Renders an Animated.View that slides with the drag handle and its own
 * <ModalDragHandle/>, so screens don't wire the hook themselves:
 *
 *   return (
 *     <ModalSheet style={styles.container}>
 *       <KeyboardAvoidingView behavior={...} style={{ flex: 1 }}>
 *         ...content (remove the old `<View style={styles.handle} />`)...
 *       </KeyboardAvoidingView>
 *     </ModalSheet>
 *   );
 *
 * The gesture only activates for downward-dominant drags starting on the
 * handle, so ScrollViews and form inputs inside are unaffected.
 */
export function ModalSheet({ children, style, onClose }: ModalSheetProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { sheetStyle, handleResponders } = useSheetDragToClose(
    onClose ?? (() => router.back())
  );
  return (
    <Animated.View style={[{ flex: 1, paddingTop: insets.top }, sheetStyle, style]}>
      <ModalDragHandle handlers={handleResponders} />
      {children}
    </Animated.View>
  );
}
