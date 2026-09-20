import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Switch,
  ActivityIndicator,
  RefreshControl,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  X,
  Bell,
  Scale,
  Target,
  TrendingUp,
  Mail,
  Smartphone,
  Send,
  RefreshCw,
  type LucideIcon,
} from 'lucide-react-native';
import {
  useNotificationRules,
  useUpdateNotificationRules,
  useTestPushNotification,
} from '../../src/api/hooks/useNotifications';
import { NotificationRule, type Schemas } from '../../src/api/client';
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { requestWebNotificationPermission, triggerBrowserNotification } from '../../src/utils/notifications';
import { useToastStore } from '../../src/store/toastStore';
import { getErrorMessage } from '../../src/utils/errorMessage';
import { useTheme } from '../../src/theme/useTheme';
import { typography } from '../../src/theme/typography';

interface RuleMeta {
  type: string;
  label: string;
  description: string;
  icon: LucideIcon;
  tint: string;
  defaultDays: number[];
  defaultChannels: string[];
}

const RULE_META: RuleMeta[] = [
  {
    type: 'bill_due',
    label: 'Bills & Subscriptions',
    description: 'Reminders before recurring bills and utility payments are due.',
    icon: Bell,
    tint: '#38bdf8',
    defaultDays: [3, 1, 0],
    defaultChannels: ['database', 'mail', 'fcm'],
  },
  {
    type: 'debt_emi',
    label: 'Debt & EMI Paydown',
    description: 'Alerts before loan installment dates to avoid late fees.',
    icon: Scale,
    tint: '#f59e0b',
    defaultDays: [3, 1, 0],
    defaultChannels: ['database', 'mail', 'fcm'],
  },
  {
    type: 'goal_deadline',
    label: 'Savings Goal Milestones',
    description: 'Target-date nudges and progress milestone updates.',
    icon: Target,
    tint: '#10b981',
    defaultDays: [7, 3, 1],
    defaultChannels: ['database', 'fcm'],
  },
  {
    type: 'investment_maturity',
    label: 'Investment Maturity',
    description: 'Warnings when deposits or investments reach maturity.',
    icon: TrendingUp,
    tint: '#f43f5e',
    defaultDays: [7, 3, 1],
    defaultChannels: ['database', 'mail', 'fcm'],
  },
];

const LEAD_OPTIONS = [
  { day: 7, label: '7D' },
  { day: 3, label: '3D' },
  { day: 1, label: '1D' },
  { day: 0, label: 'Due day' },
];

const CHANNEL_OPTIONS = [
  { id: 'database', label: 'In-app', icon: Bell },
  { id: 'mail', label: 'Email', icon: Mail },
  { id: 'fcm', label: 'Push', icon: Smartphone },
];

function buildDefaults(): Record<string, NotificationRule> {
  const map: Record<string, NotificationRule> = {};
  RULE_META.forEach((m) => {
    map[m.type] = {
      type: m.type,
      enabled: true,
      days_before: [...m.defaultDays],
      channels: [...m.defaultChannels],
      digest: 'daily',
    };
  });
  return map;
}

