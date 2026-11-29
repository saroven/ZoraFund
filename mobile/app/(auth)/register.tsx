import { useState } from 'react';
import { View, Text, TouchableOpacity, Platform, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Eye, EyeOff } from 'lucide-react-native';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';
import { SearchableDropdown, type SearchableDropdownOption } from '../../src/components/ui/SearchableDropdown';
import { AuthLayout } from '../../src/components/auth/AuthLayout';
import { AuthBanner } from '../../src/components/auth/AuthBanner';
import { GoogleSignInButton } from '../../src/components/auth/GoogleSignInButton';
import { useRegister, useGoogleLogin } from '../../src/api/hooks/useAuth';
import { promptGoogleSignIn } from '../../src/services/googleAuth';
import { useToastStore } from '../../src/store/toastStore';
import { getErrorMessage, getFieldErrors } from '../../src/utils/errorMessage';
import { useTheme } from '../../src/theme/useTheme';
import { useTranslation } from '../../src/store/languageStore';
import { typography } from '../../src/theme/typography';
import { spacing } from '../../src/theme/tokens';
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
  const { colors } = useTheme();
  const { t } = useTranslation();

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
  const [googlePending, setGooglePending] = useState(false);

  const registerMutation = useRegister();
  const googleLoginMutation = useGoogleLogin();

  const handleGoogleRegister = async () => {
    if (googlePending || googleLoginMutation.isPending || registerMutation.isPending) return;
    setFieldErrors({});
    setGeneralError(null);
    setGooglePending(true);
    try {
      const result = await promptGoogleSignIn();
      if (!result) return;
      googleLoginMutation.mutate(
        {
          id_token: result.idToken,
          currency,
          timezone,
          device_name: `${Platform.OS === 'android' ? 'Android' : Platform.OS === 'ios' ? 'iOS' : 'Web'} Mobile App`,
        },
        {
          onSuccess: () => {
            setGeneralError(null);
            router.replace('/(tabs)');
          },
          onError: (error: unknown) => {
            const msg = getErrorMessage(error, 'Could not sign up with Google.');
            setGeneralError(msg);
            useToastStore.getState().showToast({
              type: 'error',
              title: 'Registration Error',
              message: msg,
            });
          },
        }
      );
    } catch (error: unknown) {
      setGeneralError(getErrorMessage(error, 'Could not sign up with Google.'));
    } finally {
      setGooglePending(false);
    }
  };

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
        onSuccess: (res) => {
          setGeneralError(null);
          const user = res?.data?.user as { email_verified_at?: string | null; is_email_verified?: boolean } | undefined;
          const isVerified = Boolean(user?.email_verified_at || user?.is_email_verified);
          if (isVerified) {
            router.replace('/(tabs)');
          } else {
            router.replace({
              pathname: '/(auth)/verify-email',
              params: { email: email.trim() },
            });
          }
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
    <AuthLayout
      title={t('auth.registerTitle')}
      subtitle={t('auth.registerSubtitle')}
      backLabel={t('auth.backToLogin')}
      onBack={() => router.back()}
      showBrand
    >
      {generalError ? <AuthBanner tone="error" message={generalError} /> : null}

      <Input
        label={t('auth.fullName')}
        placeholder="John Doe"
        value={name}
        onChangeText={setName}
        error={fieldErrors.name}
      />

      <Input
        label={t('auth.email')}
        placeholder="you@example.com"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
        error={fieldErrors.email}
      />

      <Input
        label={t('auth.password')}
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

      <GoogleSignInButton
        label="Sign up with Google"
        loading={googlePending || googleLoginMutation.isPending}
        disabled={registerMutation.isPending}
        onPress={handleGoogleRegister}
      />

      <View style={styles.loginRow}>
        <Text style={[styles.loginPrompt, { color: colors.textSecondary }]}>
          Already have an account?{' '}
        </Text>
        <TouchableOpacity onPress={() => router.push('/(auth)/login')}>
          <Text style={[styles.loginLinkText, { color: colors.primary }]}>Sign in</Text>
        </TouchableOpacity>
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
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
