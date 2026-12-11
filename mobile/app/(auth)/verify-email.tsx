import { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, StyleSheet } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { ChevronRight, RefreshCw } from 'lucide-react-native';
import { useAuthStore } from '../../src/store/authStore';
import { useVerifyEmail, useResendVerification } from '../../src/api/hooks/useAuth';
import { useTheme } from '../../src/theme/useTheme';
import { typography } from '../../src/theme/typography';
import { AuthLayout } from '../../src/components/auth/AuthLayout';
import { AuthBanner } from '../../src/components/auth/AuthBanner';
import { OtpInput } from '../../src/components/ui/OtpInput';
import { Button } from '../../src/components/ui/Button';
import { getErrorMessage } from '../../src/utils/errorMessage';

export default function VerifyEmailScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const params = useLocalSearchParams<{ email?: string }>();
  const storeUser = useAuthStore((state) => state.user);
  const refreshProfile = useAuthStore((state) => state.refreshProfile);
  const enterOfflineMode = useAuthStore((state) => state.enterOfflineMode);

  const targetEmail = params.email || storeUser?.email || 'user@example.com';

  const [code, setCode] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);

  const verifyMutation = useVerifyEmail();
  const resendMutation = useResendVerification();

  // Check if user is already verified
  useEffect(() => {
    if (storeUser?.email_verified_at || storeUser?.is_email_verified) {
      router.replace('/(tabs)');
    }
  }, [storeUser?.email_verified_at, storeUser?.is_email_verified]);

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
      if (currentUser?.email_verified_at || currentUser?.is_email_verified) {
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
    <AuthLayout
      title="Verify your email"
      subtitle={
        <>
          We sent a 6-digit code to{'\n'}
          <Text style={[styles.emailHighlight, { color: colors.textPrimary }]}>{targetEmail}</Text>
        </>
      }
      backLabel="Back to sign in"
      onBack={() => router.back()}
      centered
    >
      {errorMessage ? <AuthBanner tone="error" message={errorMessage} /> : null}
      {successMessage ? <AuthBanner tone="success" message={successMessage} /> : null}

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

      <Button
        title="Verify & Continue"
        onPress={() => handleVerify()}
        loading={verifyMutation.isPending}
        style={styles.submitButton}
      />

      <View style={styles.resendRow}>
        <Text style={[styles.resendLabel, { color: colors.textSecondary }]}>
          Didn&apos;t receive the code?{' '}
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

      <TouchableOpacity onPress={handleCheckStatus} style={styles.checkStatusButton}>
        <Text style={[styles.checkStatusText, { color: colors.textSecondary }]}>
          Clicked the link in your email? Check status
        </Text>
        <ChevronRight size={14} color={colors.textSecondary} />
      </TouchableOpacity>

      <TouchableOpacity
        onPress={async () => {
          await enterOfflineMode();
          router.replace('/(tabs)');
        }}
        style={styles.checkStatusButton}
      >
        <Text style={[styles.checkStatusText, { color: colors.textSecondary }]}>
          Continue offline for now
        </Text>
        <ChevronRight size={14} color={colors.textSecondary} />
      </TouchableOpacity>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  emailHighlight: {
    fontWeight: '600',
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
    marginTop: 20,
  },
  resendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    marginTop: 12,
    paddingVertical: 6,
  },
  checkStatusText: {
    ...typography.body.xs,
    fontSize: 12,
  },
});
