import { useMemo } from 'react';
import { useQuery, UseQueryOptions } from '@tanstack/react-query';
import { superAdminApi, FinancialAnalytics, InventorySalesAnalytics, BusinessAnalytics, YearlyFinancialAnalytics, CashFlowAnalytics } from '../../../../api/superAdminApi';

// Custom hook for dashboard analytics
export const useDashboardAnalytics = (params?: {
  branch?: string;
  days?: number;
  month?: string;
  year?: string;
}) => {
  // Create a stable reference for params to prevent infinite loops
  const stableParams = useMemo(() => {
    if (!params) return undefined;
    
    // Create a new object with only defined values to ensure consistent comparison
    const cleanParams: typeof params = {};
    if (params.branch !== undefined) cleanParams.branch = params.branch;
    if (params.days !== undefined) cleanParams.days = params.days;
    if (params.month !== undefined) cleanParams.month = params.month;
    if (params.year !== undefined) cleanParams.year = params.year;
    
    return cleanParams;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params?.branch, params?.days, params?.month, params?.year]);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['dashboard-analytics', stableParams],
    queryFn: async () => {
      const response = await superAdminApi.getDashboardAnalytics(stableParams);
      if (response.data.success) {
        return response.data.data;
      } else {
        throw new Error(response.data.message || 'Failed to fetch dashboard analytics');
      }
    },
    enabled: true,
  });

  return { 
    data: data || null, 
    loading: isLoading, 
    error: error instanceof Error ? error.message : error ? String(error) : null, 
    refetch 
  };
};

