import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { ShieldCheck, ShieldAlert, ChevronRight } from 'lucide-react-native';
import { Card } from '../ui/Card';
import { useTheme } from '../../theme/useTheme';
import { radii } from '../../theme/tokens';

interface HealthScoreBadgeProps {
  score: number;
  grade: string;
}

export function HealthScoreBadge({ score, grade }: HealthScoreBadgeProps) {
  const router = useRouter();
  const { colors } = useTheme();
  const isUnrated = !grade || grade.toLowerCase() === 'unrated';

  const getGradeColor = () => {
    if (isUnrated) return colors.textMuted;
    if (score >= 80) return colors.primary;
    if (score >= 65) return colors.secondary;
    if (score >= 50) return colors.warning;
    return colors.danger;
  };

  const gradeColor = getGradeColor();

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={() => router.push('/modal/health-diagnostics')}
    >
      <Card style={styles.card}>
        <View style={styles.content}>
          <View style={[styles.iconContainer, { backgroundColor: `${gradeColor}20` }]}>
            {isUnrated ? (
              <ShieldAlert size={24} color={colors.textMuted} />
            ) : (
              <ShieldCheck size={24} color={gradeColor} />
            )}
          </View>
          <View style={styles.textContainer}>
            <Text style={[styles.title, { color: colors.textPrimary }]}>Financial Health Score</Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>
              {isUnrated
                ? 'Tap to view diagnostics & unlock score'
                : 'Based on savings, debt ratio, and budget discipline'}
            </Text>
          </View>
          <View style={styles.scoreContainer}>
            <Text style={[styles.score, { color: gradeColor }]}>
              {isUnrated ? '--' : score}
            </Text>
            <View
              style={[
                styles.gradePill,
                { backgroundColor: isUnrated ? colors.surface : gradeColor },
                isUnrated && { borderWidth: 1, borderColor: colors.border },
              ]}
            >
              <Text
                style={[
                  styles.gradeText,
                  { color: isUnrated ? colors.textMuted : colors.textInverse },
                  isUnrated && { fontSize: 10 },
                ]}
              >
                {isUnrated ? 'Unrated' : grade}
              </Text>
            </View>
          </View>
          <ChevronRight size={18} color={colors.textMuted} />
        </View>
      </Card>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 14,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: radii.sharp,
    justifyContent: 'center',
    alignItems: 'center',
  },
  textContainer: {
    flex: 1,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 11,
    marginTop: 2,
  },
  scoreContainer: {
    alignItems: 'center',
  },
  score: {
    fontSize: 22,
    fontWeight: '800',
  },
  gradePill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radii.sharp,
    marginTop: 2,
  },
  gradeText: {
    fontSize: 11,
    fontWeight: '700',
  },
});
