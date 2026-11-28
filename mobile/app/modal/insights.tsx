import { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { X, Sparkles, CheckCheck, Trash2, AlertTriangle, AlertCircle, Info } from 'lucide-react-native';
import {
  useInsights,
  useMarkInsightRead,
  useMarkAllInsightsRead,
  useDeleteInsight,
} from '../../src/api/hooks/useInsights';
import { Card } from '../../src/components/ui/Card';
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { Skeleton } from '../../src/components/ui/Skeleton';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../src/theme/useTheme';
import { useTranslation } from '../../src/store/languageStore';
import { typography } from '../../src/theme/typography';
import { formatDate } from '../../src/utils/dates';
import { useToastStore } from '../../src/store/toastStore';
import { getErrorMessage } from '../../src/utils/errorMessage';

export default function InsightsModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { t } = useTranslation();
  const [filterSeverity, setFilterSeverity] = useState<string>('all');

  const { data, isLoading, refetch, isRefetching } = useInsights();
  const markReadMutation = useMarkInsightRead();
  const markAllReadMutation = useMarkAllInsightsRead();
  const deleteMutation = useDeleteInsight();

  const insights = data?.insights || [];
  const summary = data?.summary;
  const unreadCount = summary?.unread || 0;

  const filteredInsights =
    filterSeverity === 'all'
      ? insights
      : insights.filter((item) => item.severity === filterSeverity);

  const handleMarkAllRead = () => {
    if (unreadCount === 0) return;
    markAllReadMutation.mutate(undefined, {
      onSuccess: () => {
        useToastStore.getState().showToast({
          type: 'success',
          title: 'Insights Updated',
          message: 'All insights marked as read.',
        });
      },
      onError: (err: unknown) =>
        useToastStore.getState().showToast({
          type: 'error',
          title: 'Update Failed',
          message: getErrorMessage(err, 'Could not mark insights as read.'),
        }),
    });
  };

  const handleInsightPress = (id: string, isRead: boolean) => {
    if (!isRead) {
      markReadMutation.mutate(id);
    }
  };

  const handleDelete = (id: string) => {
    deleteMutation.mutate(id, {
      onError: (err: unknown) =>
        useToastStore.getState().showToast({
          type: 'error',
          title: 'Dismiss Failed',
          message: getErrorMessage(err, 'Could not dismiss insight.'),
        }),
    });
  };

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'critical':
        return {
          bg: `${colors.danger}15`,
          border: colors.danger,
          text: colors.danger,
          label: 'Critical',
          icon: <AlertTriangle size={14} color={colors.danger} />,
        };
      case 'warning':
        return {
          bg: `${colors.warning}15`,
          border: colors.warning,
          text: colors.warning,
          label: 'Warning',
          icon: <AlertCircle size={14} color={colors.warning} />,
        };
      default:
        return {
          bg: `${colors.secondary}15`,
          border: colors.secondary,
          text: colors.secondary,
          label: 'Advisory',
          icon: <Info size={14} color={colors.secondary} />,
        };
    }
  };

  const filterTabs = [
    { label: 'All', value: 'all', count: summary?.total || 0 },
    { label: 'Critical', value: 'critical', count: summary?.critical || 0 },
    { label: 'Warning', value: 'warning', count: summary?.warning || 0 },
    { label: 'Advisory', value: 'info', count: summary?.info || 0 },
  ];

  return (
    <ModalSheet style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { borderBottomColor: colors.borderSubtle }]}>
        <View style={styles.headerLeft}>
          <Sparkles size={18} color={colors.primary} />
          <View>
            <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>Intelligence & Analytics</Text>
            <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>{t('utility.insightsTitle')}</Text>
          </View>
          {unreadCount > 0 && (
            <View style={[styles.unreadBadge, { backgroundColor: `${colors.primary}20`, borderColor: `${colors.primary}40` }]}>
              <Text style={[styles.unreadBadgeText, { color: colors.primary }]}>{unreadCount} new</Text>
            </View>
          )}
        </View>
        <View style={styles.headerRight}>
          {unreadCount > 0 && (
            <TouchableOpacity
              style={styles.markAllBtn}
              onPress={handleMarkAllRead}
              disabled={markAllReadMutation.isPending}
            >
              <CheckCheck size={16} color={colors.primary} />
              <Text style={[styles.markAllText, { color: colors.primary }]}>{t('utility.markAllRead')}</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            onPress={() => router.back()}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel="Close modal"
          >
            <X size={20} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Filter Tabs */}
      <View style={[styles.tabsContainer, { borderBottomColor: colors.borderSubtle }]}>
        {filterTabs.map((tab) => {
          const isSelected = filterSeverity === tab.value;
          return (
            <TouchableOpacity
              key={tab.value}
              style={[
                styles.tab,
                {
                  borderColor: isSelected ? colors.primary : colors.borderSubtle,
                  backgroundColor: isSelected ? `${colors.primary}20` : colors.surface,
                },
              ]}
              onPress={() => setFilterSeverity(tab.value)}
            >
              <Text
                style={[
                  styles.tabText,
                  {
                    color: isSelected ? colors.primary : colors.textMuted,
                    fontWeight: isSelected ? '600' : '500',
                  },
                ]}
              >
                {tab.label} {tab.count > 0 ? `(${tab.count})` : ''}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {isLoading && !data ? (
        <View style={styles.listContent}>
          <Skeleton.Row />
          <Skeleton.Row />
          <Skeleton.Row />
          <Skeleton.Row />
        </View>
      ) : (
        <FlatList
          data={filteredInsights}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: Math.max(insets.bottom + 20, 32) },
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
            const badge = getSeverityBadge(item.severity);
            const isRead = item.is_read;

            return (
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => handleInsightPress(item.id, isRead)}
              >
                <Card
                  style={[
                    styles.insightCard,
                    { borderColor: isRead ? colors.borderSubtle : `${colors.primary}40` },
                    !isRead && { backgroundColor: `${colors.surface}` },
                  ]}
                >
                  <View style={styles.cardHeader}>
                    <View
                      style={[
                        styles.badge,
                        { backgroundColor: badge.bg, borderColor: badge.border },
                      ]}
                    >
                      {badge.icon}
                      <Text style={[styles.badgeText, { color: badge.text }]}>
                        {badge.label}
                      </Text>
                    </View>

                    <View style={styles.headerActions}>
                      {!isRead && (
                        <View style={[styles.unreadDot, { backgroundColor: colors.primary }]} />
                      )}
                      <TouchableOpacity
                        onPress={() => handleDelete(item.id)}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <Trash2 size={15} color={colors.textMuted} />
                      </TouchableOpacity>
                    </View>
                  </View>

                  <Text style={[styles.title, { color: colors.textPrimary }, !isRead && styles.titleUnread]}>
                    {item.title}
                  </Text>
                  <Text style={[styles.description, { color: colors.textSecondary }]}>
                    {item.description || item.message}
                  </Text>

                  <Text style={[styles.dateText, { color: colors.textMuted }]}>
                    {formatDate(item.created_at)}
                  </Text>
                </Card>
              </TouchableOpacity>
            );
          }}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <View style={[styles.emptyIconCircle, { backgroundColor: `${colors.primary}15` }]}>
                <Sparkles size={28} color={colors.primary} />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
                No insights in this category
              </Text>
              <Text style={[styles.emptyDesc, { color: colors.textMuted }]}>
                Your financial activity appears balanced. Automated observations and alerts will appear here as patterns are detected.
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
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  headerTitle: {
    ...typography.heading.md,
    fontWeight: '700',
  },
  headerSubtitle: {
    ...typography.body.xs,
    fontSize: 11,
    marginBottom: 2,
  },
  unreadBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
  },
  unreadBadgeText: {
    ...typography.body.xs,
    fontSize: 10,
    fontWeight: '700',
  },
  markAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  markAllText: {
    ...typography.body.sm,
    fontWeight: '600',
  },
  tabsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 8,
    borderBottomWidth: 1,
  },
  tab: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
  },
  tabText: {
    ...typography.body.xs,
    fontSize: 12,
  },
  listContent: {
    padding: 20,
    paddingBottom: 60,
  },
  insightCard: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1,
  },
  badgeText: {
    ...typography.body.xs,
    fontWeight: '700',
    fontSize: 11,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  title: {
    ...typography.heading.sm,
    fontSize: 14,
    marginBottom: 6,
    lineHeight: 20,
  },
  titleUnread: {
    fontWeight: '700',
  },
  description: {
    ...typography.body.sm,
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 10,
  },
  dateText: {
    ...typography.body.xs,
    fontSize: 11,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 30,
  },
  emptyIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    ...typography.heading.sm,
    marginBottom: 8,
  },
  emptyDesc: {
    ...typography.body.sm,
    textAlign: 'center',
    lineHeight: 18,
  },
});
