import { useState, useEffect, useCallback, useMemo } from 'react';
import { useQuery, UseQueryOptions } from '@tanstack/react-query';
import { 
  vendorsApi, 
  Vendor, 
  CreateVendorRequest, 
  UpdateVendorRequest, 
  VendorsSearchParams,
  VendorStats 
} from '../../../../api/vendorsApi';

// Hook for fetching vendors with search and filtering
export const useVendors = (params?: VendorsSearchParams) => {
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState({
    current_page: 1,
    total_pages: 1,
    total_items: 0,
    items_per_page: 10
  });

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

  const fetchVendors = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await vendorsApi.getVendors(stableParams);
      if (response.data.success) {
        setVendors(response.data.data);
        setPagination(response.data.pagination || {
          current_page: 1,
          total_pages: 1,
          total_items: 0,
          items_per_page: 10
        });
      } else {
        setError(response.data.message || 'Failed to fetch vendors');
      }
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to fetch vendors');
    } finally {
      setLoading(false);
    }
  }, [stableParams]);

  useEffect(() => {
    fetchVendors();
  }, [fetchVendors]);

  return {
    vendors,
    loading,
    error,
    pagination,
    refetch: fetchVendors
  };
};

// Hook for vendor operations (create, update, delete)
export const useVendorOperations = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createVendor = async (vendorData: CreateVendorRequest) => {
    try {
      setLoading(true);
      setError(null);
      const response = await vendorsApi.createVendor(vendorData);
      return response.data;
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to create vendor');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const updateVendor = async (id: string, updateData: UpdateVendorRequest) => {
    try {
      setLoading(true);
      setError(null);
      const response = await vendorsApi.updateVendor(id, updateData);
      return response.data;
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to update vendor');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const deleteVendor = async (id: string) => {
    try {
      setLoading(true);
      setError(null);
      const response = await vendorsApi.deleteVendor(id);
      return response.data;
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to delete vendor');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    createVendor,
    updateVendor,
    deleteVendor,
    loading,
    error
  };
};

// Hook for vendor statistics
export const useVendorStats = () => {
  const queryOptions: UseQueryOptions<VendorStats, Error> = {
    queryKey: ['vendor-stats'] as const,
    queryFn: async (): Promise<VendorStats> => {
      const response = await vendorsApi.getVendorStats();
      if (response.data.success) {
        return response.data.data;
      } else {
        throw new Error(response.data.message || 'Failed to fetch vendor statistics');
      }
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
  };

  const {
    data: stats,
    isLoading: loading,
    error: queryError,
    refetch,
  } = useQuery(queryOptions);

  const error = queryError ? (queryError instanceof Error ? queryError.message : 'Failed to fetch vendor statistics') : null;

  return {
    stats: stats || null,
    loading,
    error,
    refetch,
  };
};

// Hook for getting a single vendor by ID
export const useVendor = (id: string) => {
  const [vendor, setVendor] = useState<Vendor | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchVendor = useCallback(async () => {
    if (!id) return;
    
    try {
      setLoading(true);
      setError(null);
      const response = await vendorsApi.getVendorById(id);
      if (response.data.success) {
        setVendor(response.data.data);
      } else {
        setError(response.data.message || 'Failed to fetch vendor');
      }
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to fetch vendor');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchVendor();
  }, [fetchVendor]);

  return {
    vendor,
    loading,
    error,
    refetch: fetchVendor
  };
};

// Hook for vendors by type
export const useVendorsByType = (type: 'taking return' | 'not taking return') => {
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchVendorsByType = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await vendorsApi.getVendorsByType(type);
      if (response.data.success) {
        setVendors(response.data.data);
      } else {
        setError(response.data.message || 'Failed to fetch vendors by type');
      }
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to fetch vendors by type');
    } finally {
      setLoading(false);
    }
  }, [type]);

  useEffect(() => {
    fetchVendorsByType();
  }, [fetchVendorsByType]);

  return {
    vendors,
    loading,
    error,
    refetch: fetchVendorsByType
  };
};

// Hook for searching vendors
export const useVendorSearch = (searchTerm: string, params?: Omit<VendorsSearchParams, 'search'>) => {
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const searchVendors = useCallback(async () => {
    if (!searchTerm.trim()) {
      setVendors([]);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const response = await vendorsApi.getVendors({ ...params, search: searchTerm });
      if (response.data.success) {
        setVendors(response.data.data);
      } else {
        setError(response.data.message || 'Search failed');
      }
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Search failed');
    } finally {
      setLoading(false);
    }
  }, [searchTerm, params]);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      searchVendors();
    }, 300); // Debounce search

    return () => clearTimeout(timeoutId);
  }, [searchTerm, searchVendors]);

  return {
    vendors,
    loading,
    error,
    search: searchVendors
  };
};
