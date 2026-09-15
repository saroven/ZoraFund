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
import { Shield, AlertCircle, Settings, Mail, Lock, Eye, EyeOff, ArrowRight, Zap, Sparkles } from 'lucide-react-native';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';
import { useLogin } from '../../src/api/hooks/useAuth';
import { colors } from '../../src/theme/colors';
import { typography } from '../../src/theme/typography';

export default function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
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
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.keyboardContainer}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {/* Ambient Top Glow */}
        <View style={styles.topAmbientGlow} />

        {/* ── Brand Header ────────────────────────────────────────────── */}
        <View style={styles.brandContainer}>
          <View style={styles.logoBadge}>
            <Text style={styles.logoLetter}>Z</Text>
          </View>
          <View style={styles.brandMeta}>
            <Text style={styles.appName}>ZoraFund</Text>
            <View style={styles.tagBadge}>
              <Text style={styles.tagText}>// FINANCIAL COMMAND</Text>
            </View>
          </View>
        </View>

        {/* ── Page Intro ─────────────────────────────────────────────── */}
        <View style={styles.pageHeader}>
          <Text style={styles.pageTitle}>Welcome Back</Text>
          <Text style={styles.pageSubtitle}>
            Sign in to access your real-time portfolio & offline ledger
          </Text>
        </View>

        {/* ── Form Card ──────────────────────────────────────────────── */}
        <View style={styles.formCard}>
          {/* Error Banner */}
          {generalError ? (
            <View style={styles.errorBanner}>
              <AlertCircle size={15} color={colors.danger} />
              <Text style={styles.errorBannerText}>{generalError}</Text>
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
            <Text style={styles.forgotText}>FORGOT PASSWORD?</Text>
          </TouchableOpacity>

          {/* Submit Button */}
          <Button
            title="SIGN IN TO DASHBOARD"
            onPress={handleLogin}
            loading={loginMutation.isPending}
            style={styles.submitButton}
          />

          {/* Quick Demo Fill Buttons (Dev Only) */}
          {__DEV__ && (
            <View style={styles.devSection}>
              <TouchableOpacity
                style={[styles.devFillBtn, styles.devFillBtnPro]}
                onPress={() => {
                  setEmail('demo@pwms.test');
                  setPassword('password');
                }}
              >
                <Zap size={12} color={colors.primary} />
                <Text style={[styles.devFillText, { color: colors.primary }]}>
                  FILL DEMO PRO — DEMO@PWMS.TEST
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.devFillBtn, styles.devFillBtnFree]}
                onPress={() => {
                  setEmail('test@example.com');
                  setPassword('password');
                }}
              >
                <Zap size={12} color={colors.textMuted} />
                <Text style={[styles.devFillText, { color: colors.textMuted }]}>
                  FILL TEST FREE — TEST@EXAMPLE.COM
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* ── Register Switch ────────────────────────────────────────── */}
        <View style={styles.registerBox}>
          <Text style={styles.registerPrompt}>Don't have an account?</Text>
          <TouchableOpacity
            style={styles.registerLinkBtn}
            onPress={() => router.push('/(auth)/register')}
          >
            <Text style={styles.registerLinkText}>CREATE ACCOUNT</Text>
            <ArrowRight size={12} color={colors.primary} />
          </TouchableOpacity>
        </View>

        {/* ── Trust Badges ───────────────────────────────────────────── */}
        <View style={styles.trustBar}>
          <View style={styles.trustItem}>
            <Shield size={11} color={colors.textMuted} />
            <Text style={styles.trustText}>256-bit AES</Text>
          </View>
          <View style={styles.trustDivider} />
          <View style={styles.trustItem}>
            <Zap size={11} color={colors.primary} />
            <Text style={styles.trustText}>Offline Engine</Text>
          </View>
          <View style={styles.trustDivider} />
          <View style={styles.trustItem}>
            <Sparkles size={11} color={colors.secondary} />
            <Text style={styles.trustText}>Zero Data Sharing</Text>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardContainer: {
    flex: 1,
    backgroundColor: '#070B12',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
    paddingTop: 54,
    paddingBottom: 40,
  },
  topAmbientGlow: {
    position: 'absolute',
    top: -120,
    left: '50%',
    marginLeft: -150,
    width: 300,
    height: 240,
    borderRadius: 150,
    backgroundColor: `${colors.primary}12`,
  },

  // ── Brand Header ────────────────────────────────────────────────────
  brandContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 28,
  },
  logoBadge: {
    width: 44,
    height: 44,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 4,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 8,
  },
  logoLetter: {
    ...typography.display.md,
    color: '#070B12',
    fontSize: 24,
    fontWeight: '900',
  },
  brandMeta: {
    justifyContent: 'center',
  },
  appName: {
    ...typography.display.md,
    color: colors.textPrimary,
    fontSize: 22,
    letterSpacing: -0.5,
  },
  tagBadge: {
    marginTop: 1,
  },
  tagText: {
    ...typography.monoPrimary.tiny,
    color: colors.primary,
    fontSize: 9.5,
    letterSpacing: 1.1,
    fontWeight: '700',
  },

  // ── Page Intro ──────────────────────────────────────────────────────
  pageHeader: {
    marginBottom: 24,
  },
  pageTitle: {
    ...typography.display.lg,
    color: colors.textPrimary,
    fontSize: 28,
    marginBottom: 6,
  },
  pageSubtitle: {
    ...typography.body.md,
    color: colors.textMuted,
    fontSize: 13.5,
    lineHeight: 20,
  },

  // ── Form Card ───────────────────────────────────────────────────────
  formCard: {
    backgroundColor: '#0F172A',
    borderWidth: 1.5,
    borderColor: '#1E293B',
    borderRadius: 4,
    padding: 22,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 10,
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
  forgotButton: {
    alignSelf: 'flex-end',
    marginTop: 2,
    marginBottom: 20,
  },
  forgotText: {
    ...typography.monoPrimary.tiny,
    color: colors.primary,
    fontSize: 10,
    letterSpacing: 1,
    fontWeight: '700',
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
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 4,
    borderWidth: 1,
  },
  devFillBtnPro: {
    backgroundColor: `${colors.primary}0D`,
    borderColor: `${colors.primary}30`,
  },
  devFillBtnFree: {
    backgroundColor: `${colors.textMuted}0D`,
    borderColor: `${colors.textMuted}30`,
  },
  devFillText: {
    ...typography.monoPrimary.tiny,
    fontSize: 10,
    letterSpacing: 0.8,
    fontWeight: '700',
  },

  // ── Register Switch ─────────────────────────────────────────────────
  registerBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0F172A',
    borderWidth: 1,
    borderColor: '#1E293B',
    borderRadius: 4,
    paddingVertical: 14,
    marginBottom: 24,
  },
  registerPrompt: {
    ...typography.body.sm,
    color: colors.textMuted,
    fontSize: 13,
  },
  registerLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  registerLinkText: {
    ...typography.monoPrimary.tiny,
    color: colors.primary,
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 1,
  },

  // ── Trust Bar ───────────────────────────────────────────────────────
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
    ...typography.monoPrimary.tiny,
    color: colors.textMuted,
    fontSize: 9.5,
    letterSpacing: 0.5,
  },
  trustDivider: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: colors.border,
  },
});
