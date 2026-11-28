import { useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  useWindowDimensions,
  type ViewToken,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Wallet,
  Receipt,
  PieChart,
  ShieldCheck,
  ArrowRight,
  ArrowUpRight,
  ArrowDownLeft,
  Camera,
  Fingerprint,
  EyeOff,
  Eye,
  Sparkles,
  FileSpreadsheet,
  Calculator,
  BellRing,
  WifiOff,
  CheckCircle2,
} from 'lucide-react-native';
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { Button } from '../../src/components/ui/Button';
import { SegmentedControl } from '../../src/components/ui/SegmentedControl';
import { useTheme } from '../../src/theme/useTheme';
import { type ThemeMode } from '../../src/store/themeStore';
import { useSecurityStore } from '../../src/store/securityStore';
import { useTranslation } from '../../src/store/languageStore';
import { type AppLanguage, type TranslationKey } from '../../src/i18n/translations';
import { typography } from '../../src/theme/typography';
import { useAuthStore } from '../../src/store/authStore';
import { markOnboardingTourSeen } from '../../src/utils/onboardingTour';

interface TourSlide {
  id: string;
  badgeKey: TranslationKey;
  titleKey: TranslationKey;
  descKey: TranslationKey;
}

const SLIDES: TourSlide[] = [
  { id: 'accounts', badgeKey: 'tour.slide1.badge', titleKey: 'tour.slide1.title', descKey: 'tour.slide1.desc' },
  { id: 'transactions', badgeKey: 'tour.slide2.badge', titleKey: 'tour.slide2.title', descKey: 'tour.slide2.desc' },
  { id: 'plan', badgeKey: 'tour.slide3.badge', titleKey: 'tour.slide3.title', descKey: 'tour.slide3.desc' },
  { id: 'reports', badgeKey: 'tour.slide4.badge', titleKey: 'tour.slide4.title', descKey: 'tour.slide4.desc' },
  { id: 'alerts', badgeKey: 'tour.slide5.badge', titleKey: 'tour.slide5.title', descKey: 'tour.slide5.desc' },
  { id: 'security', badgeKey: 'tour.slide6.badge', titleKey: 'tour.slide6.title', descKey: 'tour.slide6.desc' },
];

