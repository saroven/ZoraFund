import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api, type Schemas } from '../client';
import { useAuthStore } from '../../store/authStore';
import { registerDeviceToken } from '../../utils/notifications';
import { clearQueryCache } from '../../utils/queryPersister';

export function useLogin() {
  const queryClient = useQueryClient();
  const setSession = useAuthStore((state) => state.setSession);

  return useMutation({
    mutationFn: (payload: Schemas['LoginRequest']) => api.login(payload),
    onSuccess: async (res) => {
      if (res.data?.token && res.data?.user) {
        const state = useAuthStore.getState();
        const shouldBind = state.isGuest || state.hasOrphanedData;
        await setSession(res.data.token, res.data.user);
        if (shouldBind) {
          await useAuthStore.getState().markPendingBind(res.data.user.id);
        }
        void queryClient.invalidateQueries({ refetchType: 'active' });
        registerDeviceToken().catch(() => {});
      }
    },
  });
}

export function useGoogleLogin() {
  const queryClient = useQueryClient();
  const setSession = useAuthStore((state) => state.setSession);

  return useMutation({
    mutationFn: (payload: {
      id_token: string;
      device_name?: string;
      currency?: string;
      timezone?: string;
      locale?: string;
    }) => api.googleLogin(payload),
    onSuccess: async (res) => {
      if (res.data?.token && res.data?.user) {
        const state = useAuthStore.getState();
        const shouldBind = state.isGuest || state.hasOrphanedData;
        await setSession(res.data.token, res.data.user);
        if (shouldBind) {
          await useAuthStore.getState().markPendingBind(res.data.user.id);
        }
        void queryClient.invalidateQueries({ refetchType: 'active' });
        registerDeviceToken().catch(() => {});
      }
    },
  });
}

export function useRegister() {
  const queryClient = useQueryClient();
  const setSession = useAuthStore((state) => state.setSession);

  return useMutation({
    mutationFn: (payload: Schemas['RegisterRequest']) => api.register(payload),
    onSuccess: async (res) => {
      if (res.data?.token && res.data?.user) {
        const wasGuest = useAuthStore.getState().isGuest;
        await setSession(res.data.token, res.data.user);
        // Sync routes require a verified account: defer the guest-data
        // bind until verification completes (see _layout pending-bind).
        if (wasGuest) {
          await useAuthStore.getState().markPendingBind(res.data.user.id);
        }
        void queryClient.invalidateQueries({ refetchType: 'active' });
        registerDeviceToken().catch(() => {});
      }
    },
  });
}

export function useVerifyEmail() {
  const queryClient = useQueryClient();
  const updateUser = useAuthStore((state) => state.updateUser);

  return useMutation({
    mutationFn: (code: string) => api.verifyEmail(code),
    onSuccess: (res) => {
      if (res.data) {
        updateUser(res.data);
        void queryClient.invalidateQueries({ queryKey: ['profile'], refetchType: 'active' });
      }
    },
  });
}

export function useResendVerification() {
  return useMutation({
    mutationFn: () => api.resendVerificationEmail(),
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  const logout = useAuthStore((state) => state.logout);

  return useMutation({
    mutationFn: () => api.logout().catch(() => {}),
    onSettled: async () => {
      await logout();
      queryClient.clear();
      await clearQueryCache().catch(() => {});
    },
  });
}

export function useForgotPassword() {
  return useMutation({
    mutationFn: (payload: Schemas['ForgotPasswordRequest']) => api.forgotPassword(payload),
  });
}

export function useResetPassword() {
  const queryClient = useQueryClient();
  const setSession = useAuthStore((state) => state.setSession);

  return useMutation({
    mutationFn: (payload: Schemas['ResetPasswordRequest']) => api.resetPassword(payload),
    onSuccess: async (res) => {
      if (res.data?.token && res.data?.user) {
        const state = useAuthStore.getState();
        const shouldBind = state.isGuest || state.hasOrphanedData;
        await setSession(res.data.token, res.data.user);
        if (shouldBind) {
          await useAuthStore.getState().markPendingBind(res.data.user.id);
        }
        void queryClient.invalidateQueries({ refetchType: 'active' });
        registerDeviceToken().catch(() => {});
      }
    },
  });
}

export function useDeleteAccount() {
  const queryClient = useQueryClient();
  const logout = useAuthStore((state) => state.logout);

  return useMutation({
    mutationFn: (credential: string | { password?: string; confirmation?: string }) =>
      api.deleteAccount(credential),
    onSuccess: async () => {
      await logout();
      queryClient.clear();
      await clearQueryCache().catch(() => {});
    },
  });
}
