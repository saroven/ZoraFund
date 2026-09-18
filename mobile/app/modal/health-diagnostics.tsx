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
import {
  X,
  ShieldAlert,
  AlertCircle,
  CheckCircle2,
  Lock,
} from 'lucide-react-native';
import { useHealthDiagnostics } from '../../src/api/hooks/useHealthDiagnostics';
import { Card } from '../../src/components/ui/Card';
import { Button } from '../../src/components/ui/Button';
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { useTheme } from '../../src/theme/useTheme';
import { typography } from '../../src/theme/typography';

function getHealthStatus(score: number): {
  label: string;
  tone: 'good' | 'moderate' | 'attention';
  badgeBg: string;
  badgeText: string;
  description: string;
} {
  if (score >= 80) {
    return {
      label: 'Optimal',
      tone: 'good',
      badgeBg: 'rgba(16, 185, 129, 0.12)',
      badgeText: '#10B981',
      description: 'Institutional grade liquidity reserve and healthy debt metrics.',
    };
  }
  if (score >= 60) {
    return {
      label: 'Stable',
      tone: 'good',
      badgeBg: 'rgba(59, 130, 246, 0.12)',
      badgeText: '#3B82F6',
      description: 'Sound financial health. Minor opportunities for pacing efficiency.',
    };
  }
  if (score >= 40) {
    return {
      label: 'Fair',
      tone: 'moderate',
      badgeBg: 'rgba(245, 158, 11, 0.12)',
      badgeText: '#F59E0B',
      description: 'Moderate leverage detected. Focus on high-rate debt retirement.',
    };
  }
  return {
    label: 'Critical',
    tone: 'attention',
    badgeBg: 'rgba(239, 68, 68, 0.12)',
    badgeText: '#EF4444',
    description: 'High debt exposure and low reserves require immediate realignment.',
  };
}

