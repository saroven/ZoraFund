import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useSyncProgressStore } from '../../store/syncProgressStore';
import { useTheme } from '../../theme/useTheme';
import { typography } from '../../theme/typography';

/**
 * Full-screen progress UI shown while the app pulls the user's entire history
 * on first login. Blocks navigation into (tabs) until sync_meta.bootstrap_complete = 'true'.
 */
export function BootstrapScreen() {
  const { colors } = useTheme();
  const phase = useSyncProgressStore((s) => s.phase);
  const entities = useSyncProgressStore((s) => s.entities);
  const received = useSyncProgressStore((s) => s.bootstrapReceived);
  const error = useSyncProgressStore((s) => s.lastError);

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ActivityIndicator size="large" color={colors.brandPrimary} />
      <Text style={[styles.title, { color: colors.textPrimary }]}>Preparing your data</Text>
      <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
        {phase === 'bootstrap' ? 'Downloading your complete history…' : 'Almost done…'}
      </Text>
      <Text style={[styles.counter, { color: colors.textPrimary }]}>{received} records</Text>
      <View style={styles.list}>
        {entities.map((e) => (
          <Text key={e.entity} style={[styles.item, { color: colors.textSecondary }]}>
            {e.entity}: {e.received}
          </Text>
        ))}
      </View>
      {error ? (
        <Text style={[styles.error, { color: colors.danger }]}>{error}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  title: {
    ...typography.heading.md,
    marginTop: 24,
  },
  subtitle: {
    ...typography.body.md,
    marginTop: 8,
  },
  counter: {
    ...typography.heading.lg,
    marginTop: 24,
  },
  list: {
    marginTop: 16,
    alignItems: 'center',
  },
  item: {
    ...typography.body.sm,
    marginTop: 2,
  },
  error: {
    ...typography.body.sm,
    marginTop: 24,
    textAlign: 'center',
  },
});