// Custom hook for financial analytics
export const useFinancialAnalytics = (params?: {
  branch?: string;
  period?: 'week' | 'month' | 'quarter' | 'year';
  start_date?: string;
  end_date?: string;
}) => {
  // Create a stable reference for params to prevent infinite loops
  const stableParams = useMemo(() => {
    if (!params) return undefined;
    
    const cleanParams: typeof params = {};
    if (params.branch !== undefined) cleanParams.branch = params.branch;
    if (params.period !== undefined) cleanParams.period = params.period;
    if (params.start_date !== undefined) cleanParams.start_date = params.start_date;
    if (params.end_date !== undefined) cleanParams.end_date = params.end_date;
    
    return cleanParams;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params?.branch, params?.period, params?.start_date, params?.end_date]);

  const queryOptions: UseQueryOptions<FinancialAnalytics, Error> = {
    queryKey: ['financial-analytics', stableParams] as const,
    queryFn: async (): Promise<FinancialAnalytics> => {
      const response = await superAdminApi.getFinancialAnalytics(stableParams);
      if (response.data.success) {
        return response.data.data;
      } else {
        throw new Error(response.data.message || 'Failed to fetch financial analytics');
      }
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
    cacheTime: 1000 * 60 * 10, // 10 minutes
  };

  const { data, isLoading, error: queryError, refetch } = useQuery(queryOptions);

  return { 
    data: data || null, 
    loading: isLoading, 
    error: queryError instanceof Error ? queryError.message : queryError ? String(queryError) : null, 
    refetch: async () => { await refetch(); }
  };
};

// Custom hook for inventory and sales analytics
export const useInventorySalesAnalytics = (params?: {
  branch?: string;
  month?: string;
  year?: string;
  start_date?: string;
  end_date?: string;
}) => {
  // Create a stable reference for params to prevent infinite loops
  const stableParams = useMemo(() => {
    if (!params) return undefined;
    
    const cleanParams: typeof params = {};
    if (params.branch !== undefined) cleanParams.branch = params.branch;
    if (params.month !== undefined) cleanParams.month = params.month;
    if (params.year !== undefined) cleanParams.year = params.year;
    if (params.start_date !== undefined) cleanParams.start_date = params.start_date;
    if (params.end_date !== undefined) cleanParams.end_date = params.end_date;
    
    return cleanParams;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params?.branch, params?.month, params?.year, params?.start_date, params?.end_date]);

  const queryOptions: UseQueryOptions<InventorySalesAnalytics, Error> = {
    queryKey: ['inventory-sales-analytics', stableParams] as const,
    queryFn: async (): Promise<InventorySalesAnalytics> => {
      // Convert start_date/end_date to month/year if provided, otherwise use month/year directly
      const apiParams: { branch?: string; month?: string; year?: string } = {};
      
      if (stableParams?.branch) {
        apiParams.branch = stableParams.branch;
      }
      
      if (stableParams?.start_date && stableParams?.end_date) {
        // Extract month and year from start_date (parse directly to avoid timezone issues)
        // Format: "YYYY-MM-DD"
        const [year, month] = stableParams.start_date.split('-').map(Number);
        apiParams.month = String(month);
        apiParams.year = String(year);
      } else if (stableParams?.month && stableParams?.year) {
        apiParams.month = stableParams.month;
        apiParams.year = stableParams.year;
      }
      
      const response = await superAdminApi.getInventorySalesAnalytics(apiParams);
      if (response.data.success) {
        return response.data.data;
      } else {
        throw new Error(response.data.message || 'Failed to fetch inventory sales analytics');
      }
    },
    staleTime: 1000 * 60 * 2, // 2 minutes - cache data to prevent unnecessary refetches
    gcTime: 1000 * 60 * 10, // 10 minutes (formerly cacheTime)
  };

  const { data, isLoading, error: queryError, refetch } = useQuery(queryOptions);

  return { 
    data: data || null, 
    loading: isLoading, 
    error: queryError instanceof Error ? queryError.message : queryError ? String(queryError) : null, 
    refetch: async () => { await refetch(); }
  };
};

// Custom hook for business analytics
export const useBusinessAnalytics = (params?: {
  branch?: string;
  month?: string;
  year?: string;
  product_id?: string;
}) => {
  // Create a stable reference for params to prevent infinite loops
  const stableParams = useMemo(() => {
    if (!params) return undefined;
    
    const cleanParams: typeof params = {};
    if (params.branch !== undefined) cleanParams.branch = params.branch;
    if (params.month !== undefined) cleanParams.month = params.month;
    if (params.year !== undefined) cleanParams.year = params.year;
    if (params.product_id !== undefined) cleanParams.product_id = params.product_id;
    
    return cleanParams;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params?.branch, params?.month, params?.year, params?.product_id]);

  const queryOptions: UseQueryOptions<BusinessAnalytics, Error> = {
    queryKey: ['business-analytics', stableParams] as const,
    queryFn: async (): Promise<BusinessAnalytics> => {
      const response = await superAdminApi.getBusinessAnalytics(stableParams);
      if (response.data.success) {
        return response.data.data;
      } else {
        throw new Error(response.data.message || 'Failed to fetch business analytics');
      }
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
    cacheTime: 1000 * 60 * 10, // 10 minutes
  };

  const { data, isLoading, error: queryError, refetch } = useQuery(queryOptions);

  return { 
    data: data || null, 
    loading: isLoading, 
    error: queryError instanceof Error ? queryError.message : queryError ? String(queryError) : null, 
    refetch: async () => { await refetch(); }
  };
};

// Custom hook for yearly financial analytics
export const useYearlyFinancialAnalytics = (params?: {
  branch?: string;
  year?: string;
}) => {
  // Create a stable reference for params to prevent infinite loops
  const stableParams = useMemo(() => {
    if (!params) return undefined;
    
    const cleanParams: typeof params = {};
    if (params.branch !== undefined) cleanParams.branch = params.branch;
    if (params.year !== undefined) cleanParams.year = params.year;
    
    return cleanParams;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params?.branch, params?.year]);

  const queryOptions: UseQueryOptions<YearlyFinancialAnalytics, Error> = {
    queryKey: ['yearly-financial-analytics', stableParams] as const,
    queryFn: async (): Promise<YearlyFinancialAnalytics> => {
      const response = await superAdminApi.getYearlyFinancialAnalytics(stableParams);
      if (response.data.success) {
        return response.data.data;
      } else {
        throw new Error(response.data.message || 'Failed to fetch yearly financial analytics');
      }
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
    cacheTime: 1000 * 60 * 10, // 10 minutes
  };

  const { data, isLoading, error: queryError, refetch } = useQuery(queryOptions);

  return { 
    data: data || null, 
    loading: isLoading, 
    error: queryError instanceof Error ? queryError.message : queryError ? String(queryError) : null, 
    refetch: async () => { await refetch(); }
  };
};

// Custom hook for cash flow analytics
export const useCashFlowAnalytics = (params?: {
  branch?: string;
  year?: string;
  month?: string;
}) => {
  // Create a stable reference for params to prevent infinite loops
  const stableParams = useMemo(() => {
    if (!params) return undefined;
    
    const cleanParams: typeof params = {};
    if (params.branch !== undefined) cleanParams.branch = params.branch;
    if (params.year !== undefined) cleanParams.year = params.year;
    if (params.month !== undefined) cleanParams.month = params.month;
    
    return cleanParams;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params?.branch, params?.year, params?.month]);

  const queryOptions: UseQueryOptions<CashFlowAnalytics, Error> = {
    queryKey: ['cash-flow-analytics', stableParams] as const,
    queryFn: async (): Promise<CashFlowAnalytics> => {
      const response = await superAdminApi.getCashFlowAnalytics(stableParams);
      if (response.data.success) {
        return response.data.data;
      } else {
        throw new Error(response.data.message || 'Failed to fetch cash flow analytics');
      }
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
    cacheTime: 1000 * 60 * 10, // 10 minutes
  };

  const { data, isLoading, error: queryError, refetch } = useQuery(queryOptions);

  return { 
    data: data || null, 
    loading: isLoading, 
    error: queryError instanceof Error ? queryError.message : queryError ? String(queryError) : null, 
    refetch: async () => { await refetch(); }
  };
};

// Utility function to format currency
export const formatCurrency = (amount: number, currency: string = 'NGN'): string => {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
};

// Utility function to format percentage
export const formatPercentage = (value: number): string => {
  return `${value >= 0 ? '+' : ''}${value.toFixed(1)}%`;
};

// Utility function to format date
export const formatDate = (dateString: string): string => {
  return new Date(dateString).toLocaleDateString('en-NG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

// Utility function to get time ago
export const getTimeAgo = (dateString: string): string => {
  const now = new Date();
  const date = new Date(dateString);
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) return 'Just now';
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} minutes ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`;
  if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 86400)} days ago`;
  return formatDate(dateString);
};
