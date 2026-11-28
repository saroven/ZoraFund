import { useState } from 'react';
import { View, Text, TouchableOpacity, Platform, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Eye, EyeOff } from 'lucide-react-native';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';
import { OtpInput } from '../../src/components/ui/OtpInput';
import { AuthLayout } from '../../src/components/auth/AuthLayout';
import { AuthBanner } from '../../src/components/auth/AuthBanner';
import { useForgotPassword, useResetPassword } from '../../src/api/hooks/useAuth';
import { useToastStore } from '../../src/store/toastStore';
import { getErrorMessage, getFieldErrors } from '../../src/utils/errorMessage';
import { useTheme } from '../../src/theme/useTheme';
import { useTranslation } from '../../src/store/languageStore';
import { typography } from '../../src/theme/typography';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { t } = useTranslation();

  const [step, setStep] = useState<'request' | 'reset'>('request');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);

  const forgotMutation = useForgotPassword();
  const resetMutation = useResetPassword();

  const handleRequestOtp = () => {
    if (forgotMutation.isPending) return;
    setFieldErrors({});
    setGeneralError(null);

    if (!email.trim()) {
      setFieldErrors({ email: 'Please enter your account email.' });
      return;
    }

    forgotMutation.mutate(
      { email: email.trim() },
      {
        onSuccess: (res) => {
          useToastStore.getState().showToast({
            type: 'success',
            title: 'Code Sent',
            message: res.message || 'Check your email for the 6-digit verification code.',
          });
          if (res.data?.dev_otp) {
            setCode(res.data.dev_otp);
          }
          setStep('reset');
        },
        onError: (err: unknown) => {
          const msg = getErrorMessage(err, 'Could not send reset code.');
          setGeneralError(msg);
          useToastStore.getState().showToast({
            type: 'error',
            title: 'Request Failed',
            message: msg,
          });
        },
      }
    );
  };

  const handleResetPassword = () => {
    if (resetMutation.isPending) return;
    setFieldErrors({});
    setGeneralError(null);

    if (code.length !== 6) {
      setFieldErrors({ code: 'Please enter the 6-digit verification code.' });
      return;
    }
    if (password.length < 8) {
      setFieldErrors({ password: 'Password must be at least 8 characters.' });
      return;
    }
    if (password !== passwordConfirmation) {
      setFieldErrors({ password_confirmation: 'Passwords do not match.' });
      return;
    }

    resetMutation.mutate(
      {
        email: email.trim(),
        code: code.trim(),
        password,
        password_confirmation: passwordConfirmation,
        device_name: `${Platform.OS === 'android' ? 'Android' : 'iOS'} Mobile App`,
      },
      {
        onSuccess: () => {
          useToastStore.getState().showConfirm({
            title: 'Password Reset Successful',
            message: 'Your password has been updated. Please sign in with your new credentials.',
            confirmText: 'Sign In Now',
            cancelText: 'Later',
            onConfirm: () => router.replace('/(auth)/login'),
          });
        },
        onError: (err: unknown) => {
          const fieldErrors = getFieldErrors(err);
          if (fieldErrors) {
            setFieldErrors(fieldErrors);
          }
          const msg = getErrorMessage(err, 'Invalid verification code or password.');
          setGeneralError(msg);
          useToastStore.getState().showToast({
            type: 'error',
            title: 'Reset Failed',
            message: msg,
          });
        },
      }
    );
  };

  return (
    <AuthLayout
      title={step === 'request' ? t('auth.forgotTitle') : 'Enter 6-digit code'}
      subtitle={
        step === 'request'
          ? t('auth.forgotSubtitle')
          : `We sent a code to ${email}. Enter it below with your new password.`
      }
      backLabel={step === 'reset' ? 'Back to request' : t('auth.backToLogin')}
      onBack={() => (step === 'reset' ? setStep('request') : router.back())}
      showBrand
    >
      {generalError ? <AuthBanner tone="error" message={generalError} /> : null}

      {step === 'request' ? (
        <>
          <Input
            label={t('auth.email')}
            placeholder="you@example.com"
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
            error={fieldErrors.email}
          />

          <Button
            title="Send Verification Code"
            onPress={handleRequestOtp}
            loading={forgotMutation.isPending}
            style={styles.submitButton}
          />
        </>
      ) : (
        <>
          <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
            6-Digit Verification Code
          </Text>
          <OtpInput
            value={code}
            onChange={(next) => {
              setCode(next);
              if (fieldErrors.code) {
                setFieldErrors((prev) => ({ ...prev, code: '' }));
              }
            }}
            error={Boolean(fieldErrors.code)}
            autoFocus
          />
          {fieldErrors.code ? (
            <Text style={[styles.errorText, { color: colors.danger }]} accessibilityLiveRegion="polite">
              {fieldErrors.code}
            </Text>
          ) : null}

          <Input
            label="New Password"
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
            label="Confirm New Password"
            placeholder="Re-type new password"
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

          <Button
            title="Update Password & Sign In"
            onPress={handleResetPassword}
            loading={resetMutation.isPending}
            style={styles.submitButton}
          />
        </>
      )}

      <View style={styles.loginRow}>
        <Text style={[styles.loginPrompt, { color: colors.textSecondary }]}>
          Remembered your password?{' '}
        </Text>
        <TouchableOpacity onPress={() => router.replace('/(auth)/login')}>
          <Text style={[styles.loginLinkText, { color: colors.primary }]}>Sign in</Text>
        </TouchableOpacity>
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  inputLabel: {
    ...typography.body.xs,
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8,
  },
  errorText: {
    ...typography.body.xs,
    fontSize: 11,
    marginTop: 4,
    marginBottom: 12,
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
