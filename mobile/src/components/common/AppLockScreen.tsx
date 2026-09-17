import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Alert,
  Platform,
  AppState,
} from 'react-native';
import { Shield, Fingerprint, Lock, KeyRound, Settings, Delete } from 'lucide-react-native';
import { useSecurityStore } from '../../store/securityStore';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';
import { typography } from '../../theme/typography';

export function AppLockScreen() {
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
      <View style={styles.container}>
        {/* Brand header */}
        <View style={styles.brandRow}>
          <View style={styles.logoMark}>
            <Text style={styles.logoLetter}>Z</Text>
          </View>
          <Text style={styles.appName}>ZoraFund</Text>
        </View>

        <View style={styles.lockBadge}>
          <Lock size={20} color={colors.primary} />
          <Text style={styles.lockBadgeText}>SECURE SESSION LOCKED</Text>
        </View>

        <Text style={styles.title}>Authentication Required</Text>
        <Text style={styles.subtitle}>Confirm your identity to access financial records</Text>

        {hasPin ? (
          <View style={styles.pinSection}>
            <View style={styles.pinDotsRow}>
              {[0, 1, 2, 3].map((idx) => (
                <View
                  key={idx}
                  style={[
                    styles.pinDot,
                    pinInput.length > idx && styles.pinDotFilled,
                    pinError && styles.pinDotError,
                  ]}
                />
              ))}
            </View>
            {pinError && (
              <Text style={styles.errorText}>
                {locked ? 'TOO MANY ATTEMPTS — TRY AGAIN SOON' : 'INCORRECT PIN — TRY AGAIN'}
              </Text>
            )}

            {/* Keypad */}
            <View style={styles.keypadGrid}>
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                <TouchableOpacity
                  key={digit}
                  style={styles.keypadBtn}
                  onPress={() => handleKeyPress(digit)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.keypadText}>{digit}</Text>
                </TouchableOpacity>
              ))}
              <View style={styles.keypadBtnPlaceholder} />
              <TouchableOpacity
                style={styles.keypadBtn}
                onPress={() => handleKeyPress('0')}
                activeOpacity={0.7}
              >
                <Text style={styles.keypadText}>0</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.keypadBtn}
                onPress={handleBackspace}
                activeOpacity={0.7}
              >
                <Delete size={20} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>
          </View>
        ) : null}

        {/* Biometric trigger button — only when the user enabled it */}
        {isBiometricsEnabled && isBiometricsSupported ? (
          <TouchableOpacity
            style={[styles.unlockBtn, isAuthenticating && styles.unlockBtnDisabled]}
            onPress={() => {
              authenticateWithBiometrics().catch(() => {});
            }}
            activeOpacity={0.8}
            disabled={isAuthenticating}
          >
            <Fingerprint size={20} color={colors.textInverse} />
            <Text style={styles.unlockBtnText}>
              {isAuthenticating ? 'WAITING FOR SCANNER…' : 'UNLOCK WITH BIOMETRICS'}
            </Text>
          </TouchableOpacity>
        ) : null}

        {/* Dev override for local testing */}
        {__DEV__ && (
          <TouchableOpacity style={styles.devUnlockBtn} onPress={unlockApp}>
            <Settings size={12} color={colors.textMuted} />
            <Text style={styles.devUnlockText}>DEV OVERRIDE — UNLOCK APP</Text>
          </TouchableOpacity>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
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
    backgroundColor: colors.textPrimary,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 2,
  },
  logoLetter: {
    ...typography.display.md,
    color: colors.background,
    fontSize: 20,
  },
  appName: {
    ...typography.display.md,
    color: colors.textPrimary,
    fontSize: 22,
  },
  lockBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: `${colors.primary}15`,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 2,
    marginBottom: 12,
  },
  lockBadgeText: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: colors.primary,
  },
  title: {
    ...typography.heading.lg,
    color: colors.textPrimary,
    marginBottom: 4,
  },
  subtitle: {
    ...typography.body.sm,
    color: colors.textMuted,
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
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
  },
  pinDotFilled: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  pinDotError: {
    backgroundColor: colors.danger,
    borderColor: colors.danger,
  },
  errorText: {
    ...typography.monoPrimary.tiny,
    color: colors.danger,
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
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    borderRadius: 2,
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
    color: colors.textPrimary,
  },
  unlockBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 2,
    borderWidth: 1.5,
    borderColor: colors.primaryDark,
    marginTop: 12,
  },
  unlockBtnText: {
    ...typography.monoPrimary.label,
    color: colors.textInverse,
    fontSize: 11,
    letterSpacing: 1,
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
    ...typography.monoPrimary.tiny,
    color: colors.textMuted,
    letterSpacing: 0.8,
  },
});
