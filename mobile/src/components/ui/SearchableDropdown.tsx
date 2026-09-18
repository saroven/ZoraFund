import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Platform,
  type ViewStyle,
  type TextStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronDown, Check, X, Search } from 'lucide-react-native';
import { useTheme } from '../../theme/useTheme';
import { typography } from '../../theme/typography';
import { radii, spacing, borderWidth } from '../../theme/tokens';

export interface SearchableDropdownOption {
  id: string;
  label: string;
  sublabel?: string;
  group?: string;
  symbol?: string;
}

export interface SearchableDropdownProps {
  label?: string;
  value: string;
  options: SearchableDropdownOption[];
  onChange: (id: string) => void;
  modalTitle?: string;
  searchPlaceholder?: string;
  placeholder?: string;
  /** Explicit group display order; unlisted groups are dropped. Defaults to alphabetical. */
  groupOrder?: string[];
  containerStyle?: ViewStyle;
  accessibilityLabel?: string;
}

export function SearchableDropdown({
  label,
  value,
  options,
  onChange,
  modalTitle = 'Select an option',
  searchPlaceholder = 'Search...',
  placeholder = 'Select...',
  groupOrder,
  containerStyle,
  accessibilityLabel,
}: SearchableDropdownProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [visible, setVisible] = useState(false);
  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  const selected = useMemo(() => options.find((o) => o.id === value), [options, value]);

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matches = q
      ? options.filter(
          (o) =>
            o.label.toLowerCase().includes(q) ||
            o.id.toLowerCase().includes(q) ||
            (o.group ?? '').toLowerCase().includes(q) ||
            (o.sublabel ?? '').toLowerCase().includes(q)
        )
      : options;

    const byGroup = new Map<string, SearchableDropdownOption[]>();
    for (const opt of matches) {
      const key = opt.group ?? '';
      if (!byGroup.has(key)) byGroup.set(key, []);
      byGroup.get(key)!.push(opt);
    }
    const order = groupOrder ?? Array.from(byGroup.keys()).sort();
    return order.filter((g) => byGroup.has(g)).map((g) => ({ group: g, options: byGroup.get(g)! }));
  }, [options, query, groupOrder]);

  const close = () => {
    setVisible(false);
    setQuery('');
  };

  return (
    <View style={containerStyle}>
      {label ? <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text> : null}
      <TouchableOpacity
        style={[styles.trigger, { backgroundColor: colors.surface, borderColor: visible ? colors.primary : colors.borderStrong }]}
        onPress={() => setVisible(true)}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label ?? modalTitle}
      >
        <View style={styles.triggerLeft}>
          <Text style={[styles.triggerLabel, { color: colors.textPrimary }]} numberOfLines={1}>
            {selected?.label ?? placeholder}
          </Text>
          {selected?.sublabel ? (
            <Text style={[styles.triggerSublabel, { color: colors.textMuted }]} numberOfLines={1}>
              {selected.sublabel}
            </Text>
          ) : null}
        </View>
        <ChevronDown size={16} color={colors.primary} />
      </TouchableOpacity>

      <Modal transparent visible={visible} animationType="fade" onRequestClose={close}>
        <Pressable style={[styles.overlay, { backgroundColor: 'rgba(9,13,22,0.85)' }]} onPress={close}>
          <Pressable
            style={[
              styles.card,
              { paddingBottom: insets.bottom + spacing.lg, backgroundColor: colors.surface, borderColor: colors.borderSubtle },
            ]}
            onStartShouldSetResponder={() => true}
          >
            <View style={[styles.header, { borderBottomColor: colors.borderSubtle }]}>
              <Text style={[styles.headerTitle, { color: colors.textSecondary }]}>{modalTitle}</Text>
              <TouchableOpacity
                onPress={close}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                accessibilityRole="button"
                accessibilityLabel="Close"
              >
                <X size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            <View
              style={[
                styles.searchBar,
                { backgroundColor: colors.surface, borderColor: searchFocused ? colors.primary : colors.borderStrong },
              ]}
            >
              <Search size={14} color={colors.textMuted} />
              <TextInput
                style={[
                  styles.searchInput,
                  { color: colors.textPrimary },
                  Platform.OS === 'web' && ({ outlineStyle: 'none', outlineWidth: 0 } as TextStyle),
                ]}
                placeholder={searchPlaceholder}
                placeholderTextColor={colors.textMuted}
                value={query}
                onChangeText={setQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setSearchFocused(false)}
                autoCapitalize="none"
                autoCorrect={false}
              />
              {query.length > 0 ? (
                <TouchableOpacity onPress={() => setQuery('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <X size={14} color={colors.textMuted} />
                </TouchableOpacity>
              ) : null}
            </View>

            <ScrollView style={styles.list} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              {groups.length === 0 ? (
                <Text style={[styles.emptyText, { color: colors.textMuted }]}>No matches for &quot;{query}&quot;.</Text>
              ) : (
                groups.map(({ group, options: groupOptions }) => (
                  <View key={group || '_'}>
                    {group ? <Text style={[styles.groupHeader, { color: colors.textMuted }]}>{group}</Text> : null}
                    {groupOptions.map((opt) => {
                      const isSelected = value === opt.id;
                      return (
                        <TouchableOpacity
                          key={opt.id}
                          style={[styles.item, isSelected && { backgroundColor: `${colors.primary}15` }]}
                          onPress={() => {
                            onChange(opt.id);
                            close();
                          }}
                        >
                          <View style={styles.itemLeft}>
                            {opt.symbol ? (
                              <Text style={[styles.itemSymbol, { color: colors.textSecondary }]}>{opt.symbol}</Text>
                            ) : null}
                            <View>
                              <Text
                                style={[styles.itemLabel, { color: colors.textPrimary }, isSelected && { color: colors.primary }]}
                              >
                                {opt.label}
                              </Text>
                              {opt.sublabel ? (
                                <Text style={[styles.itemSublabel, { color: colors.textMuted }]}>{opt.sublabel}</Text>
                              ) : null}
                            </View>
                          </View>
                          {isSelected ? <Check size={16} color={colors.primary} /> : null}
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                ))
              )}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { ...typography.body.sm, fontWeight: '600', marginBottom: spacing.sm, marginTop: spacing.xs },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 48,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm - 2,
    borderRadius: radii.sm,
    borderWidth: borderWidth.regular,
    marginBottom: spacing.lg,
  },
  triggerLeft: { flex: 1, justifyContent: 'center' },
  triggerLabel: { ...typography.body.bold },
  triggerSublabel: { ...typography.body.xs, marginTop: 1 },
  overlay: { flex: 1, justifyContent: 'flex-end' },
  card: {
    borderTopLeftRadius: radii.md,
    borderTopRightRadius: radii.md,
    borderTopWidth: borderWidth.hairline,
    padding: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
    paddingBottom: spacing.sm,
    borderBottomWidth: borderWidth.hairline,
  },
  headerTitle: { ...typography.monoPrimary.label },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: borderWidth.hairline,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.md,
    height: 40,
    marginBottom: spacing.sm,
  },
  searchInput: { flex: 1, ...typography.body.md, padding: 0 },
  list: { maxHeight: 400 },
  emptyText: { ...typography.body.sm, textAlign: 'center', paddingVertical: spacing.lg },
  groupHeader: { ...typography.monoPrimary.tiny, paddingVertical: spacing.sm, paddingHorizontal: spacing.xs, marginTop: spacing.xs },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.sharp,
    marginBottom: 2,
  },
  itemLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  itemSymbol: { fontSize: 16, fontWeight: '800', width: 28, textAlign: 'center' },
  itemLabel: { ...typography.body.bold },
  itemSublabel: { ...typography.body.xs, marginTop: 1 },
});
