import { useQuery } from '@tanstack/react-query';
import { api, type DashboardData } from '../client';
import { useAuthStore } from '../../store/authStore';

export function useDashboard() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  return useQuery({
    queryKey: ['dashboard'],
    queryFn: async (): Promise<DashboardData | null> => {
      const response = await api.getDashboard();
      return (response.data as DashboardData) ?? null;
    },
    enabled: isAuthenticated,
    staleTime: 1000 * 30,
    refetchOnWindowFocus: true,
  });
}
