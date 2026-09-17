import React, { useState } from "react";
import {
  View, Text, ScrollView, StyleSheet,
  TouchableOpacity, KeyboardAvoidingView, Platform,
  Modal, Pressable,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { X, ChevronDown, Check } from "lucide-react-native";
import { useUpdateProfile, useProfile } from "../../src/api/hooks/useProfile";
import { getErrorMessage } from "../../src/utils/errorMessage";
import { useAuthStore, type User } from "../../src/store/authStore";
import { Input } from "../../src/components/ui/Input";
import { Button } from "../../src/components/ui/Button";
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { useTheme } from '../../src/theme/useTheme';
import { radii } from "../../src/theme/tokens";
import { useToastStore } from "../../src/store/toastStore";
import { getCurrencyConfig, getGroupedCurrencies } from "../../src/utils/currency";

const GROUPED_CURRENCIES = getGroupedCurrencies();
const REGION_ORDER = ['South Asia', 'Americas', 'Europe', 'East & Southeast Asia', 'Middle East', 'Africa', 'Oceania'];

export default function EditProfileModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const userFromStore = useAuthStore((s) => s.user);
  const { data: liveProfile } = useProfile();
  const user: User | null = liveProfile || userFromStore;
  const updateMutation = useUpdateProfile();

  const [name, setName] = useState(user?.name ?? "");
  const [currency, setCurrency] = useState(user?.currency ?? "BDT");
  const [pickerVisible, setPickerVisible] = useState(false);

  React.useEffect(() => {
    if (user) {
      if (user.name) setName(user.name);
      if (user.currency) setCurrency(user.currency);
    }
  }, [user?.name, user?.currency]);

  const handleSubmit = () => {
    if (!name.trim()) {
      return useToastStore.getState().showToast({
        type: "warning",
        title: "Validation",
        message: "Name is required.",
      });
    }
    updateMutation.mutate(
      { name: name.trim(), currency },
      {
        onSuccess: () => {
          useToastStore.getState().showToast({
            type: "success",
            title: "Profile Updated",
            message: "Profile was updated successfully.",
          });
          router.back();
        },
        onError: (e: unknown) =>
          useToastStore.getState().showToast({
            type: "error",
            title: "Update Failed",
            message: getErrorMessage(e, "Failed to update profile."),
          }),
      }
    );
  };

  return (
    <ModalSheet style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 64 : 0}
        style={{ flex: 1 }}
      >
        <View style={[styles.header, { borderBottomColor: colors.borderSubtle }]}>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Edit Profile</Text>
          <TouchableOpacity
            onPress={() => router.back()}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            accessibilityRole="button"
            accessibilityLabel="Close"
          >
            <X size={22} color={colors.textMuted} />
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={[
            styles.form,
            { paddingBottom: Math.max(insets.bottom + 20, 32) },
          ]}
          keyboardShouldPersistTaps="handled"
        >
        <Input
          label="Full Name"
          placeholder="Your name"
          value={name}
          onChangeText={setName}
        />

        <Text style={[styles.label, { color: colors.textSecondary }]}>Preferred Currency</Text>
        <TouchableOpacity
          style={[styles.currencyTrigger, { backgroundColor: colors.surface, borderColor: colors.borderSubtle, borderWidth: 1 }]}
          onPress={() => setPickerVisible(true)}
          activeOpacity={0.8}
        >
          <View style={styles.currencyTriggerLeft}>
            <Text style={[styles.currencySymbol, { color: colors.primary }]}>{getCurrencyConfig(currency).symbol}</Text>
            <View>
              <Text style={[styles.currencyCode, { color: colors.textPrimary }]}>{currency}</Text>
              <Text style={[styles.currencyName, { color: colors.textMuted }]}>{getCurrencyConfig(currency).name}</Text>
            </View>
          </View>
          <ChevronDown size={16} color={colors.primary} />
        </TouchableOpacity>

        <Modal transparent visible={pickerVisible} animationType="fade" onRequestClose={() => setPickerVisible(false)}>
          <Pressable style={[styles.pickerOverlay, { backgroundColor: 'rgba(9,13,22,0.85)' }]} onPress={() => setPickerVisible(false)}>
            <Pressable style={[styles.pickerCard, { paddingBottom: insets.bottom + 16, backgroundColor: colors.surface, borderColor: colors.borderSubtle, borderTopWidth: 1 }]} onStartShouldSetResponder={() => true}>
              <View style={[styles.pickerHeader, { borderBottomColor: colors.borderSubtle, borderBottomWidth: 1 }]}>
                <Text style={[styles.pickerTitle, { color: colors.textSecondary }]}>Select currency</Text>
                <TouchableOpacity
                  onPress={() => setPickerVisible(false)}
                  hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                  accessibilityRole="button"
                  accessibilityLabel="Close currency picker"
                >
                  <X size={20} color={colors.textMuted} />
                </TouchableOpacity>
              </View>
              <ScrollView style={{ maxHeight: 440 }} showsVerticalScrollIndicator={false}>
                {REGION_ORDER.filter(r => GROUPED_CURRENCIES[r]).map((region) => (
                  <View key={region}>
                    <Text style={[styles.regionHeader, { color: colors.textMuted }]}>{region}</Text>
                    {GROUPED_CURRENCIES[region].map((cfg) => {
                      const isSelected = currency === cfg.code;
                      return (
                        <TouchableOpacity
                          key={cfg.code}
                          style={[styles.pickerItem, isSelected && { backgroundColor: `${colors.primary}15` }]}
                          onPress={() => { setCurrency(cfg.code); setPickerVisible(false); }}
                        >
                          <View style={styles.pickerItemLeft}>
                            <Text style={[styles.pickerSymbol, { color: colors.textSecondary }]}>{cfg.symbol}</Text>
                            <View>
                              <Text style={[styles.pickerCode, { color: colors.textPrimary }, isSelected && { color: colors.primary }]}>{cfg.code}</Text>
                              <Text style={[styles.pickerItemName, { color: colors.textMuted }]}>{cfg.name}</Text>
                            </View>
                          </View>
                          {isSelected && <Check size={16} color={colors.primary} />}
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                ))}
              </ScrollView>
            </Pressable>
          </Pressable>
        </Modal>

        <View style={[styles.readonlyField, { borderColor: colors.borderSubtle, backgroundColor: colors.surfaceElevated }]}>
          <Text style={[styles.readonlyLabel, { color: colors.textMuted }]}>Email</Text>
          <Text style={[styles.readonlyValue, { color: colors.textSecondary }]}>{user?.email}</Text>
        </View>

        <View style={[styles.readonlyField, { borderColor: colors.borderSubtle, backgroundColor: colors.surfaceElevated }]}>
          <Text style={[styles.readonlyLabel, { color: colors.textMuted }]}>Plan</Text>
          <Text style={[styles.readonlyValue, { color: colors.textSecondary }]}>
            {user?.subscription?.plan ?? user?.subscription?.slug ?? user?.tier ?? "Free"}
          </Text>
        </View>

        <Button
          title="Save Changes"
          onPress={handleSubmit}
          loading={updateMutation.isPending}
          style={{ marginTop: 16 }}
        />
        <Button title="Cancel" variant="outline" onPress={() => router.back()} />
      </ScrollView>
    </KeyboardAvoidingView>
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1 },
  headerTitle: { fontSize: 18, fontWeight: "700" },
  form: { padding: 20, paddingBottom: 60 },
  label: { fontSize: 13, fontWeight: "600", marginBottom: 8, marginTop: 4 },
  // Currency Trigger
  currencyTrigger: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12, borderRadius: radii.sharp, borderWidth: 1, marginBottom: 20 },
  currencyTriggerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  currencySymbol: { fontSize: 20, fontWeight: '800', width: 30, textAlign: 'center' },
  currencyCode: { fontSize: 13, fontWeight: '700' },
  currencyName: { fontSize: 11, marginTop: 1 },
  // Picker Modal
  pickerOverlay: { flex: 1, justifyContent: 'flex-end' },
  pickerCard: { borderTopLeftRadius: 12, borderTopRightRadius: 12, padding: 16 },
  pickerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, paddingBottom: 10, borderBottomWidth: 1 },
  pickerTitle: { fontSize: 11, fontWeight: '700', letterSpacing: 1 },
  regionHeader: { fontSize: 9.5, fontWeight: '800', letterSpacing: 1.5, paddingVertical: 8, paddingHorizontal: 4, marginTop: 4 },
  pickerItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10, paddingHorizontal: 8, borderRadius: radii.sharp, marginBottom: 2 },
  pickerItemLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pickerSymbol: { fontSize: 16, fontWeight: '800', width: 28, textAlign: 'center' },
  pickerCode: { fontSize: 12, fontWeight: '700' },
  pickerItemName: { fontSize: 10, marginTop: 1 },
  // Readonly
  readonlyField: { borderWidth: 1, borderRadius: radii.sharp, padding: 14, marginBottom: 12 },
  readonlyLabel: { fontSize: 11, marginBottom: 2 },
  readonlyValue: { fontSize: 15, fontWeight: "600" },
});
