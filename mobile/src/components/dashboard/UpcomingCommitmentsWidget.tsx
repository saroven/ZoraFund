import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Clock, AlertTriangle, Scale } from 'lucide-react-native';
import { useDashboard } from '../../api/hooks/useDashboard';
import { RecurringItem } from '../recurring/RecurringItem';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { formatCurrency } from '../../utils/currency';
import { formatDate } from '../../utils/dates';
import type { Recurring } from '../../api/client';

interface UpcomingCommitmentsWidgetProps {
  items?: Recurring[];
  debts?: any[];
}

export function UpcomingCommitmentsWidget({ items, debts }: UpcomingCommitmentsWidgetProps) {
  const router = useRouter();
  const { data: dashboard } = useDashboard();
  const upcomingItems = items ?? (dashboard as any)?.upcoming_recurring ?? [];
  const upcomingDebts = debts ?? (dashboard as any)?.upcoming_debts ?? [];

  if ((!upcomingItems || upcomingItems.length === 0) && (!upcomingDebts || upcomingDebts.length === 0)) {
    return null;
  }

  const overdueCount = upcomingItems.filter((i: Recurring) => i.is_overdue).length;
  const overdueDebts = upcomingDebts.filter((d: any) => d.is_overdue).length;

  return (
    <View style={styles.container}>
      <View style={styles.sectionHeader}>
        <View style={styles.headerTitleGroup}>
          <View style={styles.labelRow}>
            <Clock size={12} color={colors.primary} />
            <Text style={styles.sectionLabel}>SCHEDULED COMMITMENTS</Text>
          </View>
          <Text style={styles.sectionTitle}>Upcoming & Due Soon</Text>
        </View>

        <TouchableOpacity
          style={styles.seeAllBtn}
          onPress={() => router.push('/(tabs)/recurring')}
          activeOpacity={0.7}
        >
          <Text style={styles.seeAllText}>VIEW RULES →</Text>
        </TouchableOpacity>
      </View>

      {overdueCount > 0 && (
        <View style={styles.overdueBanner}>
          <AlertTriangle size={14} color={colors.danger} />
          <Text style={styles.overdueBannerText}>
            {overdueCount} recurring payment{overdueCount > 1 ? 's' : ''} past due date
          </Text>
        </View>
      )}

      <View style={styles.ledgerContainer}>
        {upcomingItems.map((item: Recurring, index: number) => (
          <RecurringItem
            key={item.id}
            item={item}
            isLast={index === upcomingItems.length - 1}
            onHistory={() => router.push({ pathname: '/modal/settlement-history', params: { id: item.id } })}
          />
        ))}
      </View>

      {upcomingDebts.length > 0 && (
        <>
          <View style={styles.debtHeaderRow}>
            <Scale size={12} color={colors.warning} />
            <Text style={styles.sectionLabel}>DEBT PAYMENTS DUE</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/debts')} activeOpacity={0.7}>
              <Text style={styles.seeAllText}>VIEW DEBTS →</Text>
            </TouchableOpacity>
          </View>
          {overdueDebts > 0 && (
            <View style={styles.overdueBanner}>
              <AlertTriangle size={14} color={colors.danger} />
              <Text style={styles.overdueBannerText}>
                {overdueDebts} debt payment{overdueDebts > 1 ? 's' : ''} overdue
              </Text>
            </View>
          )}
          <View style={styles.ledgerContainer}>
            {upcomingDebts.map((debt: any) => (
              <TouchableOpacity
                key={debt.id}
                style={styles.debtRow}
                activeOpacity={0.75}
                onPress={() => router.push({ pathname: '/modal/debt-detail', params: { id: debt.id } })}
              >
                <View style={styles.debtInfo}>
                  <Text style={styles.debtName} numberOfLines={1}>
                    {debt.name}
                  </Text>
                  <Text style={styles.debtMeta}>
                    {debt.next_payment_date ? formatDate(debt.next_payment_date) : 'No date'}
                    {debt.is_overdue ? ' • OVERDUE' : ''}
                  </Text>
                </View>
                <Text style={[styles.debtAmount, debt.is_overdue && { color: colors.danger }]}>
                  {formatCurrency(debt.minimum_payment ?? 0)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 10,
  },
  headerTitleGroup: {
    gap: 2,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  sectionLabel: {
    ...typography.monoPrimary.tiny,
    color: colors.textMuted,
    fontSize: 9,
    letterSpacing: 1.2,
  },
  sectionTitle: {
    ...typography.display.md,
    fontSize: 17,
    color: colors.textPrimary,
  },
  seeAllBtn: {},
  seeAllText: {
    ...typography.monoPrimary.tiny,
    color: colors.secondary,
    letterSpacing: 1,
  },
  overdueBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: `${colors.danger}15`,
    borderWidth: 1,
    borderColor: `${colors.danger}60`,
    borderRadius: 2,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 8,
  },
  overdueBannerText: {
    ...typography.monoPrimary.tiny,
    color: colors.danger,
    fontWeight: '700',
    fontSize: 10,
  },
  debtHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginTop: 6,
    marginBottom: 4,
  },
  debtRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.borderStrong,
  },
  debtInfo: {
    flex: 1,
    minWidth: 0,
  },
  debtName: {
    ...typography.monoPrimary.sm,
    fontWeight: '600',
    marginRight: 6,
  },
  debtMeta: {
    ...typography.monoPrimary.tiny,
    color: colors.textSecondary,
    marginLeft: 6,
    flexWrap: 'wrap',
  },
  debtAmount: {
    ...typography.monoPrimary.tiny,
    color: colors.textPrimary,
    fontWeight: '600',
    textAlign: 'right',
    minWidth: 56,
  },
  ledgerContainer: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    borderRadius: 2,
    paddingHorizontal: 12,
    overflow: 'hidden',
  },
});