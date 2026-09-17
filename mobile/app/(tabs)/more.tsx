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
  Shield,
  RefreshCw,
  LogOut,
  Bell,
  Scale,
  Target,
  ChevronRight,
  Lock,
  RefreshCcw,
  Sparkles,
  Fingerprint,
  KeyRound,
  SlidersHorizontal,
  Sun,
  Moon,
  Smartphone,
} from 'lucide-react-native';
import { useAuthStore } from '../../src/store/authStore';
import { useSecurityStore } from '../../src/store/securityStore';
import { type ThemeMode } from '../../src/store/themeStore';
import { useTheme } from '../../src/theme/useTheme';
import { useLogout } from '../../src/api/hooks/useAuth';
import { useProfile } from '../../src/api/hooks/useProfile';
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

export default function MoreScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const { colors, themeMode, setThemeMode } = useTheme();

  const userFromStore = useAuthStore((state) => state.user);
  const { data: liveProfile } = useProfile();
  const user = liveProfile || userFromStore;
  const logoutMutation = useLogout();

  const { isBiometricsEnabled, setBiometricsEnabled, isBiometricsSupported, hasPin } = useSecurityStore();

  const [isSyncing, setIsSyncing] = useState(false);

  const handleManualSync = async () => {
    setIsSyncing(true);
    try {
      const res = await api.syncDelta();
      await queryClient.invalidateQueries({ refetchType: 'active' });
      const formattedTime = formatDateTime(res.data.server_timestamp);
      useToastStore.getState().showToast({
        type: 'success',
        title: 'Sync Complete',
        message: `Synced with cloud as of ${formattedTime}.`,
      });
    } catch (e: unknown) {
      useToastStore.getState().showToast({
        type: 'error',
        title: 'Sync Failed',
        message: getErrorMessage(e, 'Could not sync with server.'),
      });
    } finally {
      setIsSyncing(false);
    }
  };

  const handleLogout = () => {
    useToastStore.getState().showConfirm({
      title: 'Sign Out',
      message: 'Are you sure you want to sign out of this device?',
      confirmText: 'Sign Out',
      isDestructive: true,
      onConfirm: () => logoutMutation.mutate(),
    });
  };

  const handleLogoutAll = () => {
    useToastStore.getState().showConfirm({
      title: 'Sign Out All Devices',
      message: 'Are you sure you want to revoke sessions across all your devices?',
      confirmText: 'Sign Out Everywhere',
      isDestructive: true,
      onConfirm: async () => {
        try {
          await api.logoutAll();
        } catch (e: unknown) {
          useToastStore.getState().showToast({
            type: 'warning',
            title: 'Session Warning',
            message: getErrorMessage(e, 'Remote session revocation encountered an issue, signing out locally.'),
          });
        }
        useAuthStore.getState().logout();
      },
    });
  };

  const themeTabs = [
    { label: 'System', value: 'system' as ThemeMode },
    { label: 'Light', value: 'light' as ThemeMode },
    { label: 'Dark', value: 'dark' as ThemeMode },
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.headerContainer, { paddingTop: insets.top + 14 }]}>
        <View style={styles.headerLeft}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Settings & Tools</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Account & Preferences</Text>
        </View>
      </View>
      <View style={[styles.headerRule, { backgroundColor: colors.borderSubtle }]} />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* Profile Card */}
        <TouchableOpacity activeOpacity={0.85} onPress={() => router.push('/modal/edit-profile')}>
          <Card style={styles.profileCard}>
            <View style={[styles.avatar, { backgroundColor: colors.incomeMuted }]}>
              <User size={22} color={colors.primary} />
            </View>
            <View style={styles.profileInfo}>
              <Text style={[styles.profileName, { color: colors.textPrimary }]}>
                {user?.name || 'User'}
              </Text>
              <Text style={[styles.profileEmail, { color: colors.textSecondary }]}>
                {user?.email}
              </Text>
              <View
                style={[
                  styles.tierPill,
                  { backgroundColor: colors.surfaceElevated, borderColor: colors.borderSubtle },
                ]}
              >
                <Text style={[styles.tierText, { color: colors.textSecondary }]}>
                  Plan: {(subscriptionPlan(user) || 'Free').toUpperCase()} • {user?.currency || 'BDT'}
                </Text>
              </View>
            </View>
            <ChevronRight size={18} color={colors.textMuted} />
          </Card>
        </TouchableOpacity>

        {/* Sync Button */}
        <TouchableOpacity
          activeOpacity={0.8}
          style={[
            styles.syncButton,
            { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
          ]}
          onPress={handleManualSync}
          disabled={isSyncing}
        >
          {isSyncing ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <RefreshCw size={15} color={colors.primary} />
          )}
          <Text style={[styles.syncButtonText, { color: colors.primary }]}>
            {isSyncing ? 'Synchronizing with cloud...' : 'Sync Ledger with Cloud'}
          </Text>
        </TouchableOpacity>

        {/* Appearance Section (Light / Dark / System) */}
        <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
          Appearance
        </Text>
        <Card style={styles.menuCard}>
          <View style={styles.themeSelectorWrapper}>
            <View style={styles.themeLabelRow}>
              {themeMode === 'light' ? (
                <Sun size={16} color={colors.primary} />
              ) : themeMode === 'dark' ? (
                <Moon size={16} color={colors.primary} />
              ) : (
                <Smartphone size={16} color={colors.primary} />
              )}
              <Text style={[styles.menuItemText, { color: colors.textPrimary }]}>
                Theme Mode
              </Text>
            </View>

            <SegmentedControl
              tabs={themeTabs}
              activeTab={themeMode}
              onChange={(mode) => setThemeMode(mode as ThemeMode)}
              style={{ marginTop: 10 }}
            />
          </View>
        </Card>

        {/* Wealth Tools */}
        <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
          Wealth Tools
        </Text>
        <Card style={styles.menuCard}>
          <TouchableOpacity style={styles.menuItem} onPress={() => router.push('/modal/insights')} activeOpacity={0.7}>
            <View style={styles.menuItemLeft}>
              <View style={[styles.iconBox, { backgroundColor: colors.incomeMuted }]}>
                <Sparkles size={16} color={colors.primary} />
              </View>
              <Text style={[styles.menuItemText, { color: colors.textPrimary }]}>Financial Insights</Text>
            </View>
            <ChevronRight size={16} color={colors.textMuted} />
          </TouchableOpacity>

          <View style={[styles.menuDivider, { backgroundColor: colors.borderSubtle }]} />

          <TouchableOpacity style={styles.menuItem} onPress={() => router.push('/modal/health-diagnostics')} activeOpacity={0.7}>
            <View style={styles.menuItemLeft}>
              <View style={[styles.iconBox, { backgroundColor: colors.transferMuted }]}>
                <Shield size={16} color={colors.secondary} />
              </View>
              <Text style={[styles.menuItemText, { color: colors.textPrimary }]}>Health Diagnostics</Text>
            </View>
            <ChevronRight size={16} color={colors.textMuted} />
          </TouchableOpacity>

          <View style={[styles.menuDivider, { backgroundColor: colors.borderSubtle }]} />

          <TouchableOpacity style={styles.menuItem} onPress={() => router.push('/(tabs)/debts')} activeOpacity={0.7}>
            <View style={styles.menuItemLeft}>
              <View style={[styles.iconBox, { backgroundColor: colors.transferMuted }]}>
                <Scale size={16} color={colors.secondary} />
              </View>
              <Text style={[styles.menuItemText, { color: colors.textPrimary }]}>Debt Tracker</Text>
            </View>
            <ChevronRight size={16} color={colors.textMuted} />
          </TouchableOpacity>

          <View style={[styles.menuDivider, { backgroundColor: colors.borderSubtle }]} />

          <TouchableOpacity style={styles.menuItem} onPress={() => router.push('/(tabs)/goals')} activeOpacity={0.7}>
            <View style={styles.menuItemLeft}>
              <View style={[styles.iconBox, { backgroundColor: colors.incomeMuted }]}>
                <Target size={16} color={colors.primary} />
              </View>
              <Text style={[styles.menuItemText, { color: colors.textPrimary }]}>Savings Goals</Text>
            </View>
            <ChevronRight size={16} color={colors.textMuted} />
          </TouchableOpacity>

          <View style={[styles.menuDivider, { backgroundColor: colors.borderSubtle }]} />

          <TouchableOpacity style={styles.menuItem} onPress={() => router.push('/(tabs)/recurring')} activeOpacity={0.7}>
            <View style={styles.menuItemLeft}>
              <View style={[styles.iconBox, { backgroundColor: colors.warningMuted }]}>
                <RefreshCcw size={16} color={colors.warning} />
              </View>
              <Text style={[styles.menuItemText, { color: colors.textPrimary }]}>Recurring Rules</Text>
            </View>
            <ChevronRight size={16} color={colors.textMuted} />
          </TouchableOpacity>
        </Card>

        {/* Security & Privacy */}
        <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
          Security & Privacy
        </Text>
        <Card style={styles.menuCard}>
          {isBiometricsSupported ? (
            <>
              <View style={styles.menuItem}>
                <View style={styles.menuItemLeft}>
                  <View style={[styles.iconBox, { backgroundColor: colors.incomeMuted }]}>
                    <Fingerprint size={16} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.menuItemText, { color: colors.textPrimary }]}>
                      Biometric / Face ID Lock
                    </Text>
                    <Text style={[styles.menuItemSubtext, { color: colors.textMuted }]}>
                      Prompt authentication on app resume
                    </Text>
                  </View>
                </View>
                <Switch
                  value={isBiometricsEnabled}
                  onValueChange={(val) => setBiometricsEnabled(val)}
                  trackColor={{ false: colors.border, true: colors.primary }}
                  thumbColor="#FFFFFF"
                />
              </View>

              <View style={[styles.menuDivider, { backgroundColor: colors.borderSubtle }]} />
            </>
          ) : null}

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => router.push('/modal/security-pin')}
            activeOpacity={0.7}
          >
            <View style={styles.menuItemLeft}>
              <View style={[styles.iconBox, { backgroundColor: colors.transferMuted }]}>
                <KeyRound size={16} color={colors.secondary} />
              </View>
              <View>
                <Text style={[styles.menuItemText, { color: colors.textPrimary }]}>Security PIN Code</Text>
                <Text style={[styles.menuItemSubtext, { color: colors.textMuted }]}>
                  {hasPin ? '4-digit PIN configured' : 'Not configured'}
                </Text>
              </View>
            </View>
            <ChevronRight size={16} color={colors.textMuted} />
          </TouchableOpacity>

          <View style={[styles.menuDivider, { backgroundColor: colors.borderSubtle }]} />

          <TouchableOpacity style={styles.menuItem} onPress={() => router.push('/modal/change-password')} activeOpacity={0.7}>
            <View style={styles.menuItemLeft}>
              <View style={[styles.iconBox, { backgroundColor: colors.transferMuted }]}>
                <Lock size={16} color={colors.secondary} />
              </View>
              <Text style={[styles.menuItemText, { color: colors.textPrimary }]}>Change Password</Text>
            </View>
            <ChevronRight size={16} color={colors.textMuted} />
          </TouchableOpacity>
        </Card>

        {/* Notifications & Preferences */}
        <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
          Notifications & Alerts
        </Text>
        <Card style={styles.menuCard}>
          <TouchableOpacity style={styles.menuItem} onPress={() => router.push('/modal/notifications')} activeOpacity={0.7}>
            <View style={styles.menuItemLeft}>
              <View style={[styles.iconBox, { backgroundColor: colors.incomeMuted }]}>
                <Bell size={16} color={colors.primary} />
              </View>
              <Text style={[styles.menuItemText, { color: colors.textPrimary }]}>Notifications Inbox</Text>
            </View>
            <ChevronRight size={16} color={colors.textMuted} />
          </TouchableOpacity>

          <View style={[styles.menuDivider, { backgroundColor: colors.borderSubtle }]} />

          <TouchableOpacity style={styles.menuItem} onPress={() => router.push('/modal/notification-rules')} activeOpacity={0.7}>
            <View style={styles.menuItemLeft}>
              <View style={[styles.iconBox, { backgroundColor: colors.incomeMuted }]}>
                <SlidersHorizontal size={16} color={colors.primary} />
              </View>
              <Text style={[styles.menuItemText, { color: colors.textPrimary }]}>Alert Rules & Preferences</Text>
            </View>
            <ChevronRight size={16} color={colors.textMuted} />
          </TouchableOpacity>
        </Card>

        {/* Session Management */}
        <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
          Session & Danger Zone
        </Text>
        <Card style={styles.menuCard}>
          <TouchableOpacity style={styles.menuItem} onPress={handleLogout} activeOpacity={0.7}>
            <View style={styles.menuItemLeft}>
              <View style={[styles.iconBox, { backgroundColor: colors.surfaceElevated }]}>
                <LogOut size={16} color={colors.textSecondary} />
              </View>
              <Text style={[styles.menuItemText, { color: colors.textPrimary }]}>Sign Out</Text>
            </View>
          </TouchableOpacity>

          <View style={[styles.menuDivider, { backgroundColor: colors.borderSubtle }]} />

          <TouchableOpacity style={styles.menuItem} onPress={handleLogoutAll} activeOpacity={0.7}>
            <View style={styles.menuItemLeft}>
              <View style={[styles.iconBox, { backgroundColor: colors.expenseMuted }]}>
                <LogOut size={16} color={colors.danger} />
              </View>
              <Text style={[styles.menuItemText, { color: colors.danger }]}>Sign Out All Devices</Text>
            </View>
          </TouchableOpacity>
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerContainer: {
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  headerLeft: {
    gap: 2,
  },
  title: {
    ...typography.display.lg,
    fontSize: 22,
    fontWeight: '700',
  },
  subtitle: {
    ...typography.body.sm,
    fontSize: 12,
  },
  headerRule: {
    height: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: TAB_SCROLL_PADDING_BOTTOM,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    marginBottom: 12,
    gap: 12,
  },
  avatar: {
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
  profileName: {
    ...typography.body.bold,
    fontSize: 15,
    fontWeight: '600',
  },
  profileEmail: {
    ...typography.body.sm,
    fontSize: 12,
  },
  tierPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    marginTop: 4,
  },
  tierText: {
    ...typography.monoPrimary.tiny,
    fontSize: 10,
    fontWeight: '600',
  },
  syncButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 6,
    paddingVertical: 12,
    marginBottom: 18,
    minHeight: 44,
  },
  syncButtonText: {
    ...typography.body.bold,
    fontSize: 13,
    fontWeight: '600',
  },
  sectionLabel: {
    ...typography.body.sm,
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8,
    marginLeft: 2,
  },
  menuCard: {
    padding: 0,
    marginBottom: 18,
  },
  themeSelectorWrapper: {
    padding: 14,
  },
  themeLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 13,
    minHeight: 48,
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuItemText: {
    ...typography.body.md,
    fontSize: 14,
    fontWeight: '500',
  },
  menuItemSubtext: {
    ...typography.body.sm,
    fontSize: 11,
    marginTop: 1,
  },
  menuDivider: {
    height: 1,
    marginLeft: 58,
  },
});