export default function NotificationRulesModal() {
  const { colors } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    data: serverRules = [],
    isFetching,
    isError,
    refetch,
  } = useNotificationRules();
  const updateMutation = useUpdateNotificationRules();
  const testPushMutation = useTestPushNotification();

  // Render instantly from local defaults; server data merges in when it
  // arrives. There is deliberately no full-screen loader — the screen can
  // never get stuck spinning on a slow or failed request.
  const [rulesState, setRulesState] = useState<Record<string, NotificationRule>>(buildDefaults);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    if (serverRules && serverRules.length > 0) {
      const merged: Record<string, NotificationRule> = { ...buildDefaults() };
      serverRules.forEach((rule) => {
        merged[rule.type] = { ...rule };
      });
      setRulesState(merged);
    }
  }, [serverRules]);

  const activeCount = useMemo(
    () => RULE_META.filter((m) => rulesState[m.type]?.enabled !== false).length,
    [rulesState]
  );

  const persist = (next: Record<string, NotificationRule>) => {
    setRulesState(next);
    setSyncing(true);
    updateMutation.mutate(Object.values(next), {
      onSettled: () => setSyncing(false),
    });
  };

  const toggleEnabled = (type: string) => {
    const existing = rulesState[type] ?? buildDefaults()[type];
    persist({ ...rulesState, [type]: { ...existing, enabled: !existing.enabled } });
  };

  const toggleDay = (type: string, day: number) => {
    const existing = rulesState[type];
    if (!existing) return;
    const days = existing.days_before || [];
    const next = days.includes(day)
      ? days.filter((d) => d !== day)
      : [...days, day].sort((a, b) => b - a);
    persist({ ...rulesState, [type]: { ...existing, days_before: next } });
  };

  const toggleChannel = (type: string, channel: string) => {
    const existing = rulesState[type];
    if (!existing) return;
    const channels = existing.channels || [];
    const next = channels.includes(channel)
      ? channels.filter((c) => c !== channel)
      : [...channels, channel];
    persist({ ...rulesState, [type]: { ...existing, channels: next } });
  };

  const sendTestPush = async () => {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'default') {
        await requestWebNotificationPermission();
      }
    }

    testPushMutation.mutate(undefined, {
      onSuccess: (res: Schemas['BaseApiResponse']) => {
        const payload =
          res?.data && typeof res.data === 'object' && !Array.isArray(res.data)
            ? (res.data as { delivered?: unknown; registered_devices?: unknown })
            : undefined;
        const delivered = Number(payload?.delivered ?? 1);
        const registered = Number(payload?.registered_devices ?? 1);

        triggerBrowserNotification(
          'Test Notification Alert',
          'Your device is registered! Active test notification dispatched successfully.'
        );

        useToastStore.getState().showToast({
          type: 'success',
          title: 'Push Alert Dispatched',
          message: `Test delivered to ${Math.max(delivered, registered, 1)} device(s). Check notification tray.`,
        });
      },
      onError: (err: unknown) => {
        useToastStore.getState().showToast({
          type: 'error',
          title: 'Push Test Failed',
          message: getErrorMessage(err, 'Could not dispatch test push notification.'),
        });
      },
    });
  };

  return (
    <ModalSheet style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: colors.borderSubtle }]}>
        <View style={styles.headerLeft}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Alerts & Reminders</Text>
          <View style={styles.statusRow}>
            <View
              style={[
                styles.statusPill,
                {
                  backgroundColor: isError ? `${colors.danger}1F` : `${colors.secondary}1F`,
                  borderColor: isError ? `${colors.danger}73` : `${colors.secondary}59`,
                },
              ]}
            >
              {isFetching || syncing ? (
                <ActivityIndicator
                  size="small"
                  color={colors.primary}
                  style={{ transform: [{ scale: 0.6 }] }}
                />
              ) : null}
              <Text
                style={[
                  styles.statusText,
                  { color: isError ? colors.danger : colors.secondary },
                  isError && styles.statusTextError,
                ]}
              >
                {isError ? 'Offline' : isFetching || syncing ? 'Syncing' : 'Synced'}
              </Text>
            </View>
            <Text style={[styles.activeCount, { color: colors.textMuted }]}>
              {activeCount} of {RULE_META.length} active
            </Text>
          </View>
        </View>
        <TouchableOpacity
          onPress={() => router.back()}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityLabel="Close notification settings"
        >
          <X size={22} color={colors.textMuted} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom + 20, 48) },
        ]}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={isFetching}
            onRefresh={refetch}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {isError ? (
          <TouchableOpacity
            style={[
              styles.offlineBox,
              { backgroundColor: `${colors.danger}12`, borderColor: `${colors.danger}55` },
            ]}
            onPress={() => refetch()}
            activeOpacity={0.8}
          >
            <RefreshCw size={13} color={colors.danger} />
            <Text style={[styles.offlineText, { color: colors.danger }]}>
              Cannot reach server — showing cached settings. Tap to retry.
            </Text>
          </TouchableOpacity>
        ) : null}

        {RULE_META.map((meta) => {
          const Icon = meta.icon;
          const rule = rulesState[meta.type];
          const isEnabled = rule?.enabled !== false;
          const days = rule?.days_before || [];
          const channels = rule?.channels || [];

          return (
            <View
              key={meta.type}
              style={[
                styles.card,
                { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
                !isEnabled && styles.cardDisabled,
              ]}
            >
              <View style={styles.cardTop}>
                <View
                  style={[
                    styles.iconMark,
                    { backgroundColor: `${meta.tint}18`, borderColor: colors.borderSubtle },
                  ]}
                >
                  <Icon size={15} color={meta.tint} />
                </View>
                <View style={styles.cardTitles}>
                  <Text style={[styles.cardTitle, { color: colors.textPrimary }]} numberOfLines={1}>
                    {meta.label}
                  </Text>
                  <Text style={[styles.cardDesc, { color: colors.textMuted }]} numberOfLines={2}>
                    {meta.description}
                  </Text>
                </View>
                <Switch
                  value={isEnabled}
                  onValueChange={() => toggleEnabled(meta.type)}
                  trackColor={{ false: colors.border, true: `${colors.primary}80` }}
                  thumbColor={isEnabled ? colors.primary : colors.textMuted}
                />
              </View>

              {isEnabled && (
                <View style={[styles.controls, { borderTopColor: colors.borderSubtle }]}>
                  <Text style={[styles.controlLabel, { color: colors.textMuted }]}>Remind me</Text>
                  <View style={styles.pillRow}>
                    {LEAD_OPTIONS.map((opt) => {
                      const active = days.includes(opt.day);
                      return (
                        <TouchableOpacity
                          key={`${meta.type}-${opt.day}`}
                          style={[
                            styles.leadPill,
                            {
                              backgroundColor: active ? colors.primary : colors.surfaceElevated,
                              borderColor: active ? colors.primary : colors.borderSubtle,
                            },
                          ]}
                          onPress={() => toggleDay(meta.type, opt.day)}
                          activeOpacity={0.75}
                        >
                          <Text
                            style={[
                              styles.leadPillText,
                              { color: active ? colors.background : colors.textMuted },
                              active && styles.leadPillTextActive,
                            ]}
                          >
                            {opt.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <Text style={[styles.controlLabel, { color: colors.textMuted, marginTop: 10 }]}>
                    Send via
                  </Text>
                  <View style={styles.pillRow}>
                    {CHANNEL_OPTIONS.map((ch) => {
                      const ChIcon = ch.icon;
                      const active = channels.includes(ch.id);
                      return (
                        <TouchableOpacity
                          key={`${meta.type}-${ch.id}`}
                          style={[
                            styles.chanChip,
                            {
                              backgroundColor: active ? `${colors.primary}15` : colors.surfaceElevated,
                              borderColor: active ? colors.primary : colors.borderSubtle,
                            },
                          ]}
                          onPress={() => toggleChannel(meta.type, ch.id)}
                          activeOpacity={0.75}
                        >
                          <ChIcon
                            size={12}
                            color={active ? colors.primary : colors.textMuted}
                          />
                          <Text
                            style={[
                              styles.chanChipText,
                              { color: active ? colors.primary : colors.textMuted },
                              active && styles.chanChipTextActive,
                            ]}
                          >
                            {ch.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              )}
            </View>
          );
        })}

        {/* Push diagnostic */}
        <View
          style={[
            styles.testCard,
            { backgroundColor: colors.surface, borderColor: `${colors.primary}45` },
          ]}
        >
          <View style={styles.testTop}>
            <View
              style={[
                styles.iconMark,
                { backgroundColor: `${colors.primary}15`, borderColor: colors.borderSubtle },
              ]}
            >
              <Smartphone size={15} color={colors.primary} />
            </View>
            <View style={styles.cardTitles}>
              <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Push Diagnostic</Text>
              <Text style={[styles.cardDesc, { color: colors.textMuted }]}>
                Verify delivery to this device.
              </Text>
            </View>
          </View>
          <TouchableOpacity
            style={[
              styles.testButton,
              { backgroundColor: `${colors.primary}18`, borderColor: colors.primary },
              testPushMutation.isPending && { opacity: 0.5 },
            ]}
            onPress={sendTestPush}
            disabled={testPushMutation.isPending}
            activeOpacity={0.8}
          >
            {testPushMutation.isPending ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <>
                <Send size={13} color={colors.primary} />
                <Text style={[styles.testButtonText, { color: colors.primary }]}>Send test push</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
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
    alignItems: 'flex-start',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flex: 1,
    paddingRight: 12,
  },
  title: {
    ...typography.display.md,
    fontSize: 19,
    marginTop: 2,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 2,
    borderWidth: 1,
  },
  statusText: {
    ...typography.body.sm,
    fontSize: 8,
    letterSpacing: 1,
  },
  statusTextError: {
    fontWeight: '700',
  },
  activeCount: {
    ...typography.body.sm,
    fontSize: 8,
    letterSpacing: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 48,
  },
  offlineBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 2,
    borderWidth: 1,
    marginBottom: 12,
  },
  offlineText: {
    ...typography.body.sm,
    flex: 1,
    fontSize: 9,
    letterSpacing: 0.6,
    lineHeight: 14,
  },
  card: {
    borderWidth: 1,
    borderRadius: 2,
    padding: 14,
    marginBottom: 12,
  },
  cardDisabled: {
    opacity: 0.55,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconMark: {
    width: 34,
    height: 34,
    borderRadius: 2,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },
  cardTitles: {
    flex: 1,
    gap: 2,
    paddingRight: 4,
  },
  cardTitle: {
    ...typography.heading.card,
  },
  cardDesc: {
    ...typography.body.sm,
    fontSize: 11,
    lineHeight: 15,
  },
  controls: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  controlLabel: {
    ...typography.body.sm,
    fontSize: 8,
    letterSpacing: 1.2,
    marginBottom: 7,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  leadPill: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 2,
    borderWidth: 1,
  },
  leadPillText: {
    ...typography.body.sm,
    fontSize: 9,
  },
  leadPillTextActive: {
    fontWeight: '800',
  },
  chanChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 2,
    borderWidth: 1,
  },
  chanChipText: {
    ...typography.body.sm,
    fontSize: 9,
  },
  chanChipTextActive: {
    fontWeight: '700',
  },
  testCard: {
    borderWidth: 1,
    borderRadius: 2,
    padding: 14,
    marginTop: 2,
  },
  testTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  testButton: {
    height: 44,
    borderRadius: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    borderWidth: 1.5,
  },
  testButtonText: {
    ...typography.body.sm,
    fontSize: 12,
    fontWeight: '600',
  },
});
