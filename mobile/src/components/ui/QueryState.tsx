import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  type ViewStyle,
} from 'react-native';
import { AlertTriangle, Inbox, RefreshCw } from 'lucide-react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { Button } from './Button';

/**
 * Shared query-state primitives.
 *
 * Every data-driven screen must render exactly one of LOADING / ERROR /
 * EMPTY / SUCCESS. "Empty" must never mean "the API failed" — use
 * `ErrorState` (icon + message + retry) for failures and `EmptyState`
 * (icon + guidance + optional CTA) for genuinely empty data.
 */

const MIN_TOUCH = 44;

export function LoadingState({
  message = 'LOADING',
  style,
}: {
  message?: string;
  style?: ViewStyle;
}) {
  return (
    <View
      style={[styles.container, style]}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={message}
    >
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={styles.loadingText}>{message}</Text>
    </View>
  );
}

export function ErrorState({
  message = 'Something went wrong. Please try again.',
  onRetry,
  retryText = 'RETRY',
  style,
}: {
  message?: string;
  onRetry?: () => void;
  retryText?: string;
  style?: ViewStyle;
}) {
  return (
    <View
      style={[styles.container, styles.card, style]}
      accessible
      accessibilityRole="alert"
      accessibilityLabel={`Error: ${message}`}
    >
      <View style={[styles.iconBox, styles.iconBoxError]} accessible={false}>
        <AlertTriangle size={22} color={colors.danger} />
      </View>
      <Text style={styles.title}>SOMETHING WENT WRONG</Text>
      <Text style={styles.message}>{message}</Text>
      {onRetry ? (
        <Button
          title={retryText}
          onPress={onRetry}
          variant="secondary"
          style={styles.action}
          accessibilityHint="Retries loading this data"
        />
      ) : null}
    </View>
  );
}

export function EmptyState({
  title,
  message,
  actionText,
  onAction,
  icon,
  style,
}: {
  title: string;
  message?: string;
  actionText?: string;
  onAction?: () => void;
  icon?: React.ReactNode;
  style?: ViewStyle;
}) {
  return (
    <View
      style={[styles.container, styles.card, style]}
      accessible
      accessibilityRole="summary"
      accessibilityLabel={`${title}${message ? `. ${message}` : ''}`}
    >
      <View style={styles.iconBox} accessible={false}>
        {icon ?? <Inbox size={22} color={colors.textMuted} />}
      </View>
      <Text style={styles.title}>{title}</Text>
      {message ? <Text style={styles.message}>{message}</Text> : null}
      {actionText && onAction ? (
        <TouchableOpacity
          onPress={onAction}
          style={styles.linkAction}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          accessibilityRole="button"
          accessibilityLabel={actionText}
        >
          <Text style={styles.linkText}>{actionText}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export function RefreshIcon() {
  return <RefreshCw size={14} color={colors.textSecondary} />;
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    paddingHorizontal: 24,
    minHeight: 200,
  },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 4,
    marginHorizontal: 16,
    marginTop: 16,
  },
  iconBox: {
    width: MIN_TOUCH,
    height: MIN_TOUCH,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  iconBoxError: {
    borderColor: colors.danger,
    backgroundColor: colors.expenseMuted,
  },
  loadingText: {
    ...typography.monoPrimary.label,
    color: colors.textSecondary,
    marginTop: 12,
    letterSpacing: 1,
  },
  title: {
    ...typography.monoPrimary.label,
    color: colors.textPrimary,
    letterSpacing: 1,
    textAlign: 'center',
    marginBottom: 6,
  },
  message: {
    ...typography.body.md,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 4,
  },
  action: {
    marginTop: 12,
    minHeight: MIN_TOUCH,
    justifyContent: 'center',
  },
  linkAction: {
    marginTop: 12,
    minHeight: MIN_TOUCH,
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  linkText: {
    ...typography.monoPrimary.label,
    color: colors.secondary,
    letterSpacing: 1,
  },
});
