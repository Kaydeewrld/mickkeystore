import { useMemo } from 'react';
import { useQuery, useMutation, useQueryClient, UseQueryOptions } from '@tanstack/react-query';
import { invoicesApi } from '../api/invoicesApi';
import type {
  Invoice,
  CreateInvoiceRequest,
  UpdateInvoiceRequest,
  InvoiceSearchParams,
  UpdateStatusRequest,
  InvoiceStats,
  InvoicesResponse
} from '../api/invoicesApi';

// ===== INVOICE HOOKS =====

export const useInvoices = (params?: InvoiceSearchParams) => {
  // Create a stable reference for params to prevent infinite loops
  const stableParams = useMemo(() => {
    if (!params) return undefined;
    
    const cleanParams: InvoiceSearchParams = {};
    if (params.page !== undefined) cleanParams.page = params.page;
    if (params.limit !== undefined) cleanParams.limit = params.limit;
    if (params.search !== undefined && params.search.trim()) cleanParams.search = params.search.trim();
    if (params.status !== undefined) cleanParams.status = params.status;
    if (params.invoice_type !== undefined) cleanParams.invoice_type = params.invoice_type;
    if (params.branch !== undefined) cleanParams.branch = params.branch;
    if (params.start_date !== undefined) cleanParams.start_date = params.start_date;
    if (params.end_date !== undefined) cleanParams.end_date = params.end_date;
    
    return cleanParams;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    params?.page,
    params?.limit,
    params?.search,
    params?.status,
    params?.invoice_type,
    params?.branch,
    params?.start_date,
    params?.end_date
  ]);

  const queryOptions: UseQueryOptions<InvoicesResponse, Error> = {
    queryKey: ['invoices', stableParams] as const,
    queryFn: async (): Promise<InvoicesResponse> => {
      const response = await invoicesApi.getInvoices(stableParams);
      if (response.data && response.data.success) {
        return response.data;
      } else {
        throw new Error(response.data?.message || 'Failed to fetch invoices');
      }
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
    cacheTime: 1000 * 60 * 10, // 10 minutes (v4 uses cacheTime, not gcTime)
  };

  const {
    data: invoiceData,
    isLoading,
    error: queryError,
    refetch: queryRefetch,
  } = useQuery(queryOptions);

  const error = queryError ? (queryError instanceof Error ? queryError.message : 'Failed to fetch invoices') : null;

  return {
    data: invoiceData?.data || [],
    loading: isLoading,
    error,
    pagination: invoiceData?.pagination || null,
    refetch: async () => { await queryRefetch(); },
  };
};

export const useInvoice = (id?: string) => {
  const queryOptions: UseQueryOptions<Invoice, Error> = {
    queryKey: ['invoice', id] as const,
    queryFn: async (): Promise<Invoice> => {
      if (!id) throw new Error('Invoice ID is required');
      const response = await invoicesApi.getInvoiceById(id);
      if (response.data && response.data.success) {
        return response.data.data;
      } else {
        throw new Error(response.data?.message || 'Failed to fetch invoice');
      }
    },
    enabled: !!id,
    staleTime: 1000 * 60 * 5, // 5 minutes
    cacheTime: 1000 * 60 * 10, // 10 minutes (v4 uses cacheTime, not gcTime)
  };

  const {
    data,
    isLoading,
    error: queryError,
    refetch: queryRefetch,
  } = useQuery(queryOptions);

  const error = queryError ? (queryError instanceof Error ? queryError.message : 'Failed to fetch invoice') : null;

  return {
    data: data || null,
    loading: isLoading,
    error,
    refetch: async () => { await queryRefetch(); },
  };
};

export const useInvoiceByReceipt = (receipt?: string) => {
  const queryOptions: UseQueryOptions<Invoice, Error> = {
    queryKey: ['invoice-receipt', receipt] as const,
    queryFn: async (): Promise<Invoice> => {
      if (!receipt) throw new Error('Receipt number is required');
      const response = await invoicesApi.getInvoiceByReceipt(receipt);
      if (response.data && response.data.success) {
        return response.data.data;
      } else {
        throw new Error(response.data?.message || 'Failed to fetch invoice');
      }
    },
    enabled: !!receipt,
    staleTime: 1000 * 60 * 5, // 5 minutes
    cacheTime: 1000 * 60 * 10, // 10 minutes (v4 uses cacheTime, not gcTime)
  };

  const {
    data,
    isLoading,
    error: queryError,
    refetch: queryRefetch,
  } = useQuery(queryOptions);

  const error = queryError ? (queryError instanceof Error ? queryError.message : 'Failed to fetch invoice') : null;

  return {
    data: data || null,
    loading: isLoading,
    error,
    refetch: async () => { await queryRefetch(); },
  };
};

export const useInvoiceStats = (params?: {
  start_date?: string;
  end_date?: string;
  branch?: string;
}) => {
  // Create a stable reference for params to prevent infinite loops
  const stableParams = useMemo(() => {
    if (!params) return undefined;
    
    const cleanParams: typeof params = {};
    if (params.start_date !== undefined) cleanParams.start_date = params.start_date;
    if (params.end_date !== undefined) cleanParams.end_date = params.end_date;
    if (params.branch !== undefined) cleanParams.branch = params.branch;
    
    return cleanParams;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params?.start_date, params?.end_date, params?.branch]);
  const queryOptions: UseQueryOptions<InvoiceStats, Error> = {
    queryKey: ['invoice-stats', stableParams] as const,
    queryFn: async (): Promise<InvoiceStats> => {
      const response = await invoicesApi.getInvoiceStats(stableParams);
      if (response.data && response.data.success) {
        return response.data.data;
      } else {
        throw new Error(response.data?.message || 'Failed to fetch invoice stats');
      }
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
    cacheTime: 1000 * 60 * 10, // 10 minutes (v4 uses cacheTime, not gcTime)
  };

  const {
    data,
    isLoading,
    error: queryError,
    refetch: queryRefetch,
  } = useQuery(queryOptions);

  const error = queryError ? (queryError instanceof Error ? queryError.message : 'Failed to fetch invoice stats') : null;

  return {
    data: data || null,
    loading: isLoading,
    error,
    refetch: async () => { await queryRefetch(); },
  };
};

// Invoice Operations using useMutation
export const useInvoiceOperations = () => {
  const queryClient = useQueryClient();

  const createMutation = useMutation({
    mutationFn: async (invoiceData: CreateInvoiceRequest) => {
      const response = await invoicesApi.createInvoice(invoiceData);
      return response.data;
    },
    onSuccess: () => {
      // Invalidate and refetch
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      queryClient.invalidateQueries({ queryKey: ['invoice-stats'] });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateInvoiceRequest }) => {
      const response = await invoicesApi.updateInvoice(id, data);
      return response.data;
    },
    onSuccess: (_, variables) => {
      // Invalidate and refetch
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      queryClient.invalidateQueries({ queryKey: ['invoice', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['invoice-stats'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await invoicesApi.deleteInvoice(id);
    },
    onSuccess: (_, id) => {
      // Invalidate and refetch
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      queryClient.invalidateQueries({ queryKey: ['invoice', id] });
      queryClient.invalidateQueries({ queryKey: ['invoice-stats'] });
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: UpdateStatusRequest['status'] }) => {
      await invoicesApi.updateInvoiceStatus(id, { status });
    },
    onSuccess: (_, variables) => {
      // Invalidate and refetch
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      queryClient.invalidateQueries({ queryKey: ['invoice', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['invoice-stats'] });
    },
  });

  return {
    createInvoice: createMutation.mutateAsync,
    updateInvoice: updateMutation.mutateAsync,
    deleteInvoice: deleteMutation.mutateAsync,
    updateStatus: updateStatusMutation.mutateAsync,
    loading: createMutation.isPending || updateMutation.isPending || deleteMutation.isPending || updateStatusMutation.isPending,
    error: createMutation.error || updateMutation.error || deleteMutation.error || updateStatusMutation.error,
  };
};

// Specialized hooks for common operations
export const useInvoicesByType = (type: 'sales' | 'repair' | 'service' | 'rental' | 'consultation', params?: Omit<InvoiceSearchParams, 'invoice_type'>) => {
  return useInvoices({ ...params, invoice_type: type });
};

export const useInvoicesByStatus = (status: 'paid' | 'unpaid' | 'overdue' | 'cancelled', params?: Omit<InvoiceSearchParams, 'status'>) => {
  return useInvoices({ ...params, status });
};

export const useUnpaidInvoices = (params?: Omit<InvoiceSearchParams, 'status'>) => {
  return useInvoicesByStatus('unpaid', params);
};

export const useOverdueInvoices = (params?: Omit<InvoiceSearchParams, 'status'>) => {
  return useInvoicesByStatus('overdue', params);
};

// Quick action hooks using mutations
export const useInvoiceActions = () => {
  const queryClient = useQueryClient();

  const markAsPaidMutation = useMutation({
    mutationFn: async (id: string) => {
      await invoicesApi.markAsPaid(id);
    },
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      queryClient.invalidateQueries({ queryKey: ['invoice', id] });
      queryClient.invalidateQueries({ queryKey: ['invoice-stats'] });
    },
  });

  const markAsUnpaidMutation = useMutation({
    mutationFn: async (id: string) => {
      await invoicesApi.markAsUnpaid(id);
    },
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      queryClient.invalidateQueries({ queryKey: ['invoice', id] });
      queryClient.invalidateQueries({ queryKey: ['invoice-stats'] });
    },
  });

  const cancelInvoiceMutation = useMutation({
    mutationFn: async (id: string) => {
      await invoicesApi.cancelInvoice(id);
    },
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      queryClient.invalidateQueries({ queryKey: ['invoice', id] });
      queryClient.invalidateQueries({ queryKey: ['invoice-stats'] });
    },
  });

  return {
    markAsPaid: markAsPaidMutation.mutateAsync,
    markAsUnpaid: markAsUnpaidMutation.mutateAsync,
    cancelInvoice: cancelInvoiceMutation.mutateAsync,
    loading: markAsPaidMutation.isPending || markAsUnpaidMutation.isPending || cancelInvoiceMutation.isPending,
    error: markAsPaidMutation.error || markAsUnpaidMutation.error || cancelInvoiceMutation.error,
  };
};

const invoiceHooks = {
  useInvoices,
  useInvoice,
  useInvoiceByReceipt,
  useInvoiceStats,
  useInvoicesByType,
  useInvoicesByStatus,
  useUnpaidInvoices,
  useOverdueInvoices,
  useInvoiceOperations,
  useInvoiceActions
};

export default invoiceHooks;
