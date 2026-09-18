import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Modal,
  Pressable,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, AlertCircle, Eye, EyeOff, Check, Shield, ChevronDown, X } from 'lucide-react-native';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';
import { useRegister } from '../../src/api/hooks/useAuth';
import { useToastStore } from '../../src/store/toastStore';
import { getErrorMessage, getFieldErrors } from '../../src/utils/errorMessage';
import { useTheme } from '../../src/theme/useTheme';
import { typography } from '../../src/theme/typography';
import { getCurrencyConfig, getGroupedCurrencies } from '../../src/utils/currency';

const GROUPED_CURRENCIES = getGroupedCurrencies();
const REGION_ORDER = ['South Asia', 'Americas', 'Europe', 'East & Southeast Asia', 'Middle East', 'Africa', 'Oceania'];

export default function RegisterScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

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
          useToastStore.getState().showToast({
            type: 'error',
            title: 'Registration Error',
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
            paddingTop: Math.max(insets.top + 16, 28),
            paddingBottom: Math.max(insets.bottom + 20, 40),
          },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        {/* Top Back Navigation Bar */}
        <View style={styles.topNav}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityRole="button"
            accessibilityLabel="Back to sign in"
          >
            <ArrowLeft size={18} color={colors.textSecondary} />
            <Text style={[styles.backText, { color: colors.textSecondary }]}>Back to sign in</Text>
          </TouchableOpacity>
        </View>

        {/* Brand Meta Header */}
        <View style={styles.brandHeader}>
          <View style={[styles.logoBadge, { backgroundColor: colors.primary }]}>
            <Text style={[styles.logoLetter, { color: colors.white }]}>Z</Text>
          </View>
          <View>
            <Text style={[styles.appName, { color: colors.textPrimary }]}>ZoraFund</Text>
            <Text style={[styles.tagText, { color: colors.textSecondary }]}>Private Wealth Ledger</Text>
          </View>
        </View>

        {/* Page Titles */}
        <View style={styles.pageHeader}>
          <Text style={[styles.pageTitle, { color: colors.textPrimary }]}>Create account</Text>
          <Text style={[styles.pageSubtitle, { color: colors.textSecondary }]}>
            Begin tracking your net worth, budgets, and cash flow offline and synced.
          </Text>
        </View>

        {/* Form Card */}
        <View
          style={[
            styles.formCard,
            { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
          ]}
        >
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

          {/* Confirm Password */}
          <Input
            label="Confirm Password"
            placeholder="Re-type password"
            secureTextEntry={!showConfirmPassword}
            value={passwordConfirmation}
            onChangeText={setPasswordConfirmation}
            error={fieldErrors.password_confirmation}
            rightAccessory={
              <TouchableOpacity
                onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                accessibilityRole="button"
                accessibilityLabel={showConfirmPassword ? 'Hide password' : 'Show password'}
              >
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
            <Text style={[styles.currencyLabel, { color: colors.textSecondary }]}>Primary Currency</Text>
            <TouchableOpacity
              style={[
                styles.currencyTrigger,
                { backgroundColor: colors.background, borderColor: colors.borderSubtle },
              ]}
              onPress={() => setPickerVisible(true)}
              activeOpacity={0.8}
            >
              <View style={styles.currencyTriggerLeft}>
                <Text style={[styles.currencySymbolLarge, { color: colors.primary }]}>
                  {getCurrencyConfig(currency).symbol}
                </Text>
                <View>
                  <Text style={[styles.currencyTriggerCode, { color: colors.textPrimary }]}>
                    {currency}
                  </Text>
                  <Text style={[styles.currencyTriggerName, { color: colors.textMuted }]}>
                    {getCurrencyConfig(currency).name}
                  </Text>
                </View>
              </View>
              <ChevronDown size={16} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <Modal
            transparent
            visible={pickerVisible}
            animationType="slide"
            onRequestClose={() => setPickerVisible(false)}
          >
            <Pressable
              style={styles.pickerOverlay}
              onPress={() => setPickerVisible(false)}
            >
              <Pressable
                style={[
                  styles.pickerCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.borderSubtle,
                    paddingBottom: Math.max(insets.bottom + 16, 32),
                  },
                ]}
                onStartShouldSetResponder={() => true}
              >
                <View style={[styles.pickerHeader, { borderBottomColor: colors.borderSubtle }]}>
                  <Text style={[styles.pickerTitle, { color: colors.textPrimary }]}>
                    Select Primary Currency
                  </Text>
                  <TouchableOpacity
                    onPress={() => setPickerVisible(false)}
                    hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                    accessibilityRole="button"
                    accessibilityLabel="Close currency picker"
                  >
                    <X size={20} color={colors.textSecondary} />
                  </TouchableOpacity>
                </View>
                <ScrollView style={{ maxHeight: 400 }} showsVerticalScrollIndicator={false}>
                  {REGION_ORDER.filter((r) => GROUPED_CURRENCIES[r]).map((region) => (
                    <View key={region}>
                      <Text style={[styles.regionHeader, { color: colors.textMuted }]}>
                        {region}
                      </Text>
                      {GROUPED_CURRENCIES[region].map((cfg) => {
                        const isSelected = currency === cfg.code;
                        return (
                          <TouchableOpacity
                            key={cfg.code}
                            style={[
                              styles.pickerItem,
                              isSelected && { backgroundColor: `${colors.primary}15` },
                            ]}
                            onPress={() => {
                              setCurrency(cfg.code);
                              setPickerVisible(false);
                            }}
                          >
                            <View style={styles.pickerItemLeft}>
                              <Text style={[styles.pickerSymbol, { color: colors.textSecondary }]}>
                                {cfg.symbol}
                              </Text>
                              <View>
                                <Text
                                  style={[
                                    styles.pickerCode,
                                    { color: colors.textPrimary },
                                    isSelected && { color: colors.primary, fontWeight: '700' },
                                  ]}
                                >
                                  {cfg.code}
                                </Text>
                                <Text style={[styles.pickerName, { color: colors.textMuted }]}>
                                  {cfg.name}
                                </Text>
                              </View>
                            </View>
                            {isSelected && <Check size={16} color={colors.primary} />}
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
            title="Create Account"
            onPress={handleRegister}
            loading={registerMutation.isPending}
            style={styles.submitButton}
          />
        </View>

        {/* Sign In Link */}
        <View
          style={[
            styles.loginBox,
            { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
          ]}
        >
          <Text style={[styles.loginPrompt, { color: colors.textSecondary }]}>
            Already have an account?
          </Text>
          <TouchableOpacity onPress={() => router.push('/(auth)/login')}>
            <Text style={[styles.loginLinkText, { color: colors.primary }]}>Sign in</Text>
          </TouchableOpacity>
        </View>

        {/* Security Footer */}
        <View style={styles.trustBar}>
          <Shield size={12} color={colors.textMuted} />
          <Text style={[styles.trustText, { color: colors.textMuted }]}>
            256-bit encryption • Zero third-party tracking
          </Text>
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
  topNav: {
    marginBottom: 16,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  backText: {
    ...typography.body.xs,
    fontSize: 12,
    fontWeight: '600',
  },
  brandHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 20,
  },
  logoBadge: {
    width: 38,
    height: 38,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
  },
  logoLetter: {
    fontSize: 20,
    fontWeight: '800',
  },
  appName: {
    fontSize: 19,
    fontWeight: '700',
  },
  tagText: {
    fontSize: 11,
    marginTop: 1,
  },
  pageHeader: {
    marginBottom: 20,
  },
  pageTitle: {
    ...typography.heading.lg,
    fontSize: 25,
    fontWeight: '700',
    marginBottom: 4,
  },
  pageSubtitle: {
    ...typography.body.sm,
    fontSize: 13,
    lineHeight: 18,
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
  currencySection: {
    marginTop: 4,
    marginBottom: 20,
  },
  currencyLabel: {
    ...typography.body.xs,
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8,
  },
  currencyTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderWidth: 1,
    borderRadius: 8,
  },
  currencyTriggerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  currencySymbolLarge: {
    fontSize: 18,
    fontWeight: '700',
    width: 28,
    textAlign: 'center',
  },
  currencyTriggerCode: {
    ...typography.body.sm,
    fontSize: 13,
    fontWeight: '700',
  },
  currencyTriggerName: {
    ...typography.body.xs,
    fontSize: 11,
    marginTop: 1,
  },
  pickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'flex-end',
  },
  pickerCard: {
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderTopWidth: 1,
    padding: 20,
  },
  pickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  pickerTitle: {
    ...typography.body.sm,
    fontSize: 15,
    fontWeight: '700',
  },
  regionHeader: {
    ...typography.body.xs,
    fontSize: 11,
    fontWeight: '700',
    paddingVertical: 8,
    paddingHorizontal: 4,
    marginTop: 4,
  },
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 8,
    marginBottom: 2,
  },
  pickerItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  pickerSymbol: {
    fontSize: 16,
    fontWeight: '700',
    width: 28,
    textAlign: 'center',
  },
  pickerCode: {
    ...typography.body.sm,
    fontSize: 13,
    fontWeight: '600',
  },
  pickerName: {
    ...typography.body.xs,
    fontSize: 11,
    marginTop: 1,
  },
  submitButton: {
    height: 48,
  },
  loginBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 14,
    marginBottom: 20,
  },
  loginPrompt: {
    ...typography.body.sm,
    fontSize: 13,
  },
  loginLinkText: {
    ...typography.body.sm,
    fontSize: 13,
    fontWeight: '700',
  },
  trustBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  trustText: {
    ...typography.body.xs,
    fontSize: 11,
  },
});
