import { useState, useEffect, useCallback, useMemo } from 'react';
import { superAdminApi, BarGraphData } from '../api/superAdminApi';

export interface UseDailyRevenueAnalyticsParams {
  branch?: string;
  month?: string;
  year?: string;
}

export interface UseDailyRevenueAnalyticsReturn {
  data: {
    barGraphData: BarGraphData[];
  } | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  clearError: () => void;
}

export const useDailyRevenueAnalytics = (
  params?: UseDailyRevenueAnalyticsParams
): UseDailyRevenueAnalyticsReturn => {
  const [data, setData] = useState<{ barGraphData: BarGraphData[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const stableParams = useMemo(() => {
    if (!params) return undefined;
    const clean: UseDailyRevenueAnalyticsParams = {};
    if (params.branch !== undefined) clean.branch = params.branch;
    if (params.month !== undefined) clean.month = params.month;
    if (params.year !== undefined) clean.year = params.year;
    return clean;
  }, [params?.branch, params?.month, params?.year]);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const now = new Date();
      const response = await superAdminApi.getBusinessAnalytics({
        branch: stableParams?.branch,
        month: stableParams?.month ?? String(now.getMonth() + 1),
        year: stableParams?.year ?? String(now.getFullYear()),
      });

      if (response.data?.success && response.data.data) {
        setData({
          barGraphData: response.data.data.barGraphData || [],
        });
      } else {
        setError('Failed to fetch revenue chart data');
      }
    } catch (err: unknown) {
      console.error('Error fetching daily revenue analytics:', err);
      setError(
        (err as { response?: { data?: { message?: string } } }).response?.data
          ?.message || 'Failed to load revenue chart data'
      );
    } finally {
      setLoading(false);
    }
  }, [stableParams]);

  const clearError = useCallback(() => setError(null), []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, loading, error, refetch: fetchData, clearError };
};
