import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Switch,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { X, Bell, ShieldCheck, Mail, Smartphone, Check, Send } from 'lucide-react-native';
import {
  useNotificationRules,
  useUpdateNotificationRules,
  useTestPushNotification,
} from '../../src/api/hooks/useNotifications';
import { NotificationRule } from '../../src/api/client';
import { Card } from '../../src/components/ui/Card';
import { HeaderTag } from '../../src/components/ui/HeaderTag';
import { colors } from '../../src/theme/colors';
import { typography } from '../../src/theme/typography';

const DEFAULT_RULE_TYPES = [
  {
    type: 'bill_due',
    label: 'Bill & Subscription Reminders',
    description: 'Get notified before upcoming recurring bills and utility payments are due.',
    defaultDays: [3, 1, 0],
    defaultChannels: ['database', 'mail', 'fcm'],
  },
  {
    type: 'debt_emi',
    label: 'Debt & EMI Paydown Alerts',
    description: 'Receive alerts prior to debt installment due dates to avoid late fees.',
    defaultDays: [3, 1, 0],
    defaultChannels: ['database', 'mail', 'fcm'],
  },
  {
    type: 'goal_deadline',
    label: 'Savings Goal Milestones',
    description: 'Track target savings dates and progress milestone updates.',
    defaultDays: [7, 3, 1],
    defaultChannels: ['database', 'fcm'],
  },
  {
    type: 'investment_maturity',
    label: 'Investment Maturity Warnings',
    description: 'Notifications when fixed deposits or investments reach maturity dates.',
    defaultDays: [7, 3, 1],
    defaultChannels: ['database', 'mail', 'fcm'],
  },
];

