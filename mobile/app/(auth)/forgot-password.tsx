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
import { ArrowLeft, KeyRound, AlertCircle, Eye, EyeOff, Shield } from 'lucide-react-native';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';
import { OtpInput } from '../../src/components/ui/OtpInput';
import { useForgotPassword, useResetPassword } from '../../src/api/hooks/useAuth';
import { useToastStore } from '../../src/store/toastStore';
import { getErrorMessage, getFieldErrors } from '../../src/utils/errorMessage';
import { useTheme } from '../../src/theme/useTheme';
import { typography } from '../../src/theme/typography';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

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
        {/* Top Back Nav */}
        <View style={styles.topNav}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => (step === 'reset' ? setStep('request') : router.back())}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityRole="button"
            accessibilityLabel={step === 'reset' ? 'Back to request' : 'Back to sign in'}
          >
            <ArrowLeft size={18} color={colors.textSecondary} />
            <Text style={[styles.backText, { color: colors.textSecondary }]}>
              {step === 'reset' ? 'Back to request' : 'Back to sign in'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Brand Header */}
        <View style={styles.brandHeader}>
          <View style={[styles.logoBadge, { backgroundColor: colors.primary }]}>
            <KeyRound size={20} color={colors.white} />
          </View>
          <View>
            <Text style={[styles.appName, { color: colors.textPrimary }]}>ZoraFund</Text>
            <Text style={[styles.tagText, { color: colors.textSecondary }]}>
              {step === 'request' ? 'Account Recovery' : 'Code Verification'}
            </Text>
          </View>
        </View>

        {/* Page Intro */}
        <View style={styles.pageHeader}>
          <Text style={[styles.pageTitle, { color: colors.textPrimary }]}>
            {step === 'request' ? 'Reset password' : 'Enter 6-digit code'}
          </Text>
          <Text style={[styles.pageSubtitle, { color: colors.textSecondary }]}>
            {step === 'request'
              ? 'Enter your registered email address to receive a one-time verification code.'
              : `Enter the code sent to ${email} along with your new account password.`}
          </Text>
        </View>

        {/* Form Card */}
        <View
          style={[
            styles.formCard,
            { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
          ]}
        >
          {generalError ? (
            <View
              style={[
                styles.errorBanner,
                { backgroundColor: `${colors.danger}15`, borderColor: `${colors.danger}40` },
              ]}
            >
              <AlertCircle size={15} color={colors.danger} />
              <Text style={[styles.errorBannerText, { color: colors.danger }]}>{generalError}</Text>
            </View>
          ) : null}

          {step === 'request' ? (
            <>
              <Input
                label="Account Email"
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
                <Text
                  style={[styles.errorText, { color: colors.danger }]}
                  accessibilityLiveRegion="polite"
                >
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
        </View>

        {/* Back to Login Link */}
        <View
          style={[
            styles.loginBox,
            { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
          ]}
        >
          <Text style={[styles.loginPrompt, { color: colors.textSecondary }]}>
            Remembered your password?
          </Text>
          <TouchableOpacity onPress={() => router.replace('/(auth)/login')}>
            <Text style={[styles.loginLinkText, { color: colors.primary }]}>Sign in</Text>
          </TouchableOpacity>
        </View>

        {/* Security Footer */}
        <View style={styles.trustBar}>
          <Shield size={12} color={colors.textMuted} />
          <Text style={[styles.trustText, { color: colors.textMuted }]}>
            Encrypted verification • Secure recovery
          </Text>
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
  topNav: {
    marginBottom: 16,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  backText: {
    ...typography.body.xs,
    fontSize: 12,
    fontWeight: '600',
  },
  brandHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 20,
  },
  logoBadge: {
    width: 38,
    height: 38,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
  },
  appName: {
    fontSize: 19,
    fontWeight: '700',
  },
  tagText: {
    fontSize: 11,
    marginTop: 1,
  },
  pageHeader: {
    marginBottom: 20,
  },
  pageTitle: {
    ...typography.heading.lg,
    fontSize: 25,
    fontWeight: '700',
    marginBottom: 4,
  },
  pageSubtitle: {
    ...typography.body.sm,
    fontSize: 13,
    lineHeight: 18,
  },
  formCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 20,
    marginBottom: 18,
  },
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
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 8,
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
  submitButton: {
    height: 48,
    marginTop: 8,
  },
  loginBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 14,
    marginBottom: 20,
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
  trustBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  trustText: {
    ...typography.body.xs,
    fontSize: 11,
  },
});
