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
import { Shield, AlertCircle, Eye, EyeOff, ArrowRight, Zap, Lock } from 'lucide-react-native';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';
import { useLogin } from '../../src/api/hooks/useAuth';
import { useToastStore } from '../../src/store/toastStore';
import { getErrorMessage, getFieldErrors } from '../../src/utils/errorMessage';
import { useTheme } from '../../src/theme/useTheme';
import { typography } from '../../src/theme/typography';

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
        {/* ── Brand Header ────────────────────────────────────────────── */}
        <View style={styles.brandContainer}>
          <View style={[styles.logoBadge, { backgroundColor: colors.primary }]}>
            <Text style={[styles.logoLetter, { color: colors.white }]}>Z</Text>
          </View>
          <View style={styles.brandMeta}>
            <Text style={[styles.appName, { color: colors.textPrimary }]}>ZoraFund</Text>
            <Text style={[styles.brandTagline, { color: colors.textSecondary }]}>
              Wealth Management & Offline Ledger
            </Text>
          </View>
        </View>

        {/* ── Page Intro ─────────────────────────────────────────────── */}
        <View style={styles.pageHeader}>
          <Text style={[styles.pageTitle, { color: colors.textPrimary }]}>Welcome back</Text>
          <Text style={[styles.pageSubtitle, { color: colors.textSecondary }]}>
            Sign in to access your portfolio, budgets, and accounts.
          </Text>
        </View>

        {/* ── Form Card ──────────────────────────────────────────────── */}
        <View
          style={[
            styles.formCard,
            { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
          ]}
        >
          {/* Error Banner */}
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

          {/* Email Field */}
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

          {/* Password Field with Eye Toggle */}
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

          {/* Forgot Password */}
          <TouchableOpacity
            style={styles.forgotButton}
            onPress={() => router.push('/(auth)/forgot-password')}
          >
            <Text style={[styles.forgotText, { color: colors.primary }]}>Forgot password?</Text>
          </TouchableOpacity>

          {/* Submit Button */}
          <Button
            title="Sign In"
            onPress={handleLogin}
            loading={loginMutation.isPending}
            style={styles.submitButton}
          />

          {/* Quick Demo Fill Buttons (Dev Only) */}
          {__DEV__ && (
            <View style={styles.devSection}>
              <TouchableOpacity
                style={[
                  styles.devFillBtn,
                  { backgroundColor: `${colors.primary}10`, borderColor: `${colors.primary}30` },
                ]}
                onPress={() => {
                  setEmail('demo@pwms.test');
                  setPassword('password');
                }}
              >
                <Zap size={12} color={colors.primary} />
                <Text style={[styles.devFillText, { color: colors.primary }]}>
                  Fill Demo (demo@pwms.test)
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.devFillBtn,
                  { backgroundColor: `${colors.textMuted}10`, borderColor: colors.borderSubtle },
                ]}
                onPress={() => {
                  setEmail('test@example.com');
                  setPassword('password');
                }}
              >
                <Zap size={12} color={colors.textSecondary} />
                <Text style={[styles.devFillText, { color: colors.textSecondary }]}>
                  Fill Free (test@example.com)
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* ── Register Switch ────────────────────────────────────────── */}
        <View
          style={[
            styles.registerBox,
            { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
          ]}
        >
          <Text style={[styles.registerPrompt, { color: colors.textSecondary }]}>
            Don't have an account?
          </Text>
          <TouchableOpacity
            style={styles.registerLinkBtn}
            onPress={() => router.push('/(auth)/register')}
          >
            <Text style={[styles.registerLinkText, { color: colors.primary }]}>Create account</Text>
            <ArrowRight size={13} color={colors.primary} />
          </TouchableOpacity>
        </View>

        {/* ── Trust Badges ───────────────────────────────────────────── */}
        <View style={styles.trustBar}>
          <View style={styles.trustItem}>
            <Shield size={12} color={colors.textMuted} />
            <Text style={[styles.trustText, { color: colors.textMuted }]}>256-bit encryption</Text>
          </View>
          <View style={[styles.trustDivider, { backgroundColor: colors.borderSubtle }]} />
          <View style={styles.trustItem}>
            <Lock size={12} color={colors.textMuted} />
            <Text style={[styles.trustText, { color: colors.textMuted }]}>Private ledger</Text>
          </View>
          <View style={[styles.trustDivider, { backgroundColor: colors.borderSubtle }]} />
          <View style={styles.trustItem}>
            <Zap size={12} color={colors.textMuted} />
            <Text style={[styles.trustText, { color: colors.textMuted }]}>Offline engine</Text>
          </View>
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
  brandContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 28,
  },
  logoBadge: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
  },
  logoLetter: {
    fontSize: 20,
    fontWeight: '800',
  },
  brandMeta: {
    justifyContent: 'center',
  },
  appName: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  brandTagline: {
    fontSize: 11,
    marginTop: 1,
  },
  pageHeader: {
    marginBottom: 24,
  },
  pageTitle: {
    ...typography.heading.lg,
    fontSize: 26,
    fontWeight: '700',
    marginBottom: 6,
  },
  pageSubtitle: {
    ...typography.body.sm,
    fontSize: 13,
    lineHeight: 19,
  },
  formCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 20,
    marginBottom: 18,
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
  forgotButton: {
    alignSelf: 'flex-end',
    marginTop: 2,
    marginBottom: 18,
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
    borderRadius: 6,
    borderWidth: 1,
  },
  devFillText: {
    ...typography.body.xs,
    fontSize: 11,
    fontWeight: '600',
  },
  registerBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 14,
    marginBottom: 24,
  },
  registerPrompt: {
    ...typography.body.sm,
    fontSize: 13,
  },
  registerLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  registerLinkText: {
    ...typography.body.sm,
    fontSize: 13,
    fontWeight: '700',
  },
  trustBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  trustItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  trustText: {
    ...typography.body.xs,
    fontSize: 11,
  },
  trustDivider: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
  },
});
