import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { X, FileSpreadsheet, Scale, Download, ChevronRight, Share2 } from 'lucide-react-native';
import { useTheme } from '../../src/theme/useTheme';
import { useTranslation } from '../../src/store/languageStore';
import { useDashboard } from '../../src/api/hooks/useDashboard';
import { useCurrency } from '../../src/hooks/useCurrency';
import { shareMonthlyStatement } from '../../src/utils/statementExport';
import { typography } from '../../src/theme/typography';
import { Card } from '../../src/components/ui/Card';
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { downloadTransactionsExport } from '../../src/utils/reportExport';

export default function ReportsLauncherModal() {
  const router = useRouter();
  const { colors } = useTheme();
  const { t } = useTranslation();
  const { data: dashboard } = useDashboard();
  const { currency } = useCurrency();

  const handleShareStatement = () => {
    const now = new Date();
    const monthLabel = now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    const cats = (dashboard?.category_breakdown ?? []).map((c) => ({
      name: c.category_name ?? 'Other',
      amount: Number((c as { amount?: number; total?: number }).amount ?? c.total ?? 0),
    }));
    void shareMonthlyStatement({
      monthLabel,
      currency,
      income: Number(dashboard?.monthly_totals?.income ?? 0),
      expense: Number(dashboard?.monthly_totals?.expense ?? 0),
      netWorth: typeof dashboard?.net_worth === 'number' ? dashboard.net_worth : undefined,
      topCategories: cats,
    });
  };

  const handleExportCsv = () => {
    downloadTransactionsExport({
      filename: 'transactions-export.csv',
    });
  };

  return (
    <ModalSheet style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: 8 }]}>
        <View>
          <Text style={[styles.title, { color: colors.textPrimary }]}>{t('reports.title')}</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {t('reports.subtitle')}
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.closeBtn, { backgroundColor: colors.surfaceElevated }]}
          onPress={() => router.back()}
          accessibilityLabel="Close reports menu"
          accessibilityRole="button"
        >
          <X size={18} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>

      <View style={[styles.headerRule, { backgroundColor: colors.borderSubtle }]} />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Report 1: Balance Summary */}
        <Card style={styles.reportCard}>
          <TouchableOpacity
            style={styles.reportRow}
            onPress={() => {
              router.back();
              router.push('/reports/financial-position');
            }}
            activeOpacity={0.7}
            accessibilityLabel="Open Balance Summary"
            accessibilityRole="button"
          >
            <View style={[styles.iconCircle, { backgroundColor: colors.surfaceElevated, borderColor: colors.borderSubtle }]}>
              <Scale size={20} color={colors.primary} />
            </View>
            <View style={styles.reportTextCol}>
              <Text style={[styles.reportTitle, { color: colors.textPrimary }]}>
                {t('reports.balanceSummary')}
              </Text>
              <Text style={[styles.reportDesc, { color: colors.textMuted }]}>
                {t('reports.balanceSummaryDesc')}
              </Text>
            </View>
            <ChevronRight size={18} color={colors.textMuted} />
          </TouchableOpacity>
        </Card>

        {/* Report 2: NBR IT-10B Wealth Statement */}
        <Card style={styles.reportCard}>
          <TouchableOpacity
            style={styles.reportRow}
            onPress={() => {
              router.back();
              router.push('/reports/tax-valuation');
            }}
            activeOpacity={0.7}
            accessibilityLabel="Open NBR IT-10B Wealth Statement"
            accessibilityRole="button"
          >
            <View style={[styles.iconCircle, { backgroundColor: colors.surfaceElevated, borderColor: colors.borderSubtle }]}>
              <FileSpreadsheet size={20} color={colors.secondary} />
            </View>
            <View style={styles.reportTextCol}>
              <Text style={[styles.reportTitle, { color: colors.textPrimary }]}>
                NBR IT-10B Wealth Statement
              </Text>
              <Text style={[styles.reportDesc, { color: colors.textMuted }]}>
                Official Bangladesh tax schedule: gross inflows, expenses, asset breakdown & net wealth.
              </Text>
            </View>
            <ChevronRight size={18} color={colors.textMuted} />
          </TouchableOpacity>
        </Card>

        {/* Report 3: CSV Data Export */}
        <Card style={styles.reportCard}>
          <TouchableOpacity
            style={styles.reportRow}
            onPress={handleExportCsv}
            activeOpacity={0.7}
            accessibilityLabel="Export transactions to CSV"
            accessibilityRole="button"
          >
            <View style={[styles.iconCircle, { backgroundColor: colors.surfaceElevated, borderColor: colors.borderSubtle }]}>
              <Download size={20} color={colors.textPrimary} />
            </View>
            <View style={styles.reportTextCol}>
              <Text style={[styles.reportTitle, { color: colors.textPrimary }]}>
                Export Transactions (CSV)
              </Text>
              <Text style={[styles.reportDesc, { color: colors.textMuted }]}>
                Download complete transactional ledger for external accounting, spreadsheet audit, or tax filing.
              </Text>
            </View>
            <ChevronRight size={18} color={colors.textMuted} />
          </TouchableOpacity>
        </Card>

        {/* Report 4: Shareable Monthly Statement */}
        <Card style={styles.reportCard}>
          <TouchableOpacity
            style={styles.reportRow}
            onPress={handleShareStatement}
            activeOpacity={0.7}
            accessibilityLabel={t('reports.monthlyStatement')}
            accessibilityRole="button"
          >
            <View style={[styles.iconCircle, { backgroundColor: colors.surfaceElevated, borderColor: colors.borderSubtle }]}>
              <Share2 size={20} color={colors.primary} />
            </View>
            <View style={styles.reportTextCol}>
              <Text style={[styles.reportTitle, { color: colors.textPrimary }]}>
                {t('reports.monthlyStatement')}
              </Text>
              <Text style={[styles.reportDesc, { color: colors.textMuted }]}>
                {t('reports.monthlyStatementDesc')}
              </Text>
            </View>
            <ChevronRight size={18} color={colors.textMuted} />
          </TouchableOpacity>
        </Card>
      </ScrollView>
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
    paddingHorizontal: 16,
    paddingBottom: 14,
  },
  title: {
    ...typography.heading.md,
    fontSize: 18,
    fontWeight: '700',
  },
  subtitle: {
    ...typography.body.sm,
    fontSize: 12,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerRule: {
    height: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 12,
  },
  reportCard: {
    padding: 16,
  },
  reportRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reportTextCol: {
    flex: 1,
    gap: 4,
  },
  reportTitle: {
    fontFamily: typography.sans,
    fontSize: 14,
    fontWeight: '600',
  },
  reportDesc: {
    fontFamily: typography.sans,
    fontSize: 12,
    lineHeight: 16,
  },
});

