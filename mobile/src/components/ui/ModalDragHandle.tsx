import React, { useRef } from 'react';
import {
  Animated,
  Dimensions,
  PanResponder,
  type PanResponderInstance,
  StyleSheet,
  View,
} from 'react-native';
import { colors } from '../../theme/colors';

// Drag down this far (px) to dismiss, or flick down fast past the velocity threshold.
const DISMISS_DISTANCE = 100;
const DISMISS_VELOCITY = 0.9;
// Ignore tiny/diagonal movements so taps and horizontal swipes fall through.
const DRAG_ACTIVATION = 8;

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
      useNativeDriver: true,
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
            useNativeDriver: true,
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
  return (
    <View
      {...handlers}
      style={styles.touchZone}
      accessible
      accessibilityLabel="Drag down to close this screen"
    >
      <View style={styles.pill} />
    </View>
  );
}

const styles = StyleSheet.create({
  touchZone: {
    alignSelf: 'stretch',
    alignItems: 'center',
    paddingVertical: 10,
    marginTop: 2,
  },
  pill: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.borderStrong,
  },
});
