import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LayoutDashboard, Wallet, Receipt, PieChart, SlidersHorizontal, type LucideIcon } from 'lucide-react-native';
import { useTheme } from '../../src/theme/useTheme';
import { typography } from '../../src/theme/typography';
import { useTranslation } from '../../src/store/languageStore';
import type { TranslationKey } from '../../src/i18n/translations';

interface TabBarButtonProps {
  label: string;
  icon: LucideIcon;
  focused: boolean;
  onPress: () => void;
}

function TabBarButton({
  label,
  icon: Icon,
  focused,
  onPress,
}: TabBarButtonProps) {
  const { colors } = useTheme();

  return (
    <TouchableOpacity
      style={styles.tabBtn}
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={label}
    >
      {/* Active indicator bar */}
      <View
        style={[
          styles.activeBar,
          {
            backgroundColor: focused ? colors.brandPrimary : 'transparent',
          },
        ]}
      />
      <Icon
        size={20}
        color={focused ? colors.textPrimary : colors.textMuted}
        strokeWidth={focused ? 2.3 : 1.8}
      />
      <Text
        style={[
          styles.tabLabel,
          {
            color: focused ? colors.textPrimary : colors.textMuted,
            fontWeight: focused ? '600' : '500',
          },
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const TAB_CONFIG: { name: string; labelKey: TranslationKey; icon: LucideIcon }[] = [
  { name: 'index', labelKey: 'tab.overview', icon: LayoutDashboard },
  { name: 'accounts', labelKey: 'tab.accounts', icon: Wallet },
  { name: 'transactions', labelKey: 'tab.transactions', icon: Receipt },
  { name: 'plan', labelKey: 'tab.plan', icon: PieChart },
  { name: 'settings', labelKey: 'tab.settings', icon: SlidersHorizontal },
];

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { t } = useTranslation();

  const bottomInset = Math.max(insets.bottom, Platform.OS === 'ios' ? 16 : 8);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: [styles.tabBar, { height: TAB_HEIGHT + bottomInset }],
        tabBarShowLabel: false,
      }}
      tabBar={(props: {
        state: { routes: { name: string }[]; index: number };
        navigation: { navigate: (name: string) => void };
      }) => {
        const currentRoute = props.state.routes[props.state.index]?.name;

        return (
          <View
            style={[
              styles.tabBar,
              {
                backgroundColor: colors.surface,
                borderTopColor: colors.borderSubtle,
                height: TAB_HEIGHT + bottomInset,
                paddingBottom: bottomInset,
              },
            ]}
          >
            <View style={styles.tabRow}>
              {TAB_CONFIG.map((tab) => {
                const focused = currentRoute === tab.name;

                return (
                  <TabBarButton
                    key={tab.name}
                    label={t(tab.labelKey)}
                    icon={tab.icon}
                    focused={focused}
                    onPress={() => props.navigation.navigate(tab.name)}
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
      <Tabs.Screen name="plan" />
      <Tabs.Screen name="settings" />
    </Tabs>
  );
}

const TAB_HEIGHT = Platform.OS === 'ios' ? 68 : 60;

const styles = StyleSheet.create({
  tabBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    borderTopWidth: 1,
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
    paddingBottom: 6,
    gap: 4,
    position: 'relative',
    minHeight: 44,
  },
  activeBar: {
    position: 'absolute',
    top: 0,
    left: '28%',
    right: '28%',
    height: 2,
    borderRadius: 1,
  },
  tabLabel: {
    ...typography.body.sm,
    fontSize: 11,
  },
});
