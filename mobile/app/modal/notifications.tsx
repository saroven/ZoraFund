import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  X,
  Bell,
  CheckCheck,
  Trash2,
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Inbox,
} from 'lucide-react-native';
import {
  useNotifications,
  useMarkNotificationRead,
  useMarkAllNotificationsRead,
  useDeleteNotification,
} from '../../src/api/hooks/useNotifications';
import type { InAppNotification } from '../../src/api/client';
import { Card } from '../../src/components/ui/Card';
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { ErrorState } from '../../src/components/ui/QueryState';
import { Skeleton } from '../../src/components/ui/Skeleton';
import { useToastStore } from '../../src/store/toastStore';
import { getErrorMessage } from '../../src/utils/errorMessage';
import { useTheme } from '../../src/theme/useTheme';
import { useTranslation } from '../../src/store/languageStore';
import { typography } from '../../src/theme/typography';
import { formatDate } from '../../src/utils/dates';

export default function NotificationsModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { t } = useTranslation();

  const { data, isLoading, isError, error, refetch, isRefetching } = useNotifications();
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
          title: 'Update Failed',
          message: getErrorMessage(err, 'Could not mark all notifications as read.'),
        }),
    });
  };

  const deepLinkFor = (
    item: InAppNotification
  ): { pathname: '/modal/settlement-history' | '/modal/debt-detail' | '/modal/lending-detail'; params: { id: string } } | null => {
    const payableType = item.data?.payable_type;
    const payableId = item.data?.payable_id;
    if (!payableType || payableId == null || String(payableId) === '') return null;
    if (payableType === 'recurring') {
      return { pathname: '/modal/settlement-history', params: { id: String(payableId) } };
    }
    if (payableType === 'debt') {
      return { pathname: '/modal/debt-detail', params: { id: String(payableId) } };
    }
    if (payableType === 'lending') {
      return { pathname: '/modal/lending-detail', params: { id: String(payableId) } };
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
      message: 'Remove this notification from your inbox?',
      confirmText: 'Delete',
      isDestructive: true,
      onConfirm: () =>
        deleteMutation.mutate(id, {
          onError: (err: unknown) =>
            useToastStore.getState().showToast({
              type: 'error',
              title: 'Delete Failed',
              message: getErrorMessage(err, 'Could not delete notification.'),
            }),
        }),
    });
  };

  const getNotificationIcon = (type: string, isRead: boolean) => {
    const isWarning = type.toLowerCase().includes('alert') || type.toLowerCase().includes('warning');
    const isSuccess = type.toLowerCase().includes('success');

    if (isWarning) {
      return <AlertCircle size={16} color={isRead ? colors.textMuted : colors.warning} />;
    }
    if (isSuccess) {
      return <CheckCircle2 size={16} color={isRead ? colors.textMuted : colors.income} />;
    }
    return <Bell size={16} color={isRead ? colors.textMuted : colors.primary} />;
  };

  return (
    <ModalSheet style={[styles.container, { backgroundColor: colors.background }]}>
      {/* ── Header ─────────────────────────────────────────────────── */}
      <View style={[styles.header, { borderBottomColor: colors.borderSubtle }]}>
        <View style={{ flex: 1 }}>
          <View style={styles.titleRow}>
            <Text style={[styles.headerTitle, { color: colors.textPrimary }]} numberOfLines={1}>
              {t('utility.notificationsTitle')}
            </Text>
            {unreadCount > 0 && (
              <View style={[styles.unreadCountBadge, { backgroundColor: `${colors.primary}15`, borderColor: `${colors.primary}40` }]}>
                <Text style={[styles.unreadCountText, { color: colors.primary }]}>
                  {unreadCount} new
                </Text>
              </View>
            )}
          </View>
          <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
            Alerts, dues, and transaction milestones
          </Text>
        </View>

        <View style={styles.headerActions}>
          {unreadCount > 0 && (
            <TouchableOpacity
              style={[
                styles.markAllBtn,
                { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
                markAllReadMutation.isPending && { opacity: 0.5 },
              ]}
              onPress={handleMarkAllRead}
              disabled={markAllReadMutation.isPending}
              accessibilityRole="button"
              accessibilityLabel="Mark all notifications as read"
            >
              <CheckCheck size={13} color={colors.textPrimary} />
              <Text style={[styles.markAllText, { color: colors.textPrimary }]}>{t('utility.markAllRead')}</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            onPress={() => router.back()}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            style={styles.closeBtn}
            accessibilityRole="button"
            accessibilityLabel="Close modal"
          >
            <X size={20} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
      </View>

      {isLoading && !data ? (
        <View style={styles.listContent}>
          <Skeleton.Row />
          <Skeleton.Row />
          <Skeleton.Row />
          <Skeleton.Row />
        </View>
      ) : isError && !data ? (
        <ErrorState
          message={getErrorMessage(error, 'Could not load notifications.')}
          onRetry={() => refetch()}
        />
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: Math.max(insets.bottom + 20, 40) },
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
                <Card
                  style={[
                    styles.notificationCard,
                    {
                      backgroundColor: colors.surface,
                      borderColor: !isRead ? colors.primary : colors.borderSubtle,
                    },
                  ]}
                >
                  <View style={styles.cardInner}>
                    <View
                      style={[
                        styles.iconBox,
                        {
                          backgroundColor: colors.surfaceElevated,
                          borderColor: colors.borderSubtle,
                        },
                      ]}
                    >
                      {getNotificationIcon(item.type, isRead)}
                    </View>

                    <View style={styles.textContainer}>
                      <View style={styles.cardHeaderRow}>
                        <Text
                          style={[
                            styles.notifTitle,
                            { color: colors.textPrimary },
                            !isRead && { fontWeight: '700' },
                          ]}
                          numberOfLines={1}
                        >
                          {title}
                        </Text>
                        {!isRead && (
                          <View style={[styles.unreadDot, { backgroundColor: colors.primary }]} />
                        )}
                      </View>

                      {Boolean(message) && (
                        <Text style={[styles.notifMessage, { color: colors.textSecondary }]} numberOfLines={2}>
                          {message}
                        </Text>
                      )}

                      <View style={styles.metaRow}>
                        <Text style={[styles.timeText, { color: colors.textMuted }]}>
                          {formatDate(item.created_at)}
                        </Text>

                        {canOpen && (
                          <View style={styles.openHint}>
                            <Text style={[styles.openHintText, { color: colors.primary }]}>
                              View details
                            </Text>
                            <ChevronRight size={12} color={colors.primary} />
                          </View>
                        )}
                      </View>
                    </View>

                    <TouchableOpacity
                      style={styles.deleteButton}
                      onPress={() => handleDelete(item.id)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      accessibilityLabel="Delete notification"
                    >
                      <Trash2 size={15} color={colors.textMuted} />
                    </TouchableOpacity>
                  </View>
                </Card>
              </TouchableOpacity>
            );
          }}
          ListEmptyComponent={
            <Card style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
              <Inbox size={28} color={colors.textMuted} style={{ marginBottom: 8 }} />
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>No Notifications</Text>
              <Text style={[styles.emptyDesc, { color: colors.textMuted }]}>
                You are all caught up. Upcoming commitments and bill reminders will appear here.
              </Text>
            </Card>
          }
        />
      )}
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    ...typography.heading.md,
    fontWeight: '700',
  },
  unreadCountBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 10,
    borderWidth: 1,
  },
  unreadCountText: {
    ...typography.body.xs,
    fontSize: 10,
    fontWeight: '700',
  },
  headerSubtitle: {
    ...typography.body.xs,
    fontSize: 12,
    marginTop: 2,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  markAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
  },
  markAllText: {
    ...typography.body.xs,
    fontSize: 11,
    fontWeight: '600',
  },
  closeBtn: {
    padding: 4,
  },
  listContent: {
    padding: 16,
    gap: 10,
  },
  notificationCard: {
    borderRadius: 8,
    padding: 12,
  },
  cardInner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textContainer: {
    flex: 1,
    gap: 3,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  notifTitle: {
    ...typography.body.sm,
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  unreadDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  notifMessage: {
    ...typography.body.xs,
    fontSize: 12,
    lineHeight: 17,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  timeText: {
    ...typography.body.xs,
    fontSize: 11,
  },
  openHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  openHintText: {
    ...typography.body.xs,
    fontSize: 11,
    fontWeight: '600',
  },
  deleteButton: {
    padding: 4,
    marginLeft: 4,
  },
  emptyCard: {
    padding: 32,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 24,
    gap: 4,
  },
  emptyTitle: {
    ...typography.heading.sm,
    fontSize: 15,
    fontWeight: '600',
  },
  emptyDesc: {
    ...typography.body.sm,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
    marginTop: 2,
  },
});
