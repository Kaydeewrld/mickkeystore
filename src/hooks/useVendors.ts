import { useState, useEffect, useCallback, useMemo } from 'react';
import { vendorsApi } from '../api/vendorsApi';
import type {
  Vendor,
  CreateVendorRequest,
  UpdateVendorRequest,
  VendorStats,
  VendorsSearchParams
} from '../api/vendorsApi';

// ===== VENDOR HOOKS =====

export const useVendors = (params?: VendorsSearchParams) => {
  const [data, setData] = useState<Vendor[]>([]);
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
    
    const cleanParams: VendorsSearchParams = {};
    if (params.page !== undefined) cleanParams.page = params.page;
    if (params.limit !== undefined) cleanParams.limit = params.limit;
    if (params.search !== undefined && params.search.trim()) cleanParams.search = params.search.trim();
    if (params.type !== undefined) cleanParams.type = params.type;
    
    return cleanParams;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    params?.page,
    params?.limit,
    params?.search,
    params?.type
  ]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await vendorsApi.getVendors(stableParams);
      setData(response.data.data);
      setPagination(response.data.pagination || { current_page: 1, total_pages: 1, total_items: 0, items_per_page: 10 });
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to fetch vendors');
    } finally {
      setLoading(false);
    }
  }, [stableParams]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const createVendor = useCallback(async (vendorData: CreateVendorRequest) => {
    try {
      const response = await vendorsApi.createVendor(vendorData);
      await fetchData(); // Refresh the list
      return response.data;
    } catch (err: unknown) {
      throw new Error((err as { message?: string }).message || 'Failed to create vendor');
    }
  }, [fetchData]);

  const updateVendor = useCallback(async (id: string, updateData: UpdateVendorRequest) => {
    try {
      const response = await vendorsApi.updateVendor(id, updateData);
      await fetchData(); // Refresh the list
      return response.data;
    } catch (err: unknown) {
      throw new Error((err as { message?: string }).message || 'Failed to update vendor');
    }
  }, [fetchData]);

  const deleteVendor = useCallback(async (id: string) => {
    try {
      await vendorsApi.deleteVendor(id);
      await fetchData(); // Refresh the list
    } catch (err: unknown) {
      throw new Error((err as { message?: string }).message || 'Failed to delete vendor');
    }
  }, [fetchData]);

  return {
    data,
    loading,
    error,
    pagination,
    refetch: fetchData,
    createVendor,
    updateVendor,
    deleteVendor
  };
};

export const useVendor = (id: string) => {
  const [data, setData] = useState<Vendor | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    if (!id) return;
    
    setLoading(true);
    setError(null);
    try {
      const response = await vendorsApi.getVendorById(id);
      setData(response.data.data);
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to fetch vendor');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, loading, error, refetch: fetchData };
};

export const useVendorStats = () => {
  const [data, setData] = useState<VendorStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await vendorsApi.getVendorStats();
      setData(response.data.data);
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to fetch vendor stats');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, loading, error, refetch: fetchData };
};

export const useVendorsByType = (type: 'not taking return' | 'taking return') => {
  const [data, setData] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await vendorsApi.getVendorsByType(type);
      setData(response.data.data);
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to fetch vendors by type');
    } finally {
      setLoading(false);
    }
  }, [type]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, loading, error, refetch: fetchData };
};

const vendorHooks = {
  useVendors,
  useVendor,
  useVendorStats,
  useVendorsByType
};

export default vendorHooks;
