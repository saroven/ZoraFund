import { useQuery } from '@tanstack/react-query';
import { api, type HealthDiagnosticsResponse } from '../client';
import { useAuthStore } from '../../store/authStore';

export function useHealthDiagnostics() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  return useQuery({
    queryKey: ['health-score-diagnostics'],
    queryFn: async (): Promise<HealthDiagnosticsResponse> => {
      const response = await api.getHealthDiagnostics();
      const wrapped = response as unknown as { data?: HealthDiagnosticsResponse };
      return wrapped?.data ?? response;
    },
    enabled: isAuthenticated,
  });
}

export function useHealthScore() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  return useQuery({
    queryKey: ['health-score'],
    queryFn: async () => {
      const response = await api.getHealthScore();
      return response.data;
    },
    enabled: isAuthenticated,
  });
}