export default function HealthDiagnosticsModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

  const { data: diagData, isLoading, isError, error } = useHealthDiagnostics();

  if (isLoading) {
    return (
      <ModalSheet style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.textMuted }]}>
            Evaluating financial vitals...
          </Text>
        </View>
      </ModalSheet>
    );
  }

  const errorStatus = error && typeof error === 'object' && 'status' in error
    ? (error as { status?: unknown }).status
    : undefined;
  const errorMessage = error instanceof Error ? error.message : '';
  const isPlanRestricted = isError && (errorStatus === 403 || errorMessage.toLowerCase().includes('plan'));

  const hasData = Boolean(diagData?.has_data);
  const compositeScore = diagData?.composite ?? 0;
  const diagnostics = diagData?.diagnostics || [];
  const statusInfo = getHealthStatus(compositeScore);

  return (
    <ModalSheet style={[styles.container, { backgroundColor: colors.background }]}>
      {/* ── Header ─────────────────────────────────────────────────── */}
      <View style={[styles.header, { borderBottomColor: colors.borderSubtle }]}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]} numberOfLines={1}>
            Health Diagnostics
          </Text>
          <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
            Composite financial vitals & resilience audit
          </Text>
        </View>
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

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom + 24, 40) },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        {isPlanRestricted ? (
          /* Subscription Plan Tier Card */
          <Card style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
            <View style={[styles.emptyIconCircle, { backgroundColor: colors.surfaceElevated, borderColor: colors.borderSubtle }]}>
              <Lock size={26} color={colors.primary} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
              Detailed Health Diagnostics
            </Text>
            <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
              In-depth debt-to-income diagnostics, liquidity buffer benchmarks, and tailored guidance require an upgraded subscription tier.
            </Text>

            <View style={styles.actionRow}>
              <Button
                title="View Subscription Plans"
                onPress={() => {
                  router.back();
                  router.push('/(tabs)/settings');
                }}
                variant="primary"
                style={{ flex: 1 }}
              />
            </View>
          </Card>
        ) : !hasData ? (
          /* Awaiting Financial Ledger Data */
          <Card style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
            <View style={[styles.emptyIconCircle, { backgroundColor: colors.surfaceElevated, borderColor: colors.borderSubtle }]}>
              <ShieldAlert size={26} color={colors.textMuted} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
              Awaiting Financial Data
            </Text>
            <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
              Your composite financial score requires recorded accounts and ledger transactions to calculate liquidity buffer, savings rate, and liabilities balance.
            </Text>

            <View style={styles.actionRow}>
              <Button
                title="Add Account"
                onPress={() => router.push('/modal/account-form')}
                variant="primary"
                style={{ flex: 1 }}
              />
              <Button
                title="Log Transaction"
                onPress={() => router.push('/modal/add-transaction')}
                variant="outline"
                style={{ flex: 1 }}
              />
            </View>
          </Card>
        ) : (
          <>
            {/* ── Composite Score Hero ───────────────────────────────── */}
            <Card style={[styles.heroCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
              <View style={styles.heroTopRow}>
                <View style={styles.scoreGroup}>
                  <Text style={[styles.scoreHeroNumber, { color: colors.textPrimary }]}>
                    {compositeScore}
                  </Text>
                  <Text style={[styles.scoreScaleTotal, { color: colors.textMuted }]}>/ 100</Text>
                </View>

                <View
                  style={[
                    styles.statusPill,
                    {
                      borderColor:
                        statusInfo.tone === 'good'
                          ? `${colors.income}40`
                          : statusInfo.tone === 'moderate'
                          ? `${colors.warning}40`
                          : `${colors.expense}40`,
                      backgroundColor:
                        statusInfo.tone === 'good'
                          ? `${colors.income}15`
                          : statusInfo.tone === 'moderate'
                          ? `${colors.warning}15`
                          : `${colors.expense}15`,
                    },
                  ]}
                >
                  {statusInfo.tone === 'good' ? (
                    <CheckCircle2 size={11} color={colors.income} style={{ marginRight: 4 }} />
                  ) : (
                    <AlertCircle size={11} color={colors.warning} style={{ marginRight: 4 }} />
                  )}
                  <Text
                    style={[
                      styles.statusPillText,
                      {
                        color:
                          statusInfo.tone === 'good'
                            ? colors.income
                            : statusInfo.tone === 'moderate'
                            ? colors.warning
                            : colors.expense,
                      },
                    ]}
                  >
                    {statusInfo.label}
                  </Text>
                </View>
              </View>

              {/* Segmented Meter Track */}
              <View style={styles.meterContainer}>
                <View
                  style={[
                    styles.meterSegment,
                    {
                      backgroundColor: compositeScore >= 25 ? colors.expense : colors.borderSubtle,
                      borderTopLeftRadius: 3,
                      borderBottomLeftRadius: 3,
                    },
                  ]}
                />
                <View
                  style={[
                    styles.meterSegment,
                    {
                      backgroundColor: compositeScore >= 50 ? colors.warning : colors.borderSubtle,
                    },
                  ]}
                />
                <View
                  style={[
                    styles.meterSegment,
                    {
                      backgroundColor: compositeScore >= 75 ? colors.primary : colors.borderSubtle,
                    },
                  ]}
                />
                <View
                  style={[
                    styles.meterSegment,
                    {
                      backgroundColor: compositeScore >= 85 ? colors.income : colors.borderSubtle,
                      borderTopRightRadius: 3,
                      borderBottomRightRadius: 3,
                    },
                  ]}
                />
              </View>
              <View style={styles.meterLabelsRow}>
                <Text style={[styles.meterLabel, { color: colors.textMuted }]}>Critical</Text>
                <Text style={[styles.meterLabel, { color: colors.textMuted }]}>Fair</Text>
                <Text style={[styles.meterLabel, { color: colors.textMuted }]}>Stable</Text>
                <Text style={[styles.meterLabel, { color: colors.textMuted }]}>Excellent</Text>
              </View>
            </Card>

            {/* ── Financial Vitals Shelf ────────────────────────────── */}
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
                Diagnostic Breakdown
              </Text>
              <Text style={[styles.sectionCount, { color: colors.textMuted }]}>
                {diagnostics.length} vital factors
              </Text>
            </View>

            <View style={styles.diagnosticsList}>
              {diagnostics.map((item) => {
                const score = item.score || 0;
                const scoreTone =
                  score >= 75 ? colors.income : score >= 50 ? colors.warning : colors.expense;

                return (
                  <Card
                    key={item.key}
                    style={[styles.factorCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}
                  >
                    <View style={styles.factorTopRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.factorLabel, { color: colors.textSecondary }]}>
                          {item.label}
                        </Text>
                        <Text style={[styles.factorValue, { color: colors.textPrimary }]}>
                          {item.value}
                        </Text>
                      </View>

                      <View style={[styles.scoreBadge, { backgroundColor: colors.surfaceElevated, borderColor: colors.borderSubtle }]}>
                        <Text style={[styles.scoreBadgeVal, { color: scoreTone }]}>{score}</Text>
                        <Text style={[styles.scoreBadgeMax, { color: colors.textMuted }]}>/100</Text>
                      </View>
                    </View>

                    {/* Hairline Progress */}
                    <View style={[styles.factorTrack, { backgroundColor: colors.surfaceElevated }]}>
                      <View
                        style={[
                          styles.factorFill,
                          {
                            width: `${Math.min(score, 100)}%`,
                            backgroundColor: scoreTone,
                          },
                        ]}
                      />
                    </View>

                    {/* Recommendation Commentary */}
                    {item.recommendation ? (
                      <View style={[styles.recRow, { borderTopColor: colors.borderSubtle }]}>
                        <AlertCircle size={13} color={colors.textMuted} style={{ marginTop: 2, marginRight: 6 }} />
                        <Text style={[styles.recText, { color: colors.textSecondary }]}>
                          {item.recommendation}
                        </Text>
                      </View>
                    ) : null}
                  </Card>
                );
              })}
            </View>
          </>
        )}
      </ScrollView>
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
  headerTitle: {
    ...typography.heading.md,
    fontWeight: '700',
  },
  headerSubtitle: {
    ...typography.body.xs,
    fontSize: 12,
    marginTop: 2,
  },
  closeBtn: {
    padding: 4,
  },
  scrollContent: {
    padding: 16,
    gap: 16,
  },
  loadingContainer: {
    paddingVertical: 60,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    ...typography.body.sm,
    fontSize: 13,
  },
  emptyCard: {
    padding: 24,
    borderRadius: 8,
    alignItems: 'center',
    gap: 10,
  },
  emptyIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    ...typography.heading.sm,
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  emptyDesc: {
    ...typography.body.sm,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
    width: '100%',
  },
  heroCard: {
    padding: 18,
    borderRadius: 8,
    gap: 14,
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  scoreGroup: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  scoreHeroNumber: {
    ...typography.tabular.hero,
    fontSize: 38,
    fontWeight: '700',
    lineHeight: 44,
  },
  scoreScaleTotal: {
    ...typography.body.sm,
    fontSize: 14,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  statusPillText: {
    ...typography.body.xs,
    fontSize: 11,
    fontWeight: '600',
  },
  meterContainer: {
    flexDirection: 'row',
    gap: 4,
    height: 6,
  },
  meterSegment: {
    flex: 1,
  },
  meterLabelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 2,
  },
  meterLabel: {
    ...typography.body.xs,
    fontSize: 10,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  sectionTitle: {
    ...typography.heading.sm,
    fontSize: 13,
    fontWeight: '600',
  },
  sectionCount: {
    ...typography.body.xs,
    fontSize: 11,
  },
  diagnosticsList: {
    gap: 10,
  },
  factorCard: {
    padding: 14,
    borderRadius: 8,
    gap: 10,
  },
  factorTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  factorLabel: {
    ...typography.body.xs,
    fontSize: 11,
  },
  factorValue: {
    ...typography.tabular.sm,
    fontSize: 15,
    fontWeight: '700',
    marginTop: 2,
  },
  scoreBadge: {
    flexDirection: 'row',
    alignItems: 'baseline',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    gap: 2,
  },
  scoreBadgeVal: {
    ...typography.tabular.sm,
    fontSize: 12,
    fontWeight: '700',
  },
  scoreBadgeMax: {
    ...typography.body.xs,
    fontSize: 9,
  },
  factorTrack: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  factorFill: {
    height: '100%',
    borderRadius: 2,
  },
  recRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingTop: 8,
    borderTopWidth: 1,
  },
  recText: {
    ...typography.body.xs,
    fontSize: 11,
    lineHeight: 16,
    flex: 1,
  },
});
