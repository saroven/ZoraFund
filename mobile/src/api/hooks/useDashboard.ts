import { useQuery } from '@tanstack/react-query';
import { api, type DashboardData } from '../client';
import { useAuthStore } from '../../store/authStore';

export function useDashboard() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  return useQuery({
    queryKey: ['dashboard'],
    queryFn: async (): Promise<DashboardData | null> => {
      const response = await api.getDashboard();
      const raw = response.data as any;
      if (!raw) return null;
      return {
        ...raw,
        monthly_income: raw.monthly_income ?? raw.monthly_totals?.income ?? 0,
        monthly_expenses: raw.monthly_expenses ?? raw.monthly_totals?.expense ?? 0,
      } as DashboardData;
    },
    enabled: isAuthenticated,
    staleTime: 1000 * 30, // 30 seconds
    refetchOnWindowFocus: true,
  });
}
