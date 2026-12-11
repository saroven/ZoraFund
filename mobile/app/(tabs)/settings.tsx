import { useState, useCallback } from 'react';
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
import { useRouter, useFocusEffect } from 'expo-router';
import { Image } from 'expo-image';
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
  Trash2,
  FileText,
  Sparkles,
  Compass,
  UserPlus,
  LogIn,
} from 'lucide-react-native';
import Constants from 'expo-constants';
import { useAuthStore } from '../../src/store/authStore';
import { useSecurityStore } from '../../src/store/securityStore';
import { useTranslation } from '../../src/store/languageStore';
import { type AppLanguage } from '../../src/i18n/translations';
import { type ThemeMode } from '../../src/store/themeStore';
import { useTheme } from '../../src/theme/useTheme';
import { useLogout } from '../../src/api/hooks/useAuth';
import { runSync } from '../../src/sync/engine';
import { countParkedMutations, retryParkedMutations } from '../../src/sync/bind';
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

function profileInitials(name?: string | null): string {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  const first = parts[0][0] ?? '';
  const last = parts.length > 1 ? (parts[parts.length - 1][0] ?? '') : '';
  return (first + last).toUpperCase();
}

export default function SettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const { colors, themeMode, setThemeMode } = useTheme();
  const { t, language, setLanguage } = useTranslation();

  const user = useAuthStore((state) => state.user);
  const isGuest = useAuthStore((state) => state.isGuest);
  const {
    isBiometricsEnabled,
    isBiometricsSupported,
    hasPin,
    isMasked,
    setBiometricsEnabled,
    refreshBiometricsSupport,
    togglePrivacyMask,
  } = useSecurityStore();

  const [parkedCount, setParkedCount] = useState(0);
  const loadParked = useCallback(async () => {
    try {
      setParkedCount(await countParkedMutations());
    } catch {
      setParkedCount(0);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void refreshBiometricsSupport();
      void loadParked();
    }, [refreshBiometricsSupport, loadParked])
  );

  const logoutMutation = useLogout();
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<string | null>(null);

  const handleSync = async () => {
    if (isGuest) {
      useToastStore.getState().showToast({
        type: 'warning',
        title: 'Offline only',
        message: 'Create an account or sign in to back up and sync this data.',
      });
      return;
    }
    if (isSyncing) return;
    setIsSyncing(true);
    try {
      await runSync();
      await loadParked();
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
            // Lands in offline (guest) mode on the home tab.
            router.replace('/(tabs)');
          },
        });
      },
    });
  };

  const handleEraseGuestData = () => {
    useToastStore.getState().showConfirm({
      title: 'Erase offline data',
      message: 'Permanently delete everything stored on this device? Create an account first to back it up.',
      confirmText: 'Erase',
      isDestructive: true,
      onConfirm: async () => {
        await useAuthStore.getState().logout();
        await loadParked();
      },
    });
  };

  const planName = subscriptionPlan(user);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 14 }]}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>{t('settings.title')}</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          {t('settings.subtitle')}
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
        <Card
          style={styles.profileCard}
          onPress={() => router.push('/modal/edit-profile')}
          accessibilityLabel="Edit profile"
          accessibilityHint="Opens the edit profile screen"
        >
          <View style={[styles.avatarCircle, { backgroundColor: `${colors.primary}15`, borderColor: `${colors.primary}40`, borderWidth: 1 }]}>
            {user?.avatar_url ? (
              <Image source={{ uri: user.avatar_url }} style={styles.avatarImage} contentFit="cover" />
            ) : user?.name?.trim() ? (
              <Text style={[styles.avatarInitials, { color: colors.primary }]}>
                {profileInitials(user?.name)}
              </Text>
            ) : (
              <User size={22} color={colors.primary} />
            )}
          </View>
          <View style={styles.profileInfo}>
            <Text style={[styles.userName, { color: colors.textPrimary }]} numberOfLines={1}>
              {user?.name || 'Account Holder'}
            </Text>
            <Text style={[styles.userEmail, { color: colors.textSecondary }]} numberOfLines={1}>
              {isGuest ? 'Data stays on this device' : user?.email || ''}
            </Text>
            {planName && (
              <View style={[styles.planBadge, { backgroundColor: colors.surfaceElevated, borderColor: colors.borderSubtle }]}>
                <Text style={[styles.planBadgeText, { color: colors.textSecondary }]}>
                  {planName.toUpperCase()} PLAN
                </Text>
              </View>
            )}
          </View>
          <ChevronRight size={16} color={colors.textMuted} />
        </Card>

        {/* Section: Appearance */}
        <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>{t('settings.appearance')}</Text>
        <Card style={styles.settingsGroup}>
          <View style={[styles.themeSelectorRow, { borderBottomWidth: 1, borderBottomColor: colors.borderSubtle }]}>
            <Text style={[styles.settingLabel, { color: colors.textPrimary }]}>{t('settings.theme')}</Text>
            <SegmentedControl
              activeTab={themeMode}
              onChange={(val) => setThemeMode(val as ThemeMode)}
              tabs={[
                { label: t('settings.themeSystem'), value: 'system' },
                { label: t('settings.themeDark'), value: 'dark' },
                { label: t('settings.themeLight'), value: 'light' },
              ]}
              style={{ flex: 1, marginLeft: 12 }}
            />
          </View>
          <View style={styles.themeSelectorRow}>
            <Text style={[styles.settingLabel, { color: colors.textPrimary }]}>{t('settings.language')}</Text>
            <SegmentedControl
              activeTab={language}
              onChange={(val) => setLanguage(val as AppLanguage)}
              tabs={[
                { label: 'English', value: 'en' },
                { label: 'বাংলা', value: 'bn' },
              ]}
              style={{ flex: 1, marginLeft: 12 }}
            />
          </View>
        </Card>

        {/* Section: Privacy & Security */}
        <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>{t('settings.privacySecurity')}</Text>
        <Card style={styles.settingsGroup}>
          {/* Privacy Masking Toggle */}
          <TouchableOpacity
            style={styles.settingRowWithBorder}
            onPress={() => togglePrivacyMask()}
            activeOpacity={0.7}
            accessibilityRole="switch"
            accessibilityState={{ checked: isMasked }}
            accessibilityLabel={t('settings.privacyMasking')}
          >
            <View style={styles.settingIconWrapper}>
              <Eye size={17} color={colors.textSecondary} />
            </View>
            <View style={styles.settingTextCol}>
              <Text style={[styles.settingLabel, { color: colors.textPrimary }]}>
                {t('settings.privacyMasking')}
              </Text>
              <Text style={[styles.settingDesc, { color: colors.textMuted }]}>
                {t('settings.privacyMaskingDesc')}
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
              const supportedNow = await refreshBiometricsSupport();
              if (!supportedNow) {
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
                {t('settings.biometricUnlock')}
              </Text>
              <Text style={[styles.settingDesc, { color: colors.textMuted }]}>
                {isBiometricsSupported ? t('settings.biometricDescSupported') : t('settings.biometricDescUnsupported')}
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
                {t('settings.pinLock')}
              </Text>
              <Text style={[styles.settingDesc, { color: colors.textMuted }]}>
                {hasPin ? t('settings.pinConfigured') : t('settings.pinUnset')}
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
                {t('settings.changePassword')}
              </Text>
              <Text style={[styles.settingDesc, { color: colors.textMuted }]}>
                {t('settings.changePasswordDesc')}
              </Text>
            </View>
            <ChevronRight size={16} color={colors.textMuted} />
          </TouchableOpacity>
        </Card>

        {/* Section: Notifications */}
        <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>{t('settings.preferences')}</Text>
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
                {t('settings.alertRules')}
              </Text>
              <Text style={[styles.settingDesc, { color: colors.textMuted }]}>
                {t('settings.alertRulesDesc')}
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
                {t('settings.notifications')}
              </Text>
              <Text style={[styles.settingDesc, { color: colors.textMuted }]}>
                {t('settings.notificationsDesc')}
              </Text>
            </View>
            <ChevronRight size={16} color={colors.textMuted} />
          </TouchableOpacity>
        </Card>

        {/* Section: Tools & Reports */}
        <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>{t('settings.toolsReports')}</Text>
        <Card style={styles.settingsGroup}>
          <TouchableOpacity
            style={styles.settingRowWithBorder}
            onPress={() => router.push('/modal/reports-launcher')}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={t('settings.reportsExport')}
          >
            <View style={styles.settingIconWrapper}>
              <FileText size={17} color={colors.textSecondary} />
            </View>
            <View style={styles.settingTextCol}>
              <Text style={[styles.settingLabel, { color: colors.textPrimary }]}>
                {t('settings.reportsExport')}
              </Text>
              <Text style={[styles.settingDesc, { color: colors.textMuted }]}>
                {t('settings.reportsExportDesc')}
              </Text>
            </View>
            <ChevronRight size={16} color={colors.textMuted} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.settingRowWithBorder}
            onPress={() => router.push('/modal/insights')}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={t('settings.smartInsights')}
          >
            <View style={styles.settingIconWrapper}>
              <Sparkles size={17} color={colors.textSecondary} />
            </View>
            <View style={styles.settingTextCol}>
              <Text style={[styles.settingLabel, { color: colors.textPrimary }]}>
                {t('settings.smartInsights')}
              </Text>
              <Text style={[styles.settingDesc, { color: colors.textMuted }]}>
                {t('settings.smartInsightsDesc')}
              </Text>
            </View>
            <ChevronRight size={16} color={colors.textMuted} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.settingRow}
            onPress={() => router.push('/modal/onboarding')}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={t('settings.appTour')}
          >
            <View style={styles.settingIconWrapper}>
              <Compass size={17} color={colors.textSecondary} />
            </View>
            <View style={styles.settingTextCol}>
              <Text style={[styles.settingLabel, { color: colors.textPrimary }]}>
                {t('settings.appTour')}
              </Text>
              <Text style={[styles.settingDesc, { color: colors.textMuted }]}>
                {t('settings.appTourDesc')}
              </Text>
            </View>
            <ChevronRight size={16} color={colors.textMuted} />
          </TouchableOpacity>
        </Card>

        {/* Section: System & Data */}
        <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>{t('settings.systemData')}</Text>
        <Card style={styles.settingsGroup}>
          <TouchableOpacity
            style={styles.settingRow}
            onPress={() => void handleSync()}
            disabled={isSyncing}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={t('settings.syncNow')}
            accessibilityState={{ disabled: isSyncing, busy: isSyncing }}
          >
            <View style={styles.settingIconWrapper}>
              <RefreshCw size={17} color={colors.textSecondary} />
            </View>
            <View style={styles.settingTextCol}>
              <Text style={[styles.settingLabel, { color: colors.textPrimary }]}>
                {isSyncing ? t('settings.syncing') : t('settings.syncNow')}
              </Text>
              <Text style={[styles.settingDesc, { color: colors.textMuted }]}>
                {lastSyncTime
                  ? `Last synced: ${formatDateTime(lastSyncTime)}`
                  : t('settings.syncDesc')}
              </Text>
            </View>
            {isSyncing ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : null}
          </TouchableOpacity>
          {parkedCount > 0 ? (
            <View style={[styles.settingRow, { borderTopWidth: 1, borderTopColor: colors.borderSubtle }]}>
              <View style={styles.settingIconWrapper}>
                <RefreshCw size={17} color={colors.warning} />
              </View>
              <View style={styles.settingTextCol}>
                <Text style={[styles.settingLabel, { color: colors.warning }]}>
                  {parkedCount} item{parkedCount === 1 ? '' : 's'} couldn't sync
                </Text>
                <Text style={[styles.settingDesc, { color: colors.textMuted }]}>
                  They may exceed your plan limits. Retry after upgrading or freeing space.
                </Text>
              </View>
              <TouchableOpacity
                onPress={async () => {
                  await retryParkedMutations();
                  await handleSync();
                }}
                accessibilityLabel="Retry syncing parked items"
                hitSlop={8}
              >
                <Text style={[styles.settingLabel, { color: colors.primary }]}>Retry</Text>
              </TouchableOpacity>
            </View>
          ) : null}
        </Card>

        {/* Section: Account Actions */}
        {isGuest ? (
          <Card style={[styles.settingsGroup, { marginTop: 8 }]}>
            <TouchableOpacity
              style={styles.settingRowWithBorder}
              onPress={() => router.push('/(auth)/register')}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Create account to back up offline data"
            >
              <View style={styles.settingIconWrapper}>
                <UserPlus size={17} color={colors.primary} />
              </View>
              <View style={styles.settingTextCol}>
                <Text style={[styles.settingLabel, { color: colors.textPrimary }]}>Create free account</Text>
                <Text style={[styles.settingDesc, { color: colors.textMuted }]}>
                  Back up this device's data and sync with the web app
                </Text>
              </View>
              <ChevronRight size={16} color={colors.textMuted} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.settingRowWithBorder}
              onPress={() => router.push('/(auth)/login')}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Sign in to existing account"
            >
              <View style={styles.settingIconWrapper}>
                <LogIn size={17} color={colors.primary} />
              </View>
              <View style={styles.settingTextCol}>
                <Text style={[styles.settingLabel, { color: colors.textPrimary }]}>Sign in</Text>
                <Text style={[styles.settingDesc, { color: colors.textMuted }]}>
                  Merge this device's data into your existing account
                </Text>
              </View>
              <ChevronRight size={16} color={colors.textMuted} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.settingRow}
              onPress={handleEraseGuestData}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Erase offline data"
            >
              <View style={styles.settingIconWrapper}>
                <Trash2 size={17} color={colors.danger} />
              </View>
              <View style={styles.settingTextCol}>
                <Text style={[styles.settingLabel, { color: colors.danger }]}>Erase offline data</Text>
                <Text style={[styles.settingDesc, { color: colors.textMuted }]}>
                  Permanently delete everything stored on this device
                </Text>
              </View>
            </TouchableOpacity>
          </Card>
        ) : (
        <Card style={[styles.settingsGroup, { marginTop: 8 }]}>
          <TouchableOpacity
            style={styles.settingRowWithBorder}
            onPress={handleLogout}
            disabled={logoutMutation.isPending}
            activeOpacity={0.7}
          >
            <View style={styles.settingIconWrapper}>
              <LogOut size={17} color={colors.danger} />
            </View>
            <View style={styles.settingTextCol}>
              <Text style={[styles.settingLabel, { color: colors.danger }]}>
                {logoutMutation.isPending ? 'Signing Out...' : t('settings.signOut')}
              </Text>
              <Text style={[styles.settingDesc, { color: colors.textMuted }]}>
                {t('settings.signOutDesc')}
              </Text>
            </View>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.settingRow}
            onPress={() => router.push('/modal/delete-account')}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={t('settings.deleteAccount')}
          >
            <View style={styles.settingIconWrapper}>
              <Trash2 size={17} color={colors.danger} />
            </View>
            <View style={styles.settingTextCol}>
              <Text style={[styles.settingLabel, { color: colors.danger }]}>
                {t('settings.deleteAccount')}
              </Text>
              <Text style={[styles.settingDesc, { color: colors.textMuted }]}>
                {t('settings.deleteAccountDesc')}
              </Text>
            </View>
            <ChevronRight size={16} color={colors.textMuted} />
          </TouchableOpacity>
        </Card>
        )}

        <Text style={[styles.versionText, { color: colors.textMuted }]}>
          ZoraFund v{Constants.expoConfig?.version ?? '1.1.1'}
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
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: 46,
    height: 46,
    borderRadius: 23,
  },
  avatarInitials: {
    fontFamily: typography.sans,
    fontSize: 16,
    fontWeight: '700',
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
    paddingVertical: 3,
    borderRadius: 2,
    borderWidth: 1,
    marginTop: 5,
  },
  planBadgeText: {
    ...typography.tabular.sm,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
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
