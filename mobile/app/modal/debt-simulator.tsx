import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { X, Calculator, Snowflake, Flame } from 'lucide-react-native';
import { useDebtSimulation } from '../../src/api/hooks/useDebts';
import { getErrorMessage } from '../../src/utils/errorMessage';
import { Card } from '../../src/components/ui/Card';
import { HeaderTag } from '../../src/components/ui/HeaderTag';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../src/theme/colors';
import { typography } from '../../src/theme/typography';
import { useCurrency } from '../../src/hooks/useCurrency';

interface PayoffEntry {
  id?: string;
  name?: string;
  payoff_month?: number | null;
}

/** Shape consumed by the simulator cards (current + legacy backend fields). */
interface SimulationResult {
  months?: number;
  months_to_debt_free?: number;
  total_interest?: number;
  total_interest_paid?: number;
  debt_free_date?: string | null;
  feasible?: boolean;
  payoff_order?: PayoffEntry[];
}

function StrategyCard({
  title,
  icon,
  result,
}: {
  title: string;
  icon: React.ReactNode;
  result: SimulationResult | null;
}) {
  if (!result) {
    return (
      <Card style={styles.strategyCard}>
        <View style={styles.cardHeader}>
          {icon}
          <Text style={styles.cardTitle}>{title}</Text>
        </View>
        <Text style={styles.mutedText}>No active debts to simulate.</Text>
      </Card>
    );
  }

  const { format } = useCurrency();
  const months = result.months ?? result.months_to_debt_free ?? 0;
  const interest = result.total_interest ?? result.total_interest_paid ?? 0;
  const debtFreeDate = result.debt_free_date ?? null;
  const feasible = result.feasible ?? months > 0;
  const order: PayoffEntry[] = Array.isArray(result.payoff_order) ? result.payoff_order : [];

  return (
    <Card style={styles.strategyCard}>
      <View style={styles.cardHeader}>
        {icon}
        <Text style={styles.cardTitle}>{title}</Text>
        <View style={[styles.feasibleBadge, { borderColor: feasible ? `${colors.primary}60` : `${colors.danger}60` }]}>
          <Text style={[styles.feasibleText, { color: feasible ? colors.primary : colors.danger }]}>
            {feasible ? 'FEASIBLE' : 'NOT FEASIBLE'}
          </Text>
        </View>
      </View>

      <View style={styles.metricsGrid}>
        <View style={styles.gridCol}>
          <Text style={styles.gridLabel}>MONTHS</Text>
          <Text style={styles.gridValue}>{months}</Text>
        </View>
        <View style={styles.gridDivider} />
        <View style={styles.gridCol}>
          <Text style={styles.gridLabel}>INTEREST</Text>
          <Text style={[styles.gridValue, { color: colors.warning }]}>{format(interest)}</Text>
        </View>
        <View style={styles.gridDivider} />
        <View style={styles.gridCol}>
          <Text style={styles.gridLabel}>DEBT FREE</Text>
          <Text style={[styles.gridValue, { color: colors.primary }]}>{debtFreeDate ?? 'N/A'}</Text>
        </View>
      </View>

      {order.length > 0 && (
        <View style={styles.orderBox}>
          <Text style={styles.orderLabel}>PAYOFF ORDER</Text>
          {order.map((o, i) => (
            <Text key={o.id ?? i} style={styles.orderRow}>
              {i + 1}. {o.name ?? 'Liability'}
              {o.payoff_month != null ? ` — month ${o.payoff_month}` : ''}
            </Text>
          ))}
        </View>
      )}
    </Card>
  );
}

