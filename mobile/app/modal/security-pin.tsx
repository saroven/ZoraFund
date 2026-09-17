import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X, ShieldCheck } from 'lucide-react-native';
import { useSecurityStore } from '../../src/store/securityStore';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { useTheme } from '../../src/theme/useTheme';
import { typography } from '../../src/theme/typography';
import { useToastStore } from '../../src/store/toastStore';

export default function SecurityPinModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { hasPin, setUserPin } = useSecurityStore();

  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSave = async () => {
    setError(null);
    const trimmedPin = pin.trim();

    if (!trimmedPin) {
      await setUserPin(null);
      useToastStore.getState().showToast({
        type: 'info',
        title: 'PIN Removed',
        message: 'Security PIN code has been disabled.',
      });
      router.back();
      return;
    }

    if (!/^\d{4}$/.test(trimmedPin)) {
      setError('PIN must be exactly 4 numeric digits.');
      return;
    }

    if (trimmedPin !== confirmPin.trim()) {
      setError('PIN entries do not match.');
      return;
    }

    await setUserPin(trimmedPin);
    useToastStore.getState().showToast({
      type: 'success',
      title: 'PIN Saved',
      message: '4-digit Security PIN code enabled for app lock.',
    });
    router.back();
  };

  const handleRemove = async () => {
    useToastStore.getState().showConfirm({
      title: 'Remove Security PIN',
      message: 'Are you sure you want to disable 4-digit PIN lock?',
      confirmText: 'Remove PIN',
      isDestructive: true,
      onConfirm: async () => {
        await setUserPin(null);
        useToastStore.getState().showToast({
          type: 'info',
          title: 'PIN Removed',
          message: 'Security PIN has been disabled.',
        });
        router.back();
      },
    });
  };

  return (
    <ModalSheet style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}
      >
        <View style={[styles.header, { borderBottomColor: colors.borderSubtle }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
              {hasPin ? 'Update Security PIN' : 'Set Security PIN'}
            </Text>
            <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
              App lock & session privacy
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => router.back()}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel="Close modal"
          >
            <X size={20} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={[
            styles.form,
            { paddingBottom: Math.max(insets.bottom + 20, 32) },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.iconWrap}>
            <View
              style={[
                styles.iconCircle,
                { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
              ]}
            >
              <ShieldCheck size={28} color={colors.primary} />
            </View>
          </View>
          <Text style={[styles.desc, { color: colors.textMuted }]}>
            Set a 4-digit numeric PIN code to protect your ledger data when reopening ZoraFund.
          </Text>

          {error ? (
            <View
              style={[
                styles.errorBanner,
                { backgroundColor: `${colors.danger}15`, borderColor: `${colors.danger}40` },
              ]}
            >
              <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text>
            </View>
          ) : null}

          <Input
            label="4-Digit Security PIN"
            placeholder="••••"
            secureTextEntry
            keyboardType="number-pad"
            maxLength={4}
            value={pin}
            onChangeText={(txt) => {
              setPin(txt);
              setError(null);
            }}
            autoFocus
          />

          <Input
            label="Confirm 4-Digit PIN"
            placeholder="••••"
            secureTextEntry
            keyboardType="number-pad"
            maxLength={4}
            value={confirmPin}
            onChangeText={(txt) => {
              setConfirmPin(txt);
              setError(null);
            }}
          />

          <View style={styles.buttonStack}>
            <Button
              title={hasPin ? 'Update PIN' : 'Save PIN'}
              onPress={handleSave}
            />

            {hasPin ? (
              <Button
                title="Disable & Remove PIN"
                variant="danger"
                onPress={handleRemove}
              />
            ) : null}

            <Button title="Cancel" variant="outline" onPress={() => router.back()} />
          </View>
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
    paddingBottom: 60,
  },
  iconWrap: {
    alignItems: 'center',
    marginBottom: 12,
    marginTop: 8,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  desc: {
    ...typography.body.sm,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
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
  buttonStack: {
    marginTop: 12,
    gap: 10,
  },
});
