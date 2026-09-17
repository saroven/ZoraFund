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
  Modal,
  Pressable,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, AlertCircle, Eye, EyeOff, Check, Shield, ChevronDown, X } from 'lucide-react-native';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';
import { useRegister } from '../../src/api/hooks/useAuth';
import { getErrorMessage, getFieldErrors } from '../../src/utils/errorMessage';
import { colors } from '../../src/theme/colors';
import { radii } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';
import { getCurrencyConfig, getGroupedCurrencies } from '../../src/utils/currency';

const GROUPED_CURRENCIES = getGroupedCurrencies();
const REGION_ORDER = ['South Asia', 'Americas', 'Europe', 'East & Southeast Asia', 'Middle East', 'Africa', 'Oceania'];

export default function RegisterScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [currency, setCurrency] = useState('BDT');
  const [pickerVisible, setPickerVisible] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);

  const registerMutation = useRegister();

  const handleRegister = () => {
    if (registerMutation.isPending) return;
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
        onError: (error: unknown) => {
          const fieldErrors = getFieldErrors(error);
          if (fieldErrors) {
            setFieldErrors(fieldErrors);
          }
          const msg = getErrorMessage(error, 'Could not register account.');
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
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 24}
      style={styles.keyboardContainer}
    >
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: Math.max(insets.top + 12, 24), paddingBottom: Math.max(insets.bottom + 16, 40) },
        ]}
        keyboardShouldPersistTaps="handled"
      >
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
          <Input
            label="Password"
            placeholder="Minimum 8 characters"
            secureTextEntry={!showPassword}
            value={password}
            onChangeText={setPassword}
            error={fieldErrors.password}
            rightAccessory={
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                {showPassword ? (
                  <EyeOff size={18} color={colors.textMuted} />
                ) : (
                  <Eye size={18} color={colors.textMuted} />
                )}
              </TouchableOpacity>
            }
          />

          {/* Confirm Password */}
          <Input
            label="Confirm Password"
            placeholder="Re-type password"
            secureTextEntry={!showConfirmPassword}
            value={passwordConfirmation}
            onChangeText={setPasswordConfirmation}
            error={fieldErrors.password_confirmation}
            rightAccessory={
              <TouchableOpacity onPress={() => setShowConfirmPassword(!showConfirmPassword)}>
                {showConfirmPassword ? (
                  <EyeOff size={18} color={colors.textMuted} />
                ) : (
                  <Eye size={18} color={colors.textMuted} />
                )}
              </TouchableOpacity>
            }
          />

          {/* Primary Currency Selector */}
          <View style={styles.currencySection}>
            <Text style={styles.currencyLabel}>Primary Currency</Text>
            <TouchableOpacity style={styles.currencyTrigger} onPress={() => setPickerVisible(true)} activeOpacity={0.8}>
              <View style={styles.currencyTriggerLeft}>
                <Text style={styles.currencySymbolLarge}>{getCurrencyConfig(currency).symbol}</Text>
                <View>
                  <Text style={styles.currencyTriggerCode}>{currency}</Text>
                  <Text style={styles.currencyTriggerName}>{getCurrencyConfig(currency).name}</Text>
                </View>
              </View>
              <ChevronDown size={16} color={colors.primary} />
            </TouchableOpacity>
          </View>

          <Modal transparent visible={pickerVisible} animationType="slide" onRequestClose={() => setPickerVisible(false)}>
            <Pressable style={styles.pickerOverlay} onPress={() => setPickerVisible(false)}>
              <Pressable
                style={[styles.pickerCard, { paddingBottom: Math.max(insets.bottom + 16, 32) }]}
                onStartShouldSetResponder={() => true}
              >
                <View style={styles.pickerHeader}>
                  <Text style={styles.pickerTitle}>SELECT CURRENCY</Text>
                  <TouchableOpacity onPress={() => setPickerVisible(false)} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
                    <X size={20} color={colors.textMuted} />
                  </TouchableOpacity>
                </View>
                <ScrollView style={{ maxHeight: 400 }} showsVerticalScrollIndicator={false}>
                  {REGION_ORDER.filter(r => GROUPED_CURRENCIES[r]).map((region) => (
                    <View key={region}>
                      <Text style={styles.regionHeader}>{region.toUpperCase()}</Text>
                      {GROUPED_CURRENCIES[region].map((cfg) => {
                        const isSelected = currency === cfg.code;
                        return (
                          <TouchableOpacity
                            key={cfg.code}
                            style={[styles.pickerItem, isSelected && styles.pickerItemSelected]}
                            onPress={() => { setCurrency(cfg.code); setPickerVisible(false); }}
                          >
                            <View style={styles.pickerItemLeft}>
                              <Text style={styles.pickerSymbol}>{cfg.symbol}</Text>
                              <View>
                                <Text style={[styles.pickerCode, isSelected && styles.pickerCodeActive]}>{cfg.code}</Text>
                                <Text style={styles.pickerName}>{cfg.name}</Text>
                              </View>
                            </View>
                            {isSelected && <Check size={15} color={colors.primary} />}
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  ))}
                </ScrollView>
              </Pressable>
            </Pressable>
          </Modal>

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
    backgroundColor: colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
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
    borderRadius: 2,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
  },
  logoLetter: {
    ...typography.display.md,
    color: colors.textInverse,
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
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    borderRadius: 2,
    padding: 22,
    marginBottom: 20,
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
  currencyTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    backgroundColor: colors.background,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    borderRadius: radii.sharp,
  },
  currencyTriggerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  currencySymbolLarge: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.primary,
    width: 28,
    textAlign: 'center',
  },
  currencyTriggerCode: {
    ...typography.monoPrimary.tiny,
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  currencyTriggerName: {
    fontSize: 10,
    color: colors.textMuted,
    marginTop: 1,
  },
  // Picker
  pickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(9,13,22,0.85)',
    justifyContent: 'flex-end',
  },
  pickerCard: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
    borderTopWidth: 2,
    borderColor: colors.borderStrong,
    padding: 16,
    paddingBottom: 32,
  },
  pickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 10,
    borderBottomWidth: 1.5,
    borderBottomColor: colors.borderStrong,
  },
  pickerTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.primary,
    letterSpacing: 1,
  },
  regionHeader: {
    fontSize: 9.5,
    fontWeight: '800',
    color: colors.textMuted,
    letterSpacing: 1.5,
    paddingVertical: 8,
    paddingHorizontal: 4,
    marginTop: 4,
  },
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: radii.sharp,
    marginBottom: 2,
  },
  pickerItemSelected: {
    backgroundColor: `${colors.primary}15`,
  },
  pickerItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  pickerSymbol: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textSecondary,
    width: 28,
    textAlign: 'center',
  },
  pickerCode: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  pickerCodeActive: {
    color: colors.primary,
  },
  pickerName: {
    fontSize: 10,
    color: colors.textMuted,
    marginTop: 1,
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
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.sharp,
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
