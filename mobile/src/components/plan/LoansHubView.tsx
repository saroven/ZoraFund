import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { DebtsView } from './DebtsView';
import { LendingsView } from './LendingsView';
import { ContactsView } from './ContactsView';
import { useTheme } from '../../theme/useTheme';
import { useTranslation } from '../../store/languageStore';

export type LoansSubTab = 'debts' | 'lendings' | 'contacts';

interface Props {
  activeSubTab: LoansSubTab;
  onChangeSubTab: (tab: LoansSubTab) => void;
}

export function LoansHubView({ activeSubTab, onChangeSubTab }: Props) {
  const { colors } = useTheme();
  const { t } = useTranslation();

  const tabs: { key: LoansSubTab; label: string }[] = [
    { key: 'debts', label: t('plan.iOwe') },
    { key: 'lendings', label: t('plan.iLent') },
    { key: 'contacts', label: t('plan.people') },
  ];

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.subNavWrap}>
        <View style={[styles.subNavTrack, { backgroundColor: colors.surfaceDeep, borderColor: colors.border }]}>
          {tabs.map((tab) => {
            const active = activeSubTab === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                onPress={() => onChangeSubTab(tab.key)}
                activeOpacity={0.75}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                accessibilityLabel={tab.label}
                style={[
                  styles.subTab,
                  active && [styles.subTabActive, { backgroundColor: colors.surface, borderColor: colors.border }],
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
  subNavWrap: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 4,
  },
  subNavTrack: {
    flexDirection: 'row',
    borderRadius: 8,
    borderWidth: 1,
    padding: 3,
    gap: 4,
  },
  subTab: {
    flex: 1,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 6,
  },
  subTabActive: {
    borderWidth: 1,
  },
  subTabText: {
    fontSize: 12,
  },
});
