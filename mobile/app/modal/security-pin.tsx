import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { X, KeyRound, ShieldCheck } from 'lucide-react-native';
import { useSecurityStore } from '../../src/store/securityStore';
import { Input } from '../../src/components/ui/Input';
import { HeaderTag } from '../../src/components/ui/HeaderTag';
import { Button } from '../../src/components/ui/Button';
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { colors } from '../../src/theme/colors';
import { typography } from '../../src/theme/typography';

export default function SecurityPinModal() {
  const router = useRouter();
  const { userPin, setUserPin } = useSecurityStore();

  const [pin, setPin] = useState(userPin || '');
  const [confirmPin, setConfirmPin] = useState(userPin || '');
  const [error, setError] = useState<string | null>(null);

  const handleSave = async () => {
    setError(null);
    const trimmedPin = pin.trim();

    if (!trimmedPin) {
      await setUserPin(null);
      Alert.alert('PIN Removed', 'Security PIN code has been disabled.');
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
    Alert.alert('PIN Saved', '4-digit Security PIN code enabled for app lock.');
    router.back();
  };

  const handleRemove = async () => {
    Alert.alert(
      'Remove Security PIN',
      'Are you sure you want to disable 4-digit PIN lock?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove PIN',
          style: 'destructive',
          onPress: async () => {
            await setUserPin(null);
            Alert.alert('PIN Removed', 'Security PIN has been disabled.');
            router.back();
          },
        },
      ]
    );
  };

  return (
    <ModalSheet style={styles.container}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
      <View style={styles.header}>
        <View>
          <HeaderTag label="SECURITY & PRIVACY" />
          <Text style={styles.headerTitle}>{userPin ? 'Update Security PIN' : 'Set Security PIN'}</Text>
        </View>
        <TouchableOpacity onPress={() => router.back()} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <X size={22} color={colors.textMuted} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
        <View style={styles.iconWrap}>
          <KeyRound size={36} color={colors.primary} />
        </View>
        <Text style={styles.desc}>
          Set a 4-digit numeric PIN code to protect your personal financial records when opening or resuming ZoraFund.
        </Text>

        {error ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <Input
          label="4-Digit Security PIN"
          placeholder="••••"
          secureTextEntry
          keyboardType="numeric"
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
          keyboardType="numeric"
          maxLength={4}
          value={confirmPin}
          onChangeText={(txt) => {
            setConfirmPin(txt);
            setError(null);
          }}
        />

        <Button
          title={userPin ? 'UPDATE SECURITY PIN' : 'SAVE SECURITY PIN'}
          onPress={handleSave}
          style={{ marginTop: 8 }}
        />

        {userPin ? (
          <Button
            title="DISABLE & REMOVE PIN"
            variant="danger"
            onPress={handleRemove}
            style={{ marginTop: 8 }}
          />
        ) : null}

        <Button title="CANCEL" variant="outline" onPress={() => router.back()} style={{ marginTop: 8 }} />
      </ScrollView>
      </KeyboardAvoidingView>
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 2,
    borderBottomColor: colors.border,
  },
  headerSubtitle: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: colors.primary,
    marginBottom: 2,
  },
  headerTitle: {
    ...typography.heading.lg,
    color: colors.textPrimary,
  },
  form: {
    padding: 20,
    paddingBottom: 60,
  },
  iconWrap: {
    alignItems: 'center',
    marginBottom: 12,
  },
  desc: {
    ...typography.body.sm,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
  },
  errorBanner: {
    backgroundColor: `${colors.danger}15`,
    borderWidth: 1,
    borderColor: `${colors.danger}40`,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 2,
    marginBottom: 14,
  },
  errorText: {
    ...typography.monoPrimary.tiny,
    color: colors.danger,
    textAlign: 'center',
  },
});
