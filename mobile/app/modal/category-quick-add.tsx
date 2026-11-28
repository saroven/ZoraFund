import { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Tag } from 'lucide-react-native';
import { useCreateCategory } from '../../src/api/hooks/useTransactions';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';
import { FormModalShell } from '../../src/components/ui/FormModalShell';
import { useTheme } from '../../src/theme/useTheme';
import { useTranslation } from '../../src/store/languageStore';
import { typography } from '../../src/theme/typography';
import { getErrorMessage } from '../../src/utils/errorMessage';
import { usePendingSelectionStore } from '../../src/store/pendingSelectionStore';
import { useToastStore } from '../../src/store/toastStore';

export default function CategoryQuickAddModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { t } = useTranslation();
  const { type } = useLocalSearchParams<{ type?: string }>();
  const categoryType = type === 'income' ? 'income' : 'expense';
  const createMutation = useCreateCategory();

  const [name, setName] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const handleSave = () => {
    if (createMutation.isPending) return;
    const trimmed = name.trim();
    if (!trimmed) {
      setFormError('Give the category a name.');
      return;
    }
    setFormError(null);
    createMutation.mutate(
      { name: trimmed, type: categoryType },
      {
        onSuccess: (res) => {
          const createdId = (res as unknown as { data?: { id?: string } })?.data?.id;
          if (createdId) {
            usePendingSelectionStore.getState().stageCategory(createdId);
          }
          useToastStore.getState().showToast({
            type: 'success',
            title: 'Category Added',
            message: `"${trimmed}" is ready to use.`,
          });
          router.back();
        },
        onError: (err: unknown) =>
          setFormError(getErrorMessage(err, 'Failed to create category.')),
      }
    );
  };

  return (
    <FormModalShell
      title={t('utility.quickAddCategory')}
      subtitle={categoryType === 'income' ? 'Income category' : 'Expense category'}
      onClose={() => router.back()}
      insetsBottom={insets.bottom}
    >
      <View style={[styles.hintRow, { backgroundColor: `${colors.primary}12`, borderColor: `${colors.primary}35` }]}>
        <Tag size={14} color={colors.primary} />
        <Text style={[styles.hintText, { color: colors.textSecondary }]}>
          It appears in the {categoryType} list right after saving.
        </Text>
      </View>

      <Input
        label="Category Name"
        placeholder={categoryType === 'income' ? 'e.g. Salary, Freelance' : 'e.g. Groceries, Transport'}
        value={name}
        onChangeText={(t) => { setName(t); setFormError(null); }}
        maxLength={255}
        autoFocus
      />

      {formError ? (
        <View style={[styles.errorBanner, { backgroundColor: `${colors.danger}15`, borderColor: `${colors.danger}40` }]}>
          <Text style={[styles.errorText, { color: colors.danger }]}>{formError}</Text>
        </View>
      ) : null}

      <View style={styles.actions}>
        <Button
          title={t('utility.addCategoryBtn')}
          onPress={handleSave}
          loading={createMutation.isPending}
        />
        <Button title={t('common.cancel')} variant="ghost" onPress={() => router.back()} />
      </View>
    </FormModalShell>
  );
}

const styles = StyleSheet.create({
  hintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 4,
  },
  hintText: {
    ...typography.body.xs,
    fontSize: 12,
    flex: 1,
  },
  errorBanner: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    marginTop: 12,
  },
  errorText: {
    ...typography.body.xs,
    fontSize: 12,
    textAlign: 'center',
  },
  actions: {
    gap: 10,
    marginTop: 8,
  },
});
