import { useState } from 'react';
import {
  View, Text, StyleSheet,
  TouchableOpacity, KeyboardAvoidingView, Platform, ScrollView,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { X, Trash2, Eye, EyeOff, AlertTriangle } from "lucide-react-native";
import { useDeleteAccount } from "../../src/api/hooks/useAuth";
import { useAuthStore } from "../../src/store/authStore";
import { getErrorMessage } from "../../src/utils/errorMessage";
import { Input } from "../../src/components/ui/Input";
import { Button } from "../../src/components/ui/Button";
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { useTheme } from '../../src/theme/useTheme';
import { typography } from "../../src/theme/typography";

export default function DeleteAccountModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const deleteMutation = useDeleteAccount();
  const hasPassword = useAuthStore((s) => s.user?.has_password ?? true);

  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleDelete = () => {
    if (hasPassword) {
      if (!password) {
        setFormError("Enter your password to confirm deletion.");
        return;
      }
    } else if (confirmation.trim() !== "DELETE") {
      setFormError("Type DELETE to confirm deletion.");
      return;
    }

    setFormError(null);
    deleteMutation.mutate(
      hasPassword ? { password } : { confirmation: confirmation.trim() },
      {
        onSuccess: () => {
          router.replace("/(auth)/login");
        },
        onError: (e: unknown) =>
          setFormError(getErrorMessage(e, hasPassword ? "Incorrect password." : "Confirmation failed.")),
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
          <View style={{ flex: 1 }}>
            <Text style={[styles.headerTitle, { color: colors.danger }]}>Delete Account</Text>
            <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
              This cannot be undone
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => router.back()}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            accessibilityRole="button"
            accessibilityLabel="Close modal"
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
          <View
            style={[
              styles.warnBanner,
              { backgroundColor: `${colors.danger}12`, borderColor: `${colors.danger}45` },
            ]}
          >
            <AlertTriangle size={16} color={colors.danger} />
            <Text style={[styles.warnText, { color: colors.textPrimary }]}>
              Deleting your account permanently erases your profile, accounts, transactions,
              budgets, goals and debts. You will be signed out on all devices.
            </Text>
          </View>

          {formError ? (
            <View
              style={[
                styles.errorBanner,
                { backgroundColor: `${colors.danger}15`, borderColor: `${colors.danger}40` },
              ]}
            >
              <Text style={[styles.errorText, { color: colors.danger }]}>{formError}</Text>
            </View>
          ) : null}

          {hasPassword ? (
            <Input
              label="Confirm Password"
              placeholder="Enter your password"
              secureTextEntry={!showPassword}
              value={password}
              onChangeText={(t) => { setPassword(t); setFormError(null); }}
              autoCapitalize="none"
              rightAccessory={
                <TouchableOpacity
                  onPress={() => setShowPassword((v) => !v)}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  accessibilityRole="button"
                  accessibilityLabel="Show password"
                >
                  {showPassword
                    ? <EyeOff size={17} color={colors.textMuted} />
                    : <Eye size={17} color={colors.textMuted} />}
                </TouchableOpacity>
              }
            />
          ) : (
            <Input
              label="Type DELETE to confirm"
              placeholder="DELETE"
              value={confirmation}
              onChangeText={(t) => { setConfirmation(t); setFormError(null); }}
              autoCapitalize="characters"
            />
          )}

          <Button
            title="Delete Forever"
            variant="danger"
            icon={<Trash2 size={14} color={colors.danger} />}
            onPress={handleDelete}
            loading={deleteMutation.isPending}
            style={{ marginTop: 8 }}
          />
          <Button title="Keep My Account" variant="outline" onPress={() => router.back()} />
        </ScrollView>
      </KeyboardAvoidingView>
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  headerTitle: {
    ...typography.heading.md,
    fontSize: 18,
    fontWeight: "700",
  },
  headerSubtitle: {
    ...typography.body.xs,
    fontSize: 12,
    marginTop: 2,
  },
  form: { padding: 20 },
  warnBanner: {
    flexDirection: "row",
    gap: 10,
    alignItems: "flex-start",
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginBottom: 14,
  },
  warnText: {
    ...typography.body.sm,
    fontSize: 12,
    lineHeight: 18,
    flex: 1,
  },
  errorBanner: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    marginBottom: 14,
  },
  errorText: {
    ...typography.body.xs,
    fontSize: 12,
    textAlign: "center",
  },
});
