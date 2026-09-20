import type React from 'react';
import { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Pressable,
  ScrollView,
  StyleSheet,
  Modal,
} from "react-native";
import { X, Wallet, Check, ChevronDown } from "lucide-react-native";
import { Card } from "./Card";
import { useTheme } from "../../theme/useTheme";
import { typography } from "../../theme/typography";

export interface DropdownOption {
  id: string;
  title: string;
  subtitle?: string;
}

interface DropdownProps {
  label: string;
  placeholder?: string;
  options: DropdownOption[];
  value?: string;
  onSelect: (id: string) => void;
  modalTitle?: string;
  emptyText?: string;
  accentColor?: string;
  icon?: React.ReactNode;
}

/**
 * Reusable dropdown field matching the transfer-screen picker pattern:
 * closed trigger (icon + title + subtitle + chevron) opening a
 * modal with check-marked rows. Fully controlled via value/onSelect.
 */
export function Dropdown({
  label,
  placeholder,
  options,
  value,
  onSelect,
  modalTitle,
  emptyText,
  accentColor,
  icon,
}: DropdownProps) {
  const { colors } = useTheme();
  const [visible, setVisible] = useState(false);
  const accent = accentColor || colors.primary;
  const selected = options.find((o) => o.id === value);

  return (
    <>
      <Text
        style={[
          styles.label,
          { color: colors.textSecondary },
        ]}
      >
        {label}
      </Text>
      <TouchableOpacity
        style={[
          styles.trigger,
          {
            backgroundColor: colors.surface,
            borderColor: colors.borderSubtle,
          },
        ]}
        onPress={() => setVisible(true)}
        activeOpacity={0.8}
      >
        <View style={styles.triggerLeft}>
          <View
            style={[
              styles.iconBox,
              {
                backgroundColor: `${accent}20`,
                borderColor: colors.borderSubtle,
              },
            ]}
          >
            {icon || <Wallet size={16} color={accent} />}
          </View>
          <View style={{ flex: 1 }}>
            <Text
              style={[styles.triggerTitle, { color: colors.textPrimary }]}
              numberOfLines={1}
            >
              {selected?.title || placeholder || 'Select'}
            </Text>
            <Text style={[styles.triggerSubtitle, { color: colors.textMuted }]}>
              {selected?.subtitle || 'Tap to select'}
            </Text>
          </View>
        </View>
        <ChevronDown size={18} color={accent} />
      </TouchableOpacity>

      <Modal
        transparent
        visible={visible}
        animationType="fade"
        onRequestClose={() => setVisible(false)}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => setVisible(false)}
        >
          <Card
            style={[
              styles.modalCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.borderSubtle,
              },
            ]}
          >
            <View
              style={[
                styles.modalHeader,
                { borderBottomColor: colors.borderSubtle },
              ]}
            >
              <Text style={[styles.modalTitle, { color: colors.textSecondary }]}>
                {modalTitle || label}
              </Text>
              <TouchableOpacity
                onPress={() => setVisible(false)}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                accessibilityRole="button"
                accessibilityLabel="Close options modal"
              >
                <X size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 320 }}>
              {options.length === 0 ? (
                <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                  {emptyText || 'No options available.'}
                </Text>
              ) : (
                options.map((opt) => {
                  const isSelected = opt.id === value;
                  return (
                    <TouchableOpacity
                      key={`dropdown-opt-${opt.id}`}
                      style={[
                        styles.item,
                        { borderBottomColor: colors.borderSubtle },
                        isSelected && styles.itemSelected,
                      ]}
                      onPress={() => {
                        onSelect(opt.id);
                        setVisible(false);
                      }}
                    >
                      <View style={styles.itemLeft}>
                        <View
                          style={[
                            styles.iconBox,
                            {
                              backgroundColor: isSelected
                                ? `${accent}30`
                                : `${colors.border}40`,
                              borderColor: colors.borderSubtle,
                            },
                          ]}
                        >
                          {icon || <Wallet size={16} color={isSelected ? accent : colors.textMuted} />}
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text
                            style={[
                              styles.itemName,
                              { color: colors.textPrimary },
                              isSelected && styles.itemNameSelected,
                            ]}
                          >
                            {opt.title}
                          </Text>
                          {opt.subtitle ? (
                            <Text style={[styles.itemSubtext, { color: colors.textMuted }]}>
                              {opt.subtitle}
                            </Text>
                          ) : null}
                        </View>
                      </View>
                      {isSelected && <Check size={18} color={accent} />}
                    </TouchableOpacity>
                  );
                })
              )}
            </ScrollView>
          </Card>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  label: {
    ...typography.body.sm,
    fontSize: 11,
    marginBottom: 8,
    marginTop: 4,
  },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 6,
    borderWidth: 1,
    marginBottom: 16,
  },
  triggerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: 2,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  triggerTitle: {
    ...typography.heading.sm,
    fontSize: 13,
  },
  triggerSubtitle: {
    ...typography.body.sm,
    fontSize: 10,
    marginTop: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(9, 13, 22, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    borderWidth: 1,
    borderRadius: 6,
    padding: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 10,
    borderBottomWidth: 1.5,
  },
  modalTitle: {
    ...typography.body.sm,
    fontSize: 11,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 2,
    borderBottomWidth: 1,
  },
  itemSelected: {
    backgroundColor: `rgba(0,0,0,0.07)`,
  },
  itemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  itemName: {
    ...typography.heading.sm,
    fontSize: 13,
  },
  itemNameSelected: {
    color: undefined, // overridden per-render via accent
    fontWeight: '800',
  },
  itemSubtext: {
    ...typography.body.sm,
    fontSize: 10,
    marginTop: 1,
  },
  emptyText: {
    ...typography.body.sm,
    textAlign: 'center',
    paddingVertical: 16,
  },
});
