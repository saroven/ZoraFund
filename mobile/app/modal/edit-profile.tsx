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
import { colors } from "../../src/theme/colors";
import { radii } from "../../src/theme/tokens";
import { useToastStore } from "../../src/store/toastStore";
import { getCurrencyConfig, getGroupedCurrencies } from "../../src/utils/currency";

const GROUPED_CURRENCIES = getGroupedCurrencies();
const REGION_ORDER = ['South Asia', 'Americas', 'Europe', 'East & Southeast Asia', 'Middle East', 'Africa', 'Oceania'];

export default function EditProfileModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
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
    <ModalSheet style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 64 : 0}
        style={{ flex: 1 }}
      >
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Edit Profile</Text>
          <TouchableOpacity onPress={() => router.back()} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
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

        <Text style={styles.label}>Preferred Currency</Text>
        <TouchableOpacity style={styles.currencyTrigger} onPress={() => setPickerVisible(true)} activeOpacity={0.8}>
          <View style={styles.currencyTriggerLeft}>
            <Text style={styles.currencySymbol}>{getCurrencyConfig(currency).symbol}</Text>
            <View>
              <Text style={styles.currencyCode}>{currency}</Text>
              <Text style={styles.currencyName}>{getCurrencyConfig(currency).name}</Text>
            </View>
          </View>
          <ChevronDown size={16} color={colors.primary} />
        </TouchableOpacity>

        <Modal transparent visible={pickerVisible} animationType="fade" onRequestClose={() => setPickerVisible(false)}>
          <Pressable style={styles.pickerOverlay} onPress={() => setPickerVisible(false)}>
            <Pressable style={[styles.pickerCard, { paddingBottom: insets.bottom + 16 }]} onStartShouldSetResponder={() => true}>
              <View style={styles.pickerHeader}>
                <Text style={styles.pickerTitle}>SELECT CURRENCY</Text>
                <TouchableOpacity onPress={() => setPickerVisible(false)} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
                  <X size={20} color={colors.textMuted} />
                </TouchableOpacity>
              </View>
              <ScrollView style={{ maxHeight: 440 }} showsVerticalScrollIndicator={false}>
                {REGION_ORDER.filter(r => GROUPED_CURRENCIES[r]).map((region) => (
                  <View key={region}>
                    <Text style={styles.regionHeader}>{region.toUpperCase()}</Text>
                    {GROUPED_CURRENCIES[region].map((cfg) => {
                      const isSelected = currency === cfg.code;
                      return (
                        <TouchableOpacity
                          key={cfg.code}
                          style={[styles.pickerItem, isSelected && styles.pickerItemSelected]}
                          onPress={() => { setCurrency(cfg.code); setPickerVisible(false); }}
                        >
                          <View style={styles.pickerItemLeft}>
                            <Text style={styles.pickerSymbol}>{cfg.symbol}</Text>
                            <View>
                              <Text style={[styles.pickerCode, isSelected && styles.pickerCodeSelected]}>{cfg.code}</Text>
                              <Text style={styles.pickerItemName}>{cfg.name}</Text>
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

        <View style={styles.readonlyField}>
          <Text style={styles.readonlyLabel}>Email</Text>
          <Text style={styles.readonlyValue}>{user?.email}</Text>
        </View>

        <View style={styles.readonlyField}>
          <Text style={styles.readonlyLabel}>Plan</Text>
          <Text style={styles.readonlyValue}>
            {(user?.subscription?.plan ?? user?.subscription?.slug ?? user?.tier ?? "FREE").toUpperCase()}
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
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
  headerTitle: { fontSize: 18, fontWeight: "700", color: colors.textPrimary },
  form: { padding: 20, paddingBottom: 60 },
  label: { fontSize: 13, fontWeight: "600", color: colors.textSecondary, marginBottom: 8, marginTop: 4 },
  // Currency Trigger
  currencyTrigger: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12, borderRadius: radii.sharp, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.borderStrong, marginBottom: 20 },
  currencyTriggerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  currencySymbol: { fontSize: 20, fontWeight: '800', color: colors.primary, width: 30, textAlign: 'center' },
  currencyCode: { fontSize: 13, fontWeight: '700', color: colors.textPrimary },
  currencyName: { fontSize: 11, color: colors.textMuted, marginTop: 1 },
  // Picker Modal
  pickerOverlay: { flex: 1, backgroundColor: 'rgba(9,13,22,0.85)', justifyContent: 'flex-end' },
  pickerCard: { backgroundColor: colors.surface, borderTopLeftRadius: 12, borderTopRightRadius: 12, borderTopWidth: 2, borderColor: colors.borderStrong, padding: 16 },
  pickerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, paddingBottom: 10, borderBottomWidth: 1.5, borderBottomColor: colors.borderStrong },
  pickerTitle: { fontSize: 11, fontWeight: '700', color: colors.primary, letterSpacing: 1 },
  regionHeader: { fontSize: 9.5, fontWeight: '800', color: colors.textMuted, letterSpacing: 1.5, paddingVertical: 8, paddingHorizontal: 4, marginTop: 4 },
  pickerItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10, paddingHorizontal: 8, borderRadius: radii.sharp, marginBottom: 2 },
  pickerItemSelected: { backgroundColor: `${colors.primary}15` },
  pickerItemLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pickerSymbol: { fontSize: 16, fontWeight: '800', color: colors.textSecondary, width: 28, textAlign: 'center' },
  pickerCode: { fontSize: 12, fontWeight: '700', color: colors.textPrimary },
  pickerCodeSelected: { color: colors.primary },
  pickerItemName: { fontSize: 10, color: colors.textMuted, marginTop: 1 },
  // Readonly
  readonlyField: { borderWidth: 1, borderColor: colors.border, borderRadius: radii.sharp, padding: 14, marginBottom: 12, backgroundColor: colors.surfaceElevated },
  readonlyLabel: { fontSize: 11, color: colors.textMuted, marginBottom: 2 },
  readonlyValue: { fontSize: 15, fontWeight: "600", color: colors.textSecondary },
});