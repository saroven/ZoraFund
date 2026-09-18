import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { WifiOff } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNetworkStore } from '../../store/networkStore';
import { useTheme } from '../../theme/useTheme';

export function OfflineBanner() {
  const { colors } = useTheme();
  const isConnected = useNetworkStore((state) => state.isConnected);
  const insets = useSafeAreaInsets();

  if (isConnected) {
    return null;
  }

  return (
    <View
      style={[
        styles.banner,
        {
          backgroundColor: colors.warning,
          // The banner sits above the navigator at the very top of the
          // screen, so it must clear the status bar / notch itself —
          // the root layout container is a plain View, not a SafeAreaView.
          paddingTop: insets.top + 6,
        },
      ]}
    >
      <WifiOff color={colors.textInverse} size={16} />
      {/* Only queued transactions actually sync; promising it for every change
          was false on the account, budget, goal, debt and recurring screens. */}
      <Text style={[styles.text, { color: colors.textInverse }]}>
        Offline — transactions will sync later; other edits need a connection
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    paddingBottom: 6,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  text: {
    fontSize: 12,
    fontWeight: '600',
    flexShrink: 1,
  },
});
