import { useQuery } from "@tanstack/react-query";
import { frontdeskApi } from "@/api/frontdeskApi";

export interface DashboardWidgetsData {
  todaySales: {
    amount: number;
    formatted: string;
  };
  ongoingRepairs: {
    count: number;
  };
  pendingApproval: {
    count: number;
  };
  stockTransferred: {
    total: number;
    pendingApproval: number;
  };
}

export interface DashboardWidgetsResponse {
  success: boolean;
  message: string;
  data: DashboardWidgetsData;
}

export interface UseDashboardWidgetsParams {
  branch?: string;
}

export interface UseDashboardWidgetsReturn {
  data: DashboardWidgetsData | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export const useDashboardWidgets = (
  params?: UseDashboardWidgetsParams
): UseDashboardWidgetsReturn => {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["dashboard-widgets", params?.branch],
    queryFn: async () => {
      const response = await frontdeskApi.getDashboardWidgets({
        branch: params?.branch,
      });
      
      if (response.data && (response.data as DashboardWidgetsResponse).success && (response.data as DashboardWidgetsResponse).data) {
        return (response.data as DashboardWidgetsResponse).data;
      } else {
        throw new Error(
          (response.data as DashboardWidgetsResponse)?.message || "Failed to fetch dashboard widgets"
        );
      }
    },
    staleTime: 1000 * 60 * 2, // 2 minutes
    retry: 2,
  });

  return {
    data: data || null,
    loading: isLoading,
    error: error instanceof Error ? error.message : error ? String(error) : null,
    refetch: () => {
      refetch();
    },
  };
};

