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
  Trash2,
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
} from 'lucide-react-native';
import { useAuthStore } from '../../src/store/authStore';
import { useSecurityStore } from '../../src/store/securityStore';
import { useLogout, useDeleteAccount } from '../../src/api/hooks/useAuth';
import { useProfile } from '../../src/api/hooks/useProfile';
import { api } from '../../src/api/client';
import { useQueryClient } from '@tanstack/react-query';
import { Card } from '../../src/components/ui/Card';
import { HeaderTag } from '../../src/components/ui/HeaderTag';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';
import { colors } from '../../src/theme/colors';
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
  const userFromStore = useAuthStore((state) => state.user);
  const { data: liveProfile } = useProfile();
  const user = liveProfile || userFromStore;
  const logoutMutation = useLogout();
  const deleteAccountMutation = useDeleteAccount();

  const { isBiometricsEnabled, setBiometricsEnabled, isBiometricsSupported, hasPin } = useSecurityStore();

  const [isSyncing, setIsSyncing] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');

  const handleManualSync = async () => {
    setIsSyncing(true);
    try {
      const res = await api.syncDelta();
      await queryClient.invalidateQueries({ refetchType: 'active' });
      const formattedTime = formatDateTime(res.data.server_timestamp);
      useToastStore.getState().showToast({
        type: 'success',
        title: 'Sync Complete',
        message: `Synced with server as of ${formattedTime}.`,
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
      confirmText: 'SIGN OUT',
      isDestructive: true,
      onConfirm: () => logoutMutation.mutate(),
    });
  };

  const handleLogoutAll = () => {
    useToastStore.getState().showConfirm({
      title: 'Sign Out All Devices',
      message: 'Are you sure you want to revoke sessions across all your devices?',
      confirmText: 'SIGN OUT EVERYWHERE',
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

  const handleDeleteAccount = () => {
    if (!deletePassword) {
      useToastStore.getState().showToast({
        type: 'warning',
        title: 'Password Required',
        message: 'Please enter your password to confirm account deletion.',
      });
      return;
    }

    useToastStore.getState().showConfirm({
      title: 'Permanent Deletion',
      message: 'This will permanently delete your account, personal data, and revoke all active mobile sessions. This action cannot be undone.',
      confirmText: 'PERMANENTLY DELETE',
      isDestructive: true,
      onConfirm: () => {
        deleteAccountMutation.mutate(deletePassword, {
          onError: (err: unknown) => {
            useToastStore.getState().showToast({
              type: 'error',
              title: 'Deletion Failed',
              message: getErrorMessage(err, 'Incorrect password.'),
            });
          },
        });
      },
    });
  };

  return (
    <View style={styles.container}>
      <View style={[styles.headerContainer, { paddingTop: insets.top + 14 }]}>
        <View style={styles.headerLeft}>
          <HeaderTag label="SYSTEM & PROFILE" />
          <Text style={styles.title}>Settings & More</Text>
        </View>
      </View>
      <View style={styles.headerRule} />

      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <TouchableOpacity activeOpacity={0.85} onPress={() => router.push('/modal/edit-profile')}>
          <Card style={styles.profileCard}>
            <View style={styles.avatar}>
              <User size={24} color={colors.primary} />
            </View>
            <View style={styles.profileInfo}>
              <Text style={styles.profileName}>{user?.name || 'User'}</Text>
              <Text style={styles.profileEmail}>{user?.email}</Text>
              <View style={styles.tierPill}>
                <Text style={styles.tierText}>
                  PLAN: {(subscriptionPlan(user) || 'FREE').toUpperCase()} • {user?.currency || 'BDT'}
                </Text>
              </View>
            </View>
            <ChevronRight size={18} color={colors.textMuted} />
          </Card>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.8}
          style={styles.syncButton}
          onPress={handleManualSync}
          disabled={isSyncing}
        >
          {isSyncing ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <RefreshCw size={15} color={colors.primary} />
          )}
          <Text style={styles.syncButtonText}>
            {isSyncing ? 'SYNCHRONIZING WITH CLOUD...' : 'SYNC OFFLINE LEDGER NOW'}
          </Text>
        </TouchableOpacity>

        <Text style={styles.sectionLabel}>WEALTH TOOLS</Text>
        <Card style={styles.menuCard}>
          <TouchableOpacity style={styles.menuItem} onPress={() => router.push('/modal/insights')} activeOpacity={0.7}>
            <View style={styles.menuItemLeft}>
              <View style={styles.iconBox}>
                <Sparkles size={16} color={colors.primary} />
              </View>
              <Text style={styles.menuItemText}>AI Financial Insights</Text>
            </View>
            <ChevronRight size={16} color={colors.textMuted} />
          </TouchableOpacity>

          <View style={styles.menuDivider} />

          <TouchableOpacity style={styles.menuItem} onPress={() => router.push('/modal/health-diagnostics')} activeOpacity={0.7}>
            <View style={styles.menuItemLeft}>
              <View style={styles.iconBox}>
                <Shield size={16} color={colors.secondary} />
              </View>
              <Text style={styles.menuItemText}>Health Diagnostics</Text>
            </View>
            <ChevronRight size={16} color={colors.textMuted} />
          </TouchableOpacity>

          <View style={styles.menuDivider} />

          <TouchableOpacity style={styles.menuItem} onPress={() => router.push('/(tabs)/debts')} activeOpacity={0.7}>
            <View style={styles.menuItemLeft}>
              <View style={styles.iconBox}>
                <Scale size={16} color={colors.secondary} />
              </View>
              <Text style={styles.menuItemText}>Debt Tracker</Text>
            </View>
            <ChevronRight size={16} color={colors.textMuted} />
          </TouchableOpacity>

          <View style={styles.menuDivider} />

          <TouchableOpacity style={styles.menuItem} onPress={() => router.push('/(tabs)/goals')} activeOpacity={0.7}>
            <View style={styles.menuItemLeft}>
              <View style={styles.iconBox}>
                <Target size={16} color={colors.primary} />
              </View>
              <Text style={styles.menuItemText}>Savings Goals</Text>
            </View>
            <ChevronRight size={16} color={colors.textMuted} />
          </TouchableOpacity>

          <View style={styles.menuDivider} />

          <TouchableOpacity style={styles.menuItem} onPress={() => router.push('/(tabs)/recurring')} activeOpacity={0.7}>
            <View style={styles.menuItemLeft}>
              <View style={styles.iconBox}>
                <RefreshCcw size={16} color={colors.warning} />
              </View>
              <Text style={styles.menuItemText}>Recurring Transactions</Text>
            </View>
            <ChevronRight size={16} color={colors.textMuted} />
          </TouchableOpacity>
        </Card>

        <Text style={styles.sectionLabel}>SECURITY & PRIVACY</Text>
        <Card style={styles.menuCard}>
          {isBiometricsSupported ? (
            <>
              <View style={styles.menuItem}>
                <View style={styles.menuItemLeft}>
                  <View style={styles.iconBox}>
                    <Fingerprint size={16} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.menuItemText}>Biometric / Face ID Lock</Text>
                    <Text style={styles.menuItemSubtext}>
                      Prompt authentication on app resume
                    </Text>
                  </View>
                </View>
                <Switch
                  value={isBiometricsEnabled}
                  onValueChange={(val) => setBiometricsEnabled(val)}
                  trackColor={{ false: colors.border, true: colors.primary }}
                  thumbColor={colors.white}
                />
              </View>

              <View style={styles.menuDivider} />
            </>
          ) : null}

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => router.push('/modal/security-pin')}
            activeOpacity={0.7}
          >
            <View style={styles.menuItemLeft}>
              <View style={styles.iconBox}>
                <KeyRound size={16} color={colors.secondary} />
              </View>
              <View>
                <Text style={styles.menuItemText}>Security PIN Code</Text>
                <Text style={styles.menuItemSubtext}>
                  {hasPin ? '4-digit PIN configured' : 'Not configured'}
                </Text>
              </View>
            </View>
            <ChevronRight size={16} color={colors.textMuted} />
          </TouchableOpacity>
        </Card>

        <Text style={styles.sectionLabel}>ACCOUNT & NOTIFICATIONS</Text>
        <Card style={styles.menuCard}>
          <TouchableOpacity style={styles.menuItem} onPress={() => router.push('/modal/notifications')} activeOpacity={0.7}>
            <View style={styles.menuItemLeft}>
              <View style={styles.iconBox}>
                <Bell size={16} color={colors.primary} />
              </View>
              <Text style={styles.menuItemText}>Notifications Inbox</Text>
            </View>
            <ChevronRight size={16} color={colors.textMuted} />
          </TouchableOpacity>

          <View style={styles.menuDivider} />

          <TouchableOpacity style={styles.menuItem} onPress={() => router.push('/modal/notification-rules')} activeOpacity={0.7}>
            <View style={styles.menuItemLeft}>
              <View style={styles.iconBox}>
                <SlidersHorizontal size={16} color={colors.primary} />
              </View>
              <Text style={styles.menuItemText}>Alert Rules & Preferences</Text>
            </View>
            <ChevronRight size={16} color={colors.textMuted} />
          </TouchableOpacity>

          <View style={styles.menuDivider} />

          <TouchableOpacity style={styles.menuItem} onPress={() => router.push('/modal/change-password')} activeOpacity={0.7}>
            <View style={styles.menuItemLeft}>
              <View style={styles.iconBox}>
                <Lock size={16} color={colors.secondary} />
              </View>
              <Text style={styles.menuItemText}>Change Password</Text>
            </View>
            <ChevronRight size={16} color={colors.textMuted} />
          </TouchableOpacity>

          <View style={styles.menuDivider} />

          <TouchableOpacity style={styles.menuItem} onPress={handleLogout} activeOpacity={0.7}>
            <View style={styles.menuItemLeft}>
              <View style={styles.iconBox}>
                <LogOut size={16} color={colors.secondary} />
              </View>
              <Text style={styles.menuItemText}>Sign Out</Text>
            </View>
          </TouchableOpacity>

          <View style={styles.menuDivider} />

          <TouchableOpacity style={styles.menuItem} onPress={handleLogoutAll} activeOpacity={0.7}>
            <View style={styles.menuItemLeft}>
              <View style={styles.iconBox}>
                <LogOut size={16} color={colors.danger} />
              </View>
              <Text style={[styles.menuItemText, { color: colors.danger }]}>Sign Out All Devices</Text>
            </View>
          </TouchableOpacity>
        </Card>


        <Text style={styles.sectionLabel}>DANGER ZONE</Text>
        <Card style={styles.menuCard}>
          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => setShowDeleteModal(!showDeleteModal)}
            activeOpacity={0.7}
          >
            <View style={styles.menuItemLeft}>
              <View style={[styles.iconBox, { borderColor: `${colors.danger}40`, backgroundColor: `${colors.danger}10` }]}>
                <Trash2 size={16} color={colors.danger} />
              </View>
              <Text style={[styles.menuItemText, { color: colors.danger }]}>
                Delete Account (Google Play Compliance)
              </Text>
            </View>
          </TouchableOpacity>
        </Card>

        {showDeleteModal && (
          <Card style={styles.deleteConfirmCard}>
            <Text style={styles.deleteTitle}>DELETE YOUR ACCOUNT & DATA</Text>
            <Text style={styles.deleteDesc}>
              To verify and process your deletion request under Google Play policies, please
              confirm your current password.
            </Text>
            <Input
              label="Current Password"
              placeholder="••••••••"
              secureTextEntry
              value={deletePassword}
              onChangeText={setDeletePassword}
            />
            <Button
              title="Confirm Permanent Deletion"
              variant="danger"
              onPress={handleDeleteAccount}
              loading={deleteAccountMutation.isPending}
            />
          </Card>
        )}

        <View style={styles.footer}>
          <Shield size={12} color={colors.textMuted} />
          <Text style={styles.footerText}>ZoraFund v1.0.0 • React Native Client</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  headerContainer: {
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  headerLeft: {
    flex: 1,
  },
  commandLabel: {
    ...typography.monoPrimary.tiny,
    color: colors.textMuted,
    marginBottom: 2,
  },
  title: {
    ...typography.display.lg,
    fontSize: 22,
    color: colors.textPrimary,
  },
  headerRule: {
    height: 2,
    backgroundColor: colors.borderStrong,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: TAB_SCROLL_PADDING_BOTTOM,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    marginBottom: 12,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 2,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 2,
    backgroundColor: `${colors.primary}20`,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    ...typography.heading.card,
    fontSize: 16,
    color: colors.textPrimary,
  },
  profileEmail: {
    ...typography.body.sm,
    color: colors.textMuted,
    marginBottom: 4,
  },
  tierPill: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surfaceElevated,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tierText: {
    ...typography.monoPrimary.tiny,
    fontSize: 9,
    fontWeight: '700',
    color: colors.primary,
  },
  syncButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.primaryDark,
    paddingVertical: 12,
    borderRadius: 2,
    marginBottom: 16,
  },
  syncButtonText: {
    ...typography.monoPrimary.label,
    color: colors.primary,
    fontSize: 11,
    letterSpacing: 1.2,
  },
  sectionLabel: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: colors.textMuted,
    marginTop: 6,
    marginBottom: 8,
  },
  menuCard: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    borderRadius: 2,
    marginBottom: 16,
    padding: 0,
    overflow: 'hidden',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  iconBox: {
    width: 30,
    height: 30,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuItemText: {
    ...typography.heading.card,
    fontSize: 13,
    color: colors.textPrimary,
  },
  menuItemSubtext: {
    ...typography.monoPrimary.tiny,
    fontSize: 9,
    color: colors.textMuted,
    marginTop: 1,
  },
  menuDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginLeft: 54,
  },
  deleteConfirmCard: {
    backgroundColor: `${colors.danger}15`,
    borderWidth: 1.5,
    borderColor: `${colors.danger}60`,
    marginBottom: 16,
    padding: 14,
  },
  deleteTitle: {
    ...typography.monoPrimary.label,
    fontSize: 12,
    color: colors.danger,
    marginBottom: 4,
  },
  deleteDesc: {
    ...typography.body.sm,
    color: colors.textSecondary,
    fontSize: 11,
    lineHeight: 16,
    marginBottom: 12,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 16,
  },
  footerText: {
    ...typography.monoPrimary.tiny,
    color: colors.textMuted,
    fontSize: 10,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(9, 13, 22, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  pinModalCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.borderHard,
    borderRadius: 2,
    padding: 20,
  },
  modalTitle: {
    ...typography.monoPrimary.label,
    fontSize: 12,
    color: colors.primary,
    marginBottom: 4,
  },
  modalDesc: {
    ...typography.body.sm,
    color: colors.textSecondary,
    marginBottom: 16,
  },
  modalErrorText: {
    ...typography.monoPrimary.tiny,
    color: colors.danger,
    marginBottom: 8,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
});
