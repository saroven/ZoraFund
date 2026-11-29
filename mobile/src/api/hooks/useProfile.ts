import { useMutation } from '@tanstack/react-query';
import { api, type Schemas } from '../client';
import { useAuthStore } from '../../store/authStore';
import { extractUser } from '../../utils/extractUser';

// Reading the live profile: use `useAuthStore((s) => s.user)` directly.
// authStore.refreshProfile() is the one path that fetches and writes it
// (called on app init and after email verification) — a separate query
// here would just be a second fetch of the same endpoint racing the first.

export function useUpdateProfile() {
  const updateUser = useAuthStore((s) => s.updateUser);

  return useMutation({
    mutationFn: (payload: Schemas['UpdateProfileRequest']) => api.updateProfile(payload),
    onSuccess: async (res) => {
      const updated = extractUser(res.data);
      if (updated) {
        updateUser(updated);
      }
    },
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (payload: { current_password?: string; password: string; password_confirmation: string }) =>
      api.changePassword(payload),
  });
}

export function useUploadAvatar() {
  const updateUser = useAuthStore((s) => s.updateUser);

  return useMutation({
    mutationFn: ({ uri, filename, mimeType }: { uri: string; filename: string; mimeType: string }) =>
      api.uploadAvatar(uri, filename, mimeType),
    onSuccess: async (res) => {
      const updated = extractUser(res.data);
      if (updated) {
        updateUser(updated);
      }
    },
  });
}

export function useRemoveAvatar() {
  const updateUser = useAuthStore((s) => s.updateUser);

  return useMutation({
    mutationFn: () => api.removeAvatar(),
    onSuccess: async (res) => {
      const updated = extractUser(res.data);
      if (updated) {
        updateUser(updated);
      } else {
        updateUser({ avatar_url: null });
      }
    },
  });
}
