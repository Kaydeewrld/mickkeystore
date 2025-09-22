import { useState, useEffect, useCallback, useMemo } from 'react';
import { repairsApi, Repair, RepairStats, UpdateRepairRequest } from '../api/repairsApi';
import { authService } from '../api/apiService';

export interface UseEngineerRepairsParams {
  status?: string;
  priorityLevel?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface UseEngineerRepairsReturn {
  repairs: Repair[];
  loading: boolean;
  error: string | null;
  pagination: {
    current_page: number;
    total_pages: number;
    total_items: number;
    items_per_page: number;
  } | null;
  refetch: () => Promise<void>;
  clearError: () => void;
}

export const useEngineerRepairs = (params?: UseEngineerRepairsParams): UseEngineerRepairsReturn => {
  const [repairs, setRepairs] = useState<Repair[]>([]);
  const [loading, setLoading] = useState(true);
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
    
    const cleanParams: UseEngineerRepairsParams = {};
    if (params.status !== undefined) cleanParams.status = params.status;
    if (params.priorityLevel !== undefined) cleanParams.priorityLevel = params.priorityLevel;
    if (params.search !== undefined) cleanParams.search = params.search;
    if (params.page !== undefined) cleanParams.page = params.page;
    if (params.limit !== undefined) cleanParams.limit = params.limit;
    
    return cleanParams;
  }, [params]);

  const fetchRepairs = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await repairsApi.getEngineerRepairs(stableParams);
      
      if (response.data && response.data.repairs) {
        setRepairs(response.data.repairs);
        setPagination(response.data.pagination || null);
      } else {
        setError('Failed to fetch repairs');
      }
    } catch (err: unknown) {
      console.error('Error fetching engineer repairs:', err);
      setError((err as { response?: { data?: { message?: string } } }).response?.data?.message || 'Failed to load repairs');
    } finally {
      setLoading(false);
    }
  }, [stableParams]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  useEffect(() => {
    fetchRepairs();
  }, [fetchRepairs]);

  return {
    repairs,
    loading,
    error,
    pagination,
    refetch: fetchRepairs,
    clearError,
  };
};

export interface UseRepairStatsReturn {
  stats: RepairStats | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  clearError: () => void;
}

export const useRepairStats = (params?: {
  start_date?: string;
  end_date?: string;
  branch?: string;
}): UseRepairStatsReturn => {
  const [stats, setStats] = useState<RepairStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Create a stable reference for params to prevent infinite loops
  const stableParams = useMemo(() => {
    if (!params) return undefined;
    
    const cleanParams: typeof params = {};
    if (params.start_date !== undefined) cleanParams.start_date = params.start_date;
    if (params.end_date !== undefined) cleanParams.end_date = params.end_date;
    if (params.branch !== undefined) cleanParams.branch = params.branch;
    
    return cleanParams;
  }, [params]);

  const fetchStats = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Get current user's ID for engineer-specific stats
      const userData = authService.getUserData();
      const engineerId = (userData?.id || userData?._id) as string | undefined;
      
      const response = await repairsApi.getRepairStats({
        ...stableParams,
        engineer: engineerId
      });
      
      if (response.data && response.data.success) {
        setStats(response.data.data);
      } else {
        setError('Failed to fetch repair statistics');
      }
    } catch (err: unknown) {
      console.error('Error fetching repair stats:', err);
      setError((err as { response?: { data?: { message?: string } } }).response?.data?.message || 'Failed to load statistics');
    } finally {
      setLoading(false);
    }
  }, [stableParams]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  return {
    stats,
    loading,
    error,
    refetch: fetchStats,
    clearError,
  };
};

export interface UseRepairDetailReturn {
  repair: Repair | null;
  loading: boolean;
  error: string | null;
  updateRepair: (updateData: UpdateRepairRequest) => Promise<boolean>;
  updateStatus: (status: string) => Promise<boolean>;
  refetch: () => Promise<void>;
  clearError: () => void;
}

export const useRepairDetail = (repairId: string | null): UseRepairDetailReturn => {
  const [repair, setRepair] = useState<Repair | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchRepair = useCallback(async () => {
    if (!repairId) return;
    
    try {
      setLoading(true);
      setError(null);
      
      const response = await repairsApi.getRepairById(repairId);
      
      if (response.data && response.data.repair) {
        setRepair(response.data.repair);
      } else {
        setError('Failed to fetch repair details');
      }
    } catch (err: unknown) {
      console.error('Error fetching repair detail:', err);
      setError((err as { response?: { data?: { message?: string } } }).response?.data?.message || 'Failed to load repair details');
    } finally {
      setLoading(false);
    }
  }, [repairId]);

  const updateRepair = useCallback(async (updateData: UpdateRepairRequest): Promise<boolean> => {
    if (!repairId) return false;
    
    try {
      setLoading(true);
      setError(null);
      
      const response = await repairsApi.updateRepair(repairId, updateData);
      
      if (response.data && response.data.repair) {
        setRepair(response.data.repair);
        return true;
      } else {
        setError('Failed to update repair');
        return false;
      }
    } catch (err: unknown) {
      console.error('Error updating repair:', err);
      setError((err as { response?: { data?: { message?: string } } }).response?.data?.message || 'Failed to update repair');
      return false;
    } finally {
      setLoading(false);
    }
  }, [repairId]);

  const updateStatus = useCallback(async (status: string): Promise<boolean> => {
    if (!repairId) return false;
    
    try {
      setLoading(true);
      setError(null);
      
      const response = await repairsApi.updateRepairStatus(repairId, { status: status as 'Pending' | 'In progress' | 'Repaired' | 'Repaired and sent back' | 'Completed' | 'Completed and ready for pick up' });
      
      if (response.data && response.data.repair) {
        setRepair(response.data.repair);
        return true;
      } else {
        setError('Failed to update repair status');
        return false;
      }
    } catch (err: unknown) {
      console.error('Error updating repair status:', err);
      setError((err as { response?: { data?: { message?: string } } }).response?.data?.message || 'Failed to update repair status');
      return false;
    } finally {
      setLoading(false);
    }
  }, [repairId]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  useEffect(() => {
    fetchRepair();
  }, [fetchRepair]);

  return {
    repair,
    loading,
    error,
    updateRepair,
    updateStatus,
    refetch: fetchRepair,
    clearError,
  };
};
