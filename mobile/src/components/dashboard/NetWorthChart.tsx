import React, { useState } from 'react';
import { View, Text, StyleSheet, Dimensions, TouchableOpacity } from 'react-native';
import Svg, { Path, Defs, LinearGradient, Stop, Line, Circle, Rect } from 'react-native-svg';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { formatCurrency } from '../../utils/currency';

interface DataPoint {
  label: string;
  value: number;
}

interface NetWorthChartProps {
  data?: DataPoint[];
  netWorth?: number;
  monthlyIncome?: number;
  monthlyExpenses?: number;
  /** Real monthly flows ({month: 'YYYY-MM', net}) — back-cast into net-worth points. */
  trend?: Array<{ month: string; net: number }>;
  currency?: string;
  height?: number;
}

const MONTH_SHORT = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

function monthLabelFromKey(key: string): string {
  const m = new Date(`${key}-01T00:00:00`);
  if (Number.isNaN(m.getTime())) return key.toUpperCase();
  return MONTH_SHORT[m.getMonth()] ?? key.toUpperCase();
}

export function NetWorthChart({
  data: propData,
  netWorth = 0,
  monthlyIncome = 0,
  monthlyExpenses = 0,
  trend,
  currency = 'BDT',
  height = 180,
}: NetWorthChartProps) {
  // Prefer caller-supplied points, then real monthly flows back-cast from
  // current net worth; straight-line estimate is the last resort.
  const chartData: DataPoint[] = React.useMemo(() => {
    if (propData && propData.length >= 2) return propData;

    if (trend && trend.length >= 2) {
      const nets = trend.map((t) => Number(t.net ?? 0));
      const after: number[] = new Array(nets.length).fill(0);
      for (let i = nets.length - 2; i >= 0; i--) {
        after[i] = after[i + 1] + nets[i + 1];
      }
      return trend.map((t, i) => ({
        label: monthLabelFromKey(t.month),
        value: Math.round(Math.max(0, netWorth - after[i])),
      }));
    }

    if (netWorth <= 0 && monthlyIncome <= 0 && monthlyExpenses <= 0) return [];

    const now = new Date();
    const netDelta = monthlyIncome - monthlyExpenses;
    const points: DataPoint[] = [];
    const count = 6;

    for (let i = count - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const estimatedValue = Math.max(0, netWorth - i * (netDelta * 0.85));
      points.push({
        label: MONTH_SHORT[d.getMonth()] ?? 'M',
        value: Math.round(estimatedValue),
      });
    }
    return points;
  }, [propData, trend, netWorth, monthlyIncome, monthlyExpenses]);

  const [selectedIndex, setSelectedIndex] = useState<number>(
    chartData.length > 0 ? chartData.length - 1 : 0
  );

  // Sync selected index when chartData length changes
  React.useEffect(() => {
    if (chartData.length > 0) {
      setSelectedIndex(chartData.length - 1);
    }
  }, [chartData.length]);

  if (!chartData || chartData.length < 2) {
    return null;
  }

  const data = chartData;

  const paddingLeft = 16;
  const paddingRight = 16;
  const paddingTop = 20;
  const paddingBottom = 30;

  const chartWidth = Dimensions.get('window').width - 72; // Padding from card
  const chartHeight = height - paddingTop - paddingBottom;

  const values = data.map((d) => d.value);
  const minVal = Math.min(...values) * 0.95;
  const maxVal = Math.max(...values) * 1.05;
  const range = maxVal - minVal || 1;

  // Calculate coordinates for points
  const points = data.map((d, index) => {
    const x = paddingLeft + (index / (data.length - 1)) * (chartWidth - paddingLeft - paddingRight);
    const y = paddingTop + chartHeight - ((d.value - minVal) / range) * chartHeight;
    return { x, y, ...d };
  });

  // Construct SVG Path
  const pathD = points.reduce((acc, pt, idx) => {
    return idx === 0 ? `M ${pt.x} ${pt.y}` : `${acc} L ${pt.x} ${pt.y}`;
  }, '');

  // Construct closed Area Path for Gradient
  const areaD = `${pathD} L ${points[points.length - 1].x} ${height - paddingBottom} L ${points[0].x} ${height - paddingBottom} Z`;

  const selectedPoint = points[selectedIndex] || points[points.length - 1];

  // Calculate percentage change
  const firstVal = data[0]?.value || 1;
  const lastVal = data[data.length - 1]?.value || 1;
  const pctChange = (((lastVal - firstVal) / firstVal) * 100).toFixed(1);
  const isPositive = parseFloat(pctChange) >= 0;

  return (
    <View style={styles.container}>
      {/* ── Chart Top Header ───────────────────────────────────── */}
      <View style={styles.chartHeader}>
        <View>
          <Text style={styles.monoTitle}>NET WORTH TRAJECTORY</Text>
          <Text style={styles.selectedAmount}>
            {formatCurrency(selectedPoint.value, currency)}
          </Text>
        </View>
        <View style={[styles.badge, isPositive ? styles.badgePositive : styles.badgeNegative]}>
          <Text style={[styles.badgeText, isPositive ? styles.badgeTextPositive : styles.badgeTextNegative]}>
            {isPositive ? '▲ +' : '▼ '}{pctChange}%
          </Text>
        </View>
      </View>

      {/* ── Interactive SVG Canvas ─────────────────────────────── */}
      <View style={{ height }}>
        <Svg width={chartWidth} height={height}>
          <Defs>
            <LinearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor={colors.primary} stopOpacity="0.35" />
              <Stop offset="100%" stopColor={colors.primary} stopOpacity="0.0" />
            </LinearGradient>
          </Defs>

          {/* Grid lines */}
          {[0, 0.5, 1].map((ratio, i) => {
            const y = paddingTop + ratio * chartHeight;
            return (
              <Line
                key={i}
                x1={paddingLeft}
                y1={y}
                x2={chartWidth - paddingRight}
                y2={y}
                stroke={colors.border}
                strokeWidth={1}
                strokeDasharray="4 4"
              />
            );
          })}

          {/* Gradient Fill */}
          <Path d={areaD} fill="url(#chartGradient)" />

          {/* Main Line */}
          <Path d={pathD} stroke={colors.primary} strokeWidth={2.5} fill="none" />

          {/* Selected Point Indicator Line */}
          <Line
            x1={selectedPoint.x}
            y1={paddingTop}
            x2={selectedPoint.x}
            y2={height - paddingBottom}
            stroke={colors.primary}
            strokeWidth={1.5}
            strokeDasharray="2 2"
          />

          {/* Data Points Circles */}
          {points.map((pt, idx) => {
            const isSelected = idx === selectedIndex;
            return (
              <Circle
                key={idx}
                cx={pt.x}
                cy={pt.y}
                r={isSelected ? 6 : 3.5}
                fill={isSelected ? colors.primary : colors.background}
                stroke={colors.primary}
                strokeWidth={isSelected ? 3 : 1.5}
              />
            );
          })}
        </Svg>

        {/* Touch overlay targets */}
        <View style={[StyleSheet.absoluteFill, { flexDirection: 'row' }]}>
          {points.map((pt, idx) => (
            <TouchableOpacity
              key={idx}
              style={{ flex: 1 }}
              activeOpacity={1}
              onPress={() => setSelectedIndex(idx)}
            />
          ))}
        </View>
      </View>

      {/* ── X-Axis Labels ───────────────────────────────────────── */}
      <View style={styles.xAxisRow}>
        {points.map((pt, idx) => (
          <Text
            key={idx}
            style={[
              styles.xLabel,
              idx === selectedIndex && styles.xLabelActive,
            ]}
          >
            {pt.label}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: 16,
    borderRadius: 2,
    marginTop: 16,
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  monoTitle: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: colors.textMuted,
  },
  selectedAmount: {
    ...typography.monoPrimary.lg,
    fontSize: 22,
    color: colors.textPrimary,
    marginTop: 2,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 2,
    borderWidth: 1,
  },
  badgePositive: {
    backgroundColor: `${colors.income}15`,
    borderColor: `${colors.income}50`,
  },
  badgeNegative: {
    backgroundColor: `${colors.expense}15`,
    borderColor: `${colors.expense}50`,
  },
  badgeText: {
    ...typography.monoPrimary.label,
    fontSize: 10,
  },
  badgeTextPositive: {
    color: colors.income,
  },
  badgeTextNegative: {
    color: colors.expense,
  },
  xAxisRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    marginTop: 4,
  },
  xLabel: {
    ...typography.monoPrimary.label,
    fontSize: 9,
    color: colors.textMuted,
  },
  xLabelActive: {
    color: colors.primary,
    fontWeight: '700',
  },
});
