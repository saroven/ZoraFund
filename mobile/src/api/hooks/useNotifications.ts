import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, type NotificationRule, type RegisterDevicePayload } from '../client';
import { useAuthStore } from '../../store/authStore';
import {
  deleteNotification as repoDelete,
  listNotifications,
  markAllNotificationsRead as repoMarkAll,
  markNotificationRead as repoMarkRead,
} from '../../db/repos/notificationRepo';
import { runSync } from '../../sync/engine';

const PAGE_SIZE = 20;

export function useNotifications(page = 1) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  return useQuery({
    queryKey: ['notifications', page],
    queryFn: async () => {
      const rows = await listNotifications();
      const start = (page - 1) * PAGE_SIZE;
      const notifications = rows.slice(start, start + PAGE_SIZE).map((r) => {
        const parsed = (typeof r.data === 'string' ? safeJson(r.data) : r.data) as
          | Record<string, string | number | boolean | null>
          | null;
        return {
          id: r.id,
          type: r.type,
          notifiable_type: r.notifiable_type,
          notifiable_id: r.notifiable_id,
          data: parsed ?? {},
          read_at: r.read_at ? new Date(r.read_at).toISOString() : null,
          created_at: new Date(r.client_updated_at).toISOString(),
        };
      });
      const unread_count = rows.filter((r) => r.read_at == null).length;
      return {
        notifications,
        unread_count,
        pagination: {
          current_page: page,
          per_page: PAGE_SIZE,
          total: rows.length,
          has_more: start + PAGE_SIZE < rows.length,
        },
      };
    },
    enabled: isAuthenticated,
    staleTime: 0,
  });
}

function safeJson(v: string): unknown { try { return JSON.parse(v); } catch { return null; } }

// Rules stay server-owned (delivery configuration, not user records).
export function useNotificationRules() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  return useQuery({
    queryKey: ['notification-rules'],
    queryFn: async () => {
      const response = await api.getNotificationRules();
      const rules = response.data?.rules;
      return Array.isArray(rules) ? rules : [];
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
    onError: (_err, _newRules, context) => {
      if (context?.previousRules) {
        queryClient.setQueryData(['notification-rules'], context.previousRules);
      }
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['notification-rules'] }),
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
    mutationFn: async (id: string) => {
      await repoMarkRead(id);
      void runSync();
      return { id };
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      await repoMarkAll();
      void runSync();
      return { success: true };
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });
}

export function useDeleteNotification() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await repoDelete(id);
      void runSync();
      return { id };
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });
}

export function useTestPushNotification() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.sendTestPushNotification(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });
}
