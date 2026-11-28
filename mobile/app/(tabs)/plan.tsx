import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import {
  Plus,
  Repeat,
  PieChart,
  Handshake,
  Target,
  type LucideIcon,
} from 'lucide-react-native';
import { useTheme } from '../../src/theme/useTheme';
import { useTranslation } from '../../src/store/languageStore';
import { type TranslationKey } from '../../src/i18n/translations';
import { typography } from '../../src/theme/typography';
import { BudgetsView, GoalsView, RecurringView, LoansHubView, type LoansSubTab } from '../../src/components/plan';
import type { ThemeColors } from '../../src/theme/colors';

type PlanSegment = 'recurring' | 'budgets' | 'loans' | 'goals';

interface SegmentDef {
  key: PlanSegment;
  labelKey: TranslationKey;
  icon: LucideIcon;
  tint: (colors: ThemeColors) => string;
}

const SEGMENTS: Record<PlanSegment, SegmentDef> = {
  recurring: { key: 'recurring', labelKey: 'plan.recurring', icon: Repeat, tint: (c) => c.primary },
  budgets: { key: 'budgets', labelKey: 'plan.budgets', icon: PieChart, tint: (c) => c.primary },
  loans: { key: 'loans', labelKey: 'plan.loans', icon: Handshake, tint: (c) => c.primary },
  goals: { key: 'goals', labelKey: 'plan.goals', icon: Target, tint: (c) => c.primary },
};

const SEGMENT_ORDER: PlanSegment[] = ['recurring', 'budgets', 'loans', 'goals'];

export default function PlanScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ segment?: string }>();

  const [activeSegment, setActiveSegment] = useState<PlanSegment>('recurring');
  const [loansSubTab, setLoansSubTab] = useState<LoansSubTab>('debts');

  useEffect(() => {
    if (!params.segment) return;
    if (params.segment === 'debts' || params.segment === 'lendings' || params.segment === 'contacts') {
      setActiveSegment('loans');
      setLoansSubTab(params.segment);
    } else if (params.segment in SEGMENTS) {
      setActiveSegment(params.segment as PlanSegment);
    }
  }, [params.segment]);

  const handleAction = () => {
    switch (activeSegment) {
      case 'recurring':
        router.push('/modal/recurring-form');
        break;
      case 'budgets':
        router.push('/modal/budget-form');
        break;
      case 'loans':
        if (loansSubTab === 'lendings') router.push('/modal/lending-form');
        else if (loansSubTab === 'contacts') router.push('/modal/contact-form');
        else router.push('/modal/debt-form');
        break;
      case 'goals':
        router.push('/modal/goal-form');
        break;
    }
  };

  const getActionText = () => {
    switch (activeSegment) {
      case 'recurring':
        return t('plan.addRule');
      case 'budgets':
        return t('plan.addBudget');
      case 'loans':
        if (loansSubTab === 'lendings') return t('plan.lendMoney');
        if (loansSubTab === 'contacts') return t('plan.addPerson');
        return t('plan.addLoan');
      case 'goals':
        return t('plan.addGoal');
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Top Header */}
      <View style={[styles.header, { paddingTop: insets.top + 14 }]}>
        <View>
          <Text style={[styles.pageTitle, { color: colors.textPrimary }]}>{t('plan.title')}</Text>
          <Text style={[styles.pageSubtitle, { color: colors.textMuted }]}>
            {t('plan.subtitle')}
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.actionBtn, { backgroundColor: colors.brandPrimary }]}
          onPress={handleAction}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel={getActionText()}
        >
          <Plus size={15} color={colors.brandPrimaryText} strokeWidth={2.5} />
          <Text style={[styles.actionBtnText, { color: colors.brandPrimaryText }]}>
            {getActionText()}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Flat 4-section switcher — all Plan features visible in 1 tap */}
      <View style={[styles.switcherContainer, { borderBottomColor: colors.borderSubtle }]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.switcherTrack, { backgroundColor: colors.surfaceDeep, borderColor: colors.border }]}
        >
          {SEGMENT_ORDER.map((key) => {
            const seg = SEGMENTS[key];
            const Icon = seg.icon;
            const isActive = activeSegment === key;
            return (
              <TouchableOpacity
                key={key}
                style={[
                  styles.segmentBtn,
                  isActive && [
                    styles.segmentBtnActive,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ],
                ]}
                onPress={() => setActiveSegment(key)}
                activeOpacity={0.7}
                accessibilityRole="tab"
                accessibilityState={{ selected: isActive }}
                accessibilityLabel={t(seg.labelKey)}
              >
                <Icon
                  size={13}
                  color={isActive ? seg.tint(colors) : colors.textMuted}
                  strokeWidth={isActive ? 2.2 : 1.8}
                />
                <Text
                  style={[
                    styles.segmentText,
                    {
                      color: isActive ? colors.textPrimary : colors.textMuted,
                      fontWeight: isActive ? '600' : '500',
                    },
                  ]}
                >
                  {t(seg.labelKey)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Domain View Area */}
      <View style={styles.contentArea}>
        {activeSegment === 'recurring' && <RecurringView />}
        {activeSegment === 'budgets' && <BudgetsView />}
        {activeSegment === 'loans' && (
          <LoansHubView activeSubTab={loansSubTab} onChangeSubTab={setLoansSubTab} />
        )}
        {activeSegment === 'goals' && <GoalsView />}
      </View>
    </View>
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
    paddingBottom: 12,
  },
  pageTitle: {
    ...typography.heading.md,
    fontSize: 20,
    fontWeight: '700',
  },
  pageSubtitle: {
    ...typography.body.sm,
    fontSize: 12,
    marginTop: 2,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 6,
    minHeight: 38,
  },
  actionBtnText: {
    fontFamily: typography.sans,
    fontSize: 13,
    fontWeight: '600',
  },
  switcherContainer: {
    paddingHorizontal: 16,
    paddingBottom: 10,
    borderBottomWidth: 1,
  },
  switcherTrack: {
    flexDirection: 'row',
    borderRadius: 8,
    borderWidth: 1,
    padding: 3,
    gap: 3,
    minWidth: '100%',
  },
  segmentBtn: {
    flexDirection: 'row',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  segmentBtnActive: {
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
  },
  segmentText: {
    fontFamily: typography.sans,
    fontSize: 12,
  },
  contentArea: {
    flex: 1,
  },
});
