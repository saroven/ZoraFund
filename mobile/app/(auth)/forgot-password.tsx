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
import { colors } from '../../src/theme/colors';
import { radii } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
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
            message: res.message || 'Check your email for the 6-digit OTP code.',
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
      setFieldErrors({ code: 'Please enter the 6-digit OTP code.' });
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
      style={styles.keyboardContainer}
    >
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: Math.max(insets.top + 12, 24), paddingBottom: Math.max(insets.bottom + 16, 40) },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        {/* Top Back Nav */}
        <View style={styles.topNav}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => (step === 'reset' ? setStep('request') : router.back())}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <ArrowLeft size={20} color={colors.textPrimary} />
            <Text style={styles.backText}>
              {step === 'reset' ? 'BACK TO REQUEST' : 'BACK TO LOGIN'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Brand Header */}
        <View style={styles.brandHeader}>
          <View style={styles.logoBadge}>
            <KeyRound size={22} color={colors.textInverse} />
          </View>
          <View>
            <Text style={styles.appName}>ZoraFund</Text>
            <Text style={styles.tagText}>
              {step === 'request' ? '// ACCOUNT RECOVERY' : '// VERIFY OTP CODE'}
            </Text>
          </View>
        </View>

        {/* Page Intro */}
        <View style={styles.pageHeader}>
          <Text style={styles.pageTitle}>
            {step === 'request' ? 'Reset Password' : 'Enter 6-Digit Code'}
          </Text>
          <Text style={styles.pageSubtitle}>
            {step === 'request'
              ? 'Enter your registered email address and we will send a 6-digit verification code.'
              : `Enter the code sent to ${email} along with your new account password.`}
          </Text>
        </View>

        {/* Form Card */}
        <View style={styles.formCard}>
          {generalError ? (
            <View style={styles.errorBanner}>
              <AlertCircle size={15} color={colors.danger} />
              <Text style={styles.errorBannerText}>{generalError}</Text>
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
                title="SEND VERIFICATION CODE"
                onPress={handleRequestOtp}
                loading={forgotMutation.isPending}
                style={styles.submitButton}
              />
            </>
          ) : (
            <>
              <Text style={styles.inputLabel}>6-DIGIT VERIFICATION CODE</Text>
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
                <Text style={styles.errorText} accessibilityLiveRegion="polite">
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
                  <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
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
                  <TouchableOpacity onPress={() => setShowConfirmPassword(!showConfirmPassword)}>
                    {showConfirmPassword ? (
                      <EyeOff size={18} color={colors.textMuted} />
                    ) : (
                      <Eye size={18} color={colors.textMuted} />
                    )}
                  </TouchableOpacity>
                }
              />

              <Button
                title="UPDATE PASSWORD & SIGN IN"
                onPress={handleResetPassword}
                loading={resetMutation.isPending}
                style={styles.submitButton}
              />
            </>
          )}
        </View>

        {/* Back to Login Link */}
        <View style={styles.loginBox}>
          <Text style={styles.loginPrompt}>Remembered your password?</Text>
          <TouchableOpacity onPress={() => router.replace('/(auth)/login')}>
            <Text style={styles.loginLinkText}>SIGN IN NOW →</Text>
          </TouchableOpacity>
        </View>

        {/* Security Footer */}
        <View style={styles.trustBar}>
          <Shield size={11} color={colors.textMuted} />
          <Text style={styles.trustText}>Encrypted Verification Engine • Secure Recovery</Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
    paddingBottom: 40,
  },

  // ── Top Nav ────────────────────────────────────────────────────────
  topNav: {
    marginBottom: 20,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  backText: {
    ...typography.monoPrimary.tiny,
    color: colors.textMuted,
    fontSize: 10,
    letterSpacing: 1,
    fontWeight: '700',
  },

  // ── Brand Header ───────────────────────────────────────────────────
  brandHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 24,
  },
  logoBadge: {
    width: 42,
    height: 42,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: radii.sharp,
  },
  appName: {
    ...typography.display.md,
    color: colors.textPrimary,
    fontSize: 22,
  },
  tagText: {
    ...typography.monoPrimary.tiny,
    color: colors.primary,
    fontSize: 9.5,
    letterSpacing: 1,
    fontWeight: '700',
  },

  // ── Page Header ────────────────────────────────────────────────────
  pageHeader: {
    marginBottom: 22,
  },
  pageTitle: {
    ...typography.display.lg,
    color: colors.textPrimary,
    fontSize: 26,
    marginBottom: 4,
  },
  pageSubtitle: {
    ...typography.body.md,
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 18,
  },

  // ── Form Card ──────────────────────────────────────────────────────
  formCard: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    borderRadius: 2,
    padding: 22,
    marginBottom: 20,
  },
  inputLabel: {
    ...typography.monoPrimary.label,
    color: colors.textMuted,
    marginBottom: 6,
    letterSpacing: 1.2,
  },
  errorText: {
    ...typography.body.sm,
    color: colors.danger,
    marginTop: -4,
    marginBottom: 12,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: `${colors.danger}18`,
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: 2,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 16,
  },
  errorBannerText: {
    flex: 1,
    ...typography.body.sm,
    color: colors.danger,
    fontSize: 12,
    fontWeight: '600',
  },
  passwordWrapper: {
    position: 'relative',
  },
  eyeToggle: {
    position: 'absolute',
    right: 12,
    top: 38,
    zIndex: 10,
  },
  submitButton: {
    height: 48,
    marginTop: 8,
  },

  // ── Login Switch ────────────────────────────────────────────────────
  loginBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.sharp,
    paddingVertical: 14,
    marginBottom: 24,
  },
  loginPrompt: {
    ...typography.body.sm,
    color: colors.textMuted,
    fontSize: 13,
  },
  loginLinkText: {
    ...typography.monoPrimary.tiny,
    color: colors.primary,
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 1,
  },

  // ── Trust Footer ───────────────────────────────────────────────────
  trustBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  trustText: {
    ...typography.monoPrimary.tiny,
    color: colors.textMuted,
    fontSize: 9.5,
    letterSpacing: 0.5,
  },
});
