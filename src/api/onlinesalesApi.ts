"use client";

import { api } from "./apiService";
import { useQuery } from "@tanstack/react-query";

export interface SalesRepUser {
  name: string;
  jobTitle: string;
  department: string;
  role: string;
  currentTime: string;
  isOnline: boolean;
}

export type ChangeTrend = "increase" | "decrease" | "neutral";

export interface SummaryStat {
  count?: number;
  change?: number;
  changeType?: ChangeTrend;
  pending?: number;
  amount?: number;
  formatted?: string;
}

export interface SalesRepSummary {
  newMessages: SummaryStat;
  ordersInProgress: SummaryStat;
  dailySales: SummaryStat;
}

export interface RecentMessage {
  id: string;
  customerName: string;
  customerPhone: string;
  message: string;
  timestamp: string;
  timeAgo: string;
  channel: string;
  status: string;
  avatar?: string;
  isOnline?: boolean;
}

export interface RecentActivityItem {
  type: string;
  icon: string;
  color?: string;
  description: string;
  timestamp: string;
  timeAgo: string;
}

export interface SalesRepDashboardResponse {
  success: boolean;
  message?: string;
  user: SalesRepUser;
  summary: SalesRepSummary;
  customersChattedToday: number;
  recentMessages: RecentMessage[];
  recentActivity: RecentActivityItem[];
}

export const salesRepDashboardKeys = {
  all: ["sales-rep-dashboard"] as const,
};

export const onlinesalesApi = {
  getSalesRepDashboard: async () => {
    return api.get<SalesRepDashboardResponse>("/analytics/sales-rep-dashboard");
  },
};

export const useSalesRepDashboard = () => {
  return useQuery({
    queryKey: salesRepDashboardKeys.all,
    queryFn: async () => {
      const response = await onlinesalesApi.getSalesRepDashboard();
      return response.data;
    },
    staleTime: 1000 * 60,
  });
};

export default onlinesalesApi;