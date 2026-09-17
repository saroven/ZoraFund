import React, { useState } from 'react';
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
import { X, Sparkles, CheckCheck, Trash2, AlertTriangle, AlertCircle, Info } from 'lucide-react-native';
import {
  useInsights,
  useMarkInsightRead,
  useMarkAllInsightsRead,
  useDeleteInsight,
} from '../../src/api/hooks/useInsights';
import { Card } from '../../src/components/ui/Card';
import { HeaderTag } from '../../src/components/ui/HeaderTag';
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../src/theme/colors';
import { radii } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';
import { formatDate } from '../../src/utils/dates';
import { useToastStore } from '../../src/store/toastStore';
import { getErrorMessage } from '../../src/utils/errorMessage';

export default function InsightsModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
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
          bg: `${colors.danger}20`,
          border: colors.danger,
          text: colors.danger,
          label: 'CRITICAL',
          icon: <AlertTriangle size={14} color={colors.danger} />,
        };
      case 'warning':
        return {
          bg: `${colors.warning}20`,
          border: colors.warning,
          text: colors.warning,
          label: 'WARNING',
          icon: <AlertCircle size={14} color={colors.warning} />,
        };
      default:
        return {
          bg: `${colors.secondary}20`,
          border: colors.secondary,
          text: colors.secondary,
          label: 'INSIGHT',
          icon: <Info size={14} color={colors.secondary} />,
        };
    }
  };

  const filterTabs = [
    { label: 'All', value: 'all', count: summary?.total || 0 },
    { label: 'Critical', value: 'critical', count: summary?.critical || 0 },
    { label: 'Warning', value: 'warning', count: summary?.warning || 0 },
    { label: 'Advice', value: 'info', count: summary?.info || 0 },
  ];

  return (
    <ModalSheet style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Sparkles size={20} color={colors.primary} />
          <View>
            <HeaderTag label="AI ADVISORY" />
            <Text style={styles.headerTitle}>AI Insights</Text>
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
              style={styles.markAllBtn}
              onPress={handleMarkAllRead}
              disabled={markAllReadMutation.isPending}
            >
              <CheckCheck size={16} color={colors.primary} />
              <Text style={styles.markAllText}>Mark read</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity onPress={() => router.back()} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <X size={22} color={colors.textMuted} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Filter Tabs */}
      <View style={styles.tabsContainer}>
        {filterTabs.map((tab) => {
          const isSelected = filterSeverity === tab.value;
          return (
            <TouchableOpacity
              key={tab.value}
              style={[styles.tab, isSelected && styles.tabActive]}
              onPress={() => setFilterSeverity(tab.value)}
            >
              <Text style={[styles.tabText, isSelected && styles.tabTextActive]}>
                {tab.label} {tab.count > 0 ? `(${tab.count})` : ''}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {isLoading && !data ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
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
                <Card style={[styles.insightCard, !isRead && styles.insightCardUnread]}>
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
                      {!isRead && <View style={styles.unreadDot} />}
                      <TouchableOpacity
                        onPress={() => handleDelete(item.id)}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <Trash2 size={16} color={colors.textMuted} />
                      </TouchableOpacity>
                    </View>
                  </View>

                  <Text style={[styles.title, !isRead && styles.titleUnread]}>
                    {item.title}
                  </Text>
                  <Text style={styles.description}>
                    {item.description || item.message}
                  </Text>

                  <Text style={styles.dateText}>{formatDate(item.created_at)}</Text>
                </Card>
              </TouchableOpacity>
            );
          }}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIconCircle}>
                <Sparkles size={32} color={colors.primary} />
              </View>
              <Text style={styles.emptyTitle}>No Insights in this category</Text>
              <Text style={styles.emptyDesc}>
                Everything looks balanced. As your financial activities expand, our AI engine will generate personalized observations here.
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
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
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
  headerSubtitle: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: colors.primary,
    marginBottom: 2,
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
  tabsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tab: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.sharp,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  tabTextActive: {
    color: colors.textInverse,
    fontWeight: '800',
  },
  listContent: {
    padding: 20,
    paddingBottom: 60,
  },
  insightCard: {
    marginBottom: 12,
    padding: 16,
  },
  insightCardUnread: {
    borderColor: `${colors.primary}60`,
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
    borderRadius: radii.sharp,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: radii.circle,
    backgroundColor: colors.primary,
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: 6,
  },
  titleUnread: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  description: {
    fontSize: 13,
    color: colors.textMuted,
    lineHeight: 18,
    marginBottom: 10,
  },
  dateText: {
    fontSize: 11,
    color: colors.textMuted,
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
    backgroundColor: `${colors.primary}20`,
    borderWidth: 1,
    borderColor: `${colors.primary}40`,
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
