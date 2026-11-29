import { useState } from 'react';
import {
  View, Text, StyleSheet,
  TouchableOpacity, KeyboardAvoidingView, Platform, ScrollView,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { X, Eye, EyeOff } from "lucide-react-native";
import { useChangePassword } from "../../src/api/hooks/useProfile";
import { useAuthStore } from "../../src/store/authStore";
import { getErrorMessage } from "../../src/utils/errorMessage";
import { Input } from "../../src/components/ui/Input";
import { Button } from "../../src/components/ui/Button";
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { useTheme } from '../../src/theme/useTheme';
import { useTranslation } from '../../src/store/languageStore';
import { typography } from "../../src/theme/typography";
import { useToastStore } from "../../src/store/toastStore";

function strengthScore(pw: string): number {
  let s = 0;
  if (pw.length >= 8) s += 1;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s += 1;
  if (/\d/.test(pw)) s += 1;
  if (/[^A-Za-z0-9]/.test(pw)) s += 1;
  return s;
}

const STRENGTH_LABEL = ["Too weak", "Weak", "Fair", "Good", "Strong"];

export default function ChangePasswordModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const changeMutation = useChangePassword();
  const updateUser = useAuthStore((s) => s.updateUser);
  const hasPassword = useAuthStore((s) => s.user?.has_password ?? true);
  const { colors } = useTheme();
  const { t } = useTranslation();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const score = strengthScore(newPassword);
  const mismatch = confirmPassword.length > 0 && newPassword !== confirmPassword;

  const eyeButton = (visible: boolean, onToggle: () => void, label: string) => (
    <TouchableOpacity
      onPress={onToggle}
      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      {visible
        ? <EyeOff size={17} color={colors.textMuted} />
        : <Eye size={17} color={colors.textMuted} />}
    </TouchableOpacity>
  );

  const handleSubmit = () => {
    setFormError(null);
    if (hasPassword && !currentPassword) {
      setFormError("Enter your current password.");
      return;
    }
    if (newPassword.length < 8) {
      setFormError("New password must be at least 8 characters.");
      return;
    }
    if (mismatch || !confirmPassword) {
      setFormError("New passwords do not match.");
      return;
    }
    if (hasPassword && newPassword === currentPassword) {
      setFormError("New password must be different from the current one.");
      return;
    }

    changeMutation.mutate(
      {
        ...(hasPassword ? { current_password: currentPassword } : {}),
        password: newPassword,
        password_confirmation: confirmPassword,
      },
      {
        onSuccess: () => {
          updateUser({ has_password: true });
          useToastStore.getState().showToast({
            type: "success",
            title: hasPassword ? "Password Changed" : "Password Set",
            message: hasPassword
              ? "Your password has been updated successfully."
              : "Your account password has been set.",
          });
          router.back();
        },
        onError: (e: unknown) =>
          setFormError(getErrorMessage(e, "Incorrect current password.")),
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
            <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
              {hasPassword ? t('utility.changePasswordTitle') : 'Set Account Password'}
            </Text>
            <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
              {hasPassword
                ? 'Your current password confirms it is really you'
                : 'Add a password so you can also sign in with email'}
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

          {hasPassword && (
            <Input
              label="Current Password"
              placeholder="Enter current password"
              secureTextEntry={!showCurrent}
              value={currentPassword}
              onChangeText={(t) => { setCurrentPassword(t); setFormError(null); }}
              autoCapitalize="none"
              rightAccessory={eyeButton(showCurrent, () => setShowCurrent((v) => !v), "Show current password")}
            />
          )}
          <Input
            label="New Password"
            placeholder="At least 8 characters"
            secureTextEntry={!showNew}
            value={newPassword}
            onChangeText={(t) => { setNewPassword(t); setFormError(null); }}
            autoCapitalize="none"
            rightAccessory={eyeButton(showNew, () => setShowNew((v) => !v), "Show new password")}
          />

          {newPassword.length > 0 && (
            <View style={styles.meterRow}>
              {[0, 1, 2, 3].map((i) => (
                <View
                  key={i}
                  style={[
                    styles.meterBar,
                    {
                      backgroundColor:
                        i < score
                          ? score <= 1
                            ? colors.danger
                            : score === 2
                              ? colors.warning
                              : colors.primary
                          : colors.borderStrong,
                    },
                  ]}
                />
              ))}
              <Text style={[styles.meterLabel, { color: colors.textMuted }]}>
                {STRENGTH_LABEL[score]}
              </Text>
            </View>
          )}

          <Input
            label="Confirm New Password"
            placeholder="Repeat new password"
            secureTextEntry={!showConfirm}
            value={confirmPassword}
            onChangeText={(t) => { setConfirmPassword(t); setFormError(null); }}
            autoCapitalize="none"
            error={mismatch ? "Passwords do not match." : null}
            rightAccessory={eyeButton(showConfirm, () => setShowConfirm((v) => !v), "Show password confirmation")}
          />

          <Button
            title={t('utility.updatePasswordBtn')}
            onPress={handleSubmit}
            loading={changeMutation.isPending}
            style={{ marginTop: 8 }}
          />
          <Button title={t('common.cancel')} variant="outline" onPress={() => router.back()} />

          <Text style={[styles.footnote, { color: colors.textMuted }]}>
            Use a unique password you do not reuse anywhere else.
          </Text>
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
  meterRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: -6,
    marginBottom: 14,
  },
  meterBar: {
    flex: 1,
    height: 4,
    borderRadius: 2,
  },
  meterLabel: {
    ...typography.body.xs,
    fontSize: 11,
    marginLeft: 4,
  },
  footnote: {
    ...typography.body.xs,
    fontSize: 11,
    textAlign: "center",
    marginTop: 18,
    lineHeight: 16,
  },
});
