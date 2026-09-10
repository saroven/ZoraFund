import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  StyleSheet,
  ActivityIndicator,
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
} from 'lucide-react-native';
import { useAuthStore } from '../../src/store/authStore';
import { useLogout, useDeleteAccount } from '../../src/api/hooks/useAuth';
import { api } from '../../src/api/client';
import { useQueryClient } from '@tanstack/react-query';
import { Card } from '../../src/components/ui/Card';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';
import { colors } from '../../src/theme/colors';


export default function MoreScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const logoutMutation = useLogout();
  const deleteAccountMutation = useDeleteAccount();

  const [isSyncing, setIsSyncing] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');

  const handleManualSync = async () => {
    setIsSyncing(true);
    try {
      const res = await api.syncDelta();
      // Refresh all cached data to reflect the synced state
      await queryClient.invalidateQueries();
      Alert.alert(
        'Sync Complete',
        `Successfully synced latest financial state.\nServer timestamp: ${res.data?.server_timestamp}`
      );
    } catch (e: any) {
      Alert.alert('Sync Failed', e.message || 'Could not sync with server.');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: () => logoutMutation.mutate(),
      },
    ]);
  };

  const handleDeleteAccount = () => {
    if (!deletePassword) {
      Alert.alert('Password Required', 'Please enter your password to confirm account deletion.');
      return;
    }

    Alert.alert(
      'Permanent Deletion',
      'This will permanently delete your account, personal data, and revoke all active mobile sessions. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Permanently Delete',
          style: 'destructive',
          onPress: () => {
            deleteAccountMutation.mutate(deletePassword, {
              onError: (err: any) => {
                Alert.alert('Deletion Failed', err.message || 'Incorrect password.');
              },
            });
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top + 14 }]}>
        <View style={styles.header}>
          <Text style={styles.title}>Settings & More</Text>
        </View>

        {/* User Profile Card */}
        <TouchableOpacity activeOpacity={0.85} onPress={() => router.push('/modal/edit-profile')}>
          <Card style={styles.profileCard}>
            <View style={styles.avatar}>
              <User size={28} color={colors.primary} />
            </View>
            <View style={styles.profileInfo}>
              <Text style={styles.profileName}>{user?.name || 'User'}</Text>
              <Text style={styles.profileEmail}>{user?.email}</Text>
              <View style={styles.tierPill}>
                <Text style={styles.tierText}>
                  Plan: {(user?.tier || 'FREE').toUpperCase()} • {user?.currency || 'BDT'}
                </Text>
              </View>
            </View>
            <ChevronRight size={18} color={colors.textMuted} />
          </Card>
        </TouchableOpacity>

        {/* Sync & Refresh Button */}
        <TouchableOpacity
          activeOpacity={0.8}
          style={styles.syncButton}
          onPress={handleManualSync}
          disabled={isSyncing}
        >
          {isSyncing ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <RefreshCw size={18} color={colors.primary} />
          )}
          <Text style={styles.syncButtonText}>
            {isSyncing ? 'Synchronizing with cloud...' : 'Sync Offline Ledger Now'}
          </Text>
        </TouchableOpacity>

        {/* General Options */}
        <Text style={styles.sectionHeader}>WEALTH TOOLS</Text>
        <Card style={styles.menuCard}>
          <TouchableOpacity style={styles.menuItem} onPress={() => router.push('/modal/insights')}>
            <View style={styles.menuItemLeft}>
              <Sparkles size={20} color={colors.primary} />
              <Text style={styles.menuItemText}>AI Financial Insights</Text>
            </View>
            <ChevronRight size={18} color={colors.textMuted} />
          </TouchableOpacity>

          <View style={styles.menuDivider} />

          <TouchableOpacity style={styles.menuItem} onPress={() => router.push('/modal/health-diagnostics')}>
            <View style={styles.menuItemLeft}>
              <Shield size={20} color={colors.secondary} />
              <Text style={styles.menuItemText}>Health Diagnostics</Text>
            </View>
            <ChevronRight size={18} color={colors.textMuted} />
          </TouchableOpacity>

          <View style={styles.menuDivider} />

          <TouchableOpacity style={styles.menuItem} onPress={() => router.push('/(tabs)/debts')}>
            <View style={styles.menuItemLeft}>
              <Scale size={20} color={colors.secondary} />
              <Text style={styles.menuItemText}>Debt Tracker</Text>
            </View>
            <ChevronRight size={18} color={colors.textMuted} />
          </TouchableOpacity>

          <View style={styles.menuDivider} />

          <TouchableOpacity style={styles.menuItem} onPress={() => router.push('/(tabs)/goals')}>
            <View style={styles.menuItemLeft}>
              <Target size={20} color={colors.primary} />
              <Text style={styles.menuItemText}>Savings Goals</Text>
            </View>
            <ChevronRight size={18} color={colors.textMuted} />
          </TouchableOpacity>

          <View style={styles.menuDivider} />

          <TouchableOpacity style={styles.menuItem} onPress={() => router.push('/(tabs)/recurring')}>
            <View style={styles.menuItemLeft}>
              <RefreshCcw size={20} color={colors.warning} />
              <Text style={styles.menuItemText}>Recurring Transactions</Text>
            </View>
            <ChevronRight size={18} color={colors.textMuted} />
          </TouchableOpacity>
        </Card>

        {/* Security & Account Actions */}
        <Text style={styles.sectionHeader}>ACCOUNT & NOTIFICATIONS</Text>
        <Card style={styles.menuCard}>
          <TouchableOpacity style={styles.menuItem} onPress={() => router.push('/modal/notifications')}>
            <View style={styles.menuItemLeft}>
              <Bell size={20} color={colors.primary} />
              <Text style={styles.menuItemText}>Notifications</Text>
            </View>
            <ChevronRight size={18} color={colors.textMuted} />
          </TouchableOpacity>

          <View style={styles.menuDivider} />

          <TouchableOpacity style={styles.menuItem} onPress={() => router.push('/modal/change-password')}>
            <View style={styles.menuItemLeft}>
              <Lock size={20} color={colors.secondary} />
              <Text style={styles.menuItemText}>Change Password</Text>
            </View>
            <ChevronRight size={18} color={colors.textMuted} />
          </TouchableOpacity>

          <View style={styles.menuDivider} />

          <TouchableOpacity style={styles.menuItem} onPress={handleLogout}>
            <View style={styles.menuItemLeft}>
              <LogOut size={20} color={colors.secondary} />
              <Text style={styles.menuItemText}>Sign Out</Text>
            </View>
          </TouchableOpacity>

          <View style={styles.menuDivider} />

          {/* Google Play Compliance: Account Deletion */}
          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => setShowDeleteModal(!showDeleteModal)}
          >
            <View style={styles.menuItemLeft}>
              <Trash2 size={20} color={colors.danger} />
              <Text style={[styles.menuItemText, { color: colors.danger }]}>
                Delete Account (Google Play Compliance)
              </Text>
            </View>
          </TouchableOpacity>
        </Card>

        {showDeleteModal && (
          <Card style={styles.deleteConfirmCard}>
            <Text style={styles.deleteTitle}>Delete Your Account & Data</Text>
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
          <Shield size={14} color={colors.textMuted} />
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
  scrollContent: {
    padding: 20,
    paddingBottom: 100,
  },
  header: {
    marginBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    marginBottom: 14,
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 2,
  },
  profileEmail: {
    fontSize: 13,
    color: colors.textMuted,
    marginBottom: 6,
  },
  tierPill: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surfaceElevated,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  tierText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
  syncButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
    paddingVertical: 12,
    borderRadius: 12,
    marginBottom: 20,
  },
  syncButtonText: {
    color: colors.primary,
    fontWeight: '700',
    fontSize: 14,
  },
  sectionHeader: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    color: colors.textMuted,
    marginTop: 10,
    marginBottom: 8,
  },
  menuCard: {
    padding: 0,
    overflow: 'hidden',
    marginBottom: 16,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  menuItemText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  menuDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginLeft: 48,
  },
  deleteConfirmCard: {
    backgroundColor: '#1E1218',
    borderColor: 'rgba(239, 68, 68, 0.3)',
    marginBottom: 20,
  },
  deleteTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.danger,
    marginBottom: 4,
  },
  deleteDesc: {
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 18,
    marginBottom: 12,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 20,
  },
  footerText: {
    fontSize: 12,
    color: colors.textMuted,
  },
});
