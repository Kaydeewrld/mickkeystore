import { useState, useEffect, useCallback, useMemo } from 'react';
import { superAdminApi, InventorySalesAnalytics } from '../api/superAdminApi';
import { frontdeskApi } from '../api/frontdeskApi';

export interface UseSalesAnalyticsParams {
  branch?: string;
  month?: string;
  year?: string;
}

export interface TodaySalesData {
  dateRange: any;
  branch: string;
  totalSales: {
    amount: number;
    percentageChange: number;
  }
  totalOrders: {
    count: number;
    percentageChange: number;
  }
  productsSold: {
    count: number;
    percentageChange: number;
  }
  newCustomers: {
    count: number;
    percentageChange: number;
  }
  summary: {
    totalSalesAmount: number;
    totalOrdersCount: number;
    productsSoldQuantity: number;
    newCustomersCount: number;
  }
}

export interface UseSalesAnalyticsReturn {
  data: InventorySalesAnalytics | null;
  todaySales: TodaySalesData | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  clearError: () => void;
}

export const useSalesAnalytics = (params?: UseSalesAnalyticsParams): UseSalesAnalyticsReturn => {
  const [data, setData] = useState<InventorySalesAnalytics | null>(null);
  const [todaySales, setTodaySales] = useState<TodaySalesData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Create a stable reference for params to prevent infinite loops
  const stableParams = useMemo(() => {
    if (!params) return undefined;

    const cleanParams: UseSalesAnalyticsParams = {};
    if (params.branch !== undefined) cleanParams.branch = params.branch;
    if (params.month !== undefined) cleanParams.month = params.month;
    if (params.year !== undefined) cleanParams.year = params.year;

    return cleanParams;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params?.branch, params?.month, params?.year]);

  const fetchAnalytics = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch both main analytics and today's sales data in parallel
      const [analyticsResponse, todaySalesResponse] = await Promise.all([
        superAdminApi.getInventorySalesAnalytics(stableParams),
        frontdeskApi.getTodaySales({ branch: stableParams?.branch })
      ]);

      if (analyticsResponse.data && analyticsResponse.data.success && analyticsResponse.data.data) {
        setData(analyticsResponse.data.data);
      } else {
        setError('Failed to fetch sales analytics');
      }

      if (todaySalesResponse.data && (todaySalesResponse.data as any).success && (todaySalesResponse.data as any).data) {
        setTodaySales((todaySalesResponse.data as any).data as TodaySalesData);
      } else {
        // If today's sales fails but main analytics works, we don't necessarily want to show an error for the whole page
        console.warn('Failed to fetch today sales data');
      }
    } catch (err: unknown) {
      console.error('Error fetching sales analytics:', err);
      setError((err as { response?: { data?: { message?: string } } }).response?.data?.message || 'Failed to load sales data');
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
    todaySales,
    loading,
    error,
    refetch: fetchAnalytics,
    clearError,
  };
};
