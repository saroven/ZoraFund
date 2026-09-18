import React, { useState } from 'react';
import { View, Text, StyleSheet, useWindowDimensions, TouchableOpacity } from 'react-native';
import Svg, { Path, Defs, LinearGradient, Stop, Line, Circle } from 'react-native-svg';
import { useTheme } from '../../theme/useTheme';
import { typography } from '../../theme/typography';
import { MoneyText } from '../ui/MoneyText';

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

const PADDING_LEFT = 16;
const PADDING_RIGHT = 16;
const PADDING_TOP = 20;
const PADDING_BOTTOM = 30;

function monthLabelFromKey(key: string): string {
  const m = new Date(`${key}-01T00:00:00`);
  if (Number.isNaN(m.getTime())) return key.toUpperCase();
  return MONTH_SHORT[m.getMonth()] ?? key.toUpperCase();
}

function NetWorthChartBase({
  data: propData,
  netWorth = 0,
  monthlyIncome = 0,
  monthlyExpenses = 0,
  trend,
  currency = 'BDT',
  height = 180,
}: NetWorthChartProps) {
  const { width: windowWidth } = useWindowDimensions();
  const { colors } = useTheme();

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

    // Honest financial reporting: Do not synthesize fake historical curves
    return [];
  }, [propData, trend, netWorth]);

  const [selectedIndex, setSelectedIndex] = useState<number>(
    chartData.length > 0 ? chartData.length - 1 : 0
  );

  React.useEffect(() => {
    if (chartData.length > 0) {
      setSelectedIndex(chartData.length - 1);
    }
  }, [chartData.length]);

  const chartWidth = Math.max(windowWidth - 72, 200);
  const chartHeight = height - PADDING_TOP - PADDING_BOTTOM;

  // Geometry depends only on the data/dimensions, never on which point is
  // selected — without this memo, every tap on the chart (selectedIndex
  // change) recomputed the full point/path/area math from scratch.
  const geometry = React.useMemo(() => {
    if (!chartData || chartData.length < 2) return null;

    const values = chartData.map((d) => d.value);
    const minVal = Math.min(...values) * 0.95;
    const maxVal = Math.max(...values) * 1.05;
    const range = maxVal - minVal || 1;

    const points = chartData.map((d, index) => {
      const x =
        PADDING_LEFT + (index / (chartData.length - 1)) * (chartWidth - PADDING_LEFT - PADDING_RIGHT);
      const y = PADDING_TOP + chartHeight - ((d.value - minVal) / range) * chartHeight;
      return { x, y, ...d };
    });

    const pathD = points.reduce((acc, pt, idx) => {
      return idx === 0 ? `M ${pt.x} ${pt.y}` : `${acc} L ${pt.x} ${pt.y}`;
    }, '');

    const areaD = `${pathD} L ${points[points.length - 1].x} ${height - PADDING_BOTTOM} L ${points[0].x} ${height - PADDING_BOTTOM} Z`;

    return { points, pathD, areaD };
  }, [chartData, chartWidth, chartHeight, height]);

  if (!geometry) {
    return (
      <View
        style={[
          styles.container,
          { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
        ]}
      >
        <Text style={[styles.chartTitle, { color: colors.textSecondary }]}>
          Net Worth Trend
        </Text>
        <Text style={[styles.emptyText, { color: colors.textMuted }]}>
          Snapshot history accumulating. Your net worth trajectory will chart here as balance changes are recorded across multiple billing periods.
        </Text>
      </View>
    );
  }

  const data = chartData;
  const { points, pathD, areaD } = geometry;
  const paddingLeft = PADDING_LEFT;
  const paddingRight = PADDING_RIGHT;
  const paddingTop = PADDING_TOP;
  const paddingBottom = PADDING_BOTTOM;

  const selectedPoint = points[selectedIndex] || points[points.length - 1];

  const firstVal = data[0]?.value || 1;
  const lastVal = data[data.length - 1]?.value || 1;
  const pctChange = (((lastVal - firstVal) / firstVal) * 100).toFixed(1);
  const isPositive = parseFloat(pctChange) >= 0;

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
      ]}
    >
      <View style={styles.chartHeader}>
        <View>
          <Text style={[styles.chartTitle, { color: colors.textSecondary }]}>
            Net Worth Trend
          </Text>
          <MoneyText
            value={selectedPoint.value}
            currency={currency}
            variant="lg"
            style={{ marginTop: 2 }}
          />
        </View>
        <View
          style={[
            styles.badge,
            {
              backgroundColor: isPositive ? colors.incomeMuted : colors.expenseMuted,
              borderColor: isPositive ? colors.income : colors.expense,
            },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: isPositive ? colors.income : colors.expense },
            ]}
          >
            {isPositive ? '+' : ''}{pctChange}%
          </Text>
        </View>
      </View>

      <View style={{ height }}>
        <Svg width={chartWidth} height={height}>
          <Defs>
            <LinearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor={colors.chartLine} stopOpacity="0.08" />
              <Stop offset="100%" stopColor={colors.chartLine} stopOpacity="0.0" />
            </LinearGradient>
          </Defs>

          {[0, 0.5, 1].map((ratio, i) => {
            const y = paddingTop + ratio * chartHeight;
            return (
              <Line
                key={i}
                x1={paddingLeft}
                y1={y}
                x2={chartWidth - paddingRight}
                y2={y}
                stroke={colors.chartGrid}
                strokeWidth={1}
                strokeDasharray="4 4"
              />
            );
          })}

          <Path d={areaD} fill="url(#chartGradient)" />

          <Path d={pathD} stroke={colors.chartLine} strokeWidth={2} fill="none" />

          <Line
            x1={selectedPoint.x}
            y1={paddingTop}
            x2={selectedPoint.x}
            y2={height - paddingBottom}
            stroke={colors.chartLine}
            strokeWidth={1}
            strokeDasharray="3 3"
          />

          {points.map((pt, idx) => {
            const isSelected = idx === selectedIndex;
            return (
              <Circle
                key={idx}
                cx={pt.x}
                cy={pt.y}
                r={isSelected ? 5 : 3}
                fill={isSelected ? colors.chartLine : colors.background}
                stroke={colors.chartLine}
                strokeWidth={isSelected ? 2 : 1}
              />
            );
          })}
        </Svg>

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

      <View style={styles.xAxisRow}>
        {points.map((pt, idx) => (
          <Text
            key={idx}
            style={[
              styles.xLabel,
              { color: idx === selectedIndex ? colors.textPrimary : colors.textMuted },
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

/** Props are plain primitives/small arrays — safe to bail out on an
 *  unrelated parent re-render (e.g. the dashboard refetching on focus). */
export const NetWorthChart = React.memo(NetWorthChartBase);

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    padding: 16,
    borderRadius: 6,
    marginTop: 12,
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  chartTitle: {
    ...typography.body.md,
    fontSize: 13,
    fontWeight: '500',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1,
  },
  badgeText: {
    ...typography.tabular.sm,
    fontSize: 11,
    fontWeight: '600',
  },
  xAxisRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingHorizontal: 10,
  },
  xLabel: {
    ...typography.tabular.sm,
    fontSize: 10,
    fontWeight: '500',
  },
  xLabelActive: {
    fontWeight: '700',
  },
  emptyText: {
    ...typography.body.md,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 8,
  },
});
