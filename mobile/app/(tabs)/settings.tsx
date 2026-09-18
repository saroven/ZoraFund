import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Switch,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  User,
  RefreshCw,
  LogOut,
  Bell,
  ChevronRight,
  Lock,
  Fingerprint,
  KeyRound,
  SlidersHorizontal,
  Eye,
} from 'lucide-react-native';
import { useAuthStore } from '../../src/store/authStore';
import { useSecurityStore } from '../../src/store/securityStore';
import { type ThemeMode } from '../../src/store/themeStore';
import { useTheme } from '../../src/theme/useTheme';
import { useLogout } from '../../src/api/hooks/useAuth';
import { api } from '../../src/api/client';
import { useQueryClient } from '@tanstack/react-query';
import { Card } from '../../src/components/ui/Card';
import { SegmentedControl } from '../../src/components/ui/SegmentedControl';
import { typography } from '../../src/theme/typography';
import { TAB_SCROLL_PADDING_BOTTOM } from '../../src/theme/layout';
import { formatDateTime } from '../../src/utils/dates';
import { useToastStore } from '../../src/store/toastStore';
import { getErrorMessage } from '../../src/utils/errorMessage';

function subscriptionPlan(user: { subscription?: unknown } | null | undefined): string | undefined {
  const sub = user?.subscription as { plan?: unknown; slug?: unknown } | undefined;
  if (typeof sub?.plan === 'string' && sub.plan) return sub.plan;
  if (typeof sub?.slug === 'string' && sub.slug) return sub.slug;
  return undefined;
}

