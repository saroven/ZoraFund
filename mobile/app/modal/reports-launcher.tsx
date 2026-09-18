import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Platform, Share } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X, FileSpreadsheet, Scale, Download, ChevronRight } from 'lucide-react-native';
import { useTheme } from '../../src/theme/useTheme';
import { typography } from '../../src/theme/typography';
import { Card } from '../../src/components/ui/Card';
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { api } from '../../src/api/client';
import { useToastStore } from '../../src/store/toastStore';

export default function ReportsLauncherModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

  const handleExportCsv = async () => {
    try {
      useToastStore.getState().showToast({
        type: 'info',
        title: 'Exporting CSV',
        message: 'Preparing your transactions ledger export...',
      });
      // Trigger native share or web download
      if (Platform.OS === 'web') {
        window.open('/api/v1/reports/export-transactions', '_blank');
      } else {
        await Share.share({
          title: 'ZoraFund Transactions Export',
          message: 'ZoraFund transactions export file is ready.',
          url: `${api.getBaseUrl()}/reports/export-transactions`,
        });
      }
    } catch {
      useToastStore.getState().showToast({
        type: 'error',
        title: 'Export Failed',
        message: 'Could not export CSV at this time.',
      });
    }
  };

  return (
    <ModalSheet style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <View>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Financial Reports</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Institutional balance sheet, tax statements & exports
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
        {/* Report 1: Statement of Financial Position */}
        <Card style={styles.reportCard}>
          <TouchableOpacity
            style={styles.reportRow}
            onPress={() => {
              router.back();
              router.push('/reports/financial-position');
            }}
            activeOpacity={0.7}
            accessibilityLabel="Open Statement of Financial Position"
            accessibilityRole="button"
          >
            <View style={[styles.iconCircle, { backgroundColor: colors.surfaceElevated, borderColor: colors.borderSubtle }]}>
              <Scale size={20} color={colors.primary} />
            </View>
            <View style={styles.reportTextCol}>
              <Text style={[styles.reportTitle, { color: colors.textPrimary }]}>
                Statement of Financial Position
              </Text>
              <Text style={[styles.reportDesc, { color: colors.textMuted }]}>
                Comprehensive balance sheet: assets by classification, outstanding liabilities & net position.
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

