import { useMemo, useCallback } from 'react';
import { useQuery, UseQueryOptions } from '@tanstack/react-query';
import { branchesApi, Branch } from '../api/branchesApi';

export interface UseBranchesParams {
  status?: 'Active' | 'Inactive' | 'Maintenance';
  search?: string;
  limit?: number;
}

export interface UseBranchesReturn {
  branches: Branch[];
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  clearError: () => void;
}

export const useBranches = (params?: UseBranchesParams): UseBranchesReturn => {
  // Use TanStack Query for data fetching
  const {
    data: branches = [],
    isLoading,
    error: queryError,
    refetch: queryRefetch,
  } = useQuery({
    queryKey: ['branches', params?.status, params?.search, params?.limit] as const,
    queryFn: async (): Promise<Branch[]> => {
      const response = await branchesApi.getBranches({
        status: params?.status || 'Active', // Only fetch active branches by default
        limit: params?.limit || 50,
        sortBy: 'name',
        sortOrder: 'asc',
        ...(params?.search && { search: params.search }),
      });

      if (response.data && response.data.branches) {
        return response.data.branches;
      } else {
        throw new Error('No branches found');
      }
    },
  } as UseQueryOptions);

  // Convert error to string format for backward compatibility
  const error = useMemo(() => {
    if (!queryError) return null;
    
    if (queryError instanceof Error) {
      return queryError.message;
    }
    
    // Handle Axios errors
    const axiosError = queryError as {
      response?: { data?: { message?: string } };
    };
    return (
      axiosError.response?.data?.message || 'Failed to load branches'
    );
  }, [queryError]);

  // Wrap refetch to match the expected signature
  const refetch = useCallback(async () => {
    await queryRefetch();
  }, [queryRefetch]);

  // clearError is kept for backward compatibility
  // With TanStack Query, errors are typically cleared on refetch
  const clearError = useCallback(() => {
    // TanStack Query handles error clearing automatically on refetch
    // This is kept for API compatibility but doesn't need to do anything
  }, []);

  return {
    branches: branches as Branch[],
    loading: isLoading,
    error,
    refetch,
    clearError,
  };
};