export default function SettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const { colors, themeMode, setThemeMode } = useTheme();

  const user = useAuthStore((state) => state.user);
  const {
    isBiometricsEnabled,
    isBiometricsSupported,
    hasPin,
    isMasked,
    setBiometricsEnabled,
    togglePrivacyMask,
  } = useSecurityStore();

  const logoutMutation = useLogout();
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<string | null>(null);

  const handleSync = async () => {
    if (isSyncing) return;
    setIsSyncing(true);
    try {
      await api.syncDelta();
      await queryClient.invalidateQueries();
      setLastSyncTime(new Date().toISOString());
      useToastStore.getState().showToast({
        type: 'success',
        title: 'Sync Complete',
        message: 'All balances and transactions are up to date.',
      });
    } catch (e: unknown) {
      useToastStore.getState().showToast({
        type: 'error',
        title: 'Sync Failed',
        message: getErrorMessage(e, 'Could not synchronize data.'),
      });
    } finally {
      setIsSyncing(false);
    }
  };

  const handleLogout = () => {
    useToastStore.getState().showConfirm({
      title: 'Sign Out',
      message: 'Are you sure you want to sign out of ZoraFund on this device?',
      confirmText: 'Sign Out',
      isDestructive: true,
      onConfirm: () => {
        logoutMutation.mutate(undefined, {
          onSuccess: () => {
            router.replace('/(auth)/login');
          },
        });
      },
    });
  };

  const planName = subscriptionPlan(user);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 14 }]}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>Settings</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Preferences, security & device configuration
        </Text>
      </View>

      <View style={[styles.headerRule, { backgroundColor: colors.borderSubtle }]} />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: TAB_SCROLL_PADDING_BOTTOM + insets.bottom },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* User Profile Card */}
        <Card style={styles.profileCard}>
          <View style={[styles.avatarCircle, { backgroundColor: colors.surfaceElevated, borderColor: colors.borderSubtle, borderWidth: 1 }]}>
            <User size={22} color={colors.textPrimary} />
          </View>
          <View style={styles.profileInfo}>
            <Text style={[styles.userName, { color: colors.textPrimary }]}>
              {user?.name || 'Account Holder'}
            </Text>
            <Text style={[styles.userEmail, { color: colors.textSecondary }]}>
              {user?.email || ''}
            </Text>
            {planName && (
              <View style={[styles.planBadge, { backgroundColor: colors.surfaceElevated, borderColor: colors.borderSubtle }]}>
                <Text style={[styles.planBadgeText, { color: colors.textSecondary }]}>
                  {planName.toUpperCase()} PLAN
                </Text>
              </View>
            )}
          </View>
          <TouchableOpacity
            style={[styles.editProfileBtn, { borderColor: colors.borderSubtle }]}
            onPress={() => router.push('/modal/edit-profile')}
            accessibilityLabel="Edit profile"
            accessibilityRole="button"
          >
            <Text style={[styles.editProfileText, { color: colors.textSecondary }]}>Edit</Text>
          </TouchableOpacity>
        </Card>

        {/* Section: Appearance */}
        <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>APPEARANCE</Text>
        <Card style={styles.settingsGroup}>
          <View style={styles.themeSelectorRow}>
            <Text style={[styles.settingLabel, { color: colors.textPrimary }]}>Theme</Text>
            <SegmentedControl
              activeTab={themeMode}
              onChange={(val) => setThemeMode(val as ThemeMode)}
              tabs={[
                { label: 'System', value: 'system' },
                { label: 'Dark', value: 'dark' },
                { label: 'Light', value: 'light' },
              ]}
              style={{ flex: 1, marginLeft: 12 }}
            />
          </View>
        </Card>

        {/* Section: Privacy & Security */}
        <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>PRIVACY & SECURITY</Text>
        <Card style={styles.settingsGroup}>
          {/* Privacy Masking Toggle */}
          <TouchableOpacity
            style={styles.settingRowWithBorder}
            onPress={() => togglePrivacyMask()}
            activeOpacity={0.7}
            accessibilityRole="switch"
            accessibilityState={{ checked: isMasked }}
            accessibilityLabel="Privacy Masking"
          >
            <View style={styles.settingIconWrapper}>
              <Eye size={17} color={colors.textSecondary} />
            </View>
            <View style={styles.settingTextCol}>
              <Text style={[styles.settingLabel, { color: colors.textPrimary }]}>
                Privacy Masking
              </Text>
              <Text style={[styles.settingDesc, { color: colors.textMuted }]}>
                Hide financial balances (৳ ••••••)
              </Text>
            </View>
            <Switch
              value={isMasked}
              onValueChange={() => togglePrivacyMask()}
              trackColor={{ false: colors.borderStrong, true: colors.primary }}
              thumbColor={colors.white}
              pointerEvents="none"
            />
          </TouchableOpacity>

          {/* Biometrics */}
          <TouchableOpacity
            style={[styles.settingRowWithBorder, !isBiometricsSupported && { opacity: 0.55 }]}
            onPress={async () => {
              if (!isBiometricsSupported) {
                useToastStore.getState().showToast({
                  type: 'info',
                  title: 'Biometrics unavailable',
                  message: 'Enroll a fingerprint or face in your phone Settings to use biometric unlock.',
                });
                return;
              }
              const enabling = !isBiometricsEnabled;
              const verified = await useSecurityStore.getState().authenticateWithBiometrics(
                enabling ? 'Verify to enable biometric unlock' : 'Verify to disable biometric unlock'
              );
              if (!verified) return;
              await setBiometricsEnabled(enabling);
              useToastStore.getState().showToast({
                type: enabling ? 'success' : 'info',
                title: enabling ? 'Biometric Unlock Enabled' : 'Biometric Unlock Disabled',
                message: enabling
                  ? 'You can now unlock ZoraFund with your fingerprint or face.'
                  : 'Biometric unlock is off. Your PIN still protects the app.',
              });
            }}
            activeOpacity={0.7}
            accessibilityRole="switch"
            accessibilityState={{ checked: isBiometricsEnabled && isBiometricsSupported, disabled: !isBiometricsSupported }}
            accessibilityLabel="Biometric Unlock"
          >
            <View style={styles.settingIconWrapper}>
              <Fingerprint size={17} color={colors.textSecondary} />
            </View>
            <View style={styles.settingTextCol}>
              <Text style={[styles.settingLabel, { color: colors.textPrimary }]}>
                Biometric Unlock
              </Text>
              <Text style={[styles.settingDesc, { color: colors.textMuted }]}>
                {isBiometricsSupported ? 'Face ID or Fingerprint' : 'No biometrics enrolled on this device'}
              </Text>
            </View>
            <Switch
              value={isBiometricsEnabled && isBiometricsSupported}
              onValueChange={(val) => setBiometricsEnabled(val)}
              trackColor={{ false: colors.borderStrong, true: colors.primary }}
              thumbColor={colors.white}
              pointerEvents="none"
            />
          </TouchableOpacity>

          {/* PIN Lock */}
          <TouchableOpacity
            style={styles.settingRowWithBorder}
            onPress={() => router.push('/modal/security-pin')}
            activeOpacity={0.7}
          >
            <View style={styles.settingIconWrapper}>
              <KeyRound size={17} color={colors.textSecondary} />
            </View>
            <View style={styles.settingTextCol}>
              <Text style={[styles.settingLabel, { color: colors.textPrimary }]}>
                App PIN Lock
              </Text>
              <Text style={[styles.settingDesc, { color: colors.textMuted }]}>
                {hasPin ? 'PIN is configured' : 'Set a 4-digit security PIN'}
              </Text>
            </View>
            <ChevronRight size={16} color={colors.textMuted} />
          </TouchableOpacity>

          {/* Password */}
          <TouchableOpacity
            style={styles.settingRow}
            onPress={() => router.push('/modal/change-password')}
            activeOpacity={0.7}
          >
            <View style={styles.settingIconWrapper}>
              <Lock size={17} color={colors.textSecondary} />
            </View>
            <View style={styles.settingTextCol}>
              <Text style={[styles.settingLabel, { color: colors.textPrimary }]}>
                Change Password
              </Text>
              <Text style={[styles.settingDesc, { color: colors.textMuted }]}>
                Update account login credentials
              </Text>
            </View>
            <ChevronRight size={16} color={colors.textMuted} />
          </TouchableOpacity>
        </Card>

        {/* Section: Notifications */}
        <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>PREFERENCES</Text>
        <Card style={styles.settingsGroup}>
          <TouchableOpacity
            style={styles.settingRowWithBorder}
            onPress={() => router.push('/modal/notification-rules')}
            activeOpacity={0.7}
          >
            <View style={styles.settingIconWrapper}>
              <SlidersHorizontal size={17} color={colors.textSecondary} />
            </View>
            <View style={styles.settingTextCol}>
              <Text style={[styles.settingLabel, { color: colors.textPrimary }]}>
                Alert Rules
              </Text>
              <Text style={[styles.settingDesc, { color: colors.textMuted }]}>
                Low balance, budget limits & reminders
              </Text>
            </View>
            <ChevronRight size={16} color={colors.textMuted} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.settingRow}
            onPress={() => router.push('/modal/notifications')}
            activeOpacity={0.7}
          >
            <View style={styles.settingIconWrapper}>
              <Bell size={17} color={colors.textSecondary} />
            </View>
            <View style={styles.settingTextCol}>
              <Text style={[styles.settingLabel, { color: colors.textPrimary }]}>
                Notification Center
              </Text>
              <Text style={[styles.settingDesc, { color: colors.textMuted }]}>
                View received push notices
              </Text>
            </View>
            <ChevronRight size={16} color={colors.textMuted} />
          </TouchableOpacity>
        </Card>

        {/* Section: System & Data */}
        <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>SYSTEM & DATA</Text>
        <Card style={styles.settingsGroup}>
          <TouchableOpacity
            style={styles.settingRow}
            onPress={handleSync}
            disabled={isSyncing}
            activeOpacity={0.7}
          >
            <View style={styles.settingIconWrapper}>
              {isSyncing ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <RefreshCw size={17} color={colors.textSecondary} />
              )}
            </View>
            <View style={styles.settingTextCol}>
              <Text style={[styles.settingLabel, { color: colors.textPrimary }]}>
                {isSyncing ? 'Synchronizing...' : 'Sync Data Now'}
              </Text>
              <Text style={[styles.settingDesc, { color: colors.textMuted }]}>
                {lastSyncTime
                  ? `Last synced: ${formatDateTime(lastSyncTime)}`
                  : 'Refresh offline cache with server'}
              </Text>
            </View>
            <ChevronRight size={16} color={colors.textMuted} />
          </TouchableOpacity>
        </Card>

        {/* Section: Account Actions */}
        <Card style={[styles.settingsGroup, { marginTop: 8 }]}>
          <TouchableOpacity
            style={styles.settingRow}
            onPress={handleLogout}
            disabled={logoutMutation.isPending}
            activeOpacity={0.7}
          >
            <View style={styles.settingIconWrapper}>
              <LogOut size={17} color={colors.danger} />
            </View>
            <View style={styles.settingTextCol}>
              <Text style={[styles.settingLabel, { color: colors.danger }]}>
                {logoutMutation.isPending ? 'Signing Out...' : 'Sign Out'}
              </Text>
              <Text style={[styles.settingDesc, { color: colors.textMuted }]}>
                End current session on this device
              </Text>
            </View>
          </TouchableOpacity>
        </Card>

        <Text style={[styles.versionText, { color: colors.textMuted }]}>
          ZoraFund Mobile v1.0.0 • Institutional PWMS
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  title: {
    ...typography.heading.md,
    fontSize: 20,
    fontWeight: '700',
  },
  subtitle: {
    ...typography.body.sm,
    fontSize: 12,
    marginTop: 2,
  },
  headerRule: {
    height: 1,
  },
  scrollContent: {
    padding: 16,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    marginBottom: 20,
    gap: 12,
  },
  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileInfo: {
    flex: 1,
    gap: 2,
  },
  userName: {
    fontFamily: typography.sans,
    fontSize: 15,
    fontWeight: '600',
  },
  userEmail: {
    fontFamily: typography.sans,
    fontSize: 12,
  },
  planBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    marginTop: 4,
  },
  planBadgeText: {
    ...typography.tabular.sm,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  editProfileBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
  },
  editProfileText: {
    fontFamily: typography.sans,
    fontSize: 12,
    fontWeight: '600',
  },
  sectionTitle: {
    ...typography.tabular.sm,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.8,
    marginBottom: 8,
    marginTop: 12,
    paddingHorizontal: 4,
  },
  settingsGroup: {
    paddingVertical: 2,
    paddingHorizontal: 14,
    marginBottom: 12,
  },
  themeSelectorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    gap: 12,
  },
  settingRowWithBorder: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  settingIconWrapper: {
    width: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingTextCol: {
    flex: 1,
    gap: 2,
  },
  settingLabel: {
    fontFamily: typography.sans,
    fontSize: 14,
    fontWeight: '500',
  },
  settingDesc: {
    fontFamily: typography.sans,
    fontSize: 12,
  },
  versionText: {
    textAlign: 'center',
    ...typography.body.xs,
    fontSize: 11,
    marginTop: 16,
    marginBottom: 8,
  },
});