function SlidePreview({ id, onOpenPin }: { id: string; onOpenPin: () => void }) {
  const { colors, themeMode, setThemeMode } = useTheme();
  const { language, setLanguage } = useTranslation();
  const isMasked = useSecurityStore((s) => s.isMasked);
  const togglePrivacyMask = useSecurityStore((s) => s.togglePrivacyMask);
  const hasPin = useSecurityStore((s) => s.hasPin);
  const isBiometricsEnabled = useSecurityStore((s) => s.isBiometricsEnabled);

  if (id === 'accounts') {
    return (
      <View style={[styles.previewCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
        <View style={styles.previewHeaderRow}>
          <Wallet size={16} color={colors.primary} />
          <Text style={[styles.previewLabel, { color: colors.textMuted }]}>TOTAL BALANCE</Text>
        </View>
        <Text style={[styles.previewHero, { color: colors.textPrimary }]}>৳ 124,500</Text>
        <View style={[styles.previewDivider, { backgroundColor: colors.borderSubtle }]} />
        <View style={styles.previewListRow}>
          <Text style={[styles.previewRowTitle, { color: colors.textPrimary }]}>Bank Account</Text>
          <Text style={[styles.previewRowVal, { color: colors.income }]}>৳ 92,000</Text>
        </View>
        <View style={styles.previewListRow}>
          <Text style={[styles.previewRowTitle, { color: colors.textPrimary }]}>Mobile Wallet</Text>
          <Text style={[styles.previewRowVal, { color: colors.textPrimary }]}>৳ 24,500</Text>
        </View>
        <View style={styles.previewListRow}>
          <Text style={[styles.previewRowTitle, { color: colors.textPrimary }]}>Cash in Hand</Text>
          <Text style={[styles.previewRowVal, { color: colors.textPrimary }]}>৳ 8,000</Text>
        </View>
      </View>
    );
  }

  if (id === 'transactions') {
    return (
      <View style={[styles.previewCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
        <View style={styles.previewTxRow}>
          <View style={[styles.previewIconCircle, { backgroundColor: `${colors.expense}15` }]}>
            <ArrowUpRight size={15} color={colors.expense} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.previewRowTitle, { color: colors.textPrimary }]}>Groceries</Text>
            <Text style={[styles.previewMeta, { color: colors.textMuted }]}>Today · Mobile Wallet</Text>
          </View>
          <Text style={[styles.previewRowVal, { color: colors.expense }]}>-৳ 1,250</Text>
        </View>
        <View style={[styles.previewDivider, { backgroundColor: colors.borderSubtle }]} />
        <View style={styles.previewTxRow}>
          <View style={[styles.previewIconCircle, { backgroundColor: `${colors.income}15` }]}>
            <ArrowDownLeft size={15} color={colors.income} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.previewRowTitle, { color: colors.textPrimary }]}>Monthly Salary</Text>
            <Text style={[styles.previewMeta, { color: colors.textMuted }]}>Bank Account</Text>
          </View>
          <Text style={[styles.previewRowVal, { color: colors.income }]}>+৳ 65,000</Text>
        </View>
        <View style={[styles.previewPillRow, { borderTopColor: colors.borderSubtle }]}>
          <View style={[styles.previewPill, { backgroundColor: colors.surfaceElevated, borderColor: colors.borderSubtle }]}>
            <Camera size={12} color={colors.textSecondary} />
            <Text style={[styles.previewPillText, { color: colors.textSecondary }]}>Receipt Photo</Text>
          </View>
          <View style={[styles.previewPill, { backgroundColor: colors.surfaceElevated, borderColor: colors.borderSubtle }]}>
            <Receipt size={12} color={colors.textSecondary} />
            <Text style={[styles.previewPillText, { color: colors.textSecondary }]}>Works Offline</Text>
          </View>
        </View>
      </View>
    );
  }

  if (id === 'plan') {
    return (
      <View style={[styles.previewCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
        <View style={styles.previewPillGrid}>
          {['Bills & Auto-Pay', 'Budgets', 'Loans & People', 'Goals'].map((label, idx) => (
            <View
              key={label}
              style={[
                styles.previewSegmentChip,
                {
                  backgroundColor: idx === 2 ? colors.surfaceElevated : colors.background,
                  borderColor: idx === 2 ? colors.primary : colors.borderSubtle,
                },
              ]}
            >
              <Text
                style={[
                  styles.previewPillText,
                  { color: idx === 2 ? colors.textPrimary : colors.textMuted, fontWeight: idx === 2 ? '700' : '500' },
                ]}
              >
                {label}
              </Text>
            </View>
          ))}
        </View>
        <View style={[styles.previewDivider, { backgroundColor: colors.borderSubtle }]} />
        <View style={styles.previewListRow}>
          <Text style={[styles.previewRowTitle, { color: colors.textPrimary }]}>
            {`${useTranslation().t('plan.iOwe')} · ${useTranslation().t('plan.iLent')} · ${useTranslation().t('plan.people')}`}
          </Text>
          <PieChart size={15} color={colors.primary} />
        </View>
        <Text style={[styles.previewMeta, { color: colors.textMuted, marginTop: 4 }]}>
          Manage monthly spending caps, upcoming bills, and personal loans in one tab.
        </Text>
      </View>
    );
  }

  if (id === 'reports') {
    return (
      <View style={[styles.previewCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
        <View style={styles.previewTxRow}>
          <View style={[styles.previewIconCircle, { backgroundColor: `${colors.primary}15` }]}>
            <FileSpreadsheet size={15} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.previewRowTitle, { color: colors.textPrimary }]}>Financial & Tax Reports</Text>
            <Text style={[styles.previewMeta, { color: colors.textMuted }]}>Balance summary, NBR IT-10B & CSV</Text>
          </View>
        </View>
        <View style={[styles.previewDivider, { backgroundColor: colors.borderSubtle }]} />
        <View style={styles.previewTxRow}>
          <View style={[styles.previewIconCircle, { backgroundColor: `${colors.income}15` }]}>
            <Calculator size={15} color={colors.income} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.previewRowTitle, { color: colors.textPrimary }]}>Debt Payoff Simulator</Text>
            <Text style={[styles.previewMeta, { color: colors.textMuted }]}>Compare Snowball vs Avalanche payoff</Text>
          </View>
        </View>
      </View>
    );
  }

  if (id === 'alerts') {
    return (
      <View style={[styles.previewCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
        <View style={styles.previewTxRow}>
          <View style={[styles.previewIconCircle, { backgroundColor: `${colors.primary}15` }]}>
            <Sparkles size={15} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.previewRowTitle, { color: colors.textPrimary }]}>Smart Insights</Text>
            <Text style={[styles.previewMeta, { color: colors.textMuted }]}>Tap the sparkles icon on Overview anytime</Text>
          </View>
        </View>
        <View style={[styles.previewDivider, { backgroundColor: colors.borderSubtle }]} />
        <View style={styles.previewTxRow}>
          <View style={[styles.previewIconCircle, { backgroundColor: colors.surfaceElevated }]}>
            <BellRing size={15} color={colors.textSecondary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.previewRowTitle, { color: colors.textPrimary }]}>Custom Alert Rules</Text>
            <Text style={[styles.previewMeta, { color: colors.textMuted }]}>Low balance, budget caps & bill reminders</Text>
          </View>
        </View>
        <View style={[styles.previewPillRow, { borderTopColor: colors.borderSubtle }]}>
          <View style={[styles.previewPill, { backgroundColor: colors.surfaceElevated, borderColor: colors.borderSubtle }]}>
            <WifiOff size={12} color={colors.textSecondary} />
            <Text style={[styles.previewPillText, { color: colors.textSecondary }]}>Offline-First</Text>
          </View>
          <View style={[styles.previewPill, { backgroundColor: colors.surfaceElevated, borderColor: colors.borderSubtle }]}>
            <CheckCircle2 size={12} color={colors.income} />
            <Text style={[styles.previewPillText, { color: colors.textSecondary }]}>Auto-Syncs Online</Text>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.previewCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
      <Text style={[styles.previewLabel, { color: colors.textMuted, marginBottom: 6 }]}>LANGUAGE / ভাষা</Text>
      <SegmentedControl
        activeTab={language}
        onChange={(val) => setLanguage(val as AppLanguage)}
        tabs={[
          { label: 'English', value: 'en' },
          { label: 'বাংলা', value: 'bn' },
        ]}
      />
      <View style={[styles.previewDivider, { backgroundColor: colors.borderSubtle }]} />
      <Text style={[styles.previewLabel, { color: colors.textMuted, marginBottom: 6 }]}>THEME</Text>
      <SegmentedControl
        activeTab={themeMode}
        onChange={(val) => setThemeMode(val as ThemeMode)}
        tabs={[
          { label: 'System', value: 'system' },
          { label: 'Dark', value: 'dark' },
          { label: 'Light', value: 'light' },
        ]}
      />
      <View style={[styles.previewDivider, { backgroundColor: colors.borderSubtle }]} />
      <TouchableOpacity
        style={styles.previewTxRow}
        onPress={() => togglePrivacyMask()}
        activeOpacity={0.75}
        accessibilityRole="button"
        accessibilityLabel="Try privacy masking"
      >
        <View style={[styles.previewIconCircle, { backgroundColor: colors.surfaceElevated }]}>
          {isMasked ? <Eye size={15} color={colors.primary} /> : <EyeOff size={15} color={colors.textSecondary} />}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.previewRowTitle, { color: colors.textPrimary }]}>
            {isMasked ? 'Balance Hidden (৳ ••••••)' : 'Balance Visible (৳ 124,500)'}
          </Text>
          <Text style={[styles.previewMeta, { color: colors.textMuted }]}>Tap to test Privacy Masking</Text>
        </View>
      </TouchableOpacity>
      <View style={[styles.previewDivider, { backgroundColor: colors.borderSubtle }]} />
      <TouchableOpacity
        style={styles.previewTxRow}
        onPress={onOpenPin}
        activeOpacity={0.75}
        accessibilityRole="button"
        accessibilityLabel="Set up PIN lock"
      >
        <View style={[styles.previewIconCircle, { backgroundColor: `${colors.primary}15` }]}>
          <Fingerprint size={16} color={colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.previewRowTitle, { color: colors.textPrimary }]}>
            {hasPin || isBiometricsEnabled ? 'App Lock Enabled' : 'Set Up 4-Digit PIN'}
          </Text>
          <Text style={[styles.previewMeta, { color: colors.textMuted }]}>
            {hasPin || isBiometricsEnabled ? 'Protected on this device' : 'Tap to configure app lock now'}
          </Text>
        </View>
        <ShieldCheck size={16} color={hasPin || isBiometricsEnabled ? colors.income : colors.textMuted} />
      </TouchableOpacity>
    </View>
  );
}

