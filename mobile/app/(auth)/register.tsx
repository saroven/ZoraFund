import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, AlertCircle, Eye, EyeOff } from 'lucide-react-native';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';
import { SearchableDropdown, type SearchableDropdownOption } from '../../src/components/ui/SearchableDropdown';
import { useRegister } from '../../src/api/hooks/useAuth';
import { useToastStore } from '../../src/store/toastStore';
import { getErrorMessage, getFieldErrors } from '../../src/utils/errorMessage';
import { useTheme } from '../../src/theme/useTheme';
import { typography } from '../../src/theme/typography';
import { radii, spacing, borderWidth } from '../../src/theme/tokens';
import { getGroupedCurrencies } from '../../src/utils/currency';
import { getGroupedTimezones } from '../../src/utils/timezones';
import type { Schemas } from '../../src/api/client';

const CURRENCY_REGION_ORDER = ['South Asia', 'Americas', 'Europe', 'East & Southeast Asia', 'Middle East', 'Africa', 'Oceania'];
const CURRENCY_OPTIONS: SearchableDropdownOption[] = (() => {
  const grouped = getGroupedCurrencies();
  return CURRENCY_REGION_ORDER.filter((r) => grouped[r]).flatMap((region) =>
    grouped[region].map((cfg) => ({ id: cfg.code, label: cfg.code, sublabel: cfg.name, symbol: cfg.symbol, group: region }))
  );
})();

const TIMEZONE_OPTIONS: SearchableDropdownOption[] = (() => {
  const grouped = getGroupedTimezones();
  return Object.keys(grouped).sort().flatMap((region) =>
    grouped[region].map((tz) => ({ id: tz.id, label: tz.label, sublabel: tz.offsetLabel, group: region }))
  );
})();

function detectTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Dhaka';
  } catch {
    return 'Asia/Dhaka';
  }
}

