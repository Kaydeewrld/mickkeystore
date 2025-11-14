import { useQuery, UseQueryOptions } from '@tanstack/react-query';
import { accountingApi, Transaction } from '@/api/accountingApi';

interface UseTransactionReturn {
  transaction: Transaction | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

export const useTransaction = (transactionId?: string): UseTransactionReturn => {
    const queryOptions: UseQueryOptions<Transaction, Error> = {
        queryKey: ['transaction', transactionId] as const,
        queryFn: async (): Promise<Transaction> => {
          if (!transactionId) {
            throw new Error('Transaction ID is required');
          }
          
          const response = await accountingApi.getTransactionById(transactionId);
          
          if (response.data?.success && response.data.data) {
            return response.data.data;
          } else {
            throw new Error(response.data?.message || 'Failed to fetch transaction');
          }
        },
        enabled: !!transactionId, // Only run query if transactionId exists
        staleTime: 1000 * 60 * 5, // 5 minutes
        
    }
  const {
    data,
    isLoading,
    error: queryError,
    refetch: queryRefetch,
  } = useQuery(queryOptions);
   
  

  // Convert error to string format
  const error = queryError
    ? queryError instanceof Error
      ? queryError.message
      : 'Failed to load transaction'
    : null;

  // Wrap refetch to match expected signature
  const refetch = async () => {
    await queryRefetch();
  };

  return {
    transaction: data || null,
    loading: isLoading,
    error,
    refetch,
  };
};

