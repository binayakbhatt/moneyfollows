/**
 * TanStack Query hook for Admin-built Custom Strategies.
 */
import { useQuery } from '@tanstack/react-query';
import { fetchCustomStrategies } from '@/services/api';

export function useCustomStrategies(includeInactive = false) {
  const query = useQuery({
    queryKey: ['custom-strategies', includeInactive ? 'admin' : 'public'],
    queryFn: () => fetchCustomStrategies(includeInactive),
    placeholderData: [],
    staleTime: 5 * 60 * 1000,
  });

  return {
    customStrategies: query.data || [],
    isLoading: query.isLoading,
    refetch: query.refetch,
  };
}
