import React, { useState } from "react";
import {
  View, Text, ScrollView, StyleSheet,
  TouchableOpacity, KeyboardAvoidingView, Platform,
  Modal, Pressable, ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { X, ChevronDown, Check, Camera, Globe } from "lucide-react-native";
import * as ImagePicker from "expo-image-picker";
import { Image } from "expo-image";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { useUpdateProfile, useUploadAvatar, useRemoveAvatar } from "../../src/api/hooks/useProfile";
import { getErrorMessage } from "../../src/utils/errorMessage";
import { useAuthStore } from "../../src/store/authStore";
import { Input } from "../../src/components/ui/Input";
import { Button } from "../../src/components/ui/Button";
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { useTheme } from '../../src/theme/useTheme';
import { radii } from "../../src/theme/tokens";
import { useToastStore } from "../../src/store/toastStore";
import { getCurrencyConfig, getGroupedCurrencies } from "../../src/utils/currency";
import { getGroupedTimezones } from "../../src/utils/timezones";

const GROUPED_CURRENCIES = getGroupedCurrencies();
const REGION_ORDER = ['South Asia', 'Americas', 'Europe', 'East & Southeast Asia', 'Middle East', 'Africa', 'Oceania'];
const GROUPED_TIMEZONES = getGroupedTimezones();
const TZ_REGION_ORDER = Object.keys(GROUPED_TIMEZONES).sort();

export default function EditProfileModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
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
  const [pickerVisible, setPickerVisible] = useState(false);
  const [tzPickerVisible, setTzPickerVisible] = useState(false);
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
            <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Edit Profile</Text>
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

        <Text style={[styles.label, { color: colors.textSecondary }]}>Timezone</Text>
        <TouchableOpacity
          style={[styles.currencyTrigger, { backgroundColor: colors.surface, borderColor: colors.borderSubtle, borderWidth: 1 }]}
          onPress={() => setTzPickerVisible(true)}
          activeOpacity={0.8}
        >
          <View style={styles.currencyTriggerLeft}>
            <Globe size={20} color={colors.primary} />
            <View>
              <Text style={[styles.currencyCode, { color: colors.textPrimary }]}>{timezone.split('/').pop()?.replace(/_/g, ' ')}</Text>
              <Text style={[styles.currencyName, { color: colors.textMuted }]}>{timezone}</Text>
            </View>
          </View>
          <ChevronDown size={16} color={colors.primary} />
        </TouchableOpacity>

        <Modal transparent visible={tzPickerVisible} animationType="fade" onRequestClose={() => setTzPickerVisible(false)}>
          <Pressable style={[styles.pickerOverlay, { backgroundColor: 'rgba(9,13,22,0.85)' }]} onPress={() => setTzPickerVisible(false)}>
            <Pressable style={[styles.pickerCard, { paddingBottom: insets.bottom + 16, backgroundColor: colors.surface, borderColor: colors.borderSubtle, borderTopWidth: 1 }]} onStartShouldSetResponder={() => true}>
              <View style={[styles.pickerHeader, { borderBottomColor: colors.borderSubtle, borderBottomWidth: 1 }]}>
                <Text style={[styles.pickerTitle, { color: colors.textSecondary }]}>Select timezone</Text>
                <TouchableOpacity
                  onPress={() => setTzPickerVisible(false)}
                  hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                  accessibilityRole="button"
                  accessibilityLabel="Close timezone picker"
                >
                  <X size={20} color={colors.textMuted} />
                </TouchableOpacity>
              </View>
              <ScrollView style={{ maxHeight: 440 }} showsVerticalScrollIndicator={false}>
                {TZ_REGION_ORDER.map((region) => (
                  <View key={region}>
                    <Text style={[styles.regionHeader, { color: colors.textMuted }]}>{region}</Text>
                    {GROUPED_TIMEZONES[region].map((tz) => {
                      const isSelected = timezone === tz.id;
                      return (
                        <TouchableOpacity
                          key={tz.id}
                          style={[styles.pickerItem, isSelected && { backgroundColor: `${colors.primary}15` }]}
                          onPress={() => { setTimezone(tz.id); setTzPickerVisible(false); }}
                        >
                          <View style={styles.pickerItemLeft}>
                            <Text style={[styles.pickerCode, { color: colors.textPrimary }, isSelected && { color: colors.primary }]}>{tz.label}</Text>
                            <Text style={[styles.pickerItemName, { color: colors.textMuted }]}>{tz.offsetLabel}</Text>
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
