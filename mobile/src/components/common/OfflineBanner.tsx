import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { WifiOff } from 'lucide-react-native';
import { useNetworkStore } from '../../store/networkStore';
import { colors } from '../../theme/colors';

export function OfflineBanner() {
  const isConnected = useNetworkStore((state) => state.isConnected);

  if (isConnected) {
    return null;
  }

  return (
    <View style={styles.banner}>
      <WifiOff color={colors.white} size={16} />
      <Text style={styles.text}>Offline Mode: Changes will sync when reconnected</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: colors.warning,
    paddingVertical: 6,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  text: {
    color: colors.textInverse,
    fontSize: 12,
    fontWeight: '700',
  },
});
