import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, Modal, Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import { X, Wallet, Check } from 'lucide-react-native';
import { useTheme } from '../../theme/useTheme';
import { typography } from '../../theme/typography';
import { Card } from '../ui/Card';
import type { Account, Schemas } from '../../api/client';
import type { TransactionKind } from '../../utils/transactionPayload';

type Category = Schemas['CategoryResource'];

export interface TransactionPickerModalProps {
  activePicker: 'account' | 'toAccount' | 'category' | null;
  onClose: () => void;
  type: TransactionKind;
  /** Already filtered to the active transaction type. */
  filteredCategories: Category[];
  /** Unfiltered count, only used to distinguish "nothing synced yet" from "nothing matches this type". */
  totalCategoriesCount: number;
  isCategoriesLoading: boolean;
  selectedCategoryId: string;
  onSelectCategory: (id: string) => void;
  accounts: Account[];
  selectedAccountId: string;
  selectedToAccountId: string;
  onSelectAccount: (id: string) => void;
  onSelectToAccount: (id: string) => void;
  accountSubtext: (acc: Account) => string;
}

/**
 * The single picker modal shared by the account, destination-account, and
 * category selectors on the add/edit transaction form — which list it shows
 * is driven entirely by `activePicker`.
 */
export function TransactionPickerModal({
  activePicker,
  onClose,
  type,
  filteredCategories,
  totalCategoriesCount,
  isCategoriesLoading,
  selectedCategoryId,
  onSelectCategory,
  accounts,
  selectedAccountId,
  selectedToAccountId,
  onSelectAccount,
  onSelectToAccount,
  accountSubtext,
}: TransactionPickerModalProps) {
  const { colors } = useTheme();

  return (
    <Modal transparent visible={activePicker !== null} animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.modalOverlay} onPress={onClose}>
        <Card style={[styles.pickerModalCard, { backgroundColor: colors.surfaceElevated, borderColor: colors.borderSubtle }]}>
          <View style={[styles.pickerModalHeader, { borderBottomColor: colors.borderSubtle }]}>
            <Text style={[styles.pickerModalTitle, { color: colors.textPrimary }]}>
              {activePicker === 'account'
                ? 'Select Account'
                : activePicker === 'toAccount'
                ? 'Select Destination Account'
                : 'Select Category'}
            </Text>
            <TouchableOpacity
              onPress={onClose}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              accessibilityRole="button"
              accessibilityLabel="Close picker"
            >
              <X size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView style={{ maxHeight: 320 }}>
            {activePicker === 'category' ? (
              isCategoriesLoading ? (
                <View style={styles.pickerEmptyBox}>
                  <ActivityIndicator size="small" color={colors.primary} />
                  <Text style={[styles.pickerEmptyText, { color: colors.textMuted }]}>Loading categories...</Text>
                </View>
              ) : filteredCategories.length === 0 ? (
                <View style={styles.pickerEmptyBox}>
                  <Text style={[styles.pickerEmptyTitle, { color: colors.textPrimary }]}>
                    No {type} categories found
                  </Text>
                  <Text style={[styles.pickerEmptyText, { color: colors.textMuted }]}>
                    {totalCategoriesCount === 0
                      ? 'No categories synced yet. Create one with + New.'
                      : `No categories match "${type}". Try another type or create one with + New.`}
                  </Text>
                </View>
              ) : (
                filteredCategories.map((cat) => {
                  const isSelected = selectedCategoryId === cat.id;
                  return (
                    <TouchableOpacity
                      key={`picker-cat-${cat.id}`}
                      style={[
                        styles.pickerItem,
                        { borderBottomColor: colors.borderSubtle },
                        isSelected && { backgroundColor: `${colors.primary}15` },
                      ]}
                      onPress={() => {
                        onSelectCategory(cat.id || '');
                        onClose();
                      }}
                    >
                      <View style={styles.pickerItemLeft}>
                        <View
                          style={[
                            styles.dropdownIconBox,
                            {
                              backgroundColor: isSelected ? `${colors.primary}25` : `${colors.borderSubtle}60`,
                              borderColor: isSelected ? colors.primary : colors.borderSubtle,
                            },
                          ]}
                        >
                          <Wallet size={16} color={isSelected ? colors.primary : colors.textMuted} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text
                            style={[
                              styles.pickerItemName,
                              { color: isSelected ? colors.primary : colors.textPrimary },
                            ]}
                          >
                            {cat.name}
                          </Text>
                          <Text style={[styles.pickerItemSubtext, { color: colors.textMuted }]}>
                            {cat.type ? cat.type.toUpperCase() : type.toUpperCase()}
                          </Text>
                        </View>
                      </View>
                      {isSelected && <Check size={18} color={colors.primary} />}
                    </TouchableOpacity>
                  );
                })
              )
            ) : (
              (activePicker === 'toAccount'
                ? accounts.filter((acc) => !selectedAccountId || acc.id !== selectedAccountId)
                : accounts
              ).map((acc) => {
                const isSelected =
                  activePicker === 'toAccount' ? acc.id === selectedToAccountId : selectedAccountId === acc.id;
                return (
                  <TouchableOpacity
                    key={`picker-acc-${acc.id}`}
                    style={[
                      styles.pickerItem,
                      { borderBottomColor: colors.borderSubtle },
                      isSelected && { backgroundColor: `${colors.primary}15` },
                    ]}
                    onPress={() => {
                      if (activePicker === 'toAccount') {
                        onSelectToAccount(acc.id || '');
                      } else {
                        onSelectAccount(acc.id || '');
                      }
                      onClose();
                    }}
                  >
                    <View style={styles.pickerItemLeft}>
                      <View
                        style={[
                          styles.dropdownIconBox,
                          {
                            backgroundColor: isSelected ? `${colors.primary}25` : `${colors.borderSubtle}60`,
                            borderColor: isSelected ? colors.primary : colors.borderSubtle,
                          },
                        ]}
                      >
                        <Wallet size={16} color={isSelected ? colors.primary : colors.textMuted} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            styles.pickerItemName,
                            { color: isSelected ? colors.primary : colors.textPrimary },
                          ]}
                        >
                          {acc.name}
                        </Text>
                        <Text style={[styles.pickerItemSubtext, { color: colors.textMuted }]}>
                          {accountSubtext(acc)}
                        </Text>
                      </View>
                    </View>
                    {isSelected && <Check size={18} color={colors.primary} />}
                  </TouchableOpacity>
                );
              })
            )}
          </ScrollView>
        </Card>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  pickerModalCard: {
    width: '100%',
    maxWidth: 420,
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
  },
  pickerModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
  },
  pickerModalTitle: {
    ...typography.heading.sm,
  },
  pickerEmptyBox: {
    paddingVertical: 24,
    paddingHorizontal: 12,
    alignItems: 'center',
    gap: 6,
  },
  pickerEmptyTitle: {
    ...typography.heading.sm,
  },
  pickerEmptyText: {
    ...typography.body.sm,
    textAlign: 'center',
  },
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderBottomWidth: 1,
  },
  pickerItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  pickerItemName: {
    ...typography.body.md,
    fontWeight: '600',
  },
  pickerItemSubtext: {
    ...typography.body.xs,
    marginTop: 1,
  },
  dropdownIconBox: {
    width: 34,
    height: 34,
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