export default function DebtSimulatorModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [extraInput, setExtraInput] = useState('0');
  const [appliedExtra, setAppliedExtra] = useState(0);
  const { data, isLoading, isError, error, refetch, isRefetching } = useDebtSimulation(appliedExtra);

  const payload = data?.data ?? null;
  const snowball = (payload?.snowball ?? null) as SimulationResult | null;
  const avalanche = (payload?.avalanche ?? null) as SimulationResult | null;
  // Legacy single-result shape fallback
  const legacy = !snowball && !avalanche ? (payload as unknown as SimulationResult | null) : null;

  return (
    <ModalSheet style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}
        style={{ flex: 1 }}
      >
        <View style={styles.header}>
          <View>
            <HeaderTag label="PAYOFF SIMULATOR" />
            <Text style={styles.headerTitle}>Debt Payoff Plan</Text>
          </View>
          <TouchableOpacity onPress={() => router.back()} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <X size={22} color={colors.textMuted} />
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingBottom: Math.max(insets.bottom + 20, 32) },
          ]}
          keyboardShouldPersistTaps="handled"
        >
        <Card style={styles.inputCard}>
          <View style={styles.cardHeader}>
            <Calculator size={14} color={colors.primary} />
            <Text style={styles.cardTitle}>EXTRA MONTHLY BUDGET</Text>
          </View>
          <Input
            label="Extra Payment Per Month"
            placeholder="0"
            value={extraInput}
            onChangeText={setExtraInput}
            keyboardType="decimal-pad"
          />
          <Button
            title="RUN SIMULATION"
            loading={isLoading || isRefetching}
            onPress={() => {
              const val = Number(extraInput);
              setAppliedExtra(isNaN(val) || val < 0 ? 0 : val);
              refetch();
            }}
          />
        </Card>

        {isLoading ? (
          <View style={styles.loader}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : isError ? (
          <Card style={styles.strategyCard}>
            <Text style={styles.errorText}>{getErrorMessage(error, 'Failed to run simulation.')}</Text>
            <Button title="RETRY" variant="outline" onPress={() => refetch()} />
          </Card>
        ) : (
          <>
            <StrategyCard
              title="SNOWBALL (LOWEST BALANCE FIRST)"
              icon={<Snowflake size={14} color={colors.primary} />}
              result={snowball ?? legacy}
            />
            <StrategyCard
              title="AVALANCHE (HIGHEST APR FIRST)"
              icon={<Flame size={14} color={colors.warning} />}
              result={avalanche ?? legacy}
            />
          </>
        )}

        <Button title="CLOSE" variant="outline" onPress={() => router.back()} />
      </ScrollView>
    </KeyboardAvoidingView>
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 2, borderBottomColor: colors.border },
  headerTitle: { ...typography.heading.lg, color: colors.textPrimary },
  content: { padding: 16, paddingBottom: 60, gap: 12 },
  inputCard: { padding: 14, borderWidth: 1.5, borderColor: colors.borderStrong },
  strategyCard: { padding: 14, borderWidth: 1.5, borderColor: colors.borderStrong },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10 },
  cardTitle: { ...typography.monoPrimary.label, fontSize: 10, color: colors.textPrimary, flex: 1 },
  feasibleBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 2, borderWidth: 1 },
  feasibleText: { ...typography.monoPrimary.tiny, fontSize: 9, fontWeight: '700' },
  metricsGrid: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6 },
  gridCol: { flex: 1, alignItems: 'center' },
  gridDivider: { width: 1, height: 24, backgroundColor: colors.borderStrong },
  gridLabel: { ...typography.monoPrimary.tiny, fontSize: 8.5, color: colors.textMuted, marginBottom: 2 },
  gridValue: { ...typography.monoPrimary.sm, fontSize: 12, color: colors.textPrimary, fontWeight: '700' },
  orderBox: { marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.borderStrong },
  orderLabel: { ...typography.monoPrimary.tiny, fontSize: 8.5, color: colors.textMuted, marginBottom: 4 },
  orderRow: { ...typography.body.sm, color: colors.textPrimary, marginBottom: 2 },
  mutedText: { ...typography.body.sm, color: colors.textMuted },
  errorText: { ...typography.body.sm, color: colors.danger, marginBottom: 10 },
  loader: { paddingVertical: 40, alignItems: 'center' },
});
