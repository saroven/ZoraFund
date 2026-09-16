import React, { useState } from 'react';
import { View, Text, Modal, StyleSheet, Linking } from 'react-native';
import { AlertTriangle } from 'lucide-react-native';
import { Button } from '../ui/Button';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';

const ALLOWED_HOSTS = ['play.google.com', 'apps.apple.com', 'zorafund.com'];
const FALLBACK_URL = 'https://zorafund.com';

/**
 * Mandatory-update gate. Rendered directly — never via `Alert.alert` — so
 * the `Alert` polyfill (`utils/alertPolyfill`) cannot downgrade it to a
 * dismissible toast. Non-dismissable: no cancel, Android back is ignored.
 */
export function sanitizeUpdateUrl(rawUrl: string | null | undefined): string {
  try {
    if (!rawUrl) return FALLBACK_URL;
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return FALLBACK_URL;
    const hostOk = ALLOWED_HOSTS.some(
      (h) => parsed.hostname === h || parsed.hostname.endsWith(`.${h}`)
    );
    return hostOk ? rawUrl : FALLBACK_URL;
  } catch {
    return FALLBACK_URL;
  }
}

export function ForceUpdateModal({ url }: { url: string | null }) {
  const [opening, setOpening] = useState(false);
  const safeUrl = sanitizeUpdateUrl(url);

  const handleUpdate = async () => {
    if (opening) return;
    setOpening(true);
    try {
      const canOpen = await Linking.canOpenURL(safeUrl);
      if (canOpen) await Linking.openURL(safeUrl);
    } catch {
      // Store listing unavailable — stay on the gate; user retries.
    } finally {
      setOpening(false);
    }
  };

  return (
    <Modal
      transparent
      animationType="fade"
      visible={url !== null}
      onRequestClose={() => {}}
      accessibilityViewIsModal
    >
      <View style={styles.overlay}>
        <View
          style={styles.card}
          accessibilityRole="alert"
          accessibilityLabel="Update required. A mandatory update is required to continue using ZoraFund."
        >
          <View style={styles.headerRow}>
            <View style={styles.iconBox}>
              <AlertTriangle size={20} color={colors.warning} />
            </View>
            <Text style={styles.title}>UPDATE REQUIRED</Text>
          </View>
          <Text style={styles.message}>
            A mandatory update is required to continue using ZoraFund. Please update to the latest
            version.
          </Text>
          <Button
            title={opening ? 'OPENING…' : 'UPDATE NOW'}
            onPress={handleUpdate}
            loading={opening}
            style={{ width: '100%' }}
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    borderRadius: 2,
    padding: 20,
    gap: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 2,
    backgroundColor: `${colors.warning}20`,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    ...typography.monoPrimary.label,
    color: colors.warning,
    fontSize: 13,
    flex: 1,
  },
  message: {
    ...typography.body.md,
    color: colors.textPrimary,
  },
});
