import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { Tabs, useRouter } from 'expo-router';
import { LayoutDashboard, Wallet, Receipt, PieChart, Menu, Plus, type LucideIcon } from 'lucide-react-native';
import { Routes, goAddTransaction } from '../../src/navigation/routes';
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
  const router = useRouter();

  return (
    <>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarStyle: styles.tabBar,
          tabBarShowLabel: false, // we render our own label
        }}
        tabBar={(props) => {
          const routes = props.state.routes;
          const index  = props.state.index;
          return (
            <View style={styles.tabBar}>
              {/* Hard top border — matches web's hard border separators */}
              <View style={styles.topBorder} />
              <View style={styles.tabRow}>
                {routes
                  .filter((r) => !['goals', 'debts', 'recurring'].includes(r.name))
                  .map((route, i) => {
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
                      index: 'Home',
                      accounts: 'Accounts',
                      transactions: 'Txns',
                      budgets: 'Budgets',
                      more: 'More',
                    };
                    return (
                      <TabBarButton
                        key={route.key}
                        label={labels[route.name] ?? route.name}
                        icon={icons[route.name] ?? LayoutDashboard}
                        focused={focused}
                        onPress={() => router.push(route.name === 'index' ? Routes.index : route.name === 'accounts' ? Routes.accounts : route.name === 'transactions' ? Routes.transactions : route.name === 'budgets' ? Routes.budgets : Routes.more)}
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

      {/* FAB — sharp rectangle matching web's "Quick Entry" button */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => router.push(goAddTransaction())}
        activeOpacity={0.85}
        accessibilityLabel="Add new transaction"
        accessibilityRole="button"
        accessibilityHint="Opens the add transaction form"
      >
        <Plus size={18} color={colors.textInverse} strokeWidth={2.5} />
        <Text style={styles.fabLabel}>ENTRY</Text>
      </TouchableOpacity>
    </>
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
    height: 2,
    backgroundColor: colors.borderStrong,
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
    paddingTop: 6,
    paddingBottom: Platform.OS === 'ios' ? 14 : 6,
    gap: 3,
    position: 'relative',
  },
  activeBar: {
    position: 'absolute',
    top: 0,
    left: '15%',
    right: '15%',
    height: 2,
    backgroundColor: 'transparent',
  },
  activeBarVisible: {
    backgroundColor: colors.primary,
  },
  tabLabel: {
    ...typography.monoPrimary.tiny,
    color: colors.textMuted,
    fontSize: 8,
    letterSpacing: 0.8,
  },
  tabLabelActive: {
    color: colors.textPrimary,
  },

  // FAB — sharp rectangle, not circle
  fab: {
    position: 'absolute',
    bottom: TAB_HEIGHT + 12,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 2,
    borderWidth: 1.5,
    borderColor: colors.primaryDark,
    // No shadow — neobrutalist style
  },
  fabLabel: {
    ...typography.monoPrimary.label,
    color: colors.textInverse,
    fontSize: 10,
    letterSpacing: 1.5,
  },
});
