import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LayoutDashboard, Wallet, Receipt, PieChart, Menu, type LucideIcon } from 'lucide-react-native';
import { colors } from '../../src/theme/colors';
import { typography } from '../../src/theme/typography';

/**
 * Custom tab bar button with the web's hard indicator line on active state.
 * Matches the web sidebar's active item: thick left border accent + bold mono label.
 */
function TabBarButton({
  label,
  icon: Icon,
  focused,
  onPress,
}: {
  label: string;
  icon: LucideIcon;
  focused: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      style={styles.tabBtn}
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={label}
    >
      {/* Active indicator line — matches web's left-border active sidebar item */}
      <View style={[styles.activeBar, focused && styles.activeBarVisible]} />
      <Icon
        size={20}
        color={focused ? colors.textPrimary : colors.textMuted}
        strokeWidth={focused ? 2.5 : 1.8}
      />
      <Text style={[styles.tabLabel, focused && styles.tabLabelActive]}>
        {label.toUpperCase()}
      </Text>
    </TouchableOpacity>
  );
}

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  // The bar is absolutely positioned over content: extend it under the
  // gesture bar / home indicator instead of letting system UI overlap labels.
  const bottomInset = Math.max(insets.bottom, Platform.OS === 'ios' ? 16 : 8);
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: [styles.tabBar, { height: TAB_HEIGHT + bottomInset }],
        tabBarShowLabel: false, // we render our own label
      }}
      tabBar={(props) => {
        const routes = props.state.routes;
        const index  = props.state.index;
        return (
          <View style={[styles.tabBar, { height: TAB_HEIGHT + bottomInset, paddingBottom: bottomInset }]}>
            {/* Subtle top border */}
            <View style={styles.topBorder} />
            <View style={styles.tabRow}>
              {routes
                .filter((r) => !['goals', 'debts', 'recurring'].includes(r.name))
                .map((route) => {
                  const realIndex = routes.findIndex((r) => r.name === route.name);
                  const focused = realIndex === index;
                  const icons: Record<string, LucideIcon> = {
                    index: LayoutDashboard,
                    accounts: Wallet,
                    transactions: Receipt,
                    budgets: PieChart,
                    more: Menu,
                  };
                  const labels: Record<string, string> = {
                    index: 'Overview',
                    accounts: 'Accounts',
                    transactions: 'Ledger',
                    budgets: 'Budgets',
                    more: 'Settings',
                  };
                  return (
                    <TabBarButton
                      key={route.key}
                      label={labels[route.name] ?? route.name}
                      icon={icons[route.name] ?? LayoutDashboard}
                      focused={focused}
                      onPress={() => props.navigation.navigate(route.name)}
                    />
                  );
                })}
            </View>
          </View>
        );
      }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="accounts" />
      <Tabs.Screen name="transactions" />
      <Tabs.Screen name="budgets" />
      <Tabs.Screen name="more" />
      <Tabs.Screen name="goals"     options={{ href: null }} />
      <Tabs.Screen name="debts"     options={{ href: null }} />
      <Tabs.Screen name="recurring" options={{ href: null }} />
    </Tabs>
  );
}

const TAB_HEIGHT = Platform.OS === 'ios' ? 76 : 64;

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: colors.surface,
    height: TAB_HEIGHT,
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  topBorder: {
    height: 1,
    backgroundColor: colors.borderSubtle,
  },
  tabRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 8,
    paddingBottom: 8,
    gap: 4,
    position: 'relative',
  },
  activeBar: {
    position: 'absolute',
    top: 0,
    width: 24,
    height: 2,
    backgroundColor: 'transparent',
    borderRadius: 1,
  },
  activeBarVisible: {
    backgroundColor: colors.brandPrimary,
  },
  tabLabel: {
    fontFamily: typography.sans,
    fontSize: 10,
    fontWeight: '500',
    color: colors.textMuted,
    letterSpacing: 0.2,
  },
  tabLabelActive: {
    color: colors.textPrimary,
    fontWeight: '600',
  },
});
