import { useQuery, useMutation, useQueryClient, UseQueryOptions } from '@tanstack/react-query';
import {
  loyaltyApi,
  LoyaltyDiscount,
  LoyaltyRule,
  CreateLoyaltyDiscountRequest,
  UpdateLoyaltyDiscountRequest,
  CreateLoyaltyRuleRequest,
  UpdateLoyaltyRuleRequest,
  GetLoyaltyRulesQuery,
} from '@/api/loyaltyApi';

// ===== LOYALTY DISCOUNTS HOOKS =====

/**
 * Hook to fetch all loyalty discounts
 */
export const useLoyaltyDiscounts = () => {
  const {
    data,
    isLoading: loading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ['loyalty-discounts'] as const,
    queryFn: async () => {
      const response = await loyaltyApi.getLoyaltyDiscounts();
      return response.data.loyaltyDiscounts || [];
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
    gcTime: 1000 * 60 * 10, // 10 minutes
  } as UseQueryOptions<LoyaltyDiscount[]>);

  const error = queryError ? (queryError as Error).message : null;

  return {
    loyaltyDiscounts: data || [],
    loading,
    error,
    refetch,
  };
};

/**
 * Hook to fetch a single loyalty discount by ID
 */
export const useLoyaltyDiscount = (id: string | null | undefined) => {
  const {
    data,
    isLoading: loading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ['loyalty-discount', id] as const,
    queryFn: async () => {
      if (!id) {
        throw new Error('Loyalty discount ID is required');
      }
      const response = await loyaltyApi.getLoyaltyDiscountById(id);
      return response.data.loyaltyDiscount;
    },
    enabled: !!id,
    staleTime: 1000 * 60 * 5, // 5 minutes
    gcTime: 1000 * 60 * 10, // 10 minutes
  } as UseQueryOptions<LoyaltyDiscount>);

  const error = queryError ? (queryError as Error).message : null;

  return {
    loyaltyDiscount: data || null,
    loading,
    error,
    refetch,
  };
};

/**
 * Hook for loyalty discount mutations (create, update, delete)
 */
export const useLoyaltyDiscountOperations = () => {
  const queryClient = useQueryClient();

  const createMutation = useMutation({
    mutationFn: async (data: CreateLoyaltyDiscountRequest) => {
      const response = await loyaltyApi.createLoyaltyDiscount(data);
      return response.data.loyaltyDiscount;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['loyalty-discounts'] });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateLoyaltyDiscountRequest }) => {
      if (!id || id === 'undefined') {
        throw new Error('Loyalty discount ID is required');
      }
      const response = await loyaltyApi.updateLoyaltyDiscount(id, data);
      return response.data.loyaltyDiscount;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['loyalty-discounts'] });
      if (variables.id && variables.id !== 'undefined') {
        queryClient.invalidateQueries({ queryKey: ['loyalty-discount', variables.id] });
      }
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      if (!id || id === 'undefined') {
        throw new Error('Loyalty discount ID is required');
      }
      await loyaltyApi.deleteLoyaltyDiscount(id);
    },
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['loyalty-discounts'] });
      if (id && id !== 'undefined') {
        queryClient.invalidateQueries({ queryKey: ['loyalty-discount', id] });
      }
    },
  });

  return {
    createLoyaltyDiscount: createMutation.mutateAsync,
    updateLoyaltyDiscount: updateMutation.mutateAsync,
    deleteLoyaltyDiscount: deleteMutation.mutateAsync,
    loading: createMutation.isPending || updateMutation.isPending || deleteMutation.isPending,
    error: createMutation.error || updateMutation.error || deleteMutation.error,
  };
};

// ===== LOYALTY RULES HOOKS =====

/**
 * Hook to fetch all loyalty rules with optional filtering
 */
export const useLoyaltyRules = (query?: GetLoyaltyRulesQuery) => {
  const queryKey = ['loyalty-rules', query] as const;

  const {
    data,
    isLoading: loading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey,
    queryFn: async () => {
      const response = await loyaltyApi.getLoyaltyRules(query);
      return {
        loyaltyRules: response.data.loyaltyRules || [],
        count: response.data.count || 0,
      };
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
    gcTime: 1000 * 60 * 10, // 10 minutes
  } as UseQueryOptions<{ loyaltyRules: LoyaltyRule[]; count: number }>);

  const error = queryError ? (queryError as Error).message : null;

  return {
    loyaltyRules: data?.loyaltyRules || [],
    count: data?.count || 0,
    loading,
    error,
    refetch,
  };
};

/**
 * Hook to fetch a single loyalty rule by ID
 */
export const useLoyaltyRule = (id: string | null | undefined) => {
  const {
    data,
    isLoading: loading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ['loyalty-rule', id] as const,
    queryFn: async () => {
      if (!id || id === 'undefined') {
        throw new Error('Loyalty rule ID is required');
      }
      const response = await loyaltyApi.getLoyaltyRuleById(id);
      return response.data.loyaltyRule;
    },
    enabled: !!id && id !== 'undefined',
    staleTime: 1000 * 60 * 5, // 5 minutes
    gcTime: 1000 * 60 * 10, // 10 minutes
  } as UseQueryOptions<LoyaltyRule>);

  const error = queryError ? (queryError as Error).message : null;

  return {
    loyaltyRule: data || null,
    loading,
    error,
    refetch,
  };
};

/**
 * Hook for loyalty rule mutations (create, update, delete)
 */
export const useLoyaltyRuleOperations = () => {
  const queryClient = useQueryClient();

  const createMutation = useMutation({
    mutationFn: async (data: CreateLoyaltyRuleRequest) => {
      const response = await loyaltyApi.createLoyaltyRule(data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['loyalty-rules'] });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateLoyaltyRuleRequest }) => {
      if (!id || id === 'undefined') {
        throw new Error('Loyalty rule ID is required');
      }
      const response = await loyaltyApi.updateLoyaltyRule(id, data);
      return response.data.loyaltyRule;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['loyalty-rules'] });
      if (variables.id && variables.id !== 'undefined') {
        queryClient.invalidateQueries({ queryKey: ['loyalty-rule', variables.id] });
      }
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      if (!id || id === 'undefined') {
        throw new Error('Loyalty rule ID is required');
      }
      await loyaltyApi.deleteLoyaltyRule(id);
    },
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['loyalty-rules'] });
      if (id && id !== 'undefined') {
        queryClient.invalidateQueries({ queryKey: ['loyalty-rule', id] });
      }
    },
  });

  return {
    createLoyaltyRule: createMutation.mutateAsync,
    updateLoyaltyRule: updateMutation.mutateAsync,
    deleteLoyaltyRule: deleteMutation.mutateAsync,
    loading: createMutation.isPending || updateMutation.isPending || deleteMutation.isPending,
    error: createMutation.error || updateMutation.error || deleteMutation.error,
  };
};

