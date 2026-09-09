import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { ShieldCheck } from 'lucide-react-native';
import { Card } from '../ui/Card';
import { colors } from '../../theme/colors';

interface HealthScoreBadgeProps {
  score: number;
  grade: string;
}

export function HealthScoreBadge({ score, grade }: HealthScoreBadgeProps) {
  const getGradeColor = () => {
    if (score >= 80) return colors.primary;
    if (score >= 65) return colors.secondary;
    if (score >= 50) return colors.warning;
    return colors.danger;
  };

  const gradeColor = getGradeColor();

  return (
    <Card style={styles.card}>
      <View style={styles.content}>
        <View style={[styles.iconContainer, { backgroundColor: `${gradeColor}20` }]}>
          <ShieldCheck size={24} color={gradeColor} />
        </View>
        <View style={styles.textContainer}>
          <Text style={styles.title}>Financial Health Score</Text>
          <Text style={styles.subtitle}>Based on savings, debt ratio, and budget discipline</Text>
        </View>
        <View style={styles.scoreContainer}>
          <Text style={[styles.score, { color: gradeColor }]}>{score}</Text>
          <View style={[styles.gradePill, { backgroundColor: gradeColor }]}>
            <Text style={styles.gradeText}>{grade}</Text>
          </View>
        </View>
      </View>
    </Card>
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
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  textContainer: {
    flex: 1,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  subtitle: {
    fontSize: 11,
    color: colors.textMuted,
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
    borderRadius: 6,
    marginTop: 2,
  },
  gradeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#090D16',
  },
});
