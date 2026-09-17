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
import { colors } from '../../src/theme/colors';
import { radii } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';
import { HeaderTag } from '../../src/components/ui/HeaderTag';
import { OtpInput } from '../../src/components/ui/OtpInput';
import { getErrorMessage } from '../../src/utils/errorMessage';

export default function VerifyEmailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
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
    // Guarded: OtpInput auto-fires onComplete AND the manual button can be
    // tapped — without this, a paste-autocomplete + tap double-submits.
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
        setSuccessMessage('Email verified successfully! Redirecting...');
        setTimeout(() => {
          router.replace('/(tabs)');
        }, 800);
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
        setSuccessMessage('Email is verified! Redirecting...');
        setTimeout(() => router.replace('/(tabs)'), 500);
      } else {
        setErrorMessage('Email is not verified yet. Please check your inbox or enter the 6-digit code.');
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
          { paddingTop: Math.max(insets.top + 12, 24), paddingBottom: Math.max(insets.bottom + 16, 32) },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          accessibilityLabel="Go back"
          accessibilityRole="button"
        >
          <ArrowLeft size={16} color={colors.textSecondary} />
          <Text style={styles.backButtonText}>BACK TO LOGIN</Text>
        </TouchableOpacity>

        {/* ── Brand Emblem & Title Header ────────────────────────── */}
        <View style={styles.headerContainer}>
          <View style={styles.logoBadge}>
            <Text style={styles.logoText}>Z</Text>
          </View>
          <HeaderTag label="SECURITY AUDIT" />
          <Text style={styles.title}>Email Verification</Text>
          <Text style={styles.subtitle}>
            Enter the 6-digit verification code sent to{'\n'}
            <Text style={styles.emailHighlight}>{targetEmail}</Text>
          </Text>
        </View>

        {/* ── Outer Neobrutalist Glass Card ────────────────────────── */}
        <View style={styles.card}>
          {/* Status Banners */}
          {errorMessage ? (
            <View style={styles.errorBox}>
              <AlertCircle size={16} color={colors.danger} style={{ marginTop: 2 }} />
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          ) : null}

          {successMessage ? (
            <View style={styles.successBox}>
              <CheckCircle2 size={16} color={colors.primary} style={{ marginTop: 2 }} />
              <Text style={styles.successText}>{successMessage}</Text>
            </View>
          ) : null}

          {/* 6-Digit OTP Boxes */}
          <Text style={styles.inputLabel}>6-DIGIT VERIFICATION CODE</Text>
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
            style={[styles.submitButton, verifyMutation.isPending && styles.buttonDisabled]}
            onPress={() => handleVerify()}
            disabled={verifyMutation.isPending}
            activeOpacity={0.85}
          >
            {verifyMutation.isPending ? (
              <ActivityIndicator color={colors.textInverse} size="small" />
            ) : (
              <View style={styles.submitButtonContent}>
                <ShieldCheck size={16} color={colors.textInverse} />
                <Text style={styles.submitButtonText}>VERIFY & CONTINUE</Text>
              </View>
            )}
          </TouchableOpacity>

          {/* Resend Cooldown & Check Link */}
          <View style={styles.resendRow}>
            <Text style={styles.resendLabel}>Didn't receive the code? </Text>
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
                  resendCooldown > 0 && styles.resendDisabled,
                ]}
              >
                {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend Code'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Check Email Verification Link status */}
          <TouchableOpacity
            onPress={handleCheckStatus}
            style={styles.checkStatusButton}
          >
            <Text style={styles.checkStatusText}>Verified via Email Link? Check Status →</Text>
          </TouchableOpacity>
        </View>

        {/* Trust Bar Footer */}
        <View style={styles.trustBar}>
          <Mail size={12} color={colors.textMuted} />
          <Text style={styles.trustText}>256-BIT ENCRYPTED SYSTEM • HIGH PRECISION SYNC</Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scrollContainer: {
    flexGrow: 1,
    paddingHorizontal: 16,
    paddingBottom: 32,
    justifyContent: 'center',
    maxWidth: 440,
    width: '100%',
    alignSelf: 'center',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 20,
    alignSelf: 'flex-start',
  },
  backButtonText: {
    fontFamily: typography.mono,
    fontSize: 10,
    letterSpacing: 1,
    color: colors.textSecondary,
    fontWeight: '700',
  },
  headerContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  logoBadge: {
    width: 44,
    height: 44,
    borderRadius: radii.sharp,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  logoText: {
    fontSize: 22,
    fontWeight: '900',
    color: colors.primary,
    fontFamily: typography.mono,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.textPrimary,
    marginTop: 6,
    textAlign: 'center',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
  emailHighlight: {
    color: colors.textPrimary,
    fontWeight: '700',
    fontFamily: typography.mono,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.sharp,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: 20,
    width: '100%',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: `${colors.danger}1A`,
    borderWidth: 1,
    borderColor: `${colors.danger}4D`,
    borderRadius: radii.sharp,
    padding: 12,
    marginBottom: 20,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    color: colors.danger,
    lineHeight: 18,
  },
  successBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: `${colors.primary}1A`,
    borderWidth: 1,
    borderColor: `${colors.primary}4D`,
    borderRadius: radii.sharp,
    padding: 12,
    marginBottom: 20,
  },
  successText: {
    flex: 1,
    fontSize: 12,
    color: colors.primary,
    lineHeight: 18,
  },
  inputLabel: {
    fontFamily: typography.mono,
    fontSize: 10,
    fontWeight: '700',
    color: colors.textMuted,
    letterSpacing: 1.2,
    marginBottom: 12,
    textAlign: 'center',
  },
  submitButton: {
    height: 48,
    backgroundColor: colors.primary,
    borderRadius: 2,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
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
    fontFamily: typography.mono,
    fontSize: 12,
    fontWeight: '800',
    color: colors.textInverse,
    letterSpacing: 1,
  },
  resendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
  },
  resendLabel: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  resendLink: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  resendDisabled: {
    color: colors.textMuted,
  },
  checkStatusButton: {
    marginTop: 14,
    alignItems: 'center',
    paddingVertical: 6,
  },
  checkStatusText: {
    fontFamily: typography.mono,
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  trustBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 28,
  },
  trustText: {
    fontFamily: typography.mono,
    fontSize: 9,
    letterSpacing: 1,
    color: colors.textMuted,
  },
});
