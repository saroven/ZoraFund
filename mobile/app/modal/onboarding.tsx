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
  Sparkles,
} from 'lucide-react-native';
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { Button } from '../../src/components/ui/Button';
import { useTheme } from '../../src/theme/useTheme';
import { typography } from '../../src/theme/typography';
import { useAuthStore } from '../../src/store/authStore';
import { markOnboardingTourSeen } from '../../src/utils/onboardingTour';

interface TourSlide {
  id: string;
  badge: string;
  title: string;
  description: string;
}

const SLIDES: TourSlide[] = [
  {
    id: 'accounts',
    badge: 'ACCOUNTS',
    title: 'All Your Money in One View',
    description:
      'Keep your bank accounts, mobile wallets, and cash balances together so you always know what you have.',
  },
  {
    id: 'transactions',
    badge: 'TRANSACTIONS',
    title: 'Fast Spending & Receipt Tracking',
    description:
      'Log income, expenses, or transfers in seconds. Attach receipt photos and keep working even offline.',
  },
  {
    id: 'plan',
    badge: 'PLAN',
    title: 'Bills, Budgets, Loans & Goals',
    description:
      'Track recurring bills, monthly spending limits, savings goals, and money you owe or lent to people.',
  },
  {
    id: 'security',
    badge: 'PRIVACY & INSIGHTS',
    title: 'Private & Protected by Default',
    description:
      'Lock ZoraFund with your fingerprint or PIN, hide balances in public, and get smart spending alerts.',
  },
];

function SlidePreview({ id }: { id: string }) {
  const { colors } = useTheme();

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
          <Text style={[styles.previewRowTitle, { color: colors.textPrimary }]}>I Owe · I Lent · People</Text>
          <PieChart size={15} color={colors.primary} />
        </View>
        <Text style={[styles.previewMeta, { color: colors.textMuted, marginTop: 4 }]}>
          Manage monthly spending caps, upcoming bills, and personal loans in one tab.
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.previewCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
      <View style={styles.previewTxRow}>
        <View style={[styles.previewIconCircle, { backgroundColor: `${colors.primary}15` }]}>
          <Fingerprint size={16} color={colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.previewRowTitle, { color: colors.textPrimary }]}>Biometric & PIN Lock</Text>
          <Text style={[styles.previewMeta, { color: colors.textMuted }]}>Unlock quickly with fingerprint</Text>
        </View>
        <ShieldCheck size={16} color={colors.income} />
      </View>
      <View style={[styles.previewDivider, { backgroundColor: colors.borderSubtle }]} />
      <View style={styles.previewTxRow}>
        <View style={[styles.previewIconCircle, { backgroundColor: colors.surfaceElevated }]}>
          <EyeOff size={15} color={colors.textSecondary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.previewRowTitle, { color: colors.textPrimary }]}>Privacy Masking</Text>
          <Text style={[styles.previewMeta, { color: colors.textMuted }]}>Hide balances (৳ ••••••)</Text>
        </View>
        <Sparkles size={15} color={colors.primary} />
      </View>
    </View>
  );
}

export default function OnboardingTourModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { colors } = useTheme();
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
        <Text style={[styles.brandMark, { color: colors.textMuted }]}>ZORAFUND GUIDE</Text>
        <TouchableOpacity
          onPress={() => void finishTour(false)}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          style={styles.skipBtn}
          accessibilityRole="button"
          accessibilityLabel="Skip app tour"
        >
          <Text style={[styles.skipText, { color: colors.textSecondary }]}>Skip</Text>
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
              <Text style={[styles.badgeText, { color: colors.primary }]}>{item.badge}</Text>
            </View>
            <Text style={[styles.title, { color: colors.textPrimary }]}>{item.title}</Text>
            <Text style={[styles.desc, { color: colors.textSecondary }]}>{item.description}</Text>

            <View style={styles.previewWrap}>
              <SlidePreview id={item.id} />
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
              title="Add Your First Account"
              onPress={() => void finishTour(true)}
            />
            <Button
              title="Explore App First"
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
            accessibilityLabel="Next slide"
          >
            <Text style={[styles.nextBtnText, { color: colors.brandPrimaryText }]}>Next</Text>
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
