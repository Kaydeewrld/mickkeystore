import { useQuery } from "@tanstack/react-query";
import {
  customersApi,
  Customer,
  CustomerAnalytics,
  CustomerResponse,
  CustomerRecentActivitiesResponse,
} from "@/api/customersApi";

export const useCustomer = (id: string | null | undefined) => {
  const queryOptions = {
    queryKey: ["customer", id] as const,
    queryFn: async (): Promise<Customer> => {
      if (!id) {
        throw new Error("Customer ID is required");
      }
      const response = await customersApi.getCustomerById(id);
      return response.data.customer;
    },
    enabled: !!id,
    cacheTime: 5 * 60 * 1000, // 5 minutes
    staleTime: 2 * 60 * 1000, // 2 minutes
  };

  const { data, isLoading, error, refetch } = useQuery(queryOptions);

  return {
    customer: data || null,
    loading: isLoading,
    error: error ? (error as Error).message : null,
    refetch,
  };
};

export const useCustomerAnalytics = (
  id: string | null | undefined,
  period: "week" | "month" = "month"
) => {
  const queryOptions = {
    queryKey: ["customer-analytics", id, period] as const,
    queryFn: async (): Promise<CustomerAnalytics> => {
      if (!id) {
        throw new Error("Customer ID is required");
      }
      const response = await customersApi.getCustomerAnalytics(id, { period });
      return response.data;
    },
    enabled: !!id,
    cacheTime: 5 * 60 * 1000, // 5 minutes
    staleTime: 2 * 60 * 1000, // 2 minutes
  };

  const { data, isLoading, error, refetch } = useQuery(queryOptions);

  return {
    analytics: data || null,
    loading: isLoading,
    error: error ? (error as Error).message : null,
    refetch,
  };
};

export const useCustomerRecentActivities = (
  id: string | null | undefined,
  page: number = 1,
  limit: number = 10
) => {
  const queryOptions = {
    queryKey: ["customer-recent-activities", id, page, limit] as const,
    queryFn: async (): Promise<CustomerRecentActivitiesResponse> => {
      if (!id) {
        throw new Error("Customer ID is required");
      }
      const response = await customersApi.getCustomerRecentActivities(id, page, limit);
      return response.data;
    },
    enabled: !!id,
    cacheTime: 5 * 60 * 1000, // 5 minutes
    staleTime: 2 * 60 * 1000, // 2 minutes
  };

  const { data, isLoading, error, refetch } = useQuery(queryOptions);

  return {
    recentActivities: data || null,
    loading: isLoading,
    error: error ? (error as Error).message : null,
    refetch,
  };
};

