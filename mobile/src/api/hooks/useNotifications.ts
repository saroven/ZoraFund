import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, NotificationRule, RegisterDevicePayload } from '../client';
import { useAuthStore } from '../../store/authStore';

export function useNotifications(page = 1) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  return useQuery({
    queryKey: ['notifications', page],
    queryFn: async () => {
      const response = await api.getNotifications(page);
      return response.data;
    },
    enabled: isAuthenticated,
  });
}

export function useNotificationRules() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  return useQuery({
    queryKey: ['notification-rules'],
    queryFn: async () => {
      const response = await api.getNotificationRules();
      const rawRules = (response.data as any)?.rules || response.data || [];
      return Array.isArray(rawRules) ? rawRules : [];
    },
    enabled: isAuthenticated,
  });
}

export function useUpdateNotificationRules() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (rules: NotificationRule[]) => api.updateNotificationRules(rules),
    onMutate: async (newRules) => {
      await queryClient.cancelQueries({ queryKey: ['notification-rules'] });
      const previousRules = queryClient.getQueryData<NotificationRule[]>(['notification-rules']);
      queryClient.setQueryData(['notification-rules'], newRules);
      return { previousRules };
    },
    onError: (err, newRules, context) => {
      if (context?.previousRules) {
        queryClient.setQueryData(['notification-rules'], context.previousRules);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['notification-rules'] });
    },
  });
}

export function useRegisterDevice() {
  return useMutation({
    mutationFn: (payload: RegisterDevicePayload) => api.registerDevice(payload),
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => api.markNotificationRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => api.markAllNotificationsRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useDeleteNotification() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => api.deleteNotification(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useTestPushNotification() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => api.sendTestPushNotification(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}
