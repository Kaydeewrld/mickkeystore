import { useMemo, useState } from 'react';
import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseQueryOptions,
} from '@tanstack/react-query';
import { repairsApi, Repair, RepairStats, UpdateRepairRequest } from '../api/repairsApi';
import { authService } from '../api/apiService';

export interface UseEngineerRepairsParams {
  status?: "Pending" | "In progress" | "Repaired" | "Repaired and sent back" | "Completed" | "Completed and ready for pick up";
  priorityLevel?: "Low" | "Medium" | "High" | "Urgent" ;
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

  const [error, setError] = useState<string | null>(null);

  type EngineerRepairsResponse = {
    repairs: Repair[];
    pagination?: {
      current_page: number;
      total_pages: number;
      total_items: number;
      items_per_page: number;
    } | null;
  };

  const queryOptions: UseQueryOptions<EngineerRepairsResponse> = {
    queryKey: ['engineer-repairs', stableParams] as const,
    queryFn: async () => {
      const response = await repairsApi.getEngineerRepairs(stableParams);
      if (response.data && response.data.repairs) {
        return {
          repairs: response.data.repairs,
          pagination: response.data.pagination || null,
        };
      }
      throw new Error('Failed to fetch repairs');
    },
    onSuccess: () => setError(null),
    onError: (err: unknown) => {
      console.error('Error fetching engineer repairs:', err);
      setError(
        (err as { response?: { data?: { message?: string } } }).response?.data?.message ||
          (err as Error).message ||
          'Failed to load repairs'
      );
    },
    staleTime: 1000 * 60,
  };

  const { data, isLoading, refetch: refetchQuery } = useQuery(queryOptions);

  const refetch = async () => {
    await refetchQuery();
  };

  const clearError = () => setError(null);

  return {
    repairs: data?.repairs ?? [],
    loading: isLoading,
    error,
    pagination: data?.pagination ?? null,
    refetch,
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
  const [error, setError] = useState<string | null>(null);

  const stableParams = useMemo(() => {
    if (!params) return undefined;
    
    const cleanParams: typeof params = {};
    if (params.start_date !== undefined) cleanParams.start_date = params.start_date;
    if (params.end_date !== undefined) cleanParams.end_date = params.end_date;
    if (params.branch !== undefined) cleanParams.branch = params.branch;
    
    return cleanParams;
  }, [params]);

  const userData = authService.getUserData();
  const engineerId = (userData?.id || userData?._id) as string | undefined;

  const queryOptions: UseQueryOptions<RepairStats | null> = {
    queryKey: ['repair-stats', stableParams, engineerId] as const,
    queryFn: async () => {
      const response = await repairsApi.getRepairStats({
        ...stableParams,
        engineer: engineerId,
      });

      if (response.data && response.data.success) {
        return response.data.stats;
      }

      throw new Error('Failed to fetch repair statistics');
    },
    onSuccess: () => setError(null),
    onError: (err: unknown) => {
      console.error('Error fetching repair stats:', err);
      setError(
        (err as { response?: { data?: { message?: string } } }).response?.data?.message ||
          (err as Error).message ||
          'Failed to load statistics'
      );
    },
    staleTime: 1000 * 60,
  };

  const { data, isLoading, refetch: refetchQuery } = useQuery(queryOptions);

  const refetch = async () => {
    await refetchQuery();
  };

  const clearError = () => setError(null);

  return {
    stats: data ?? null,
    loading: isLoading,
    error,
    refetch,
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
  const [error, setError] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const queryKey = ['repair-detail', repairId] as const;

  const queryOptions: UseQueryOptions<Repair | null> = {
    queryKey,
    queryFn: async () => {
      if (!repairId) return null;

      const response = await repairsApi.getRepairById(repairId);

      if (response.data && response.data.repair) {
        return response.data.repair;
      }

      throw new Error('Failed to fetch repair details');
    },
    enabled: !!repairId,
    onSuccess: () => setError(null),
    onError: (err: unknown) => {
      console.error('Error fetching repair detail:', err);
      setError(
        (err as { response?: { data?: { message?: string } } }).response?.data?.message ||
          (err as Error).message ||
          'Failed to load repair details'
      );
    },
    staleTime: 1000 * 60,
  };

  const {
    data: repairData,
    isLoading: isQueryLoading,
    isFetching: isQueryFetching,
    refetch: refetchQuery,
  } = useQuery(queryOptions);

  const refetch = async () => {
    await refetchQuery();
  };

  const updateRepairMutation = useMutation({
    mutationFn: async (updateData: UpdateRepairRequest) => {
      if (!repairId) {
        throw new Error('Repair ID is required');
      }
      return repairsApi.updateRepair(repairId, updateData);
    },
    onSuccess: (response) => {
      if (response.data?.repair) {
        queryClient.setQueryData(queryKey, response.data.repair);
      }
      setError(null);
    },
    onError: (err: unknown) => {
      console.error('Error updating repair:', err);
      setError(
        (err as { response?: { data?: { message?: string } } }).response?.data?.message ||
          (err as Error).message ||
          'Failed to update repair'
      );
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: async (status: string) => {
      if (!repairId) {
        throw new Error('Repair ID is required');
      }
      return repairsApi.updateRepairStatus(repairId, {
        status: status as
          | 'Pending'
          | 'In progress'
          | 'Repaired'
          | 'Repaired and sent back'
          | 'Completed'
          | 'Completed and ready for pick up',
      });
    },
    onSuccess: (response) => {
      if (response.data?.repair) {
        queryClient.setQueryData(queryKey, response.data.repair);
      }
      setError(null);
    },
    onError: (err: unknown) => {
      console.error('Error updating repair status:', err);
      setError(
        (err as { response?: { data?: { message?: string } } }).response?.data?.message ||
          (err as Error).message ||
          'Failed to update repair status'
      );
    },
  });

  const loading =
    isQueryLoading ||
    isQueryFetching ||
    updateRepairMutation.isPending ||
    updateStatusMutation.isPending;

  const updateRepair = async (updateData: UpdateRepairRequest): Promise<boolean> => {
    try {
      const response = await updateRepairMutation.mutateAsync(updateData);
      return !!response.data?.repair;
    } catch {
      return false;
    }
  };

  const updateStatus = async (status: string): Promise<boolean> => {
    try {
      const response = await updateStatusMutation.mutateAsync(status);
      return !!response.data?.repair;
    } catch {
      return false;
    }
  };

  const clearError = () => setError(null);

  return {
    repair: repairData ?? null,
    loading,
    error,
    updateRepair,
    updateStatus,
    refetch,
    clearError,
  };
};
