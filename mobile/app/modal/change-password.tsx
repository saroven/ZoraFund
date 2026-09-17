import React, { useState } from "react";
import {
  View, Text, StyleSheet,
  TouchableOpacity, KeyboardAvoidingView, Platform, ScrollView,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { X, ShieldCheck } from "lucide-react-native";
import { useChangePassword } from "../../src/api/hooks/useProfile";
import { getErrorMessage } from "../../src/utils/errorMessage";
import { Input } from "../../src/components/ui/Input";
import { Button } from "../../src/components/ui/Button";
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { useTheme } from '../../src/theme/useTheme';
import { useToastStore } from "../../src/store/toastStore";

export default function ChangePasswordModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const changeMutation = useChangePassword();
  const { colors } = useTheme();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const handleSubmit = () => {
    if (!currentPassword) {
      return useToastStore.getState().showToast({
        type: "warning",
        title: "Validation",
        message: "Enter your current password.",
      });
    }
    if (newPassword.length < 8) {
      return useToastStore.getState().showToast({
        type: "warning",
        title: "Validation",
        message: "New password must be at least 8 characters.",
      });
    }
    if (newPassword !== confirmPassword) {
      return useToastStore.getState().showToast({
        type: "warning",
        title: "Validation",
        message: "Passwords do not match.",
      });
    }

    changeMutation.mutate(
      {
        current_password: currentPassword,
        password: newPassword,
        password_confirmation: confirmPassword,
      },
      {
        onSuccess: () => {
          useToastStore.getState().showToast({
            type: "success",
            title: "Password Changed",
            message: "Your password has been updated successfully.",
          });
          router.back();
        },
        onError: (e: unknown) =>
          useToastStore.getState().showToast({
            type: "error",
            title: "Change Password Failed",
            message: getErrorMessage(e, "Incorrect current password."),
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
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Change Password</Text>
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
        <View style={styles.iconWrap}>
          <ShieldCheck size={40} color={colors.primary} />
        </View>
        <Text style={[styles.desc, { color: colors.textMuted }]}>
          Use a strong, unique password with at least 8 characters, numbers, and symbols.
        </Text>

        <Input
          label="Current Password"
          placeholder="..."
          secureTextEntry
          value={currentPassword}
          onChangeText={setCurrentPassword}
        />
        <Input
          label="New Password"
          placeholder="..."
          secureTextEntry
          value={newPassword}
          onChangeText={setNewPassword}
        />
        <Input
          label="Confirm New Password"
          placeholder="..."
          secureTextEntry
          value={confirmPassword}
          onChangeText={setConfirmPassword}
        />

        <Button
          title="Change Password"
          onPress={handleSubmit}
          loading={changeMutation.isPending}
          style={{ marginTop: 8 }}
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
  iconWrap: { alignItems: "center", marginBottom: 12 },
  desc: { fontSize: 13, textAlign: "center", lineHeight: 18, marginBottom: 20 },
});