import { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Platform,
  AppState,
} from 'react-native';
import { Fingerprint, Lock, Settings, Delete } from 'lucide-react-native';
import { useSecurityStore } from '../../store/securityStore';
import { useTheme } from '../../theme/useTheme';
import { radii } from '../../theme/tokens';
import { typography } from '../../theme/typography';

export function AppLockScreen() {
  const { colors } = useTheme();
  const { isAppLocked, isBiometricsEnabled, isBiometricsSupported, isAuthenticating, hasPin, pinLockedUntil, authenticateWithBiometrics, verifyPin, unlockApp } = useSecurityStore();
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);
  const promptTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const verifying = useRef(false);
  const locked = pinLockedUntil !== null && Date.now() < pinLockedUntil;

  useEffect(() => {
    if (!isAppLocked || !isBiometricsEnabled || Platform.OS === 'web') return;

    const prompt = () => {
      // Only prompt when foregrounded: firing authenticateAsync while the
      // app is still transitioning (background/inactive) resolves silently
      // and the scanner never opens.
      if (AppState.currentState !== 'active') return;
      if (promptTimer.current) clearTimeout(promptTimer.current);
      // Small delay lets the OS finish the resume transition + sensor init.
      promptTimer.current = setTimeout(() => {
        authenticateWithBiometrics().catch(() => {});
      }, 450);
    };

    prompt();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') prompt();
    });

    return () => {
      if (promptTimer.current) clearTimeout(promptTimer.current);
      if (clearTimer.current) clearTimeout(clearTimer.current);
      sub.remove();
    };
  }, [isAppLocked, isBiometricsEnabled]);

  if (!isAppLocked) return null;

  const handleKeyPress = async (num: string) => {
    if (pinInput.length >= 4 || verifying.current || locked) return;
    const nextPin = pinInput + num;
    setPinInput(nextPin);
    setPinError(false);

    if (nextPin.length === 4) {
      verifying.current = true;
      // Let the 4th dot paint before verifyPin's hashing work starts.
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      const ok = await verifyPin(nextPin).catch(() => false);
      verifying.current = false;
      if (ok) {
        setPinInput('');
      } else {
        setPinError(true);
        if (clearTimer.current) clearTimeout(clearTimer.current);
        clearTimer.current = setTimeout(() => setPinInput(''), 400);
      }
    }
  };

  const handleBackspace = () => {
    setPinInput((prev) => prev.slice(0, -1));
    setPinError(false);
  };

  return (
    <Modal visible={isAppLocked} animationType="fade" transparent={false}>
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        {/* Brand header */}
        <View style={styles.brandRow}>
          <View style={[styles.logoMark, { backgroundColor: colors.textPrimary }]}>
            <Text style={[styles.logoLetter, { color: colors.background }]}>Z</Text>
          </View>
          <Text style={[styles.appName, { color: colors.textPrimary }]}>ZoraFund</Text>
        </View>

        <View
          style={[
            styles.lockBadge,
            { backgroundColor: `${colors.primary}15`, borderColor: colors.primary },
          ]}
        >
          <Lock size={20} color={colors.primary} />
          <Text style={[styles.lockBadgeText, { color: colors.primary }]}>Secure session locked</Text>
        </View>

        <Text style={[styles.title, { color: colors.textPrimary }]}>Authentication Required</Text>
        <Text style={[styles.subtitle, { color: colors.textMuted }]}>Confirm your identity to access financial records</Text>

        {hasPin ? (
          <View style={styles.pinSection}>
            <View style={styles.pinDotsRow}>
              {[0, 1, 2, 3].map((idx) => (
                <View
                  key={idx}
                  style={[
                    styles.pinDot,
                    { borderColor: colors.borderSubtle, backgroundColor: colors.surface },
                    pinInput.length > idx && { backgroundColor: colors.primary, borderColor: colors.primary },
                    pinError && { backgroundColor: colors.danger, borderColor: colors.danger },
                  ]}
                />
              ))}
            </View>
            {/* `locked` alone must show a message: the lockout now survives a
                restart, but pinError does not — otherwise the keypad would
                silently ignore every tap with nothing on screen to explain it. */}
            {(pinError || locked) && (
              <Text style={[styles.errorText, { color: colors.danger }]}>
                {locked ? 'Too many attempts — try again soon' : 'Incorrect PIN — try again'}
              </Text>
            )}

            {/* Keypad */}
            <View style={styles.keypadGrid}>
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                <TouchableOpacity
                  key={digit}
                  style={[
                    styles.keypadBtn,
                    { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
                  ]}
                  onPress={() => handleKeyPress(digit)}
                  activeOpacity={0.7}
                  accessibilityRole="button"
                  accessibilityLabel={digit}
                >
                  <Text style={[styles.keypadText, { color: colors.textPrimary }]}>{digit}</Text>
                </TouchableOpacity>
              ))}
              <View style={styles.keypadBtnPlaceholder} />
              <TouchableOpacity
                style={[
                  styles.keypadBtn,
                  { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
                ]}
                onPress={() => handleKeyPress('0')}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="0"
              >
                <Text style={[styles.keypadText, { color: colors.textPrimary }]}>0</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.keypadBtn,
                  { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
                ]}
                onPress={handleBackspace}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="Delete last digit"
              >
                <Delete size={20} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>
          </View>
        ) : null}

        {/* Biometric trigger button — only when the user enabled it */}
        {isBiometricsEnabled && isBiometricsSupported ? (
          <TouchableOpacity
            style={[
              styles.unlockBtn,
              { backgroundColor: colors.primary, borderColor: colors.primaryDark },
              isAuthenticating && styles.unlockBtnDisabled,
            ]}
            onPress={() => {
              authenticateWithBiometrics().catch(() => {});
            }}
            activeOpacity={0.8}
            disabled={isAuthenticating}
          >
            <Fingerprint size={20} color={colors.textInverse} />
            <Text style={[styles.unlockBtnText, { color: colors.textInverse }]}>
              {isAuthenticating ? 'Waiting for scanner…' : 'Unlock with biometrics'}
            </Text>
          </TouchableOpacity>
        ) : null}

        {/* Dev override for local testing */}
        {__DEV__ && (
          <TouchableOpacity style={styles.devUnlockBtn} onPress={unlockApp}>
            <Settings size={12} color={colors.textMuted} />
            <Text style={[styles.devUnlockText, { color: colors.textMuted }]}>Dev override — unlock app</Text>
          </TouchableOpacity>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 28,
  },
  logoMark: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: radii.md,
  },
  logoLetter: {
    ...typography.display.md,
    fontSize: 20,
  },
  appName: {
    ...typography.display.md,
    fontSize: 22,
  },
  lockBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    borderRadius: radii.pill,
    marginBottom: 12,
  },
  lockBadgeText: {
    ...typography.body.sm,
    fontSize: 11,
    fontWeight: '600',
  },
  title: {
    ...typography.heading.lg,
    marginBottom: 4,
  },
  subtitle: {
    ...typography.body.sm,
    textAlign: 'center',
    marginBottom: 24,
  },
  pinSection: {
    alignItems: 'center',
    marginBottom: 20,
  },
  pinDotsRow: {
    flexDirection: 'row',
    gap: 14,
    marginBottom: 16,
  },
  pinDot: {
    width: 14,
    height: 14,
    borderRadius: radii.circle,
    borderWidth: 2,
  },
  errorText: {
    ...typography.body.sm,
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 16,
  },
  keypadGrid: {
    width: 240,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  keypadBtn: {
    width: 68,
    height: 54,
    borderWidth: 1,
    borderRadius: radii.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  keypadBtnPlaceholder: {
    width: 68,
    height: 54,
  },
  keypadText: {
    ...typography.display.md,
    fontSize: 20,
  },
  unlockBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: radii.md,
    borderWidth: 1,
    marginTop: 12,
  },
  unlockBtnText: {
    ...typography.body.sm,
    fontSize: 12,
    fontWeight: '700',
  },
  unlockBtnDisabled: {
    opacity: 0.6,
  },
  devUnlockBtn: {
    marginTop: 20,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  devUnlockText: {
    ...typography.body.sm,
    fontSize: 10,
  },
});
