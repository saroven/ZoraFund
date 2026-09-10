import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, type Schemas } from '../client';
import { useAuthStore } from '../../store/authStore';

export const PROFILE_KEY = ['profile'] as const;

export function useProfile() {
  const updateUser = useAuthStore((s) => s.updateUser);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  return useQuery({
    queryKey: PROFILE_KEY,
    queryFn: async () => {
      const response = await api.getProfile();
      const raw = response.data as any;
      const userObj = raw?.user || raw?.profile || raw;
      if (userObj && typeof userObj === 'object' && (userObj.name || userObj.email)) {
        updateUser(userObj);
      }
      return userObj as Schemas['UserResource'];
    },
    enabled: isAuthenticated,
    staleTime: 1000 * 60 * 5,
  });
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  const updateUser = useAuthStore((s) => s.updateUser);

  return useMutation({
    mutationFn: (payload: Schemas['UpdateProfileRequest']) => api.updateProfile(payload),
    onSuccess: async (res) => {
      const raw = res.data as any;
      const updated = raw?.user || raw?.profile || raw;
      if (updated && typeof updated === 'object') {
        updateUser(updated);
      }
      qc.invalidateQueries({ queryKey: PROFILE_KEY });
    },
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (payload: { current_password: string; password: string; password_confirmation: string }) =>
      api.changePassword(payload),
  });
}
