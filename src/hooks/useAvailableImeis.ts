import { useQuery } from "@tanstack/react-query";
import { superAdminProductsApi, AvailableImeisResponse } from "@/api/superAdminProductsApi";

export const useAvailableImeis = (
  productId: string | null | undefined,
  branchId: string | null | undefined
) => {
  const queryOptions = {
    queryKey: ["available-imeis", productId, branchId] as const,
    queryFn: async (): Promise<AvailableImeisResponse> => {
      if (!productId || !branchId) {
        throw new Error("Product ID and Branch ID are required");
      }
      const response = await superAdminProductsApi.getAvailableImeis(
        productId,
        branchId
      );
      return response.data;
    },
    enabled: !!productId && !!branchId,
    staleTime: 1000 * 30, // 30 seconds
    gcTime: 1000 * 60 * 5, // 5 minutes
  };

  const { data, isLoading, error, refetch } = useQuery(queryOptions);

  return {
    availableImeis: data || null,
    loading: isLoading,
    error: error ? (error as Error).message : null,
    refetch,
  };
};