export default function NotificationRulesModal() {
  const router = useRouter();
  const { data: serverRules = [], isLoading, isError, refetch } = useNotificationRules();
  const updateMutation = useUpdateNotificationRules();
  const testPushMutation = useTestPushNotification();

  const [rulesState, setRulesState] = useState<Record<string, NotificationRule>>({});
  // Safety net: if the rules request hangs (flaky device network, stalled
  // connection with no timeout), stop showing the spinner and fall back to
  // local defaults instead of blocking the screen forever.
  const [loadTimedOut, setLoadTimedOut] = useState(false);

  useEffect(() => {
    setLoadTimedOut(false);
    const timer = setTimeout(() => setLoadTimedOut(true), 12000);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (serverRules && serverRules.length > 0) {
      const stateMap: Record<string, NotificationRule> = {};
      serverRules.forEach((rule) => {
        stateMap[rule.type] = { ...rule };
      });
      setRulesState(stateMap);
    } else {
      const stateMap: Record<string, NotificationRule> = {};
      DEFAULT_RULE_TYPES.forEach((item) => {
        stateMap[item.type] = {
          type: item.type,
          enabled: true,
          days_before: item.defaultDays,
          channels: item.defaultChannels,
          digest: 'daily',
        };
      });
      setRulesState(stateMap);
    }
  }, [serverRules]);

  const autoSaveRules = (nextState: Record<string, NotificationRule>) => {
    setRulesState(nextState);
    const payload = Object.values(nextState);
    updateMutation.mutate(payload);
  };

  const toggleRuleEnabled = (type: string) => {
    const existing = rulesState[type] || {
      type,
      enabled: true,
      days_before: [3, 1, 0],
      channels: ['database', 'mail'],
      digest: 'daily',
    };
    const nextState = {
      ...rulesState,
      [type]: {
        ...existing,
        enabled: !existing.enabled,
      },
    };
    autoSaveRules(nextState);
  };

  const toggleLeadDay = (type: string, day: number) => {
    const existing = rulesState[type];
    if (!existing) return;
    const days = existing.days_before || [];
    const newDays = days.includes(day)
      ? days.filter((d) => d !== day)
      : [...days, day].sort((a, b) => b - a);

    const nextState = {
      ...rulesState,
      [type]: {
        ...existing,
        days_before: newDays,
      },
    };
    autoSaveRules(nextState);
  };

  const toggleChannel = (type: string, channel: string) => {
    const existing = rulesState[type];
    if (!existing) return;
    const channels = existing.channels || [];
    const newChannels = channels.includes(channel)
      ? channels.filter((c) => c !== channel)
      : [...channels, channel];

    const nextState = {
      ...rulesState,
      [type]: {
        ...existing,
        channels: newChannels,
      },
    };
    autoSaveRules(nextState);
  };

  return (
    <View style={styles.container}>
      <View style={styles.handle} />

      {/* Header */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <View style={styles.headerSubtitleRow}>
            <HeaderTag label="ALERT PREFERENCES" />
            {updateMutation.isPending ? (
              <View style={styles.autoSaveBadge}>
                <ActivityIndicator size="small" color={colors.primary} style={{ transform: [{ scale: 0.65 }] }} />
                <Text style={styles.autoSaveText}>SAVING...</Text>
              </View>
            ) : (
              <View style={styles.autoSaveBadgeSuccess}>
                <Check size={11} color={colors.primary} />
                <Text style={styles.autoSaveTextSuccess}>AUTO-SAVED</Text>
              </View>
            )}
          </View>
          <Text style={styles.headerTitle}>Notification Rules</Text>
        </View>
        <TouchableOpacity
          onPress={() => router.back()}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityLabel="Close notification rules"
        >
          <X size={22} color={colors.textMuted} />
        </TouchableOpacity>
      </View>

      {isLoading && !loadTimedOut && Object.keys(rulesState).length === 0 ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {isError ? (
            <TouchableOpacity style={styles.offlineBox} onPress={() => refetch()} activeOpacity={0.8}>
              <Text style={styles.offlineText}>
                Couldn't reach the server — showing defaults. Tap to retry.
              </Text>
            </TouchableOpacity>
          ) : null}
          <View style={styles.introBox}>
            <ShieldCheck size={16} color={colors.primary} />
            <Text style={styles.introText}>
              Configure alert lead times and delivery channels. Preferences auto-save instantly on every change.
            </Text>
          </View>

          {DEFAULT_RULE_TYPES.map((item) => {
            const rule = rulesState[item.type] || {
              type: item.type,
              enabled: true,
              days_before: item.defaultDays,
              channels: item.defaultChannels,
            };

            const isEnabled = rule.enabled !== false;
            const daysBefore = rule.days_before || [];
            const channels = rule.channels || [];

            return (
              <Card key={`rule-${item.type}`} style={[styles.ruleCard, !isEnabled && styles.ruleCardDisabled]}>
                <View style={styles.cardTopRow}>
                  <View style={{ flex: 1, paddingRight: 12 }}>
                    <Text style={styles.ruleTitle}>{item.label}</Text>
                    <Text style={styles.ruleDesc}>{item.description}</Text>
                  </View>
                  <Switch
                    value={isEnabled}
                    onValueChange={() => toggleRuleEnabled(item.type)}
                    trackColor={{ false: colors.border, true: `${colors.primary}80` }}
                    thumbColor={isEnabled ? colors.primary : colors.textMuted}
                  />
                </View>

                {isEnabled && (
                  <View style={styles.controlsSection}>
                    {/* Lead Days Selector */}
                    <Text style={styles.sectionLabel}>ALERT LEAD TIME:</Text>
                    <View style={styles.pillRow}>
                      {[
                        { day: 7, label: '7 Days Before' },
                        { day: 3, label: '3 Days Before' },
                        { day: 1, label: '1 Day Before' },
                        { day: 0, label: 'Due Day' },
                      ].map((lead) => {
                        const active = daysBefore.includes(lead.day);
                        return (
                          <TouchableOpacity
                            key={`lead-${item.type}-${lead.day}`}
                            style={[styles.leadPill, active && styles.leadPillActive]}
                            onPress={() => toggleLeadDay(item.type, lead.day)}
                          >
                            <Text style={[styles.leadPillText, active && styles.leadPillTextActive]}>
                              {lead.label}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>

                    {/* Delivery Channels Selector */}
                    <Text style={[styles.sectionLabel, { marginTop: 10 }]}>DELIVERY CHANNELS:</Text>
                    <View style={styles.channelRow}>
                      <TouchableOpacity
                        style={[styles.channelChip, channels.includes('database') && styles.channelChipActive]}
                        onPress={() => toggleChannel(item.type, 'database')}
                      >
                        <Bell size={12} color={channels.includes('database') ? colors.primary : colors.textMuted} />
                        <Text style={[styles.channelChipText, channels.includes('database') && styles.channelChipTextActive]}>
                          IN-APP
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[styles.channelChip, channels.includes('mail') && styles.channelChipActive]}
                        onPress={() => toggleChannel(item.type, 'mail')}
                      >
                        <Mail size={12} color={channels.includes('mail') ? colors.primary : colors.textMuted} />
                        <Text style={[styles.channelChipText, channels.includes('mail') && styles.channelChipTextActive]}>
                          EMAIL
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[styles.channelChip, channels.includes('fcm') && styles.channelChipActive]}
                        onPress={() => toggleChannel(item.type, 'fcm')}
                      >
                        <Smartphone size={12} color={channels.includes('fcm') ? colors.primary : colors.textMuted} />
                        <Text style={[styles.channelChipText, channels.includes('fcm') && styles.channelChipTextActive]}>
                          PUSH
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}
              </Card>
            );
          })}

          {/* Test Push Diagnostic Card */}
          <Card style={styles.testCard}>
            <View style={styles.testHeaderRow}>
              <View style={styles.testIconBadge}>
                <Smartphone size={15} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.testCardTitle}>REAL-TIME PUSH DIAGNOSTIC</Text>
                <Text style={styles.testCardSubtext}>Active Registered Device</Text>
              </View>
            </View>

            <Text style={styles.testCardDesc}>
              Dispatch a test push notification to verify FCM registration and mobile drawer alert delivery.
            </Text>

            <TouchableOpacity
              style={styles.testButton}
              onPress={() => {
                testPushMutation.mutate(undefined, {
                  onSuccess: (res: any) => {
                    const data = res?.data || res;
                    Alert.alert(
                      'Push Alert Dispatched',
                      `Successfully created in-app notification and delivered test to ${data?.delivered ?? 1} device(s).`
                    );
                  },
                  onError: (err: any) => {
                    Alert.alert('Push Test Failed', err.message || 'Could not dispatch test push notification.');
                  },
                });
              }}
              disabled={testPushMutation.isPending}
              activeOpacity={0.8}
            >
              {testPushMutation.isPending ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <>
                  <Send size={13} color={colors.primary} style={{ marginRight: 6 }} />
                  <Text style={styles.testButtonText}>SEND TEST PUSH ALERT</Text>
                </>
              )}
            </TouchableOpacity>
          </Card>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  loaderContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  handle: {
    width: 36,
    height: 3,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 2,
    borderBottomColor: colors.borderStrong,
  },
  headerSubtitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 2,
  },
  headerSubtitle: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: colors.primary,
  },
  autoSaveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: `${colors.primary}15`,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 2,
  },
  autoSaveText: {
    ...typography.monoPrimary.tiny,
    fontSize: 8.5,
    color: colors.primary,
  },
  autoSaveBadgeSuccess: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: `${colors.primary}15`,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 2,
  },
  autoSaveTextSuccess: {
    ...typography.monoPrimary.tiny,
    fontSize: 8.5,
    color: colors.primary,
    fontWeight: '700',
  },
  headerTitle: {
    ...typography.heading.lg,
    color: colors.textPrimary,
  },
  content: {
    padding: 16,
    paddingBottom: 50,
  },
  introBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 2,
    backgroundColor: `${colors.primary}12`,
    borderWidth: 1,
    borderColor: `${colors.primary}40`,
    marginBottom: 14,
  },
  offlineBox: {
    padding: 12,
    borderRadius: 2,
    backgroundColor: `${colors.danger}12`,
    borderWidth: 1,
    borderColor: `${colors.danger}55`,
    marginBottom: 14,
  },
  offlineText: {
    ...typography.monoPrimary.tiny,
    fontSize: 9,
    color: colors.danger,
    letterSpacing: 0.8,
  },
  introText: {
    ...typography.body.sm,
    color: colors.textPrimary,
    fontSize: 12,
    flex: 1,
  },
  ruleCard: {
    padding: 14,
    marginBottom: 12,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
  },
  ruleCardDisabled: {
    opacity: 0.6,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ruleTitle: {
    ...typography.heading.sm,
    fontSize: 14,
    color: colors.textPrimary,
    marginBottom: 2,
  },
  ruleDesc: {
    ...typography.body.sm,
    fontSize: 11.5,
    color: colors.textMuted,
    lineHeight: 16,
  },
  controlsSection: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.borderStrong,
  },
  sectionLabel: {
    ...typography.monoPrimary.tiny,
    fontSize: 9,
    color: colors.textMuted,
    marginBottom: 6,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  leadPill: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 2,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  leadPillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  leadPillText: {
    ...typography.monoPrimary.tiny,
    fontSize: 9.5,
    color: colors.textMuted,
  },
  leadPillTextActive: {
    color: colors.background,
    fontWeight: '800',
  },
  channelRow: {
    flexDirection: 'row',
    gap: 8,
  },
  channelChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 2,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  channelChipActive: {
    borderColor: colors.primary,
    backgroundColor: `${colors.primary}15`,
  },
  channelChipText: {
    ...typography.monoPrimary.tiny,
    fontSize: 9.5,
    color: colors.textMuted,
  },
  channelChipTextActive: {
    color: colors.primary,
    fontWeight: '700',
  },

  /* Test Push Card & Button Styles */
  testCard: {
    padding: 14,
    marginTop: 4,
    marginBottom: 16,
    borderWidth: 1.5,
    borderColor: `${colors.primary}45`,
    backgroundColor: `${colors.primary}08`,
  },
  testHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  testIconBadge: {
    width: 32,
    height: 32,
    borderRadius: 4,
    backgroundColor: `${colors.primary}20`,
    justifyContent: 'center',
    alignItems: 'center',
  },
  testCardTitle: {
    ...typography.monoPrimary.label,
    fontSize: 11,
    color: colors.primary,
    letterSpacing: 1.1,
  },
  testCardSubtext: {
    ...typography.monoPrimary.tiny,
    fontSize: 9,
    color: colors.textMuted,
  },
  testCardDesc: {
    ...typography.body.sm,
    fontSize: 11.5,
    color: colors.textMuted,
    lineHeight: 16,
    marginBottom: 12,
  },
  testButton: {
    height: 44,
    borderRadius: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: `${colors.primary}18`,
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  testButtonText: {
    ...typography.monoPrimary.label,
    color: colors.primary,
    fontSize: 11.5,
    letterSpacing: 1.2,
    fontWeight: '700',
  },
});
