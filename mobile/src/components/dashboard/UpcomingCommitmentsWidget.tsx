import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Clock, AlertTriangle, Scale } from 'lucide-react-native';
import { RecurringItem } from '../recurring/RecurringItem';
import { DebtItem } from '../debts/DebtItem';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { useCurrency } from '../../hooks/useCurrency';
import type { Recurring, Debt } from '../../api/client';

interface UpcomingCommitmentsWidgetProps {
  items?: Recurring[];
  debts?: Debt[];
}

export function UpcomingCommitmentsWidget({ items = [], debts = [] }: UpcomingCommitmentsWidgetProps) {
  const router = useRouter();
  const { format } = useCurrency();
  const upcomingItems = items;
  const upcomingDebts = debts;

  if (upcomingItems.length === 0 && upcomingDebts.length === 0) {
    return null;
  }

  const attentionCount =
    upcomingItems.filter((i) => i.is_overdue).length +
    upcomingDebts.filter((d) => d.is_overdue).length;
  const debtMinDueTotal = upcomingDebts.reduce(
    (sum, d) => sum + Number(d.minimum_payment ?? 0),
    0
  );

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

      {attentionCount > 0 && (
        <View style={styles.overdueBanner}>
          <AlertTriangle size={14} color={colors.danger} />
          <Text style={styles.overdueBannerText}>
            {attentionCount} payment{attentionCount > 1 ? 's' : ''} need{attentionCount > 1 ? '' : 's'} attention
          </Text>
        </View>
      )}

      {upcomingItems.length > 0 && (
        <View style={styles.ledgerContainer}>
          {upcomingItems.map((item, index) => (
            <RecurringItem
              key={item.id}
              item={item}
              isLast={index === upcomingItems.length - 1}
              onHistory={() => router.push({ pathname: '/modal/settlement-history', params: { id: item.id } })}
            />
          ))}
        </View>
      )}

      {upcomingDebts.length > 0 && (
        <>
          <View style={styles.debtSubHeader}>
            <View style={styles.headerTitleGroup}>
              <View style={styles.labelRow}>
                <Scale size={12} color={colors.warning} />
                <Text style={styles.sectionLabel}>DEBT PAYMENTS</Text>
              </View>
              <Text style={styles.sectionTitle}>Debt Payments Due</Text>
              <Text style={styles.debtSummary}>
                {upcomingDebts.length} ACTIVE · {format(debtMinDueTotal)} MIN DUE
              </Text>
            </View>
            <TouchableOpacity onPress={() => router.push('/(tabs)/debts')} activeOpacity={0.7}>
              <Text style={styles.seeAllText}>VIEW DEBTS →</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.ledgerContainer}>
            {upcomingDebts.map((debt, index) => (
              <DebtItem
                key={debt.id}
                item={debt}
                isLast={index === upcomingDebts.length - 1}
                onPress={(d) => router.push({ pathname: '/modal/debt-detail', params: { id: d.id } })}
              />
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
    color: colors.textSecondary,
    letterSpacing: 0.8,
  },
  overdueBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.expenseMuted,
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.3)',
    borderRadius: 4,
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
  debtSubHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: 20,
    marginBottom: 10,
  },
  debtSummary: {
    ...typography.monoPrimary.tiny,
    fontSize: 9,
    color: colors.textMuted,
    letterSpacing: 0.8,
    marginTop: 2,
  },
  ledgerContainer: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    borderRadius: 4,
    paddingHorizontal: 12,
    overflow: 'hidden',
  },
});