export default function RegisterScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [currency, setCurrency] = useState('BDT');
  const [timezone, setTimezone] = useState(detectTimezone);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);

  const registerMutation = useRegister();

  const handleRegister = () => {
    if (registerMutation.isPending) return;
    setFieldErrors({});
    setGeneralError(null);

    if (!name.trim()) {
      setFieldErrors((prev) => ({ ...prev, name: 'Full name is required.' }));
      return;
    }
    if (!email.trim()) {
      setFieldErrors((prev) => ({ ...prev, email: 'Email address is required.' }));
      return;
    }
    if (password.length < 8) {
      setFieldErrors((prev) => ({ ...prev, password: 'Password must be at least 8 characters.' }));
      return;
    }
    if (password !== passwordConfirmation) {
      setFieldErrors((prev) => ({ ...prev, password_confirmation: 'Passwords do not match.' }));
      return;
    }

    const payload: Schemas['RegisterRequest'] & { timezone?: string } = {
      name: name.trim(),
      email: email.trim(),
      password,
      password_confirmation: passwordConfirmation,
      currency,
      timezone,
      device_name: `${Platform.OS === 'android' ? 'Android' : Platform.OS === 'ios' ? 'iOS' : 'Web'} Mobile App`,
    };

    registerMutation.mutate(
      payload,
      {
        onSuccess: () => {
          setGeneralError(null);
          router.replace({
            pathname: '/(auth)/verify-email',
            params: { email: email.trim() },
          });
        },
        onError: (error: unknown) => {
          const fieldErrors = getFieldErrors(error);
          if (fieldErrors) {
            setFieldErrors(fieldErrors);
          }
          const msg = getErrorMessage(error, 'Could not register account.');
          setGeneralError(msg);
          useToastStore.getState().showToast({
            type: 'error',
            title: 'Registration Error',
            message: msg,
          });
        },
      }
    );
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 24}
      style={[styles.keyboardContainer, { backgroundColor: colors.background }]}
    >
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: Math.max(insets.top + 16, 28),
            paddingBottom: Math.max(insets.bottom + 20, 40),
          },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          accessibilityRole="button"
          accessibilityLabel="Back to sign in"
        >
          <ArrowLeft size={18} color={colors.textSecondary} />
          <Text style={[styles.backText, { color: colors.textSecondary }]}>Back to sign in</Text>
        </TouchableOpacity>

        <Text style={[styles.pageTitle, { color: colors.textPrimary }]}>Create account</Text>
        <Text style={[styles.pageSubtitle, { color: colors.textSecondary }]}>
          Track net worth, budgets, and cash flow — offline and synced.
        </Text>

        {generalError ? (
          <View style={[styles.errorBanner, { backgroundColor: `${colors.danger}15`, borderColor: `${colors.danger}40` }]}>
            <AlertCircle size={15} color={colors.danger} />
            <Text style={[styles.errorBannerText, { color: colors.danger }]}>{generalError}</Text>
          </View>
        ) : null}

        <Input
          label="Full Name"
          placeholder="John Doe"
          value={name}
          onChangeText={setName}
          error={fieldErrors.name}
        />

        <Input
          label="Email Address"
          placeholder="you@example.com"
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
          error={fieldErrors.email}
        />

        <Input
          label="Password"
          placeholder="Minimum 8 characters"
          secureTextEntry={!showPassword}
          value={password}
          onChangeText={setPassword}
          error={fieldErrors.password}
          rightAccessory={
            <TouchableOpacity
              onPress={() => setShowPassword(!showPassword)}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              accessibilityRole="button"
              accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? (
                <EyeOff size={18} color={colors.textMuted} />
              ) : (
                <Eye size={18} color={colors.textMuted} />
              )}
            </TouchableOpacity>
          }
        />

        <Input
          label="Confirm Password"
          placeholder="Re-type password"
          secureTextEntry={!showConfirmPassword}
          value={passwordConfirmation}
          onChangeText={setPasswordConfirmation}
          error={fieldErrors.password_confirmation}
          rightAccessory={
            <TouchableOpacity
              onPress={() => setShowConfirmPassword(!showConfirmPassword)}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              accessibilityRole="button"
              accessibilityLabel={showConfirmPassword ? 'Hide password' : 'Show password'}
            >
              {showConfirmPassword ? (
                <EyeOff size={18} color={colors.textMuted} />
              ) : (
                <Eye size={18} color={colors.textMuted} />
              )}
            </TouchableOpacity>
          }
        />

        <SearchableDropdown
          label="Primary Currency"
          value={currency}
          options={CURRENCY_OPTIONS}
          onChange={setCurrency}
          modalTitle="Select currency"
          searchPlaceholder="Search currency..."
          groupOrder={CURRENCY_REGION_ORDER}
          containerStyle={styles.currencyField}
        />

        <SearchableDropdown
          label="Timezone"
          value={timezone}
          options={TIMEZONE_OPTIONS}
          onChange={setTimezone}
          modalTitle="Select timezone"
          searchPlaceholder="Search city or region..."
          containerStyle={styles.currencyField}
        />

        <Button
          title="Create Account"
          onPress={handleRegister}
          loading={registerMutation.isPending}
          style={styles.submitButton}
        />

        <View style={styles.loginRow}>
          <Text style={[styles.loginPrompt, { color: colors.textSecondary }]}>
            Already have an account?{' '}
          </Text>
          <TouchableOpacity onPress={() => router.push('/(auth)/login')}>
            <Text style={[styles.loginLinkText, { color: colors.primary }]}>Sign in</Text>
          </TouchableOpacity>
        </View>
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
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: spacing.xl,
    alignSelf: 'flex-start',
  },
  backText: {
    ...typography.body.xs,
    fontSize: 12,
    fontWeight: '600',
  },
  pageTitle: {
    ...typography.heading.xl,
    marginBottom: 6,
  },
  pageSubtitle: {
    ...typography.body.sm,
    fontSize: 13,
    lineHeight: 18,
    marginBottom: spacing.xl,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: borderWidth.hairline,
    borderRadius: radii.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 16,
  },
  errorBannerText: {
    flex: 1,
    ...typography.body.xs,
    fontSize: 12,
    fontWeight: '600',
  },
  currencyField: {
    marginBottom: spacing.sm,
  },
  submitButton: {
    height: 48,
    marginTop: 8,
  },
  loginRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 28,
  },
  loginPrompt: {
    ...typography.body.sm,
    fontSize: 13,
  },
  loginLinkText: {
    ...typography.body.sm,
    fontSize: 13,
    fontWeight: '700',
  },
});
