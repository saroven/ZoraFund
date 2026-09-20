import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../../store/authStore';
import {
  deleteInsight as repoDelete,
  listInsights,
  markAllInsightsRead as repoMarkAll,
  markInsightRead as repoMarkRead,
} from '../../db/repos/insightRepo';
import { runSync } from '../../sync/engine';

function safeJson(v: string): unknown { try { return JSON.parse(v); } catch { return null; } }

export function useInsights() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const userId = useAuthStore((state) => state.user?.id) ?? '';

  return useQuery({
    queryKey: ['insights', userId],
    queryFn: async () => {
      const rows = await listInsights(userId);
      const insights = rows.map((r) => ({
        ...r,
        data: (typeof r.data === 'string' ? safeJson(r.data) : r.data) as Record<string, unknown> | null,
        is_read: r.is_read === 1,
        is_actionable: r.is_actionable === 1,
        title: r.title ?? '',
        // Legacy field name kept for screens that call it "message".
        message: r.description ?? '',
        severity: r.severity ?? 'info',
        created_at: new Date(r.client_updated_at).toISOString(),
      }));
      const unread = insights.filter((i) => !i.is_read).length;
      const actionable = insights.filter((i) => i.is_actionable).length;
      const bySeverity = insights.reduce<Record<string, number>>((acc, i) => {
        const key = (i.severity as string) ?? 'info';
        acc[key] = (acc[key] ?? 0) + 1;
        return acc;
      }, {});
      return {
        insights,
        summary: {
          total: insights.length,
          unread,
          actionable,
          critical: bySeverity.critical ?? 0,
          warning: bySeverity.warning ?? 0,
          info: bySeverity.info ?? 0,
          by_severity: bySeverity,
        },
      };
    },
    enabled: isAuthenticated && Boolean(userId),
    staleTime: 0,
  });
}

export function useMarkInsightRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await repoMarkRead(id);
      void runSync();
      return { id };
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['insights'] }),
  });
}

export function useMarkAllInsightsRead() {
  const queryClient = useQueryClient();
  const userId = useAuthStore((state) => state.user?.id) ?? '';
  return useMutation({
    mutationFn: async () => {
      await repoMarkAll(userId);
      void runSync();
      return { success: true };
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['insights'] }),
  });
}

export function useDeleteInsight() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await repoDelete(id);
      void runSync();
      return { id };
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['insights'] }),
  });
}
