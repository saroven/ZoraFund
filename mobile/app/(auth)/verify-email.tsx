import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Mail, CheckCircle2, AlertCircle, ArrowLeft, RefreshCw, ShieldCheck } from 'lucide-react-native';
import { useAuthStore } from '../../src/store/authStore';
import { useVerifyEmail, useResendVerification } from '../../src/api/hooks/useAuth';
import { useTheme } from '../../src/theme/useTheme';
import { typography } from '../../src/theme/typography';
import { OtpInput } from '../../src/components/ui/OtpInput';
import { getErrorMessage } from '../../src/utils/errorMessage';

export default function VerifyEmailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const params = useLocalSearchParams<{ email?: string }>();
  const storeUser = useAuthStore((state) => state.user);
  const refreshProfile = useAuthStore((state) => state.refreshProfile);

  const targetEmail = params.email || storeUser?.email || 'user@example.com';

  const [code, setCode] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);

  const verifyMutation = useVerifyEmail();
  const resendMutation = useResendVerification();

  // Check if user is already verified
  useEffect(() => {
    if (storeUser?.email_verified_at) {
      router.replace('/(tabs)');
    }
  }, [storeUser?.email_verified_at]);

  // Cooldown countdown timer effect
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const handleVerify = (providedCode?: string) => {
    if (verifyMutation.isPending) return;
    const fullCode = (providedCode || code).trim();
    if (fullCode.length < 6) {
      setErrorMessage('Please enter the full 6-digit verification code.');
      return;
    }

    setErrorMessage('');
    setSuccessMessage('');

    verifyMutation.mutate(fullCode, {
      onSuccess: () => {
        setSuccessMessage('Email verified successfully. Redirecting...');
        setTimeout(() => {
          router.replace('/(tabs)');
        }, 600);
      },
      onError: (err: unknown) => {
        setErrorMessage(getErrorMessage(err, 'Verification failed. Please check the code and try again.'));
      },
    });
  };

  const handleResend = () => {
    if (resendCooldown > 0 || resendMutation.isPending) return;

    setErrorMessage('');
    setSuccessMessage('');

    resendMutation.mutate(undefined, {
      onSuccess: (res: { data?: unknown }) => {
        setResendCooldown(60);
        let msg = `A new verification code has been sent to ${targetEmail}.`;
        const devOtp =
          res?.data && typeof res.data === 'object' && 'dev_otp' in res.data
            ? String((res.data as { dev_otp?: unknown }).dev_otp ?? '')
            : '';
        if (devOtp) {
          msg += ` (Dev OTP: ${devOtp})`;
        }
        setSuccessMessage(msg);
      },
      onError: (err: unknown) => {
        setErrorMessage(getErrorMessage(err, 'Failed to resend code. Please try again later.'));
      },
    });
  };

  const handleCheckStatus = async () => {
    setErrorMessage('');
    setSuccessMessage('');
    try {
      await refreshProfile();
      const currentUser = useAuthStore.getState().user;
      if (currentUser?.email_verified_at) {
        setSuccessMessage('Email is verified. Redirecting...');
        setTimeout(() => router.replace('/(tabs)'), 500);
      } else {
        setErrorMessage('Email is not verified yet. Please enter the 6-digit code.');
      }
    } catch {
      setErrorMessage('Failed to check status. Please try again.');
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 24}
    >
      <ScrollView
        contentContainerStyle={[
          styles.scrollContainer,
          {
            paddingTop: Math.max(insets.top + 16, 28),
            paddingBottom: Math.max(insets.bottom + 20, 36),
          },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          accessibilityLabel="Back to sign in"
          accessibilityRole="button"
        >
          <ArrowLeft size={18} color={colors.textSecondary} />
          <Text style={[styles.backButtonText, { color: colors.textSecondary }]}>Back to sign in</Text>
        </TouchableOpacity>

        {/* Brand Emblem & Title Header */}
        <View style={styles.headerContainer}>
          <View
            style={[
              styles.logoBadge,
              { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
            ]}
          >
            <Text style={[styles.logoText, { color: colors.primary }]}>Z</Text>
          </View>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Verify your email</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Enter the 6-digit verification code sent to{'\n'}
            <Text style={[styles.emailHighlight, { color: colors.textPrimary }]}>{targetEmail}</Text>
          </Text>
        </View>

        {/* Card */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
          ]}
        >
          {/* Status Banners */}
          {errorMessage ? (
            <View
              style={[
                styles.errorBox,
                { backgroundColor: `${colors.danger}15`, borderColor: `${colors.danger}40` },
              ]}
            >
              <AlertCircle size={16} color={colors.danger} style={{ marginTop: 2 }} />
              <Text style={[styles.errorText, { color: colors.danger }]}>{errorMessage}</Text>
            </View>
          ) : null}

          {successMessage ? (
            <View
              style={[
                styles.successBox,
                { backgroundColor: `${colors.primary}15`, borderColor: `${colors.primary}40` },
              ]}
            >
              <CheckCircle2 size={16} color={colors.primary} style={{ marginTop: 2 }} />
              <Text style={[styles.successText, { color: colors.primary }]}>{successMessage}</Text>
            </View>
          ) : null}

          {/* 6-Digit OTP Boxes */}
          <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
            6-Digit Verification Code
          </Text>
          <OtpInput
            value={code}
            onChange={(next) => {
              setCode(next);
              setErrorMessage('');
              setSuccessMessage('');
            }}
            onComplete={(fullCode) => handleVerify(fullCode)}
            error={Boolean(errorMessage)}
            disabled={verifyMutation.isPending}
            autoFocus
          />

          {/* Verification CTA */}
          <TouchableOpacity
            style={[
              styles.submitButton,
              { backgroundColor: colors.primary, borderColor: colors.primary },
              verifyMutation.isPending && styles.buttonDisabled,
            ]}
            onPress={() => handleVerify()}
            disabled={verifyMutation.isPending}
            activeOpacity={0.85}
          >
            {verifyMutation.isPending ? (
              <ActivityIndicator color={colors.white} size="small" />
            ) : (
              <View style={styles.submitButtonContent}>
                <ShieldCheck size={16} color={colors.white} />
                <Text style={[styles.submitButtonText, { color: colors.white }]}>Verify & Continue</Text>
              </View>
            )}
          </TouchableOpacity>

          {/* Resend Cooldown & Check Link */}
          <View style={styles.resendRow}>
            <Text style={[styles.resendLabel, { color: colors.textSecondary }]}>
              Didn't receive the code?{' '}
            </Text>
            <TouchableOpacity
              onPress={handleResend}
              disabled={resendCooldown > 0 || resendMutation.isPending}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
            >
              {resendMutation.isPending ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <RefreshCw size={12} color={resendCooldown > 0 ? colors.textMuted : colors.primary} />
              )}
              <Text
                style={[
                  styles.resendLink,
                  { color: colors.primary },
                  resendCooldown > 0 && { color: colors.textMuted },
                ]}
              >
                {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend Code'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Check Email Verification Link status */}
          <TouchableOpacity onPress={handleCheckStatus} style={styles.checkStatusButton}>
            <Text style={[styles.checkStatusText, { color: colors.textSecondary }]}>
              Verified via email link? Check status →
            </Text>
          </TouchableOpacity>
        </View>

        {/* Trust Bar Footer */}
        <View style={styles.trustBar}>
          <Mail size={12} color={colors.textMuted} />
          <Text style={[styles.trustText, { color: colors.textMuted }]}>
            256-bit encrypted • Private & confidential
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scrollContainer: {
    flexGrow: 1,
    paddingHorizontal: 20,
    justifyContent: 'center',
    maxWidth: 440,
    width: '100%',
    alignSelf: 'center',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 16,
    alignSelf: 'flex-start',
  },
  backButtonText: {
    ...typography.body.xs,
    fontSize: 12,
    fontWeight: '600',
  },
  headerContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  logoBadge: {
    width: 40,
    height: 40,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  logoText: {
    fontSize: 20,
    fontWeight: '800',
  },
  title: {
    ...typography.heading.lg,
    fontSize: 24,
    fontWeight: '700',
    marginTop: 4,
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  subtitle: {
    ...typography.body.sm,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 19,
  },
  emailHighlight: {
    fontWeight: '600',
  },
  card: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 20,
    width: '100%',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  errorText: {
    flex: 1,
    ...typography.body.xs,
    fontSize: 12,
    lineHeight: 18,
  },
  successBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  successText: {
    flex: 1,
    ...typography.body.xs,
    fontSize: 12,
    lineHeight: 18,
  },
  inputLabel: {
    ...typography.body.xs,
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 10,
    textAlign: 'center',
  },
  submitButton: {
    height: 48,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  submitButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  submitButtonText: {
    ...typography.body.sm,
    fontSize: 14,
    fontWeight: '600',
  },
  resendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 18,
  },
  resendLabel: {
    ...typography.body.xs,
    fontSize: 12,
  },
  resendLink: {
    ...typography.body.xs,
    fontSize: 12,
    fontWeight: '600',
  },
  checkStatusButton: {
    marginTop: 12,
    alignItems: 'center',
    paddingVertical: 6,
  },
  checkStatusText: {
    ...typography.body.xs,
    fontSize: 12,
  },
  trustBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 24,
  },
  trustText: {
    ...typography.body.xs,
    fontSize: 11,
  },
});
