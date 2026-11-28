import { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TextInput,
  Pressable,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X, Delete, AlertTriangle } from 'lucide-react-native';
import { useSecurityStore } from '../../src/store/securityStore';
import { Button } from '../../src/components/ui/Button';
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { useTheme } from '../../src/theme/useTheme';
import { useTranslation } from '../../src/store/languageStore';
import { typography } from '../../src/theme/typography';
import { useToastStore } from '../../src/store/toastStore';

const PIN_LENGTH = 4;

export default function SecurityPinModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { t } = useTranslation();
  const { hasPin, setUserPin, verifyPin } = useSecurityStore();
  const inputRef = useRef<TextInput>(null);

  const [phase, setPhase] = useState<'verify' | 'set'>(hasPin ? 'verify' : 'set');
  const [step, setStep] = useState<1 | 2>(1);
  const [firstPin, setFirstPin] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const focusInput = () => inputRef.current?.focus();

  const handleVerifyText = async (text: string) => {
    const digits = text.replace(/\D/g, '').slice(0, PIN_LENGTH);
    setPin(digits);
    setError(null);
    if (digits.length < PIN_LENGTH || checking) return;
    setChecking(true);
    try {
      const ok = await verifyPin(digits);
      if (ok) {
        setPin('');
        setPhase('set');
      } else {
        const locked = (useSecurityStore.getState().pinLockedUntil ?? 0) > Date.now();
        setError(locked ? 'Too many wrong attempts. Try again later.' : 'Incorrect PIN. Try again.');
        setPin('');
      }
    } finally {
      setChecking(false);
    }
  };

  const handleSetText = async (text: string) => {
    const digits = text.replace(/\D/g, '').slice(0, PIN_LENGTH);
    setPin(digits);
    setError(null);
    if (digits.length < PIN_LENGTH) return;

    if (step === 1) {
      setFirstPin(digits);
      setPin('');
      setStep(2);
      return;
    }

    if (digits !== firstPin) {
      setError('PINs do not match. Enter a new PIN.');
      setFirstPin('');
      setPin('');
      setStep(1);
      return;
    }

    await setUserPin(digits);
    useToastStore.getState().showToast({
      type: 'success',
      title: 'PIN Saved',
      message: '4-digit Security PIN code enabled for app lock.',
    });
    router.back();
  };

  const handleBackToStep1 = () => {
    setFirstPin('');
    setPin('');
    setError(null);
    setStep(1);
    focusInput();
  };

  const handleRemove = async () => {
    await setUserPin(null);
    useToastStore.getState().showToast({
      type: 'info',
      title: 'PIN Removed',
      message: 'Security PIN has been disabled.',
    });
    router.back();
  };

  const title =
    phase === 'verify' ? 'Confirm Current PIN' : hasPin ? 'Update Security PIN' : 'Set Security PIN';
  const subtitle =
    phase === 'verify'
      ? 'Verify your identity to continue'
      : step === 1
        ? 'Choose a 4-digit code'
        : 'Enter the same code again';

  return (
    <ModalSheet style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}
      >
        <View style={[styles.header, { borderBottomColor: colors.borderSubtle }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>{phase === 'set' ? t('utility.pinTitle') : title}</Text>
            <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>{subtitle}</Text>
          </View>
          <TouchableOpacity
            onPress={() => router.back()}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            accessibilityRole="button"
            accessibilityLabel="Close modal"
          >
            <X size={22} color={colors.textMuted} />
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={[
            styles.form,
            { paddingBottom: Math.max(insets.bottom + 20, 32) },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          {phase === 'set' && (
            <View style={styles.stepRow}>
              <View style={[styles.stepDot, { backgroundColor: colors.primary }]} />
              <View
                style={[
                  styles.stepDot,
                  { backgroundColor: step === 2 ? colors.primary : colors.borderStrong },
                ]}
              />
            </View>
          )}

          <Pressable
            style={styles.pinRow}
            onPress={focusInput}
            accessibilityRole="button"
            accessibilityLabel={phase === 'verify' ? 'Enter current 4-digit PIN' : 'Enter 4-digit PIN'}
          >
            {Array.from({ length: PIN_LENGTH }).map((_, i) => {
              const filled = i < pin.length;
              return (
                <View
                  key={i}
                  style={[
                    styles.pinBox,
                    {
                      borderColor: filled ? colors.primary : colors.borderStrong,
                      backgroundColor: colors.surface,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.pinDot,
                      { backgroundColor: filled ? colors.primary : 'transparent' },
                    ]}
                  />
                </View>
              );
            })}
          </Pressable>

          <TextInput
            ref={inputRef}
            value={pin}
            onChangeText={(t) => {
              if (phase === 'verify') void handleVerifyText(t);
              else void handleSetText(t);
            }}
            keyboardType="number-pad"
            maxLength={PIN_LENGTH}
            secureTextEntry
            autoFocus
            caretHidden
            contextMenuHidden
            selectTextOnFocus={false}
            style={styles.hiddenInput}
            accessibilityLabel="PIN entry"
          />

          {error ? (
            <View
              style={[
                styles.errorBanner,
                { backgroundColor: `${colors.danger}15`, borderColor: `${colors.danger}40` },
              ]}
            >
              <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text>
            </View>
          ) : phase === 'set' ? (
            <Text style={[styles.hint, { color: colors.textMuted }]}>
              {step === 2 ? 'Codes must match to continue' : 'You will confirm it on the next step'}
            </Text>
          ) : null}

          {phase === 'set' && (
            <View
              style={[
                styles.warnBanner,
                { backgroundColor: `${colors.warning}12`, borderColor: `${colors.warning}45` },
              ]}
            >
              <AlertTriangle size={14} color={colors.warning} />
              <Text style={[styles.warnText, { color: colors.textSecondary }]}>
                Remember this PIN. After 10 wrong attempts you are logged out and must sign in
                again to set a new one.
              </Text>
            </View>
          )}

          <View style={styles.buttonStack}>
            {phase === 'set' && step === 2 && (
              <Button title="Re-enter PIN" variant="outline" onPress={handleBackToStep1} />
            )}
            {phase === 'set' && hasPin && (
              <Button
                title="Disable & Remove PIN"
                variant="danger"
                icon={<Delete size={14} color={colors.danger} />}
                onPress={() => void handleRemove()}
              />
            )}
            <Button title="Cancel" variant="outline" onPress={() => router.back()} />
          </View>

          <Text style={[styles.footnote, { color: colors.textMuted }]}>
            Stored hashed on this device only — never sent to any server.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  headerTitle: {
    ...typography.heading.md,
    fontSize: 18,
    fontWeight: '700',
  },
  headerSubtitle: {
    ...typography.body.xs,
    fontSize: 12,
    marginTop: 2,
  },
  form: {
    padding: 20,
  },
  stepRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginBottom: 20,
  },
  stepDot: {
    width: 24,
    height: 4,
    borderRadius: 2,
  },
  pinRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    marginBottom: 16,
  },
  pinBox: {
    width: 58,
    height: 66,
    borderRadius: 8,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  hiddenInput: {
    position: 'absolute',
    opacity: 0,
    width: 1,
    height: 1,
  },
  errorBanner: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    marginBottom: 14,
  },
  errorText: {
    ...typography.body.xs,
    fontSize: 12,
    textAlign: 'center',
  },
  hint: {
    ...typography.body.xs,
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 4,
  },
  warnBanner: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'flex-start',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 10,
  },
  warnText: {
    ...typography.body.xs,
    fontSize: 12,
    lineHeight: 17,
    flex: 1,
  },
  buttonStack: {
    marginTop: 16,
    gap: 10,
  },
  footnote: {
    ...typography.body.xs,
    fontSize: 11,
    textAlign: 'center',
    marginTop: 18,
    lineHeight: 16,
  },
});
