import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { DebtsView } from './DebtsView';
import { LendingsView } from './LendingsView';
import { ContactsView } from './ContactsView';
import { useTheme } from '../../theme/useTheme';

export type LoansSubTab = 'debts' | 'lendings' | 'contacts';

interface Props {
  activeSubTab: LoansSubTab;
  onChangeSubTab: (tab: LoansSubTab) => void;
}

export function LoansHubView({ activeSubTab, onChangeSubTab }: Props) {
  const { colors } = useTheme();

  const tabs: { key: LoansSubTab; label: string }[] = [
    { key: 'debts', label: 'I Owe' },
    { key: 'lendings', label: 'I Lent' },
    { key: 'contacts', label: 'People' },
  ];

  return (
    <View style={{ flex: 1 }}>
      <View style={[styles.subNavRow, { borderBottomColor: colors.borderSubtle }]}>
        {tabs.map((tab) => {
          const active = activeSubTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              onPress={() => onChangeSubTab(tab.key)}
              activeOpacity={0.75}
              style={[
                styles.subTab,
                active && { borderBottomWidth: 2, borderBottomColor: colors.primary },
              ]}
            >
              <Text
                style={[
                  styles.subTabText,
                  { color: active ? colors.textPrimary : colors.textMuted, fontWeight: active ? '700' : '500' },
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={{ flex: 1 }}>
        {activeSubTab === 'debts' && <DebtsView />}
        {activeSubTab === 'lendings' && <LendingsView />}
        {activeSubTab === 'contacts' && <ContactsView />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  subNavRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 20,
  },
  subTab: {
    paddingVertical: 10,
  },
  subTabText: {
    fontSize: 13,
  },
});