export default function OnboardingTourModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { colors } = useTheme();
  const { t } = useTranslation();
  const userId = useAuthStore((s) => s.user?.id);

  const listRef = useRef<FlatList<TourSlide>>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      if (viewableItems.length > 0 && viewableItems[0].index != null) {
        setActiveIndex(viewableItems[0].index);
      }
    }
  ).current;

  const viewabilityConfig = useRef({ viewAreaCoveragePercentThreshold: 50 }).current;

  const finishTour = useCallback(
    async (goToAddAccount = false) => {
      await markOnboardingTourSeen(userId);
      if (goToAddAccount) {
        router.replace('/modal/account-form');
      } else {
        router.back();
      }
    },
    [router, userId]
  );

  const handleNext = () => {
    if (activeIndex < SLIDES.length - 1) {
      listRef.current?.scrollToIndex({ index: activeIndex + 1, animated: true });
    } else {
      void finishTour(false);
    }
  };

  const isLast = activeIndex === SLIDES.length - 1;

  return (
    <ModalSheet style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.topBar}>
        <Text style={[styles.brandMark, { color: colors.textMuted }]}>{t('tour.guideLabel')}</Text>
        <TouchableOpacity
          onPress={() => void finishTour(false)}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          style={styles.skipBtn}
          accessibilityRole="button"
          accessibilityLabel={t('tour.skip')}
        >
          <Text style={[styles.skipText, { color: colors.textSecondary }]}>{t('tour.skip')}</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        ref={listRef}
        data={SLIDES}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        renderItem={({ item }) => (
          <View style={[styles.slide, { width }]}>
            <View style={[styles.badge, { backgroundColor: `${colors.primary}15`, borderColor: `${colors.primary}30` }]}>
              <Text style={[styles.badgeText, { color: colors.primary }]}>{t(item.badgeKey)}</Text>
            </View>
            <Text style={[styles.title, { color: colors.textPrimary }]}>{t(item.titleKey)}</Text>
            <Text style={[styles.desc, { color: colors.textSecondary }]}>{t(item.descKey)}</Text>

            <View style={styles.previewWrap}>
              <SlidePreview
                id={item.id}
                onOpenPin={() => {
                  void markOnboardingTourSeen(userId);
                  router.push('/modal/security-pin');
                }}
              />
            </View>
          </View>
        )}
      />

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom + 16, 24) }]}>
        <View style={styles.dotsRow}>
          {SLIDES.map((s, idx) => (
            <View
              key={s.id}
              style={[
                styles.dot,
                {
                  width: idx === activeIndex ? 20 : 6,
                  backgroundColor: idx === activeIndex ? colors.primary : colors.borderStrong,
                },
              ]}
            />
          ))}
        </View>

        {isLast ? (
          <View style={styles.finalActions}>
            <Button
              title={t('tour.addFirstAccount')}
              onPress={() => void finishTour(true)}
            />
            <Button
              title={t('tour.exploreFirst')}
              variant="secondary"
              onPress={() => void finishTour(false)}
            />
          </View>
        ) : (
          <TouchableOpacity
            style={[styles.nextBtn, { backgroundColor: colors.brandPrimary }]}
            onPress={handleNext}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel={t('tour.next')}
          >
            <Text style={[styles.nextBtnText, { color: colors.brandPrimaryText }]}>{t('tour.next')}</Text>
            <ArrowRight size={16} color={colors.brandPrimaryText} />
          </TouchableOpacity>
        )}
      </View>
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12,
  },
  brandMark: {
    ...typography.body.xs,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  skipBtn: {
    minHeight: 36,
    minWidth: 44,
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  skipText: {
    ...typography.body.sm,
    fontSize: 14,
    fontWeight: '600',
  },
  slide: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'center',
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    marginBottom: 12,
  },
  badgeText: {
    ...typography.body.xs,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  title: {
    ...typography.heading.xl,
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 10,
  },
  desc: {
    ...typography.body.md,
    fontSize: 14,
    lineHeight: 21,
    marginBottom: 24,
  },
  previewWrap: {
    width: '100%',
  },
  previewCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
  },
  previewHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  previewLabel: {
    ...typography.body.xs,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  previewHero: {
    ...typography.tabular.lg,
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 8,
  },
  previewDivider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 10,
  },
  previewListRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 5,
  },
  previewRowTitle: {
    ...typography.body.sm,
    fontSize: 13,
    fontWeight: '600',
  },
  previewRowVal: {
    ...typography.tabular.sm,
    fontSize: 13,
    fontWeight: '700',
  },
  previewMeta: {
    ...typography.body.xs,
    fontSize: 11,
  },
  previewTxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 4,
  },
  previewIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewPillRow: {
    flexDirection: 'row',
    gap: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: 10,
    paddingTop: 10,
  },
  previewPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1,
  },
  previewPillText: {
    ...typography.body.xs,
    fontSize: 11,
    fontWeight: '600',
  },
  previewPillGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  previewSegmentChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
  },
  footer: {
    paddingHorizontal: 24,
    paddingTop: 12,
    gap: 16,
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    height: 6,
    borderRadius: 3,
  },
  nextBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 48,
    borderRadius: 8,
  },
  nextBtnText: {
    ...typography.body.md,
    fontSize: 15,
    fontWeight: '600',
  },
  finalActions: {
    gap: 10,
  },
});
