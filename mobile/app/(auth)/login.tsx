import { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, Platform, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Eye, EyeOff, Zap, UserCheck, X } from 'lucide-react-native';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';
import { AuthLayout } from '../../src/components/auth/AuthLayout';
import { AuthBanner } from '../../src/components/auth/AuthBanner';
import { GoogleSignInButton } from '../../src/components/auth/GoogleSignInButton';
import { useLogin, useGoogleLogin } from '../../src/api/hooks/useAuth';
import { promptGoogleSignIn } from '../../src/services/googleAuth';
import { useAuthStore } from '../../src/store/authStore';
import { useToastStore } from '../../src/store/toastStore';
import { getErrorMessage, getFieldErrors } from '../../src/utils/errorMessage';
import { useTheme } from '../../src/theme/useTheme';
import { useTranslation } from '../../src/store/languageStore';
import { typography } from '../../src/theme/typography';
import { radii, borderWidth } from '../../src/theme/tokens';

export default function LoginScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { t } = useTranslation();
  const lastAccount = useAuthStore((s) => s.lastAccount);
  const clearLastAccount = useAuthStore((s) => s.clearLastAccount);

  const [email, setEmail] = useState(lastAccount?.email ?? '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);

  useEffect(() => {
    if (lastAccount?.email && !email) {
      setEmail(lastAccount.email);
    }
  }, [lastAccount?.email]);

  const [googlePending, setGooglePending] = useState(false);

  const loginMutation = useLogin();
  const googleLoginMutation = useGoogleLogin();

  const handleGoogleLogin = async () => {
    if (googlePending || googleLoginMutation.isPending || loginMutation.isPending) return;
    setFieldErrors({});
    setGeneralError(null);
    setGooglePending(true);
    try {
      const result = await promptGoogleSignIn();
      if (!result) return;
      googleLoginMutation.mutate(
        {
          id_token: result.idToken,
          device_name: `${Platform.OS === 'android' ? 'Android' : Platform.OS === 'ios' ? 'iOS' : 'Web'} Mobile App`,
        },
        {
          onSuccess: () => {
            setGeneralError(null);
            router.replace('/(tabs)');
          },
          onError: (error: unknown) => {
            const msg = getErrorMessage(error, 'Google sign-in failed.');
            setGeneralError(msg);
            useToastStore.getState().showToast({
              type: 'error',
              title: 'Authentication Failed',
              message: msg,
            });
          },
        }
      );
    } catch (error: unknown) {
      const msg = getErrorMessage(error, 'Google sign-in failed.');
      setGeneralError(msg);
    } finally {
      setGooglePending(false);
    }
  };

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
    <AuthLayout title={t('auth.signIn')} subtitle={t('auth.signInSubtitle')} showBrand>
      {generalError ? <AuthBanner tone="error" message={generalError} /> : null}

      {lastAccount?.email ? (
        <View
          style={[
            styles.lastAccountCard,
            { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
          ]}
        >
          <View style={[styles.lastAccountIcon, { backgroundColor: `${colors.primary}15` }]}>
            <UserCheck size={16} color={colors.primary} />
          </View>
          <View style={styles.lastAccountInfo}>
            <Text style={[styles.lastAccountLabel, { color: colors.textMuted }]}>
              {t('auth.continuingAs')}
            </Text>
            {lastAccount.name ? (
              <Text style={[styles.lastAccountValue, { color: colors.textPrimary }]} numberOfLines={1}>
                {lastAccount.name}
              </Text>
            ) : null}
            <Text style={[styles.lastAccountEmail, { color: colors.textSecondary }]} numberOfLines={1}>
              {lastAccount.email}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => {
              void clearLastAccount();
              setEmail('');
              setPassword('');
            }}
            style={styles.switchAccountBtn}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel={t('auth.switchAccount')}
          >
            <X size={16} color={colors.textMuted} />
          </TouchableOpacity>
        </View>
      ) : null}

      <Input
        label={t('auth.email')}
        placeholder="you@example.com"
        autoCapitalize="none"
        keyboardType="email-address"
        autoComplete="email"
        value={email}
        onChangeText={setEmail}
        error={fieldErrors.email}
      />

      <Input
        label={t('auth.password')}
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
        <Text style={[styles.forgotText, { color: colors.primary }]}>{t('auth.forgotPassword')}</Text>
      </TouchableOpacity>

      <Button
        title={t('auth.signIn')}
        onPress={handleLogin}
        loading={loginMutation.isPending}
        style={styles.submitButton}
      />

      <GoogleSignInButton
        label="Continue with Google"
        loading={googlePending || googleLoginMutation.isPending}
        disabled={loginMutation.isPending}
        onPress={handleGoogleLogin}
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
          {t('auth.noAccount')}{' '}
        </Text>
        <TouchableOpacity onPress={() => router.push('/(auth)/register')}>
          <Text style={[styles.registerLinkText, { color: colors.primary }]}>{t('auth.createAccount')}</Text>
        </TouchableOpacity>
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  lastAccountCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: radii.sm,
    borderWidth: borderWidth.hairline,
    marginBottom: 14,
  },
  lastAccountIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lastAccountInfo: {
    flex: 1,
    minWidth: 0,
  },
  lastAccountLabel: {
    ...typography.body.xs,
    fontSize: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  lastAccountValue: {
    ...typography.body.sm,
    fontSize: 13,
    fontWeight: '600',
  },
  lastAccountEmail: {
    ...typography.body.xs,
    fontSize: 12,
  },
  switchAccountBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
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
