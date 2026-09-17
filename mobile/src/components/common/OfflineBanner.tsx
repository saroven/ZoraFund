import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { WifiOff } from 'lucide-react-native';
import { useNetworkStore } from '../../store/networkStore';
import { useTheme } from '../../theme/useTheme';

export function OfflineBanner() {
  const { colors } = useTheme();
  const isConnected = useNetworkStore((state) => state.isConnected);

  if (isConnected) {
    return null;
  }

  return (
    <View style={[styles.banner, { backgroundColor: colors.warning }]}>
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
    paddingVertical: 6,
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
