import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, type ViewStyle } from 'react-native';
import { useTheme } from '../../theme/useTheme';
import { typography } from '../../theme/typography';

export interface SegmentTab<T extends string = string> {
  label: string;
  value: T;
  badge?: number | string;
}

export interface SegmentedControlProps<T extends string = string> {
  tabs: SegmentTab<T>[];
  activeTab: T;
  onChange: (tab: T) => void;
  style?: ViewStyle;
}

/**
 * Hairline segmented control for crisp, high-contrast filtering and tab switching.
 */
export function SegmentedControl<T extends string = string>({
  tabs,
  activeTab,
  onChange,
  style,
}: SegmentedControlProps<T>) {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surfaceDeep,
          borderColor: colors.border,
        },
        style,
      ]}
      accessibilityRole="tablist"
    >
      {tabs.map((tab) => {
        const isActive = activeTab === tab.value;
        return (
          <TouchableOpacity
            key={tab.value}
            style={[
              styles.tab,
              isActive && [
                styles.tabActive,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderWidth: 1,
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 1 },
                  shadowOpacity: 0.08,
                  shadowRadius: 2,
                  elevation: 1,
                },
              ],
            ]}
            onPress={() => onChange(tab.value)}
            activeOpacity={0.7}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            accessibilityLabel={tab.label}
          >
            <Text
              style={[
                styles.tabText,
                { color: isActive ? colors.textPrimary : colors.textMuted },
                isActive && styles.tabTextActive,
              ]}
              numberOfLines={1}
            >
              {tab.label}
            </Text>

            {tab.badge !== undefined && tab.badge !== null ? (
              <View
                style={[
                  styles.badge,
                  {
                    backgroundColor: isActive ? colors.primary : colors.borderStrong,
                  },
                ]}
              >
                <Text style={styles.badgeText}>{tab.badge}</Text>
              </View>
            ) : null}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 6,
    padding: 3,
    gap: 4,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    paddingHorizontal: 8,
    borderRadius: 4,
    minHeight: 34,
    gap: 6,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  tabActive: {
    borderWidth: 1,
  },
  tabText: {
    ...typography.body.sm,
    fontSize: 12,
    fontWeight: '500',
  },
  tabTextActive: {
    fontWeight: '600',
  },
  badge: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 8,
    minWidth: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    ...typography.tabular.sm,
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '700',
  },
});

