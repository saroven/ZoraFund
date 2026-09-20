import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Platform, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Eye, EyeOff, Zap } from 'lucide-react-native';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';
import { AuthLayout } from '../../src/components/auth/AuthLayout';
import { AuthBanner } from '../../src/components/auth/AuthBanner';
import { useLogin } from '../../src/api/hooks/useAuth';
import { useToastStore } from '../../src/store/toastStore';
import { getErrorMessage, getFieldErrors } from '../../src/utils/errorMessage';
import { useTheme } from '../../src/theme/useTheme';
import { typography } from '../../src/theme/typography';
import { radii, borderWidth } from '../../src/theme/tokens';

export default function LoginScreen() {
  const router = useRouter();
  const { colors } = useTheme();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);

  const loginMutation = useLogin();

  const handleLogin = async () => {
    if (loginMutation.isPending) return;
    setFieldErrors({});
    setGeneralError(null);

    if (!email.trim()) {
      setFieldErrors((prev) => ({ ...prev, email: 'Email address is required.' }));
      return;
    }
    if (!password) {
      setFieldErrors((prev) => ({ ...prev, password: 'Password is required.' }));
      return;
    }

    loginMutation.mutate(
      {
        email: email.trim(),
        password,
        device_name: `${Platform.OS === 'android' ? 'Android' : Platform.OS === 'ios' ? 'iOS' : 'Web'} Mobile App`,
      },
      {
        onSuccess: () => {
          setGeneralError(null);
          router.replace('/(tabs)');
        },
        onError: (error: unknown) => {
          const fieldErrors = getFieldErrors(error);
          if (fieldErrors) {
            setFieldErrors(fieldErrors);
          }
          const msg = getErrorMessage(error, 'Invalid email or password.');
          setGeneralError(msg);
          useToastStore.getState().showToast({
            type: 'error',
            title: 'Authentication Failed',
            message: msg,
          });
        },
      }
    );
  };

  return (
    <AuthLayout title="Sign in" subtitle="Your ledger's right where you left it." showBrand>
      {generalError ? <AuthBanner tone="error" message={generalError} /> : null}

      <Input
        label="Email Address"
        placeholder="you@example.com"
        autoCapitalize="none"
        keyboardType="email-address"
        autoComplete="email"
        value={email}
        onChangeText={setEmail}
        error={fieldErrors.email}
      />

      <Input
        label="Password"
        placeholder="••••••••"
        secureTextEntry={!showPassword}
        autoComplete="password"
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

      <TouchableOpacity
        style={styles.forgotButton}
        onPress={() => router.push('/(auth)/forgot-password')}
      >
        <Text style={[styles.forgotText, { color: colors.primary }]}>Forgot password?</Text>
      </TouchableOpacity>

      <Button
        title="Sign In"
        onPress={handleLogin}
        loading={loginMutation.isPending}
        style={styles.submitButton}
      />

      {__DEV__ && (
        <View style={styles.devSection}>
          <TouchableOpacity
            style={[styles.devFillBtn, { backgroundColor: `${colors.primary}10`, borderColor: `${colors.primary}30` }]}
            onPress={() => {
              setEmail('demo@pwms.test');
              setPassword('password');
            }}
          >
            <Zap size={12} color={colors.primary} />
            <Text style={[styles.devFillText, { color: colors.primary }]}>Fill Demo (demo@pwms.test)</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.devFillBtn, { backgroundColor: `${colors.textMuted}10`, borderColor: colors.borderSubtle }]}
            onPress={() => {
              setEmail('test@example.com');
              setPassword('password');
            }}
          >
            <Zap size={12} color={colors.textSecondary} />
            <Text style={[styles.devFillText, { color: colors.textSecondary }]}>Fill Free (test@example.com)</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.registerRow}>
        <Text style={[styles.registerPrompt, { color: colors.textSecondary }]}>
          Don&apos;t have an account?{' '}
        </Text>
        <TouchableOpacity onPress={() => router.push('/(auth)/register')}>
          <Text style={[styles.registerLinkText, { color: colors.primary }]}>Create account</Text>
        </TouchableOpacity>
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  forgotButton: {
    alignSelf: 'flex-end',
    marginTop: -4,
    marginBottom: 20,
    paddingVertical: 4,
  },
  forgotText: {
    ...typography.body.xs,
    fontSize: 12,
    fontWeight: '600',
  },
  submitButton: {
    height: 48,
  },
  devSection: {
    marginTop: 14,
    gap: 8,
  },
  devFillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: radii.sm,
    borderWidth: borderWidth.hairline,
  },
  devFillText: {
    ...typography.body.xs,
    fontSize: 11,
    fontWeight: '600',
  },
  registerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 28,
  },
  registerPrompt: {
    ...typography.body.sm,
    fontSize: 13,
  },
  registerLinkText: {
    ...typography.body.sm,
    fontSize: 13,
    fontWeight: '700',
  },
});
