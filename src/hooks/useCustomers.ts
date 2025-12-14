import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { customersApi, Customer, CreateCustomerRequest } from '../api/customersApi';
import { toast } from 'sonner';

export interface UseCustomersReturn {
  customers: Customer[];
  loading: boolean;
  error: string | null;
  searchLoading: boolean;
  createLoading: boolean;
  refetch: () => Promise<void>;
  searchCustomers: (query: string) => Promise<void>;
  createCustomer: (customerData: CreateCustomerRequest) => Promise<boolean>;
  deleteCustomer: (id: string) => Promise<boolean>;
  clearError: () => void;
}

export const useCustomers = (): UseCustomersReturn => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const queryClient = useQueryClient();

  // Query for fetching/searching customers
  const {
    data: customersData,
    isLoading: loading,
    isFetching: searchLoading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ['customers', searchQuery],
    queryFn: async () => {
      if (searchQuery.trim()) {
        const response = await customersApi.searchCustomers(searchQuery.trim());
        if (response.data && response.data.customers) {
          return response.data.customers;
        }
        return [];
      } else {
        const response = await customersApi.getCustomers();
        if (response.data && response.data.customers) {
          return response.data.customers;
        }
        throw new Error('No customers found');
      }
    },
    staleTime: 1000 * 60 * 2, // 2 minutes
    retry: 2,
  });

  // Mutation for creating customer
  const createMutation = useMutation({
    mutationFn: async (customerData: CreateCustomerRequest) => {
      const response = await customersApi.createCustomer(customerData);
      if (response.data && response.data.customer) {
        return response.data.customer;
      }
      
    },
    onSuccess: () => {
      // Invalidate and refetch customers list
      toast.success("Customer created successfully");
      queryClient.invalidateQueries({ queryKey: ['customers'] });
    },
    onError: (err: unknown) => {
      const errorMessage = (err as { response?: { data?: { error?: string } } }).response?.data?.error || 'Failed to create customer';
      toast.error(errorMessage);
      setError(errorMessage);
    },
  });

  // Mutation for deleting customer
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await customersApi.deleteCustomer(id);
      if (response.data) {
        return true;
      }
      throw new Error('Failed to delete customer');
    },
    onSuccess: () => {
      // Invalidate and refetch customers list
      queryClient.invalidateQueries({ queryKey: ['customers'] });
    },
    onError: (err: unknown) => {
      const errorMessage = (err as { response?: { data?: { message?: string } } }).response?.data?.message || 'Failed to delete customer';
      setError(errorMessage);
    },
  });

  const searchCustomers = useCallback(async (query: string) => {
    setSearchQuery(query);
  }, []);

  const createCustomer = useCallback(async (customerData: CreateCustomerRequest): Promise<boolean> => {
    try {
      setError(null);
      await createMutation.mutateAsync(customerData);
      return true;
    } catch {
      return false;
    }
  }, [createMutation]);

  const deleteCustomer = useCallback(async (id: string): Promise<boolean> => {
    try {
      setError(null);
      await deleteMutation.mutateAsync(id);
      return true;
    } catch {
      return false;
    }
  }, [deleteMutation]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const handleRefetch = useCallback(async () => {
    await refetch();
  }, [refetch]);

  // Combine query error and local error state
  const combinedError = error || (queryError instanceof Error ? queryError.message : queryError ? String(queryError) : null);

  return {
    customers: customersData || [],
    loading,
    error: combinedError,
    searchLoading,
    createLoading: createMutation.isPending,
    refetch: handleRefetch,
    searchCustomers,
    createCustomer,
    deleteCustomer,
    clearError,
  };
};
