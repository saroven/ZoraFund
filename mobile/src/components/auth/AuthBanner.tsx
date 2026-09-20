import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { AlertCircle, CheckCircle2 } from 'lucide-react-native';
import { useTheme } from '../../theme/useTheme';
import { typography } from '../../theme/typography';
import { borderWidth } from '../../theme/tokens';

export interface AuthBannerProps {
  tone: 'error' | 'success';
  message: string;
}

export function AuthBanner({ tone, message }: AuthBannerProps) {
  const { colors } = useTheme();
  const color = tone === 'error' ? colors.danger : colors.primary;
  const Icon = tone === 'error' ? AlertCircle : CheckCircle2;

  return (
    <View style={[styles.banner, { backgroundColor: `${color}15`, borderColor: `${color}40` }]}>
      <Icon size={15} color={color} style={styles.icon} />
      <Text style={[styles.text, { color }]}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderWidth: borderWidth.hairline,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 16,
  },
  icon: {
    marginTop: 1,
  },
  text: {
    flex: 1,
    ...typography.body.xs,
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 17,
  },
});
