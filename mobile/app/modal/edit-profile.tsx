import React from 'react';
import { useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet,
  TouchableOpacity, KeyboardAvoidingView, Platform,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { X, Camera } from "lucide-react-native";
import * as ImagePicker from "expo-image-picker";
import { Image } from "expo-image";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { useUpdateProfile, useUploadAvatar, useRemoveAvatar } from "../../src/api/hooks/useProfile";
import { getErrorMessage } from "../../src/utils/errorMessage";
import { useAuthStore } from "../../src/store/authStore";
import { Input } from "../../src/components/ui/Input";
import { Button } from "../../src/components/ui/Button";
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { SearchableDropdown, type SearchableDropdownOption } from "../../src/components/ui/SearchableDropdown";
import { useTheme } from '../../src/theme/useTheme';
import { useTranslation } from '../../src/store/languageStore';
import { radii } from "../../src/theme/tokens";
import { useToastStore } from "../../src/store/toastStore";
import { getGroupedCurrencies } from "../../src/utils/currency";
import { getGroupedTimezones } from "../../src/utils/timezones";

const CURRENCY_REGION_ORDER = ['South Asia', 'Americas', 'Europe', 'East & Southeast Asia', 'Middle East', 'Africa', 'Oceania'];
const CURRENCY_OPTIONS: SearchableDropdownOption[] = (() => {
  const grouped = getGroupedCurrencies();
  return CURRENCY_REGION_ORDER.filter((r) => grouped[r]).flatMap((region) =>
    grouped[region].map((cfg) => ({ id: cfg.code, label: cfg.code, sublabel: cfg.name, symbol: cfg.symbol, group: region }))
  );
})();

const TIMEZONE_OPTIONS: SearchableDropdownOption[] = (() => {
  const grouped = getGroupedTimezones();
  return Object.keys(grouped).sort().flatMap((region) =>
    grouped[region].map((tz) => ({ id: tz.id, label: tz.label, sublabel: tz.offsetLabel, group: region }))
  );
})();

export default function EditProfileModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const updateMutation = useUpdateProfile();
  const uploadAvatarMutation = useUploadAvatar();
  const removeAvatarMutation = useRemoveAvatar();
  const avatarUrl = user?.avatar_url ?? null;
  const photoBusy = uploadAvatarMutation.isPending || removeAvatarMutation.isPending;

  const handlePickPhoto = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        useToastStore.getState().showToast({
          type: "error",
          title: "Permission Required",
          message: "Photo library permission is required to choose a profile photo.",
        });
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (res.canceled || !res.assets?.[0]?.uri) return;
      const asset = res.assets[0];
      let uri = asset.uri;
      let filename = asset.fileName || "avatar.jpg";
      let mimeType = asset.mimeType || "image/jpeg";
      if (Platform.OS !== "web") {
        try {
          const rendered = await ImageManipulator.manipulate(asset.uri)
            .resize({ width: 512 })
            .renderAsync();
          const saved = await rendered.saveAsync({ compress: 0.85, format: SaveFormat.JPEG });
          uri = saved.uri;
          filename = "avatar.jpg";
          mimeType = "image/jpeg";
        } catch {
          uri = asset.uri;
        }
      }
      uploadAvatarMutation.mutate(
        { uri, filename, mimeType },
        {
          onSuccess: () =>
            useToastStore.getState().showToast({
              type: "success",
              title: "Photo Updated",
              message: "Profile photo updated.",
            }),
          onError: (e: unknown) =>
            useToastStore.getState().showToast({
              type: "error",
              title: "Upload Failed",
              message: getErrorMessage(e, "Could not upload photo."),
            }),
        }
      );
    } catch (e: unknown) {
      useToastStore.getState().showToast({
        type: "error",
        title: "Upload Failed",
        message: getErrorMessage(e, "Could not upload photo."),
      });
    }
  };

  const handlePhotoPress = () => {
    useToastStore.getState().showConfirm({
      title: "Profile Photo",
      message: "Choose a new photo or remove the current one.",
      confirmText: "Choose Photo",
      cancelText: "Cancel",
      onConfirm: () => {
        void handlePickPhoto();
      },
      options: [
        {
          text: "Choose from Photo Library",
          onPress: () => {
            void handlePickPhoto();
          },
        },
        ...(avatarUrl
          ? [
            {
              text: "Remove Photo",
              style: "destructive" as const,
              onPress: () => {
                removeAvatarMutation.mutate(undefined, {
                  onSuccess: () =>
                    useToastStore.getState().showToast({
                      type: "info",
                      title: "Photo Removed",
                      message: "Profile photo removed.",
                    }),
                  onError: (e: unknown) =>
                    useToastStore.getState().showToast({
                      type: "error",
                      title: "Remove Failed",
                      message: getErrorMessage(e, "Could not remove photo."),
                    }),
                });
              },
            },
          ]
          : []),
        { text: "Cancel", style: "cancel" as const },
      ],
    });
  };

  const [name, setName] = useState(user?.name ?? "");
  const [currency, setCurrency] = useState(user?.currency ?? "BDT");
  const [timezone, setTimezone] = useState(user?.timezone ?? "Asia/Dhaka");
  const [formError, setFormError] = useState<string | null>(null);

  const initials = (() => {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return '?';
    return ((parts[0][0] ?? '') + (parts.length > 1 ? (parts[parts.length - 1][0] ?? '') : '')).toUpperCase();
  })();

  React.useEffect(() => {
    if (user) {
      if (user.name) setName(user.name);
      if (user.currency) setCurrency(user.currency);
      if (user.timezone) setTimezone(user.timezone);
    }
  }, [user?.name, user?.currency, user?.timezone]);

  const handleSubmit = () => {
    if (!name.trim()) {
      setFormError("Name is required.");
      return;
    }
    updateMutation.mutate(
      { name: name.trim(), currency, timezone },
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
          <View style={{ flex: 1 }}>
            <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>{t('utility.editProfileTitle')}</Text>
            <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
              Name, currency & account details
            </Text>
          </View>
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
          <TouchableOpacity
            style={[styles.avatarPreview, { backgroundColor: `${colors.primary}15`, borderColor: `${colors.primary}40` }]}
            onPress={handlePhotoPress}
            disabled={photoBusy}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Change profile photo"
          >
            {avatarUrl ? (
              <Image source={{ uri: avatarUrl }} style={styles.avatarImage} contentFit="cover" />
            ) : (
              <Text style={[styles.avatarInitials, { color: colors.primary }]}>{initials}</Text>
            )}
            <View style={[styles.avatarBadge, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
              <Camera size={12} color={colors.textSecondary} />
            </View>
            {photoBusy && (
              <View style={styles.avatarLoading}>
                <ActivityIndicator size="small" color={colors.primary} />
              </View>
            )}
          </TouchableOpacity>
          {formError ? (
            <View style={[styles.errorBanner, { backgroundColor: `${colors.danger}15`, borderColor: `${colors.danger}40` }]}>
              <Text style={[styles.errorText, { color: colors.danger }]}>{formError}</Text>
            </View>
          ) : null}
          <Input
            label="Full Name"
            placeholder="Your name"
            value={name}
            onChangeText={(t) => { setName(t); setFormError(null); }}
          />

          <SearchableDropdown
            label="Preferred Currency"
            value={currency}
            options={CURRENCY_OPTIONS}
            onChange={setCurrency}
            modalTitle="Select currency"
            searchPlaceholder="Search currency..."
            groupOrder={CURRENCY_REGION_ORDER}
          />

          <SearchableDropdown
            label="Timezone"
            value={timezone}
            options={TIMEZONE_OPTIONS}
            onChange={setTimezone}
            modalTitle="Select timezone"
            searchPlaceholder="Search city or region..."
          />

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
  headerSubtitle: { fontSize: 12, marginTop: 2 },
  avatarPreview: {
    width: 64, height: 64, borderRadius: 32,
    borderWidth: 1, alignItems: "center", justifyContent: "center",
    alignSelf: "center", marginBottom: 16,
  },
  avatarInitials: { fontSize: 20, fontWeight: "700" },
  avatarImage: { width: 62, height: 62, borderRadius: 31 },
  avatarBadge: {
    position: "absolute", right: -2, bottom: -2,
    width: 22, height: 22, borderRadius: 11,
    borderWidth: 1, alignItems: "center", justifyContent: "center",
  },
  avatarLoading: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 31,
    backgroundColor: "rgba(0,0,0,0.45)",
    alignItems: "center", justifyContent: "center",
  },
  errorBanner: {
    borderWidth: 1, borderRadius: radii.sm,
    paddingHorizontal: 12, paddingVertical: 10, marginBottom: 14,
  },
  errorText: { fontSize: 12, textAlign: "center" },
  form: { padding: 20, paddingBottom: 60 },
  label: { fontSize: 13, fontWeight: "600", marginBottom: 8, marginTop: 4 },
  // Readonly
  readonlyField: { borderWidth: 1, borderRadius: radii.sharp, padding: 14, marginBottom: 12 },
  readonlyLabel: { fontSize: 11, marginBottom: 2 },
  readonlyValue: { fontSize: 15, fontWeight: "600" },
});
