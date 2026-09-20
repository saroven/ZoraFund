import type React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  type ViewStyle,
} from 'react-native';
import { AlertTriangle, Inbox, RefreshCw } from 'lucide-react-native';
import { useTheme } from '../../theme/useTheme';
import { typography } from '../../theme/typography';
import { Button } from './Button';

export function LoadingState({
  message = 'Loading...',
  style,
}: {
  message?: string;
  style?: ViewStyle;
}) {
  const { colors } = useTheme();

  return (
    <View
      style={[styles.container, style]}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={message}
    >
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={[styles.loadingText, { color: colors.textMuted }]}>{message}</Text>
    </View>
  );
}

export function ErrorState({
  message = 'Something went wrong. Please try again.',
  title = 'Something went wrong',
  onRetry,
  retryText = 'Retry',
  style,
}: {
  message?: string;
  title?: string;
  onRetry?: () => void;
  retryText?: string;
  style?: ViewStyle;
}) {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.container,
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
        style,
      ]}
      accessible
      accessibilityRole="alert"
      accessibilityLabel={`Error: ${message}`}
    >
      <View
        style={[styles.iconBox, { backgroundColor: colors.expenseMuted, borderColor: colors.danger }]}
        accessible={false}
      >
        <AlertTriangle size={20} color={colors.danger} />
      </View>
      <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
      <Text style={[styles.message, { color: colors.textSecondary }]}>{message}</Text>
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
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.container,
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
        style,
      ]}
      accessible
      accessibilityRole="summary"
      accessibilityLabel={`${title}${message ? `. ${message}` : ''}`}
    >
      <View
        style={[styles.iconBox, { backgroundColor: colors.surfaceElevated, borderColor: colors.borderSubtle }]}
        accessible={false}
      >
        {icon ?? <Inbox size={22} color={colors.textMuted} />}
      </View>
      <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
      {message ? (
        <Text style={[styles.message, { color: colors.textSecondary }]}>{message}</Text>
      ) : null}
      {actionText && onAction ? (
        <TouchableOpacity
          onPress={onAction}
          style={styles.linkAction}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          accessibilityRole="button"
          accessibilityLabel={actionText}
        >
          <Text style={[styles.linkText, { color: colors.primary }]}>{actionText}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export function RefreshIcon() {
  const { colors } = useTheme();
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
    borderWidth: 1,
    borderRadius: 6,
    marginVertical: 12,
  },
  loadingText: {
    ...typography.body.sm,
    fontSize: 12,
    marginTop: 12,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  title: {
    ...typography.heading.sm,
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 6,
    textAlign: 'center',
  },
  message: {
    ...typography.body.md,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 16,
  },
  action: {
    minWidth: 120,
  },
  linkAction: {
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  linkText: {
    ...typography.body.sm,
    fontSize: 13,
    fontWeight: '600',
  },
});
