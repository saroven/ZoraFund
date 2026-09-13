import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Mail, CheckCircle2, AlertCircle, ArrowLeft, RefreshCw, ShieldCheck } from 'lucide-react-native';
import { useAuthStore } from '../../src/store/authStore';
import { useVerifyEmail, useResendVerification } from '../../src/api/hooks/useAuth';
import { colors } from '../../src/theme/colors';
import { typography } from '../../src/theme/typography';
import { HeaderTag } from '../../src/components/ui/HeaderTag';

export default function VerifyEmailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string }>();
  const storeUser = useAuthStore((state) => state.user);
  const refreshProfile = useAuthStore((state) => state.refreshProfile);
  
  const targetEmail = params.email || storeUser?.email || 'user@example.com';
  
  const [code, setCode] = useState<string[]>(['', '', '', '', '', '']);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);

  const verifyMutation = useVerifyEmail();
  const resendMutation = useResendVerification();

  const inputRefs = useRef<Array<TextInput | null>>([]);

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

  const handleDigitChange = (text: string, index: number) => {
    const cleaned = text.replace(/[^0-9]/g, '');
    const newCode = [...code];
    newCode[index] = cleaned;
    setCode(newCode);

    setErrorMessage('');
    setSuccessMessage('');

    // Auto-advance cursor to next digit
    if (cleaned && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (e: any, index: number) => {
    if (e.nativeEvent.key === 'Backspace' && !code[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = () => {
    const fullCode = code.join('');
    if (fullCode.length < 6) {
      setErrorMessage('Please enter the full 6-digit verification code.');
      return;
    }

    setErrorMessage('');
    setSuccessMessage('');

    verifyMutation.mutate(fullCode, {
      onSuccess: (res: any) => {
        setSuccessMessage('Email verified successfully! Redirecting...');
        setTimeout(() => {
          router.replace('/(tabs)');
        }, 800);
      },
      onError: (err: any) => {
        setErrorMessage(err.message || 'Verification failed. Please check the code and try again.');
      },
    });
  };

  const handleResend = () => {
    if (resendCooldown > 0 || resendMutation.isPending) return;

    setErrorMessage('');
    setSuccessMessage('');

    resendMutation.mutate(undefined, {
      onSuccess: (res: any) => {
        setResendCooldown(60);
        let msg = `A new verification code has been sent to ${targetEmail}.`;
        if (res?.data?.dev_otp) {
          msg += ` (Dev OTP: ${res.data.dev_otp})`;
        }
        setSuccessMessage(msg);
      },
      onError: (err: any) => {
        setErrorMessage(err.message || 'Failed to resend code. Please try again later.');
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
    } catch (e: any) {
      setErrorMessage('Failed to check status. Please try again.');
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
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
              <AlertCircle size={16} color="#EF4444" style={{ marginTop: 2 }} />
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          ) : null}

          {successMessage ? (
            <View style={styles.successBox}>
              <CheckCircle2 size={16} color="#10B981" style={{ marginTop: 2 }} />
              <Text style={styles.successText}>{successMessage}</Text>
            </View>
          ) : null}

          {/* 6-Digit OTP Boxes */}
          <Text style={styles.inputLabel}>6-DIGIT VERIFICATION CODE</Text>
          <View style={styles.otpRow}>
            {code.map((digit, index) => (
              <TextInput
                key={index}
                ref={(el) => (inputRefs.current[index] = el)}
                style={[
                  styles.otpInput,
                  digit ? styles.otpInputActive : null,
                ]}
                value={digit}
                onChangeText={(text) => handleDigitChange(text, index)}
                onKeyPress={(e) => handleKeyPress(e, index)}
                keyboardType="number-pad"
                maxLength={1}
                selectTextOnFocus
                accessibilityLabel={`Digit ${index + 1}`}
              />
            ))}
          </View>

          {/* Verification CTA */}
          <TouchableOpacity
            style={[styles.submitButton, verifyMutation.isPending && styles.buttonDisabled]}
            onPress={handleVerify}
            disabled={verifyMutation.isPending}
            activeOpacity={0.85}
          >
            {verifyMutation.isPending ? (
              <ActivityIndicator color="#000000" size="small" />
            ) : (
              <View style={styles.submitButtonContent}>
                <ShieldCheck size={16} color="#000000" />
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
    paddingTop: 48,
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
    borderRadius: 12,
    backgroundColor: '#0F172A',
    borderWidth: 1.5,
    borderColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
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
    backgroundColor: '#0F172A',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#1E293B',
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
    width: '100%',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    borderRadius: 10,
    padding: 12,
    marginBottom: 20,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    color: '#EF4444',
    lineHeight: 18,
  },
  successBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
    borderRadius: 10,
    padding: 12,
    marginBottom: 20,
  },
  successText: {
    flex: 1,
    fontSize: 12,
    color: '#10B981',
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
  otpRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
    marginBottom: 24,
    width: '100%',
  },
  otpInput: {
    flex: 1,
    minWidth: 0,
    height: 48,
    backgroundColor: '#070B12',
    borderWidth: 1.5,
    borderColor: '#1E293B',
    borderRadius: 8,
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '800',
    color: colors.textPrimary,
    fontFamily: typography.mono,
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  otpInputActive: {
    borderColor: colors.primary,
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
  },
  submitButton: {
    height: 48,
    backgroundColor: colors.primary,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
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
    color: '#000000',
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
