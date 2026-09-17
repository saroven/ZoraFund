import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, type Schemas } from '../client';
import { useAuthStore, type User } from '../../store/authStore';

export const PROFILE_KEY = ['profile'] as const;

interface UserContainer {
  user?: unknown;
  profile?: unknown;
}

function extractUser(raw: unknown): Partial<User> | null {
  const candidate =
    raw && typeof raw === 'object' && ('user' in raw || 'profile' in raw)
      ? ((raw as UserContainer).user ?? (raw as UserContainer).profile)
      : raw;
  return candidate && typeof candidate === 'object' ? (candidate as Partial<User>) : null;
}

export function useProfile() {
  const updateUser = useAuthStore((s) => s.updateUser);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  return useQuery({
    queryKey: PROFILE_KEY,
    queryFn: async () => {
      const response = await api.getProfile();
      const userObj = extractUser(response.data);
      if (userObj && (userObj.name || userObj.email)) {
        updateUser(userObj);
      }
      return userObj as Schemas['UserResource'] | null;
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
      const updated = extractUser(res.data);
      if (updated) {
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
