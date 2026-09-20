import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CheckCircle2, Circle, ArrowRight, X } from 'lucide-react-native';
import { useTheme } from '../../theme/useTheme';
import { typography } from '../../theme/typography';
import { Routes } from '../../navigation/routes';

export const ONBOARDING_DISMISSED_KEY = 'zorafund_onboarding_dismissed';

export interface OnboardingChecklistViewProps {
  accountsCount: number;
  transactionsCount: number;
  isDismissed?: boolean;
  onDismiss?: () => void;
  onAddAccount?: () => void;
  onRecordTransaction?: () => void;
}

export function OnboardingChecklistView({
  accountsCount,
  transactionsCount,
  isDismissed = false,
  onDismiss,
  onAddAccount,
  onRecordTransaction,
}: OnboardingChecklistViewProps) {
  const { colors } = useTheme();

  const step1Done = accountsCount > 0;
  const step2Done = transactionsCount > 0;

  if (isDismissed || (step1Done && step2Done)) {
    return null;
  }

  const completedCount = (step1Done ? 1 : 0) + (step2Done ? 1 : 0);

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          borderColor: colors.borderSubtle,
        },
      ]}
      accessibilityLabel="Getting started checklist"
    >
      {/* Header */}
      <View style={styles.headerRow}>
        <View style={styles.titleContainer}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>
            Getting Started
          </Text>
          <View
            style={[
              styles.badge,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.borderSubtle,
              },
            ]}
          >
            <Text style={[styles.badgeText, { color: colors.textSecondary }]}>
              {completedCount} of 2
            </Text>
          </View>
        </View>

        {onDismiss ? (
          <TouchableOpacity
            onPress={onDismiss}
            style={styles.dismissButton}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityLabel="Dismiss checklist"
            accessibilityRole="button"
          >
            <X size={14} color={colors.textMuted} />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Step 1 */}
      <TouchableOpacity
        style={[
          styles.stepRow,
          { borderBottomColor: colors.borderSubtle },
          step1Done && styles.stepRowDone,
        ]}
        onPress={step1Done ? undefined : onAddAccount}
        disabled={step1Done}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel={`Step 1: Add your primary account. ${step1Done ? 'Completed' : 'Tap to add'}`}
      >
        <View style={styles.stepLeading}>
          {step1Done ? (
            <CheckCircle2 size={16} color={colors.income} strokeWidth={2.2} />
          ) : (
            <Circle size={16} color={colors.textMuted} strokeWidth={1.8} />
          )}
          <Text
            style={[
              styles.stepText,
              { color: step1Done ? colors.textMuted : colors.textPrimary },
              step1Done && styles.stepTextDone,
            ]}
          >
            Add your primary account
          </Text>
        </View>

        {!step1Done && (
          <View style={styles.actionArrow}>
            <Text style={[styles.actionText, { color: colors.textSecondary }]}>Add</Text>
            <ArrowRight size={13} color={colors.textSecondary} />
          </View>
        )}
      </TouchableOpacity>

      {/* Step 2 */}
      <TouchableOpacity
        style={[styles.stepRow, { borderBottomWidth: 0 }, step2Done && styles.stepRowDone]}
        onPress={step2Done ? undefined : onRecordTransaction}
        disabled={step2Done}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel={`Step 2: Record your first transaction. ${step2Done ? 'Completed' : 'Tap to record'}`}
      >
        <View style={styles.stepLeading}>
          {step2Done ? (
            <CheckCircle2 size={16} color={colors.income} strokeWidth={2.2} />
          ) : (
            <Circle size={16} color={colors.textMuted} strokeWidth={1.8} />
          )}
          <Text
            style={[
              styles.stepText,
              { color: step2Done ? colors.textMuted : colors.textPrimary },
              step2Done && styles.stepTextDone,
            ]}
          >
            Record your first transaction
          </Text>
        </View>

        {!step2Done && (
          <View style={styles.actionArrow}>
            <Text style={[styles.actionText, { color: colors.textSecondary }]}>Record</Text>
            <ArrowRight size={13} color={colors.textSecondary} />
          </View>
        )}
      </TouchableOpacity>
    </View>
  );
}

export function OnboardingChecklist({
  accountsCount,
  transactionsCount,
}: {
  accountsCount: number;
  transactionsCount: number;
}) {
  const router = useRouter();
  const [isDismissed, setIsDismissed] = useState<boolean | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(ONBOARDING_DISMISSED_KEY)
      .then((val) => setIsDismissed(val === 'true'))
      .catch(() => setIsDismissed(false));
  }, []);

  if (isDismissed === null || isDismissed) {
    return null;
  }

  const handleDismiss = async () => {
    setIsDismissed(true);
    try {
      await AsyncStorage.setItem(ONBOARDING_DISMISSED_KEY, 'true');
    } catch {
      // ignore
    }
  };

  return (
    <OnboardingChecklistView
      accountsCount={accountsCount}
      transactionsCount={transactionsCount}
      isDismissed={isDismissed}
      onDismiss={handleDismiss}
      onAddAccount={() => router.push(Routes.modalAccountForm)}
      onRecordTransaction={() => router.push(Routes.modalAddTransaction)}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 14,
    marginBottom: 16,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    ...typography.display.md,
    fontSize: 14,
    fontWeight: '600',
  },
  badge: {
    borderWidth: 1,
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  badgeText: {
    ...typography.body.sm,
    fontSize: 11,
    fontWeight: '500',
  },
  dismissButton: {
    padding: 4,
  },
  stepRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 9,
    borderBottomWidth: 1,
  },
  stepRowDone: {
    opacity: 0.7,
  },
  stepLeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  stepText: {
    ...typography.body.md,
    fontSize: 13,
  },
  stepTextDone: {
    textDecorationLine: 'line-through',
  },
  actionArrow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  actionText: {
    ...typography.body.sm,
    fontSize: 12,
    fontWeight: '500',
  },
});
