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
import { ArrowLeft, AlertCircle, Eye, EyeOff, Check, Shield, Zap, Sparkles } from 'lucide-react-native';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';
import { useRegister } from '../../src/api/hooks/useAuth';
import { colors } from '../../src/theme/colors';
import { typography } from '../../src/theme/typography';

const CURRENCIES = [
  { code: 'BDT', name: 'Taka (৳)' },
  { code: 'USD', name: 'Dollar ($)' },
  { code: 'EUR', name: 'Euro (€)' },
  { code: 'GBP', name: 'Pound (£)' },
  { code: 'INR', name: 'Rupee (₹)' },
];

export default function RegisterScreen() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [currency, setCurrency] = useState('BDT');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);

  const registerMutation = useRegister();

  const handleRegister = () => {
    setFieldErrors({});
    setGeneralError(null);

    if (!name.trim()) {
      setFieldErrors((prev) => ({ ...prev, name: 'Full name is required.' }));
      return;
    }
    if (!email.trim()) {
      setFieldErrors((prev) => ({ ...prev, email: 'Email address is required.' }));
      return;
    }
    if (password.length < 8) {
      setFieldErrors((prev) => ({ ...prev, password: 'Password must be at least 8 characters.' }));
      return;
    }
    if (password !== passwordConfirmation) {
      setFieldErrors((prev) => ({ ...prev, password_confirmation: 'Passwords do not match.' }));
      return;
    }

    registerMutation.mutate(
      {
        name: name.trim(),
        email: email.trim(),
        password,
        password_confirmation: passwordConfirmation,
        currency,
        device_name: `${Platform.OS === 'android' ? 'Android' : Platform.OS === 'ios' ? 'iOS' : 'Web'} Mobile App`,
      },
      {
        onSuccess: () => {
          setGeneralError(null);
          router.replace({
            pathname: '/(auth)/verify-email',
            params: { email: email.trim() },
          });
        },
        onError: (error: any) => {
          if (error.errors) {
            const mapped: Record<string, string> = {};
            for (const key in error.errors) {
              mapped[key] = error.errors[key][0];
            }
            setFieldErrors(mapped);
          }
          const msg = error.message || 'Could not register account.';
          setGeneralError(msg);
          if (Platform.OS !== 'web') {
            Alert.alert('Registration Error', msg);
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
        {/* Top Back Navigation Bar */}
        <View style={styles.topNav}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <ArrowLeft size={20} color={colors.textPrimary} />
            <Text style={styles.backText}>BACK TO LOGIN</Text>
          </TouchableOpacity>
        </View>

        {/* Brand Meta Header */}
        <View style={styles.brandHeader}>
          <View style={styles.logoBadge}>
            <Text style={styles.logoLetter}>Z</Text>
          </View>
          <View>
            <Text style={styles.appName}>ZoraFund</Text>
            <Text style={styles.tagText}>// CREATE NEW PROFILE</Text>
          </View>
        </View>

        {/* Page Titles */}
        <View style={styles.pageHeader}>
          <Text style={styles.pageTitle}>Create Account</Text>
          <Text style={styles.pageSubtitle}>
            Start mastering your wealth with real-time analytics & offline ledger
          </Text>
        </View>

        {/* Form Card */}
        <View style={styles.formCard}>
          {generalError ? (
            <View style={styles.errorBanner}>
              <AlertCircle size={15} color={colors.danger} />
              <Text style={styles.errorBannerText}>{generalError}</Text>
            </View>
          ) : null}

          {/* Full Name */}
          <Input
            label="Full Name"
            placeholder="John Doe"
            value={name}
            onChangeText={setName}
            error={fieldErrors.name}
          />

          {/* Email Address */}
          <Input
            label="Email Address"
            placeholder="you@example.com"
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
            error={fieldErrors.email}
          />

          {/* Password */}
          <View style={styles.passwordWrapper}>
            <Input
              label="Password"
              placeholder="Minimum 8 characters"
              secureTextEntry={!showPassword}
              value={password}
              onChangeText={setPassword}
              error={fieldErrors.password}
            />
            <TouchableOpacity
              style={styles.eyeToggle}
              onPress={() => setShowPassword(!showPassword)}
            >
              {showPassword ? (
                <EyeOff size={18} color={colors.textMuted} />
              ) : (
                <Eye size={18} color={colors.textMuted} />
              )}
            </TouchableOpacity>
          </View>

          {/* Confirm Password */}
          <View style={styles.passwordWrapper}>
            <Input
              label="Confirm Password"
              placeholder="Re-type password"
              secureTextEntry={!showConfirmPassword}
              value={passwordConfirmation}
              onChangeText={setPasswordConfirmation}
              error={fieldErrors.password_confirmation}
            />
            <TouchableOpacity
              style={styles.eyeToggle}
              onPress={() => setShowConfirmPassword(!showConfirmPassword)}
            >
              {showConfirmPassword ? (
                <EyeOff size={18} color={colors.textMuted} />
              ) : (
                <Eye size={18} color={colors.textMuted} />
              )}
            </TouchableOpacity>
          </View>

          {/* Primary Currency Selector */}
          <View style={styles.currencySection}>
            <Text style={styles.currencyLabel}>Primary Currency</Text>
            <View style={styles.currencyGrid}>
              {CURRENCIES.map((item) => {
                const isActive = currency === item.code;
                return (
                  <TouchableOpacity
                    key={item.code}
                    activeOpacity={0.8}
                    style={[
                      styles.currencyPill,
                      isActive && styles.currencyPillActive,
                    ]}
                    onPress={() => setCurrency(item.code)}
                  >
                    {isActive && <Check size={11} color={colors.primary} style={{ marginRight: 3 }} />}
                    <Text style={[styles.currencyCode, isActive && styles.currencyCodeActive]}>
                      {item.code}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Submit Button */}
          <Button
            title="CREATE FREE ACCOUNT"
            onPress={handleRegister}
            loading={registerMutation.isPending}
            style={styles.submitButton}
          />
        </View>

        {/* Sign In Link */}
        <View style={styles.loginBox}>
          <Text style={styles.loginPrompt}>Already have an account?</Text>
          <TouchableOpacity onPress={() => router.push('/(auth)/login')}>
            <Text style={styles.loginLinkText}>SIGN IN →</Text>
          </TouchableOpacity>
        </View>

        {/* Security Footer */}
        <View style={styles.trustBar}>
          <Shield size={11} color={colors.textMuted} />
          <Text style={styles.trustText}>Bank-Grade 256-bit Encryption • Zero Third-Party Tracking</Text>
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
    paddingTop: 50,
    paddingBottom: 40,
  },

  // ── Top Nav ────────────────────────────────────────────────────────
  topNav: {
    marginBottom: 20,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  backText: {
    ...typography.monoPrimary.tiny,
    color: colors.textMuted,
    fontSize: 10,
    letterSpacing: 1,
    fontWeight: '700',
  },

  // ── Brand Header ───────────────────────────────────────────────────
  brandHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 24,
  },
  logoBadge: {
    width: 42,
    height: 42,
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
    fontSize: 22,
    fontWeight: '900',
  },
  appName: {
    ...typography.display.md,
    color: colors.textPrimary,
    fontSize: 22,
  },
  tagText: {
    ...typography.monoPrimary.tiny,
    color: colors.primary,
    fontSize: 9.5,
    letterSpacing: 1,
    fontWeight: '700',
  },

  // ── Page Header ────────────────────────────────────────────────────
  pageHeader: {
    marginBottom: 22,
  },
  pageTitle: {
    ...typography.display.lg,
    color: colors.textPrimary,
    fontSize: 26,
    marginBottom: 4,
  },
  pageSubtitle: {
    ...typography.body.md,
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 18,
  },

  // ── Form Card ──────────────────────────────────────────────────────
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

  // ── Currency Section ───────────────────────────────────────────────
  currencySection: {
    marginTop: 4,
    marginBottom: 22,
  },
  currencyLabel: {
    ...typography.monoPrimary.label,
    color: colors.textSecondary,
    fontSize: 11,
    marginBottom: 8,
    fontWeight: '700',
  },
  currencyGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  currencyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#090D16',
    borderWidth: 1,
    borderColor: '#1E293B',
    borderRadius: 3,
  },
  currencyPillActive: {
    backgroundColor: `${colors.primary}18`,
    borderColor: colors.primary,
  },
  currencyCode: {
    ...typography.monoPrimary.tiny,
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
  },
  currencyCodeActive: {
    color: colors.primary,
    fontWeight: '900',
  },
  submitButton: {
    height: 48,
  },

  // ── Login Switch ────────────────────────────────────────────────────
  loginBox: {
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
  loginPrompt: {
    ...typography.body.sm,
    color: colors.textMuted,
    fontSize: 13,
  },
  loginLinkText: {
    ...typography.monoPrimary.tiny,
    color: colors.primary,
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 1,
  },

  // ── Trust Footer ───────────────────────────────────────────────────
  trustBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  trustText: {
    ...typography.monoPrimary.tiny,
    color: colors.textMuted,
    fontSize: 9.5,
    letterSpacing: 0.5,
  },
});
