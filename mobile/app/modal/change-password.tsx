import React, { useState } from "react";
import {
  View, Text, StyleSheet,
  TouchableOpacity, Alert, KeyboardAvoidingView, Platform, ScrollView,
} from "react-native";
import { useRouter } from "expo-router";
import { X, ShieldCheck } from "lucide-react-native";
import { useChangePassword } from "../../src/api/hooks/useProfile";
import { getErrorMessage } from "../../src/utils/errorMessage";
import { Input } from "../../src/components/ui/Input";
import { Button } from "../../src/components/ui/Button";
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { colors } from "../../src/theme/colors";

export default function ChangePasswordModal() {
  const router = useRouter();
  const changeMutation = useChangePassword();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const handleSubmit = () => {
    if (!currentPassword) return Alert.alert("Validation", "Enter your current password.");
    if (newPassword.length < 8) return Alert.alert("Validation", "New password must be at least 8 characters.");
    if (newPassword !== confirmPassword) return Alert.alert("Validation", "Passwords do not match.");

    changeMutation.mutate(
      {
        current_password: currentPassword,
        password: newPassword,
        password_confirmation: confirmPassword,
      },
      {
        onSuccess: () => {
          Alert.alert("Success", "Password changed successfully.");
          router.back();
        },
        onError: (e: any) => Alert.alert("Error", getErrorMessage(e, "Incorrect current password.")),
      }
    );
  };

  return (
    <ModalSheet style={styles.container}>
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={{ flex: 1 }}
    >
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Change Password</Text>
        <TouchableOpacity onPress={() => router.back()} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <X size={22} color={colors.textMuted} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
        <View style={styles.iconWrap}>
          <ShieldCheck size={40} color={colors.primary} />
        </View>
        <Text style={styles.desc}>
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
  container: { flex: 1, backgroundColor: colors.background },
  handle: { width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border, alignSelf: "center", marginTop: 12, marginBottom: 8 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
  headerTitle: { fontSize: 18, fontWeight: "700", color: colors.textPrimary },
  form: { padding: 20, paddingBottom: 60 },
  iconWrap: { alignItems: "center", marginBottom: 12 },
  desc: { fontSize: 13, color: colors.textMuted, textAlign: "center", lineHeight: 18, marginBottom: 20 },
});