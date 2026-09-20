import React from 'react';
import { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet, type ViewStyle, type DimensionValue } from 'react-native';
import { useTheme } from '../../theme/useTheme';

export interface SkeletonProps {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  style?: ViewStyle;
}

/**
 * Clean, non-distracting pulsing skeleton loader.
 * Eliminates layout shifts during data loading.
 */
export function Skeleton({
  width = '100%',
  height = 16,
  borderRadius = 4,
  style,
}: SkeletonProps) {
  const { colors } = useTheme();
  const opacityAnim = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(opacityAnim, {
          toValue: 0.7,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 0.3,
          duration: 900,
          useNativeDriver: true,
        }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, [opacityAnim]);

  return (
    <Animated.View
      style={[
        {
          width: width as DimensionValue,
          height,
          borderRadius,
          // surfaceElevated is identical to surface in light mode (#FFFFFF on
          // #FFFFFF) — invisible against the white cards skeletons sit inside.
          // borderStrong has real contrast against surface/background in both
          // themes.
          backgroundColor: colors.borderStrong,
          opacity: opacityAnim,
        },
        style,
      ]}
    />
  );
}

export function SkeletonText({
  width = '60%',
  height = 14,
  style,
}: {
  width?: number | string;
  height?: number;
  style?: ViewStyle;
}) {
  return <Skeleton width={width} height={height} borderRadius={2} style={style} />;
}

export function SkeletonRow({ style }: { style?: ViewStyle }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.row, { borderBottomColor: colors.borderSubtle }, style]}>
      <Skeleton width={32} height={32} borderRadius={16} />
      <View style={styles.rowDetails}>
        <Skeleton width="55%" height={14} style={{ marginBottom: 6 }} />
        <Skeleton width="35%" height={11} />
      </View>
      <Skeleton width={60} height={16} />
    </View>
  );
}

export function SkeletonCard({ height = 110, style }: { height?: number; style?: ViewStyle }) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.card,
        {
          height,
          backgroundColor: colors.surface,
          borderColor: colors.borderSubtle,
        },
        style,
      ]}
    >
      <Skeleton width="40%" height={14} style={{ marginBottom: 12 }} />
      <Skeleton width="70%" height={28} style={{ marginBottom: 8 }} />
      <Skeleton width="90%" height={12} />
    </View>
  );
}

/**
 * Hero amount + ledger-card shape shared by every detail screen (transaction,
 * account, budget, debt, goal) — a big centered figure followed by a card of
 * label/value rows.
 */
export function SkeletonDetail({ rows = 3, style }: { rows?: number; style?: ViewStyle }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.detailContainer, style]}>
      <View style={styles.detailHero}>
        <Skeleton width={48} height={48} borderRadius={24} style={{ marginBottom: 4 }} />
        <Skeleton width={140} height={30} />
        <Skeleton width={180} height={14} />
      </View>
      <View
        style={[
          styles.detailCard,
          { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
        ]}
      >
        {Array.from({ length: rows }).map((_, i) => (
          <React.Fragment key={i}>
            {i > 0 && <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />}
            <View style={styles.detailRow}>
              <Skeleton width={80} height={13} />
              <Skeleton width={100} height={15} />
            </View>
          </React.Fragment>
        ))}
      </View>
    </View>
  );
}

Skeleton.Text = SkeletonText;
Skeleton.Row = SkeletonRow;
Skeleton.Card = SkeletonCard;
Skeleton.Detail = SkeletonDetail;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 12,
  },
  rowDetails: {
    flex: 1,
  },
  card: {
    borderWidth: 1,
    borderRadius: 6,
    padding: 16,
    marginBottom: 12,
    justifyContent: 'center',
  },
  detailContainer: {
    padding: 16,
  },
  detailHero: {
    alignItems: 'center',
    paddingVertical: 20,
    gap: 10,
  },
  detailCard: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 16,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  divider: {
    height: 1,
    marginVertical: 10,
  },
});
