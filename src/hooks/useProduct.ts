import { useQuery } from "@tanstack/react-query";
import { superAdminProductsApi, Product } from "@/api/superAdminProductsApi";

export const useProduct = (id: string | null | undefined) => {
  const queryOptions = {
    queryKey: ["product", id] as const,
    queryFn: async (): Promise<Product> => {
      if (!id) {
        throw new Error("Product ID is required");
      }
      const response = await superAdminProductsApi.getProductById(id);
      return response.data.product;
    },
    enabled: !!id,
    cacheTime: 5 * 60 * 1000, // 5 minutes
    staleTime: 2 * 60 * 1000, // 2 minutes
  };

  const { data, isLoading, error, refetch } = useQuery(queryOptions);

  return {
    product: data || null,
    loading: isLoading,
    error: error ? (error as Error).message : null,
    refetch,
  };
};

