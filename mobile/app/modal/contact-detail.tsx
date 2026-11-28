import { useMemo } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Share } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X, Edit2, Trash2, Users, Phone, Mail, FileText, Tag, ArrowUpRight, ArrowDownLeft, Share2 } from 'lucide-react-native';
import { useContact, useDeleteContact } from '../../src/api/hooks/useContacts';
import { useLendings } from '../../src/api/hooks/useLendings';
import { useDebts } from '../../src/api/hooks/useDebts';
import { Card } from '../../src/components/ui/Card';
import { MoneyText } from '../../src/components/ui/MoneyText';
import { Button } from '../../src/components/ui/Button';
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { Skeleton } from '../../src/components/ui/Skeleton';
import { useTheme } from '../../src/theme/useTheme';
import { useTranslation } from '../../src/store/languageStore';
import { useCurrency } from '../../src/hooks/useCurrency';
import { typography } from '../../src/theme/typography';
import { useToastStore } from '../../src/store/toastStore';
import { getErrorMessage } from '../../src/utils/errorMessage';

export default function ContactDetailModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { t } = useTranslation();
  const { currency } = useCurrency();
  const { id } = useLocalSearchParams<{ id: string }>();

  const { data: contact } = useContact(id);
  const { data: allLendings = [] } = useLendings();
  const { data: allDebts = [] } = useDebts();
  const deleteContact = useDeleteContact();

  const personLendings = useMemo(() => allLendings.filter((l) => l.contact_id === id), [allLendings, id]);
  const personDebts = useMemo(() => allDebts.filter((d) => d.contact_id === id), [allDebts, id]);

  const theyOweYou = useMemo(
    () => personLendings.filter((l) => l.status === 'active').reduce((s, l) => s + Number(l.outstanding_balance ?? 0), 0),
    [personLendings]
  );
  const youOweThem = useMemo(
    () => personDebts.filter((d) => d.status === 'active').reduce((s, d) => s + Number(d.current_balance ?? 0), 0),
    [personDebts]
  );
  const netBalance = theyOweYou - youOweThem;

  if (!contact) {
    return (
      <ModalSheet style={[styles.container, { backgroundColor: colors.background }]}>
        <Skeleton.Detail rows={3} />
      </ModalSheet>
    );
  }

  const handleDelete = () => {
    useToastStore.getState().showConfirm({
      title: 'Remove Person',
      message: `Remove "${contact.name}" from People? Their loan records will still be kept.`,
      confirmText: 'Remove',
      isDestructive: true,
      onConfirm: () => {
        deleteContact.mutate(contact.id, {
          onSuccess: () => {
            useToastStore.getState().showToast({ type: 'success', title: 'Removed', message: 'Person removed.' });
            router.back();
          },
          onError: (e) => useToastStore.getState().showToast({ type: 'error', title: 'Failed', message: getErrorMessage(e, 'Could not remove person.') }),
        });
      },
    });
  };

  return (
    <ModalSheet style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header matching debt-detail.tsx */}
      <View style={[styles.header, { borderBottomColor: colors.borderSubtle }]}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]} numberOfLines={1}>
            {t('detail.person')}
          </Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity
            onPress={() => router.push({ pathname: '/modal/contact-form', params: { id: contact.id } })}
            style={[styles.editBtn, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Edit person"
          >
            <Edit2 size={13} color={colors.textPrimary} />
            <Text style={[styles.editBtnText, { color: colors.textPrimary }]}>{t('common.edit')}</Text>
          </TouchableOpacity>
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
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom + 24, 36) }]}>
        {/* Unboxed Hero Section matching transaction-detail & settlement-history */}
        <View style={styles.heroSection}>
          <View
            style={[
              styles.typeIconBox,
              {
                backgroundColor: netBalance > 0 ? `${colors.income}15` : netBalance < 0 ? `${colors.expense}15` : colors.surfaceElevated,
                borderColor: netBalance > 0 ? `${colors.income}30` : netBalance < 0 ? `${colors.expense}30` : colors.borderSubtle,
              },
            ]}
          >
            <Users size={24} color={netBalance > 0 ? colors.income : netBalance < 0 ? colors.expense : colors.textMuted} />
          </View>

          <MoneyText
            value={Math.abs(netBalance)}
            currency={currency}
            variant="hero"
            tone={netBalance > 0 ? 'income' : netBalance < 0 ? 'expense' : 'neutral'}
            showSign={false}
          />

          <Text style={[styles.descriptionText, { color: colors.textPrimary }]} numberOfLines={2}>
            {contact.name}
          </Text>

          <View style={styles.badgeRow}>
            <View
              style={[
                styles.statusBadge,
                netBalance > 0
                  ? { borderColor: `${colors.income}40`, backgroundColor: `${colors.income}15` }
                  : netBalance < 0
                    ? { borderColor: `${colors.expense}40`, backgroundColor: `${colors.expense}15` }
                    : { borderColor: colors.borderSubtle, backgroundColor: colors.surfaceElevated },
              ]}
            >
              <Text
                style={[
                  styles.statusBadgeText,
                  { color: netBalance > 0 ? colors.income : netBalance < 0 ? colors.expense : colors.textMuted },
                ]}
              >
                {netBalance > 0 ? 'To Collect' : netBalance < 0 ? 'To Pay' : 'No Dues'}
              </Text>
            </View>
            {contact.relationship ? (
              <View style={[styles.categoryBadge, { backgroundColor: colors.surfaceElevated, borderColor: colors.borderSubtle }]}>
                <Text style={[styles.categoryBadgeText, { color: colors.textPrimary }]}>{contact.relationship}</Text>
              </View>
            ) : null}
          </View>
        </View>

        {/* Summary Metrics Card */}
        <Card style={[styles.sectionCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
          <View style={styles.metricsGrid}>
            <View style={styles.metricCol}>
              <Text style={[styles.metricLabel, { color: colors.textMuted }]}>To Collect</Text>
              <MoneyText value={theyOweYou} currency={currency} variant="md" tone="income" />
            </View>
            <View style={[styles.metricDivider, { backgroundColor: colors.borderSubtle }]} />
            <View style={styles.metricCol}>
              <Text style={[styles.metricLabel, { color: colors.textMuted }]}>To Pay</Text>
              <MoneyText value={youOweThem} currency={currency} variant="md" tone="expense" />
            </View>
          </View>
        </Card>

        {/* Details Ledger Card */}
        {(contact.relationship || contact.phone || contact.email || contact.notes) && (
          <Card style={[styles.detailsCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
            {contact.relationship ? (
              <View style={styles.detailRow}>
                <View style={styles.detailLabelRow}>
                  <Tag size={15} color={colors.textMuted} />
                  <Text style={[styles.detailLabel, { color: colors.textMuted }]}>Relationship</Text>
                </View>
                <Text style={[styles.detailValue, { color: colors.textPrimary }]}>{contact.relationship}</Text>
              </View>
            ) : null}

            {contact.phone ? (
              <>
                {contact.relationship ? <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} /> : null}
                <View style={styles.detailRow}>
                  <View style={styles.detailLabelRow}>
                    <Phone size={15} color={colors.textMuted} />
                    <Text style={[styles.detailLabel, { color: colors.textMuted }]}>Phone</Text>
                  </View>
                  <Text style={[styles.detailValue, { color: colors.textPrimary }]}>{contact.phone}</Text>
                </View>
              </>
            ) : null}

            {contact.email ? (
              <>
                {(contact.relationship || contact.phone) ? (
                  <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />
                ) : null}
                <View style={styles.detailRow}>
                  <View style={styles.detailLabelRow}>
                    <Mail size={15} color={colors.textMuted} />
                    <Text style={[styles.detailLabel, { color: colors.textMuted }]}>Email</Text>
                  </View>
                  <Text style={[styles.detailValue, { color: colors.textPrimary }]}>{contact.email}</Text>
                </View>
              </>
            ) : null}

            {contact.notes ? (
              <>
                {(contact.relationship || contact.phone || contact.email) ? (
                  <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />
                ) : null}
                <View style={styles.detailRow}>
                  <View style={styles.detailLabelRow}>
                    <FileText size={15} color={colors.textMuted} />
                    <Text style={[styles.detailLabel, { color: colors.textMuted }]}>Notes</Text>
                  </View>
                  <Text style={[styles.detailValue, { color: colors.textSecondary, flex: 1, textAlign: 'right', marginLeft: 16 }]}>
                    {contact.notes}
                  </Text>
                </View>
              </>
            ) : null}
          </Card>
        )}

        <View style={styles.actionsRow}>
          <Button
            title="Lend Money"
            onPress={() => router.push({ pathname: '/modal/lending-form', params: { contact_id: contact.id } })}
            style={{ flex: 1 }}
          />
          <Button
            title="Borrow Money"
            variant="secondary"
            onPress={() => router.push({ pathname: '/modal/debt-form', params: { contact_id: contact.id } })}
            style={{ flex: 1 }}
          />
          <TouchableOpacity
            onPress={() => {
              const summaryLines = [
                `ZoraFund Balance Summary — ${contact.name}`,
                `They owe you: ${currency} ${theyOweYou.toLocaleString()}`,
                `You owe them: ${currency} ${youOweThem.toLocaleString()}`,
                `Net: ${currency} ${(theyOweYou - youOweThem).toLocaleString()}`,
              ];
              void Share.share({ message: summaryLines.join('\n') });
            }}
            style={[styles.shareBtn, { borderColor: colors.borderSubtle, backgroundColor: colors.surface }]}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={t('detail.shareSummary')}
          >
            <Share2 size={18} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>

        {/* Loans Given Card */}
        <Card style={[styles.sectionCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
          <View style={styles.cardHeader}>
            <ArrowUpRight size={15} color={colors.income} />
            <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Money Lent</Text>
          </View>
          {personLendings.length === 0 ? (
            <Text style={{ color: colors.textMuted, fontSize: 13 }}>No money lent yet.</Text>
          ) : (
            personLendings.map((l, idx) => {
              const isLast = idx === personLendings.length - 1;
              return (
                <TouchableOpacity
                  key={l.id}
                  style={[
                    styles.row,
                    !isLast && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.borderSubtle },
                  ]}
                  activeOpacity={0.75}
                  accessibilityRole="button"
                  onPress={() => router.push({ pathname: '/modal/lending-detail', params: { id: l.id } })}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.textPrimary, fontWeight: '600', fontSize: 13 }}>
                      {l.purpose || 'Personal loan'}
                    </Text>
                    <Text style={{ color: colors.textMuted, fontSize: 11, marginTop: 2 }}>
                      Given {l.lent_on?.split('T')[0]} · {l.status === 'settled' ? 'Paid Back' : l.status === 'written_off' ? 'Lost' : 'Active'}
                    </Text>
                  </View>
                  <MoneyText value={Number(l.outstanding_balance ?? 0)} currency={currency} variant="sm" tone="neutral" />
                </TouchableOpacity>
              );
            })
          )}
        </Card>

        {/* Loans Taken Card */}
        <Card style={[styles.sectionCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
          <View style={styles.cardHeader}>
            <ArrowDownLeft size={15} color={colors.expense} />
            <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Money Borrowed</Text>
          </View>
          {personDebts.length === 0 ? (
            <Text style={{ color: colors.textMuted, fontSize: 13 }}>No money borrowed from them.</Text>
          ) : (
            personDebts.map((d, idx) => {
              const isLast = idx === personDebts.length - 1;
              return (
                <TouchableOpacity
                  key={d.id}
                  style={[
                    styles.row,
                    !isLast && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.borderSubtle },
                  ]}
                  activeOpacity={0.75}
                  accessibilityRole="button"
                  onPress={() => router.push({ pathname: '/modal/debt-detail', params: { id: d.id } })}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.textPrimary, fontWeight: '600', fontSize: 13 }}>{d.name}</Text>
                    <Text style={{ color: colors.textMuted, fontSize: 11, marginTop: 2 }}>
                      {d.status === 'paid_off' ? 'Paid Back' : 'Active'}
                    </Text>
                  </View>
                  <MoneyText value={Number(d.current_balance ?? 0)} currency={currency} variant="sm" tone="expense" />
                </TouchableOpacity>
              );
            })
          )}
        </Card>

        <TouchableOpacity
          style={[
            styles.deleteBtn,
            { borderColor: `${colors.danger}30`, backgroundColor: `${colors.danger}0A` },
            deleteContact.isPending && { opacity: 0.5 },
          ]}
          onPress={handleDelete}
          disabled={deleteContact.isPending}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Remove person"
        >
          <Trash2 size={15} color={colors.danger} />
          <Text style={[styles.deleteBtnText, { color: colors.danger }]}>
            {deleteContact.isPending ? 'Removing...' : 'Remove Person'}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerTitle: { ...typography.heading.md, fontWeight: '700' },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 36,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
  },
  editBtnText: { ...typography.body.sm, fontSize: 12, fontWeight: '600' },
  closeBtn: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  content: { padding: 16 },
  heroSection: {
    alignItems: 'center',
    paddingVertical: 20,
    gap: 8,
  },
  typeIconBox: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  descriptionText: {
    ...typography.heading.sm,
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
    maxWidth: '85%',
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 2,
  },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4, borderWidth: 1 },
  statusBadgeText: { ...typography.body.xs, fontWeight: '600' },
  categoryBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4, borderWidth: 1 },
  categoryBadgeText: { ...typography.body.xs, fontWeight: '600' },
  metricsGrid: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metricCol: { flex: 1, alignItems: 'center', gap: 2 },
  metricLabel: { fontSize: 11 },
  metricDivider: { width: StyleSheet.hairlineWidth, height: 30 },
  detailsCard: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 4,
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  detailLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailLabel: { ...typography.body.sm, fontSize: 13 },
  detailValue: { ...typography.body.sm, fontSize: 13, fontWeight: '600' },
  divider: { height: 1 },
  sectionCard: { padding: 14, marginBottom: 12 },
  actionsRow: { flexDirection: 'row', gap: 10, alignItems: 'center', marginBottom: 12 },
  shareBtn: {
    width: 44,
    height: 44,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10 },
  cardTitle: { fontSize: 14, fontWeight: '700' },
  row: {
    minHeight: 48,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 11,
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 48,
    paddingVertical: 13,
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 12,
  },
  deleteBtnText: { ...typography.body.sm, fontSize: 13, fontWeight: '600' },
});
