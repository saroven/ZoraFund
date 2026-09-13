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
import { Shield, AlertCircle, Settings } from 'lucide-react-native';
import { HeaderTag } from '../../src/components/ui/HeaderTag';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';
import { useLogin } from '../../src/api/hooks/useAuth';
import { colors } from '../../src/theme/colors';
import { typography } from '../../src/theme/typography';

export default function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);

  const loginMutation = useLogin();

  const handleLogin = async () => {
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
        onError: (error: any) => {
          if (error.errors) {
            const mapped: Record<string, string> = {};
            for (const key in error.errors) {
              mapped[key] = error.errors[key][0];
            }
            setFieldErrors(mapped);
          }
          const msg = error.message || 'Invalid email or password.';
          setGeneralError(msg);
          if (Platform.OS !== 'web') {
            Alert.alert('Authentication Failed', msg);
          }
        },
      }
    );
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.keyboardContainer}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">

        {/* ── Brand Mark ─────────────────────────────────────────────── */}
        {/* Mirrors the web's ApplicationLogo: serif "Z" square + "ZoraFund" text */}
        <View style={styles.brandRow}>
          <View style={styles.logoMark}>
            <Text style={styles.logoLetter}>Z</Text>
          </View>
          <Text style={styles.appName}>ZoraFund</Text>
        </View>

        {/* ── Page Header ────────────────────────────────────────────── */}
        <View style={styles.pageHeader}>
          <Text style={styles.commandLabel}>FINANCIAL COMMAND</Text>
          <Text style={styles.pageTitle}>Sign In</Text>
          <Text style={styles.pageSubtitle}>Access your personal wealth command center</Text>
        </View>

        {/* ── Form Card ──────────────────────────────────────────────── */}
        {/* Hard bordered card — matches web's border-2 border-slate-900 panels */}
        <View style={styles.formCard}>

          {/* Error banner */}
          {generalError ? (
            <View style={styles.errorBanner}>
              <AlertCircle size={14} color={colors.danger} />
              <Text style={styles.errorBannerText}>{generalError}</Text>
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
            secureTextEntry
            autoComplete="password"
            value={password}
            onChangeText={setPassword}
            error={fieldErrors.password}
          />

          {/* Forgot password — mono link style */}
          <TouchableOpacity
            style={styles.forgotButton}
            onPress={() => router.push('/(auth)/forgot-password')}
          >
            <Text style={styles.forgotText}>FORGOT PASSWORD →</Text>
          </TouchableOpacity>

          <Button
            title="Sign In"
            onPress={handleLogin}
            loading={loginMutation.isPending}
            style={styles.submitButton}
          />

          {/* DEV-only credential fill */}
          {__DEV__ && (
            <TouchableOpacity
              style={styles.devFillBtn}
              onPress={() => {
                setEmail('demo@pwms.test');
                setPassword('password');
              }}
            >
              <Settings size={12} color={colors.textMuted} />
              <Text style={styles.devFillText}>DEV — QUICK FILL demo@pwms.test</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* ── Register Link ──────────────────────────────────────────── */}
        <View style={styles.registerRow}>
          <Text style={styles.registerPrompt}>No account?</Text>
          <TouchableOpacity onPress={() => router.push('/(auth)/register')}>
            <Text style={styles.registerLink}>CREATE ACCOUNT →</Text>
          </TouchableOpacity>
        </View>

        {/* ── Security Note ──────────────────────────────────────────── */}
        <View style={styles.securityRow}>
          <Shield size={12} color={colors.textMuted} />
          <Text style={styles.securityText}>256-bit encrypted · secure session</Text>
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
    paddingTop: 60,
  },

  // ── Brand ──────────────────────────────────────────────────────────
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 32,
  },
  logoMark: {
    width: 36,
    height: 36,
    backgroundColor: colors.textPrimary,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 2,
  },
  logoLetter: {
    ...typography.display.md,
    color: colors.background,
    fontSize: 20,
  },
  appName: {
    ...typography.display.md,
    color: colors.textPrimary,
    fontSize: 22,
  },

  // ── Page Header ────────────────────────────────────────────────────
  pageHeader: {
    marginBottom: 24,
  },
  commandLabel: {
    ...typography.monoPrimary.label,
    color: colors.textMuted,
    marginBottom: 6,
  },
  pageTitle: {
    ...typography.display.lg,
    color: colors.textPrimary,
    marginBottom: 4,
  },
  pageSubtitle: {
    ...typography.body.md,
    color: colors.textSecondary,
  },

  // ── Form Card ──────────────────────────────────────────────────────
  formCard: {
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.borderHard,
    borderRadius: 2,
    padding: 20,
    marginBottom: 20,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: `${colors.danger}18`,
    borderWidth: 1.5,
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
    fontWeight: '600',
  },
  forgotButton: {
    alignSelf: 'flex-end',
    marginBottom: 16,
  },
  forgotText: {
    ...typography.monoPrimary.tiny,
    color: colors.secondary,
    fontSize: 10,
    letterSpacing: 1,
  },
  submitButton: {
    // full-width handled by default
  },
  devFillBtn: {
    marginTop: 12,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  devFillText: {
    ...typography.monoPrimary.tiny,
    color: colors.textMuted,
    letterSpacing: 0.8,
  },

  // ── Register ───────────────────────────────────────────────────────
  registerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  registerPrompt: {
    ...typography.body.sm,
    color: colors.textMuted,
  },
  registerLink: {
    ...typography.monoPrimary.tiny,
    color: colors.primary,
    fontSize: 10,
    letterSpacing: 1,
  },

  // ── Security ───────────────────────────────────────────────────────
  securityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  securityText: {
    ...typography.monoPrimary.tiny,
    color: colors.textMuted,
    fontSize: 10,
    letterSpacing: 0.5,
  },
});
