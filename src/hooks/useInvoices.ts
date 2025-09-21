import { useState, useEffect, useCallback, useMemo } from 'react';
import { invoicesApi } from '../api/invoicesApi';
import type {
  Invoice,
  CreateInvoiceRequest,
  UpdateInvoiceRequest,
  InvoiceSearchParams,
  InvoiceStats,
  UpdateStatusRequest
} from '../api/invoicesApi';

// ===== INVOICE HOOKS =====

export const useInvoices = (params?: InvoiceSearchParams) => {
  const [data, setData] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState<{
    current_page: number;
    total_pages: number;
    total_items: number;
    items_per_page: number;
  } | null>(null);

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

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await invoicesApi.getInvoices(stableParams);
      setData(response.data.data);
      setPagination(response.data.pagination);
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to fetch invoices');
    } finally {
      setLoading(false);
    }
  }, [stableParams]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const createInvoice = useCallback(async (invoiceData: CreateInvoiceRequest) => {
    try {
      const response = await invoicesApi.createInvoice(invoiceData);
      await fetchData(); // Refresh the list
      return response.data;
    } catch (err: unknown) {
      throw new Error((err as { message?: string }).message || 'Failed to create invoice');
    }
  }, [fetchData]);

  const updateInvoice = useCallback(async (id: string, updateData: UpdateInvoiceRequest) => {
    try {
      const response = await invoicesApi.updateInvoice(id, updateData);
      await fetchData(); // Refresh the list
      return response.data;
    } catch (err: unknown) {
      throw new Error((err as { message?: string }).message || 'Failed to update invoice');
    }
  }, [fetchData]);

  const deleteInvoice = useCallback(async (id: string) => {
    try {
      await invoicesApi.deleteInvoice(id);
      await fetchData(); // Refresh the list
    } catch (err: unknown) {
      throw new Error((err as { message?: string }).message || 'Failed to delete invoice');
    }
  }, [fetchData]);

  const updateStatus = useCallback(async (id: string, status: UpdateStatusRequest['status']) => {
    try {
      await invoicesApi.updateInvoiceStatus(id, { status });
      await fetchData(); // Refresh the list
    } catch (err: unknown) {
      throw new Error((err as { message?: string }).message || 'Failed to update invoice status');
    }
  }, [fetchData]);

  return {
    data,
    loading,
    error,
    pagination,
    refetch: fetchData,
    createInvoice,
    updateInvoice,
    deleteInvoice,
    updateStatus
  };
};

export const useInvoice = (id: string) => {
  const [data, setData] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    if (!id) return;
    
    setLoading(true);
    setError(null);
    try {
      const response = await invoicesApi.getInvoiceById(id);
      setData(response.data.data);
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to fetch invoice');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, loading, error, refetch: fetchData };
};

export const useInvoiceByReceipt = (receipt: string) => {
  const [data, setData] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    if (!receipt) return;
    
    setLoading(true);
    setError(null);
    try {
      const response = await invoicesApi.getInvoiceByReceipt(receipt);
      setData(response.data.data);
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to fetch invoice');
    } finally {
      setLoading(false);
    }
  }, [receipt]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, loading, error, refetch: fetchData };
};

export const useInvoiceStats = (params?: {
  start_date?: string;
  end_date?: string;
  branch?: string;
}) => {
  const [data, setData] = useState<InvoiceStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await invoicesApi.getInvoiceStats(stableParams);
      setData(response.data.data);
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to fetch invoice stats');
    } finally {
      setLoading(false);
    }
  }, [stableParams]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, loading, error, refetch: fetchData };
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

// Quick action hooks
export const useInvoiceActions = () => {
  const markAsPaid = useCallback(async (id: string) => {
    try {
      await invoicesApi.markAsPaid(id);
    } catch (err: unknown) {
      throw new Error((err as { message?: string }).message || 'Failed to mark invoice as paid');
    }
  }, []);

  const markAsUnpaid = useCallback(async (id: string) => {
    try {
      await invoicesApi.markAsUnpaid(id);
    } catch (err: unknown) {
      throw new Error((err as { message?: string }).message || 'Failed to mark invoice as unpaid');
    }
  }, []);

  const cancelInvoice = useCallback(async (id: string) => {
    try {
      await invoicesApi.cancelInvoice(id);
    } catch (err: unknown) {
      throw new Error((err as { message?: string }).message || 'Failed to cancel invoice');
    }
  }, []);

  return {
    markAsPaid,
    markAsUnpaid,
    cancelInvoice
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
  useInvoiceActions
};

export default invoiceHooks;
