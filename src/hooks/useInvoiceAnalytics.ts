import { useState, useEffect, useCallback, useMemo } from 'react';
import { invoicesApi, InvoiceStats } from '../api/invoicesApi';

export interface UseInvoiceAnalyticsParams {
  branch?: string;
  start_date?: string;
  end_date?: string;
}

export interface InvoiceAnalyticsData extends InvoiceStats {}

export interface UseInvoiceAnalyticsReturn {
  data: InvoiceAnalyticsData | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  clearError: () => void;
}

export const useInvoiceAnalytics = (params?: UseInvoiceAnalyticsParams): UseInvoiceAnalyticsReturn => {
  const [data, setData] = useState<InvoiceAnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Create a stable reference for params to prevent infinite loops
  const stableParams = useMemo(() => {
    if (!params) return undefined;
    
    const cleanParams: UseInvoiceAnalyticsParams = {};
    if (params.branch !== undefined) cleanParams.branch = params.branch;
    if (params.start_date !== undefined) cleanParams.start_date = params.start_date;
    if (params.end_date !== undefined) cleanParams.end_date = params.end_date;
    
    return cleanParams;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params?.branch, params?.start_date, params?.end_date]);

  const fetchAnalytics = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await invoicesApi.getInvoiceStats(stableParams);
      
      if (response.data && response.data.success && response.data.data) {
        const invoiceStats = response.data.data;
        setData(invoiceStats);
      } else {
        setError('Failed to fetch invoice analytics');
      }
    } catch (err: unknown) {
      console.error('Error fetching invoice analytics:', err);
      setError((err as { response?: { data?: { message?: string } } }).response?.data?.message || 'Failed to load invoice data');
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
