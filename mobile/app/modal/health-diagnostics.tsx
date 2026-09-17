import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X, ShieldAlert, ShieldCheck, AlertCircle, Sparkles } from 'lucide-react-native';
import { useHealthDiagnostics } from '../../src/api/hooks/useHealthDiagnostics';
import { HeaderTag } from '../../src/components/ui/HeaderTag';
import { Card } from '../../src/components/ui/Card';
import { Button } from '../../src/components/ui/Button';
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { colors } from '../../src/theme/colors';
import { radii } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function HealthDiagnosticsModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data, isLoading, isError, error } = useHealthDiagnostics();

  if (isLoading && !data) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const errorStatus = error && typeof error === 'object' && 'status' in error
    ? (error as { status?: unknown }).status
    : undefined;
  const errorMessage = error instanceof Error ? error.message : '';
  const isPlanRestricted = isError && (errorStatus === 403 || errorMessage.toLowerCase().includes('plan'));
  const hasData = Boolean(data?.has_data);
  const diagnostics = data?.diagnostics || [];

  return (
    <ModalSheet style={styles.container}>
      <View style={styles.header}>
        <View>
          <HeaderTag label="FINANCIAL HEALTH" />
          <Text style={styles.headerTitle}>Health Diagnostics</Text>
        </View>
        <TouchableOpacity onPress={() => router.back()} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <X size={22} color={colors.textMuted} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom + 20, 60) },
        ]}
      >
        {isPlanRestricted ? (
          /* Pro Tier Restriction Card */
          <Card style={styles.emptyCard}>
            <View style={[styles.emptyIconContainer, { backgroundColor: `${colors.secondary}15`, borderColor: colors.secondary }]}>
              <Sparkles size={36} color={colors.secondary} />
            </View>
            <View style={[styles.unratedBadge, { borderColor: colors.secondary }]}>
              <Text style={[styles.unratedBadgeText, { color: colors.secondary }]}>PRO TIER FEATURE</Text>
            </View>
            <Text style={styles.emptyTitle}>Detailed Diagnostics</Text>
            <Text style={styles.emptyDesc}>
              Financial health ratio breakdowns, debt-to-income diagnostics, and tailored financial guidance require an active Pro or Premium subscription.
            </Text>

            <View style={styles.actionRow}>
              <Button
                title="View Plans"
                onPress={() => {
                  router.back();
                  router.push('/(tabs)/more');
                }}
                style={styles.actionBtn}
              />
              <Button
                title="Close"
                variant="outline"
                onPress={() => router.back()}
                style={styles.actionBtn}
              />
            </View>
          </Card>
        ) : !hasData ? (
          /* Zero-data Neo-brutalist Empty State */
          <Card style={styles.emptyCard}>
            <View style={styles.emptyIconContainer}>
              <ShieldAlert size={36} color={colors.textMuted} />
            </View>
            <Text style={styles.emptyScore}>-- / 100</Text>
            <View style={styles.unratedBadge}>
              <Text style={styles.unratedBadgeText}>AWAITING FINANCIAL DATA</Text>
            </View>
            <Text style={styles.emptyTitle}>No Activity Recorded Yet</Text>
            <Text style={styles.emptyDesc}>
              Your composite financial score and diagnostic ratios need initial accounts and transactions to calculate savings rate, runway buffer, and debt-to-income balance.
            </Text>

            <View style={styles.actionRow}>
              <Button
                title="Add Account"
                onPress={() => router.push('/modal/account-form')}
                style={styles.actionBtn}
              />
              <Button
                title="Log Transaction"
                variant="outline"
                onPress={() => router.push('/modal/add-transaction')}
                style={styles.actionBtn}
              />
            </View>
          </Card>
        ) : (
          /* Active Health Overview */
          <Card style={styles.overviewCard}>
            <View style={styles.overviewHeader}>
              <ShieldCheck size={28} color={colors.primary} />
              <Text style={styles.overviewTitle}>Financial Health Evaluation</Text>
            </View>
            <Text style={styles.overviewDesc}>
              Detailed breakdown of your financial vitals across savings, runway, liabilities, and goal progress.
            </Text>
          </Card>
        )}

        {/* Diagnostics Factor Breakdown Cards */}
        <Text style={styles.sectionHeading}>METRICS & RECOMMENDATIONS</Text>
        {diagnostics.map((item) => {
          const score = item.score || 0;
          const scoreColor =
            score >= 75 ? colors.primary : score >= 50 ? colors.warning : colors.danger;

          return (
            <Card key={item.key} style={styles.factorCard}>
              <View style={styles.factorHeader}>
                <View style={styles.factorLabelContainer}>
                  <Text style={styles.factorLabel}>{item.label}</Text>
                  <Text style={styles.factorValue}>{item.value}</Text>
                </View>
                <View style={styles.factorScoreContainer}>
                  <Text style={[styles.factorScore, { color: scoreColor }]}>{score}</Text>
                  <Text style={styles.factorScoreMax}>/100</Text>
                </View>
              </View>

              {/* Progress bar */}
              <View style={styles.progressBarBackground}>
                <View
                  style={[
                    styles.progressBarFill,
                    {
                      width: `${Math.min(score, 100)}%`,
                      backgroundColor: scoreColor,
                    },
                  ]}
                />
              </View>

              {/* Recommendation Callout */}
              <View style={styles.recBox}>
                <AlertCircle size={14} color={colors.secondary} style={{ marginTop: 2 }} />
                <Text style={styles.recText}>{item.recommendation}</Text>
              </View>
            </Card>
          );
        })}

        <Button
          title="Done"
          variant="outline"
          onPress={() => router.back()}
          style={styles.closeBtn}
        />
      </ScrollView>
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
    backgroundColor: colors.background,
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
  scrollContent: {
    padding: 20,
    paddingBottom: 60,
  },
  emptyCard: {
    alignItems: 'center',
    padding: 24,
    marginBottom: 20,
  },
  emptyIconContainer: {
    width: 64,
    height: 64,
    borderRadius: radii.circle,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  emptyScore: {
    fontSize: 32,
    fontWeight: '800',
    color: colors.textMuted,
  },
  unratedBadge: {
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: radii.sharp,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: 6,
    marginBottom: 14,
  },
  unratedBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.textMuted,
    letterSpacing: 0.5,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 6,
  },
  emptyDesc: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
  },
  actionRow: {
    width: '100%',
    gap: 10,
  },
  actionBtn: {
    width: '100%',
  },
  overviewCard: {
    padding: 16,
    marginBottom: 20,
  },
  overviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  overviewTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  overviewDesc: {
    fontSize: 13,
    color: colors.textMuted,
    lineHeight: 18,
  },
  sectionHeading: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.textMuted,
    letterSpacing: 0.5,
    marginBottom: 12,
    marginLeft: 2,
  },
  factorCard: {
    padding: 16,
    marginBottom: 12,
  },
  factorHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  factorLabelContainer: {
    flex: 1,
  },
  factorLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  factorValue: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  factorScoreContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  factorScore: {
    fontSize: 20,
    fontWeight: '800',
  },
  factorScoreMax: {
    fontSize: 12,
    color: colors.textMuted,
    marginLeft: 2,
  },
  progressBarBackground: {
    height: 6,
    borderRadius: radii.sharp,
    backgroundColor: colors.background,
    overflow: 'hidden',
    marginBottom: 12,
  },
  progressBarFill: {
    height: '100%',
    borderRadius: radii.sharp,
  },
  recBox: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: colors.surface,
    padding: 10,
    borderRadius: radii.sharp,
    borderWidth: 1,
    borderColor: colors.border,
  },
  recText: {
    flex: 1,
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 16,
  },
  closeBtn: {
    marginTop: 8,
  },
});
