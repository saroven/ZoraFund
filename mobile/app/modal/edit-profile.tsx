import React, { useState } from "react";
import {
  View, Text, ScrollView, StyleSheet,
  TouchableOpacity, KeyboardAvoidingView, Platform,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { X } from "lucide-react-native";
import { useUpdateProfile, useProfile } from "../../src/api/hooks/useProfile";
import { getErrorMessage } from "../../src/utils/errorMessage";
import { useAuthStore } from "../../src/store/authStore";
import { Input } from "../../src/components/ui/Input";
import { Button } from "../../src/components/ui/Button";
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { colors } from "../../src/theme/colors";
import { radii } from "../../src/theme/tokens";
import { useToastStore } from "../../src/store/toastStore";

const CURRENCIES = ["BDT", "USD", "EUR", "GBP", "INR", "SGD", "AED"];

export default function EditProfileModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const userFromStore = useAuthStore((s) => s.user);
  const { data: liveProfile } = useProfile();
  const user = liveProfile || userFromStore;
  const updateMutation = useUpdateProfile();

  const [name, setName] = useState(user?.name ?? "");
  const [currency, setCurrency] = useState((user as any)?.currency ?? "BDT");

  React.useEffect(() => {
    if (user) {
      if (user.name) setName(user.name);
      if ((user as any).currency) setCurrency((user as any).currency);
    }
  }, [user?.name, (user as any)?.currency]);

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
        onError: (e: any) =>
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
        <View style={styles.chipRow}>
          {CURRENCIES.map((c) => (
            <TouchableOpacity
              key={c}
              style={[styles.chip, currency === c && styles.chipActive]}
              onPress={() => setCurrency(c)}
            >
              <Text style={[styles.chipText, currency === c && styles.chipTextActive]}>{c}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.readonlyField}>
          <Text style={styles.readonlyLabel}>Email</Text>
          <Text style={styles.readonlyValue}>{user?.email}</Text>
        </View>

        <View style={styles.readonlyField}>
          <Text style={styles.readonlyLabel}>Plan</Text>
          <Text style={styles.readonlyValue}>
            {((user as any)?.subscription?.plan ?? (user as any)?.subscription?.slug ?? (user as any)?.tier ?? "FREE").toUpperCase()}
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
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 20 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radii.sharp, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 13, fontWeight: "600", color: colors.textMuted },
  chipTextActive: { color: colors.textInverse },
  readonlyField: { borderWidth: 1, borderColor: colors.border, borderRadius: radii.sharp, padding: 14, marginBottom: 12, backgroundColor: colors.surfaceElevated },
  readonlyLabel: { fontSize: 11, color: colors.textMuted, marginBottom: 2 },
  readonlyValue: { fontSize: 15, fontWeight: "600", color: colors.textSecondary },
});