import { useState, useEffect } from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCreateContact, useUpdateContact, useContacts } from '../../src/api/hooks/useContacts';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';
import { FormModalShell } from '../../src/components/ui/FormModalShell';
import { useToastStore } from '../../src/store/toastStore';
import { getErrorMessage } from '../../src/utils/errorMessage';
import { useTranslation } from '../../src/store/languageStore';

export default function ContactFormModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = Boolean(id);

  const { data: contacts = [], isLoading } = useContacts();
  const existing = contacts.find((c) => c.id === id);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [relationship, setRelationship] = useState('');
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [nameError, setNameError] = useState<string | undefined>();

  useEffect(() => {
    if (existing) {
      setName(existing.name ?? '');
      setPhone(existing.phone ?? '');
      setRelationship(existing.relationship ?? '');
      setEmail(existing.email ?? '');
      setNotes(existing.notes ?? '');
    }
  }, [existing]);

  const createContact = useCreateContact();
  const updateContact = useUpdateContact();

  const handleSubmit = () => {
    if (!name.trim()) {
      setNameError('Name is required.');
      return;
    }

    const payload = {
      name: name.trim(),
      phone: phone.trim() || null,
      relationship: relationship.trim() || null,
      email: email.trim() || null,
      notes: notes.trim() || null,
    };

    if (isEdit && id) {
      updateContact.mutate(
        { id, payload },
        {
          onSuccess: () => {
            useToastStore.getState().showToast({ type: 'success', title: 'Saved', message: 'Person updated.' });
            router.back();
          },
          onError: (e) => useToastStore.getState().showToast({ type: 'error', title: 'Failed', message: getErrorMessage(e, 'Could not update person.') }),
        }
      );
    } else {
      createContact.mutate(payload, {
        onSuccess: () => {
          useToastStore.getState().showToast({ type: 'success', title: 'Added', message: `${payload.name} added to People.` });
          router.back();
        },
        onError: (e) => useToastStore.getState().showToast({ type: 'error', title: 'Failed', message: getErrorMessage(e, 'Could not add person.') }),
      });
    }
  };

  return (
    <FormModalShell
      title={isEdit ? t('form.contact.editTitle') : t('form.contact.addTitle')}
      subtitle="Keep track of everyone you lend to or borrow from"
      onClose={() => router.back()}
      isLoading={isEdit && isLoading && !existing}
      insetsBottom={insets.bottom}
    >
      <Input
        label={t('form.contact.nameLabel')}
        placeholder="e.g. Rahim, Cousin Karim, City Bank"
        value={name}
        onChangeText={(v) => {
          setName(v);
          if (nameError) setNameError(undefined);
        }}
        error={nameError}
        autoFocus={!isEdit}
      />
      <Input
        label={t('form.contact.phoneLabel')}
        placeholder="e.g. 017xxxxxxxx"
        value={phone}
        onChangeText={setPhone}
      />
      <Input
        label="Who Are They? (Optional)"
        placeholder="e.g. Friend, Family, Bank"
        value={relationship}
        onChangeText={setRelationship}
      />
      <Input
        label="Email (Optional)"
        placeholder="email@example.com"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />
      <Input
        label={t('common.notesOptional')}
        placeholder="Any extra note..."
        value={notes}
        onChangeText={setNotes}
        multiline
      />

      <Button
        title={isEdit ? t('form.contact.saveBtn') : t('form.contact.createBtn')}
        onPress={handleSubmit}
        loading={createContact.isPending || updateContact.isPending}
        style={{ marginTop: 12 }}
      />
    </FormModalShell>
  );
}
