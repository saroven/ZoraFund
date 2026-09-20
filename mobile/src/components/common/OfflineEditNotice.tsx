import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { WifiOff } from 'lucide-react-native';
import { useNetworkStore } from '../../store/networkStore';
import { useTheme } from '../../theme/useTheme';
import { typography } from '../../theme/typography';

/**
 * Offline notice for forms whose edits cannot be queued.
 *
 * Only new transactions survive being offline — every other entity goes
 * straight to the network. Saying so before the form is filled in is kinder
 * than letting someone complete it and fail on submit.
 */
export function OfflineEditNotice({ message }: { message?: string }) {
  const { colors } = useTheme();
  const isConnected = useNetworkStore((state) => state.isConnected);

  if (isConnected) return null;

  return (
    <View
      style={[
        styles.notice,
        { backgroundColor: `${colors.warning}14`, borderColor: `${colors.warning}55` },
      ]}
      accessibilityRole="alert"
    >
      <WifiOff size={15} color={colors.warning} />
      <Text style={[styles.text, { color: colors.warning }]}>
        {message ?? 'Saving this needs a connection. Your existing records stay readable offline.'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  text: {
    ...typography.body.sm,
    fontSize: 12,
    fontWeight: '500',
    flex: 1,
  },
});
