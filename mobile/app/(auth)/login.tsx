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
import { AlertCircle, Eye, EyeOff, Zap } from 'lucide-react-native';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';
import { useLogin } from '../../src/api/hooks/useAuth';
import { useToastStore } from '../../src/store/toastStore';
import { getErrorMessage, getFieldErrors } from '../../src/utils/errorMessage';
import { useTheme } from '../../src/theme/useTheme';
import { typography } from '../../src/theme/typography';
import { radii, spacing, borderWidth } from '../../src/theme/tokens';

export default function LoginScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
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
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 24}
      style={[styles.keyboardContainer, { backgroundColor: colors.background }]}
    >
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: Math.max(insets.top + 20, 36),
            paddingBottom: Math.max(insets.bottom + 20, 40),
          },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.brandRow}>
          <View style={[styles.logoMark, { backgroundColor: colors.primary }]}>
            <Text style={[styles.logoLetter, { color: colors.white }]}>Z</Text>
          </View>
          <Text style={[styles.wordmark, { color: colors.textPrimary }]}>ZoraFund</Text>
        </View>

        <Text style={[styles.pageTitle, { color: colors.textPrimary }]}>Sign in</Text>
        <Text style={[styles.pageSubtitle, { color: colors.textSecondary }]}>
          Access your accounts, budgets, and net worth ledger.
        </Text>

        {generalError ? (
          <View style={[styles.errorBanner, { backgroundColor: `${colors.danger}15`, borderColor: `${colors.danger}40` }]}>
            <AlertCircle size={15} color={colors.danger} />
            <Text style={[styles.errorBannerText, { color: colors.danger }]}>{generalError}</Text>
          </View>
        ) : null}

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
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xl + 4,
  },
  logoMark: {
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: radii.sm,
  },
  logoLetter: {
    fontSize: 15,
    fontWeight: '800',
  },
  wordmark: {
    ...typography.body.bold,
    fontSize: 15,
    letterSpacing: -0.2,
  },
  pageTitle: {
    ...typography.heading.xl,
    marginBottom: 6,
  },
  pageSubtitle: {
    ...typography.body.sm,
    fontSize: 13,
    lineHeight: 19,
    marginBottom: spacing.xl,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: borderWidth.hairline,
    borderRadius: radii.sm,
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
