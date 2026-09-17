import React from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X, Bell, CheckCheck, Trash2, AlertCircle, CheckCircle2, ChevronRight } from 'lucide-react-native';
import {
  useNotifications,
  useMarkNotificationRead,
  useMarkAllNotificationsRead,
  useDeleteNotification,
} from '../../src/api/hooks/useNotifications';
import type { InAppNotification } from '../../src/api/client';
import { Card } from '../../src/components/ui/Card';
import { HeaderTag } from '../../src/components/ui/HeaderTag';
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { useToastStore } from '../../src/store/toastStore';
import { getErrorMessage } from '../../src/utils/errorMessage';
import { colors } from '../../src/theme/colors';
import { radii } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';
import { formatDate } from '../../src/utils/dates';

export default function NotificationsModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data, isLoading, refetch, isRefetching } = useNotifications();
  const markReadMutation = useMarkNotificationRead();
  const markAllReadMutation = useMarkAllNotificationsRead();
  const deleteMutation = useDeleteNotification();

  const notifications = data?.notifications || [];
  const unreadCount = data?.unread_count || 0;

  const handleMarkAllRead = () => {
    if (unreadCount === 0) return;
    markAllReadMutation.mutate(undefined, {
      onError: (err: unknown) =>
        useToastStore.getState().showToast({
          type: 'error',
          title: 'Error',
          message: getErrorMessage(err, 'Could not mark all as read.'),
        }),
    });
  };

  // Deep-link targets for payable-backed reminders. Returns null when the
  // notification carries no payable reference (plain alerts stay in place).
  const deepLinkFor = (
    item: InAppNotification
  ): { pathname: '/modal/settlement-history' | '/modal/debt-detail'; params: { id: string } } | null => {
    const payableType = item.data?.payable_type;
    const payableId = item.data?.payable_id;
    if (!payableType || payableId == null || String(payableId) === '') return null;
    if (payableType === 'recurring') {
      return { pathname: '/modal/settlement-history', params: { id: String(payableId) } };
    }
    if (payableType === 'debt') {
      return { pathname: '/modal/debt-detail', params: { id: String(payableId) } };
    }
    return null;
  };

  const handleNotificationPress = (item: InAppNotification) => {
    if (!item.read_at) {
      markReadMutation.mutate(item.id);
    }
    const target = deepLinkFor(item);
    if (target) {
      router.push(target);
    }
  };

  const handleDelete = (id: string) => {
    if (deleteMutation.isPending) return;
    useToastStore.getState().showConfirm({
      title: 'Delete Notification',
      message: 'Are you sure you want to delete this notification? This cannot be undone.',
      confirmText: 'DELETE',
      isDestructive: true,
      onConfirm: () =>
        deleteMutation.mutate(id, {
          onError: (err: unknown) =>
            useToastStore.getState().showToast({
              type: 'error',
              title: 'Error',
              message: getErrorMessage(err, 'Could not delete notification.'),
            }),
        }),
    });
  };

  const getNotificationIcon = (type: string, isRead: boolean) => {
    const iconColor = isRead ? colors.textMuted : colors.primary;
    if (type.toLowerCase().includes('alert') || type.toLowerCase().includes('warning')) {
      return <AlertCircle size={20} color={isRead ? colors.textMuted : colors.warning} />;
    }
    if (type.toLowerCase().includes('success')) {
      return <CheckCircle2 size={20} color={isRead ? colors.textMuted : colors.primary} />;
    }
    return <Bell size={20} color={iconColor} />;
  };

  return (
    <ModalSheet style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View>
            <HeaderTag label="ALERT DRAWER" />
            <Text style={styles.headerTitle}>Notifications</Text>
          </View>
          {unreadCount > 0 && (
            <View style={styles.unreadBadge}>
              <Text style={styles.unreadBadgeText}>{unreadCount} NEW</Text>
            </View>
          )}
        </View>
        <View style={styles.headerRight}>
          {unreadCount > 0 && (
            <TouchableOpacity
              style={[styles.markAllBtn, markAllReadMutation.isPending && { opacity: 0.5 }]}
              onPress={handleMarkAllRead}
              disabled={markAllReadMutation.isPending}
            >
              <CheckCheck size={16} color={colors.primary} />
              <Text style={styles.markAllText}>Mark all read</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity onPress={() => router.back()} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <X size={22} color={colors.textMuted} />
          </TouchableOpacity>
        </View>
      </View>

      {isLoading && !data ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: Math.max(insets.bottom + 20, 60) },
          ]}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={refetch}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          renderItem={({ item }) => {
            const isRead = Boolean(item.read_at);
            const title = item.data?.title || item.type || 'Notification';
            const message = item.data?.message || item.data?.body || item.data?.description || '';
            const canOpen = deepLinkFor(item) !== null;

            return (
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => handleNotificationPress(item)}
              >
                <Card style={[styles.notificationCard, !isRead && styles.notificationCardUnread]}>
                  <View style={styles.cardContent}>
                    <View
                      style={[
                        styles.iconBox,
                        { backgroundColor: isRead ? `${colors.border}50` : `${colors.primary}20` },
                      ]}
                    >
                      {getNotificationIcon(item.type, isRead)}
                    </View>

                    <View style={styles.textContainer}>
                      <View style={styles.titleRow}>
                        <Text style={[styles.title, !isRead && styles.titleUnread]} numberOfLines={1}>
                          {title}
                        </Text>
                        {!isRead && <View style={styles.dot} />}
                      </View>
                      {Boolean(message) && (
                        <Text style={styles.message} numberOfLines={2}>
                          {message}
                        </Text>
                      )}
                      <Text style={styles.time}>{formatDate(item.created_at)}</Text>
                      {canOpen && (
                        <View style={styles.openHint}>
                          <Text style={styles.openHintText}>VIEW BILL</Text>
                          <ChevronRight size={12} color={colors.primary} />
                        </View>
                      )}
                    </View>

                    <TouchableOpacity
                      style={styles.deleteButton}
                      onPress={() => handleDelete(item.id)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Trash2 size={16} color={colors.textMuted} />
                    </TouchableOpacity>
                  </View>
                </Card>
              </TouchableOpacity>
            );
          }}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIconCircle}>
                <Bell size={32} color={colors.textMuted} />
              </View>
              <Text style={styles.emptyTitle}>No Notifications</Text>
              <Text style={styles.emptyDesc}>
                You are all caught up! Account alerts, budget warnings, and scheduled reminders will appear here.
              </Text>
            </View>
          }
        />
      )}
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerSubtitle: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: colors.primary,
    marginBottom: 2,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  unreadBadge: {
    backgroundColor: `${colors.primary}25`,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radii.sharp,
    borderWidth: 1,
    borderColor: `${colors.primary}50`,
  },
  unreadBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.primary,
  },
  markAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  markAllText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  listContent: {
    padding: 20,
    paddingBottom: 60,
  },
  notificationCard: {
    marginBottom: 10,
    padding: 14,
  },
  notificationCardUnread: {
    borderColor: `${colors.primary}60`,
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: radii.sharp,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  textContainer: {
    flex: 1,
    marginRight: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 3,
  },
  title: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
    flex: 1,
  },
  titleUnread: {
    fontWeight: '800',
    color: colors.textPrimary,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: radii.circle,
    backgroundColor: colors.primary,
  },
  message: {
    fontSize: 13,
    color: colors.textMuted,
    lineHeight: 18,
    marginBottom: 4,
  },
  time: {
    fontSize: 11,
    color: colors.textMuted,
  },
  openHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginTop: 6,
  },
  openHintText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.primary,
    letterSpacing: 0.6,
  },
  deleteButton: {
    padding: 4,
  },
  emptyContainer: {
    paddingVertical: 80,
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: radii.circle,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 6,
  },
  emptyDesc: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 18,
  },
});
