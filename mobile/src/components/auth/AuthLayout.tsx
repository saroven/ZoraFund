import type React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft } from 'lucide-react-native';
import { useTheme } from '../../theme/useTheme';
import { typography } from '../../theme/typography';
import { spacing } from '../../theme/tokens';

export interface AuthLayoutProps {
  children: React.ReactNode;
  title: string;
  subtitle: React.ReactNode;
  /** Shows a back row above the title when set. */
  backLabel?: string;
  onBack?: () => void;
  /** Shows the ZoraFund logo mark + wordmark above the title (login only). */
  showBrand?: boolean;
  /** Centers the header text and narrows/centers the column — used by the OTP screen. */
  centered?: boolean;
}

/**
 * Shared shell for the (auth) screens: keyboard-avoiding scroll container,
 * optional back row, optional brand row, and a title/subtitle header.
 * Mirrors FormModalShell's role for the create/edit modals.
 */
export function AuthLayout({
  children,
  title,
  subtitle,
  backLabel,
  onBack,
  showBrand,
  centered,
}: AuthLayoutProps) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 24}
      style={[styles.keyboardContainer, { backgroundColor: colors.background }]}
    >
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          centered && styles.scrollContentCentered,
          {
            paddingTop: Math.max(insets.top + (showBrand ? 20 : 16), showBrand ? 36 : 28),
            paddingBottom: Math.max(insets.bottom + 20, 40),
          },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        {backLabel ? (
          <TouchableOpacity
            style={[styles.backButton, centered && styles.backButtonCentered]}
            onPress={onBack}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityRole="button"
            accessibilityLabel={backLabel}
          >
            <ArrowLeft size={18} color={colors.textSecondary} />
            <Text style={[styles.backText, { color: colors.textSecondary }]}>{backLabel}</Text>
          </TouchableOpacity>
        ) : null}

        {showBrand ? (
          <View style={[styles.brandRow, centered && styles.brandRowCentered]}>
            <View style={[styles.logoMark, { backgroundColor: colors.primary }]}>
              <Text style={[styles.logoLetter, { color: colors.white }]}>Z</Text>
            </View>
            <Text style={[styles.wordmark, { color: colors.textPrimary }]}>ZoraFund</Text>
          </View>
        ) : null}

        <View style={centered ? styles.headerCentered : styles.header}>
          <Text style={[centered ? styles.titleCentered : styles.title, { color: colors.textPrimary }]}>
            {title}
          </Text>
          <Text style={[centered ? styles.subtitleCentered : styles.subtitle, { color: colors.textSecondary }]}>
            {subtitle}
          </Text>
        </View>

        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardContainer: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  scrollContentCentered: {
    maxWidth: 440,
    width: '100%',
    alignSelf: 'center',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: spacing.xl,
    alignSelf: 'flex-start',
  },
  backButtonCentered: {
    marginBottom: spacing.xl,
  },
  backText: {
    ...typography.body.xs,
    fontSize: 12,
    fontWeight: '600',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xl + 4,
  },
  brandRowCentered: {
    justifyContent: 'center',
  },
  logoMark: {
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 4,
  },
  logoLetter: {
    fontSize: 15,
    fontWeight: '800',
  },
  wordmark: {
    ...typography.body.bold,
    fontSize: 15,
    letterSpacing: -0.2,
  },
  header: {
    marginBottom: spacing.xl,
  },
  title: {
    ...typography.display.lg,
    marginBottom: 6,
  },
  subtitle: {
    ...typography.body.sm,
    fontSize: 13,
    lineHeight: 19,
  },
  headerCentered: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  titleCentered: {
    ...typography.display.lg,
    textAlign: 'center',
  },
  subtitleCentered: {
    ...typography.body.sm,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 19,
  },
});
