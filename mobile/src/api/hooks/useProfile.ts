import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, type Schemas } from '../client';
import { useAuthStore } from '../../store/authStore';

export const PROFILE_KEY = ['profile'] as const;

export function useProfile() {
  return useQuery({
    queryKey: PROFILE_KEY,
    queryFn: () => api.getProfile(),
    select: (res) => res.data,
  });
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  const setSession = useAuthStore((s) => s.setSession);
  const token = useAuthStore((s) => s.token);

  return useMutation({
    mutationFn: (payload: Schemas['UpdateProfileRequest']) => api.updateProfile(payload),
    onSuccess: async (res) => {
      if (res.data && token) {
        await setSession(token, res.data as any);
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
