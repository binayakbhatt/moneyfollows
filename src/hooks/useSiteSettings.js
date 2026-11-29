/**
 * TanStack Query hook for Admin-configurable Site Settings (Display Ads & Social Media Links).
 */
import { useQuery } from '@tanstack/react-query';
import { DEFAULT_SITE_SETTINGS, fetchSiteSettings } from '@/services/api';

export function useSiteSettings() {
  const query = useQuery({
    queryKey: ['site-settings'],
    queryFn: fetchSiteSettings,
    placeholderData: DEFAULT_SITE_SETTINGS,
    staleTime: 5 * 60 * 1000,
  });

  return {
    settings: query.data || DEFAULT_SITE_SETTINGS,
    isLoading: query.isLoading,
    refetch: query.refetch,
  };
}
