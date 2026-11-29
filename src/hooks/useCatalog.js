/**
 * TanStack Query hook for the published scheme catalog.
 */
import { useQuery } from '@tanstack/react-query';
import { FALLBACK_CATALOG } from '@/config/fallbackCatalog';
import { fetchPublishedCatalog } from '@/services/api';

export function useCatalog() {
  const query = useQuery({
    queryKey: ['published-catalog'],
    queryFn: fetchPublishedCatalog,
    placeholderData: FALLBACK_CATALOG,
    staleTime: 5 * 60 * 1000,
  });

  return {
    catalog: query.data || FALLBACK_CATALOG,
    isLoading: query.isLoading,
    refetch: query.refetch,
  };
}
