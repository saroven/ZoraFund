import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft, KeyRound, Mail } from 'lucide-react-native';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';
import { useForgotPassword, useResetPassword } from '../../src/api/hooks/useAuth';
import { colors } from '../../src/theme/colors';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [step, setStep] = useState<'request' | 'reset'>('request');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const forgotMutation = useForgotPassword();
  const resetMutation = useResetPassword();

  const handleRequestOtp = () => {
    setFieldErrors({});
    if (!email.trim()) {
      setFieldErrors({ email: 'Please enter your account email address.' });
      return;
    }

    forgotMutation.mutate(
      { email: email.trim() },
      {
        onSuccess: (res) => {
          Alert.alert('Code Sent', res.message || 'Check your email for the 6-digit OTP code.');
          if (res.data?.dev_otp) {
            setCode(res.data.dev_otp);
          }
          setStep('reset');
        },
        onError: (err: any) => {
          Alert.alert('Request Failed', err.message || 'Could not send reset code.');
        },
      }
    );
  };

  const handleResetPassword = () => {
    setFieldErrors({});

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
          Alert.alert('Password Reset', 'Your password has been successfully updated.');
        },
        onError: (err: any) => {
          if (err.errors) {
            const mapped: Record<string, string> = {};
            for (const k in err.errors) {
              mapped[k] = err.errors[k][0];
            }
            setFieldErrors(mapped);
          } else {
            Alert.alert('Reset Failed', err.message || 'Invalid code or password.');
          }
        },
      }
    );
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <ArrowLeft size={22} color={colors.textPrimary} />
        </TouchableOpacity>

        <Text style={styles.title}>
          {step === 'request' ? 'Reset Password' : 'Enter 6-Digit Code'}
        </Text>
        <Text style={styles.subtitle}>
          {step === 'request'
            ? 'Enter your email address and we will send a 6-digit verification code.'
            : `Enter the code sent to ${email} along with your new password.`}
        </Text>

        <View style={styles.formCard}>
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
              <Input
                label="6-Digit Verification Code"
                placeholder="123456"
                keyboardType="number-pad"
                maxLength={6}
                value={code}
                onChangeText={setCode}
                error={fieldErrors.code}
              />

              <Input
                label="New Password"
                placeholder="Minimum 8 characters"
                secureTextEntry
                value={password}
                onChangeText={setPassword}
                error={fieldErrors.password}
              />

              <Input
                label="Confirm New Password"
                placeholder="Re-type new password"
                secureTextEntry
                value={passwordConfirmation}
                onChangeText={setPasswordConfirmation}
                error={fieldErrors.password_confirmation}
              />

              <Button
                title="Reset Password & Sign In"
                onPress={handleResetPassword}
                loading={resetMutation.isPending}
                style={styles.submitButton}
              />

              <TouchableOpacity style={styles.resendLink} onPress={() => setStep('request')}>
                <Text style={styles.resendLinkText}>Resend code to another email</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    padding: 24,
    paddingTop: 60,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 6,
    marginBottom: 24,
  },
  formCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 20,
    padding: 20,
  },
  submitButton: {
    marginTop: 14,
  },
  resendLink: {
    marginTop: 14,
    alignItems: 'center',
  },
  resendLinkText: {
    color: colors.secondary,
    fontSize: 13,
    fontWeight: '600',
  },
});
