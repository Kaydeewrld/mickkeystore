import { useState, useEffect, useCallback, useMemo } from 'react';
import { superAdminApi, FinancialAnalytics } from '../api/superAdminApi';

export interface UseFinancialAnalyticsParams {
  branch?: string;
  period?: 'week' | 'month' | 'quarter' | 'year' | 'custom';
  start_date?: string;
  end_date?: string;
}

export interface UseFinancialAnalyticsReturn {
  data: FinancialAnalytics | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  clearError: () => void;
}

export const useFinancialAnalytics = (params?: UseFinancialAnalyticsParams): UseFinancialAnalyticsReturn => {
  const [data, setData] = useState<FinancialAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Create a stable reference for params to prevent infinite loops
  const stableParams = useMemo(() => {
    if (!params) return undefined;
    
    const cleanParams: UseFinancialAnalyticsParams = {};
    if (params.branch !== undefined) cleanParams.branch = params.branch;
    if (params.period !== undefined) cleanParams.period = params.period;
    if (params.start_date !== undefined) cleanParams.start_date = params.start_date;
    if (params.end_date !== undefined) cleanParams.end_date = params.end_date;
    
    return cleanParams;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params?.branch, params?.period, params?.start_date, params?.end_date]);

  const fetchAnalytics = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await superAdminApi.getFinancialAnalytics(stableParams);
      
      if (response.data && response.data.success && response.data.data) {
        setData(response.data.data);
      } else {
        setError('Failed to fetch financial analytics');
      }
    } catch (err: unknown) {
      console.error('Error fetching financial analytics:', err);
      setError((err as { response?: { data?: { message?: string } } }).response?.data?.message || 'Failed to load financial data');
    } finally {
      setLoading(false);
    }
  }, [stableParams]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  return {
    data,
    loading,
    error,
    refetch: fetchAnalytics,
    clearError,
  };
};
