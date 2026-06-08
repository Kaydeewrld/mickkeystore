import { useMemo, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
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

export const useFinancialAnalytics = (
  params?: UseFinancialAnalyticsParams
): UseFinancialAnalyticsReturn => {
  const queryParams = useMemo(() => {
    if (!params) return undefined;

    const cleanParams: UseFinancialAnalyticsParams = {};
    if (params.branch) cleanParams.branch = params.branch;
    if (params.period) cleanParams.period = params.period;
    if (params.start_date) cleanParams.start_date = params.start_date;
    if (params.end_date) cleanParams.end_date = params.end_date;

    return Object.keys(cleanParams).length > 0 ? cleanParams : undefined;
  }, [params?.branch, params?.period, params?.start_date, params?.end_date]);

  const {
    data,
    isLoading,
    isFetching,
    error: queryError,
    refetch: queryRefetch,
  } = useQuery({
    queryKey: ['financialAnalytics', queryParams] as const,
    queryFn: async (): Promise<FinancialAnalytics> => {
      const response = await superAdminApi.getFinancialAnalytics(queryParams);

      if (response.data?.success && response.data.data) {
        return response.data.data;
      }

      throw new Error('Failed to fetch financial analytics');
    },
    staleTime: 0,
  });

  const refetch = useCallback(async () => {
    await queryRefetch();
  }, [queryRefetch]);

  const clearError = useCallback(() => {
    // Errors clear automatically on the next successful refetch.
  }, []);

  const error = queryError
    ? queryError instanceof Error
      ? queryError.message
      : (
          queryError as { response?: { data?: { message?: string } } }
        ).response?.data?.message || 'Failed to load financial data'
    : null;

  return {
    data: data ?? null,
    loading: isLoading || isFetching,
    error,
    refetch,
    clearError,
  };
};
