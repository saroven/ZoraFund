import type React from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { X } from 'lucide-react-native';
import { useTheme } from '../../theme/useTheme';
import { typography } from '../../theme/typography';
import { ModalSheet } from './ModalDragHandle';

export interface FormModalShellProps {
  title: string;
  subtitle: string;
  onClose: () => void;
  /** Shown instead of the form while an existing record is still loading in edit mode. */
  isLoading?: boolean;
  loadingText?: string;
  /** Usually `insets.bottom` from useSafeAreaInsets(). */
  insetsBottom: number;
  children: React.ReactNode;
  /** Sticky bar below the scroll area (submit/delete buttons) — omit to render nothing there. */
  footer?: React.ReactNode;
}

/**
 * The header + loading-state + scrollable-form wrapper shared identically by
 * account-form, budget-form, debt-form, goal-form, and recurring-form — same
 * title/subtitle/close-button header, same "loading existing record" state,
 * same KeyboardAvoidingView + ScrollView shell. Each screen supplies only its
 * own fields as children; the create/update/delete logic and field-specific
 * styling stay in the screen, this only owns the chrome around them.
 */
export function FormModalShell({
  title,
  subtitle,
  onClose,
  isLoading = false,
  loadingText = 'Loading...',
  insetsBottom,
  children,
  footer,
}: FormModalShellProps) {
  const { colors } = useTheme();

  return (
    <ModalSheet style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}
        style={{ flex: 1 }}
      >
        <View style={[styles.header, { borderBottomColor: colors.borderSubtle }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.headerTitle, { color: colors.textPrimary }]} numberOfLines={1}>
              {title}
            </Text>
            <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>{subtitle}</Text>
          </View>
          <TouchableOpacity
            onPress={onClose}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            style={styles.closeBtn}
            accessibilityRole="button"
            accessibilityLabel="Close modal"
          >
            <X size={20} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={[styles.loadingText, { color: colors.textMuted }]}>{loadingText}</Text>
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={[styles.form, { paddingBottom: footer ? 16 : Math.max(insetsBottom + 24, 40) }]}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>
        )}

        {footer && !isLoading ? (
          <View
            style={[
              styles.footer,
              { backgroundColor: colors.surface, borderTopColor: colors.borderSubtle, paddingBottom: Math.max(insetsBottom + 8, 14) },
            ]}
          >
            {footer}
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerTitle: {
    ...typography.heading.md,
    fontWeight: '700',
  },
  headerSubtitle: {
    ...typography.body.xs,
    fontSize: 12,
    marginTop: 2,
  },
  closeBtn: {
    padding: 4,
  },
  loadingContainer: {
    paddingVertical: 60,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    ...typography.body.sm,
    fontSize: 13,
  },
  form: {
    padding: 16,
    gap: 4,
  },
  footer: {
    paddingHorizontal: 18,
    paddingTop: 12,
    borderTopWidth: 1,
    gap: 8,
  },
});
