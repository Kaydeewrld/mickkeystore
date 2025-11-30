import { useQuery, UseQueryOptions } from "@tanstack/react-query";
import { api } from "./apiService";
import { AxiosError } from "axios";

// ---------------------------------------------------------------------------
// 🔧 Types
// ---------------------------------------------------------------------------

// Overview Metrics Types
export interface OverviewMetrics {
  totalMessagesToday: {
    value: number;
    change: number;
    trend: "up" | "down";
  };
  unreadMessages: {
    value: number;
    change: number;
    trend: "up" | "down";
  };
  avgResponseTime: {
    value: string;
    detailed: string;
    change: number;
    trend: "up" | "down";
  };
  onlineSalesRepActive: {
    value: string;
    active: number;
    total: number;
    change: number;
    trend: "up" | "down";
  };
}

export interface OverviewResponse {
  success: boolean;
  data: OverviewMetrics;
}

// Activity Log Types
export interface ActivityLogItem {
  customer: string;
  channel: "whatsapp" | "instagram";
  assignedTo: string;
  firstMessage: string;
  lastReply: string;
  status: "active" | "closed";
  messageCount?: number;
}

export interface ActivityLogPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ActivityLogData {
  activityLog: ActivityLogItem[];
  pagination: ActivityLogPagination;
}

export interface ActivityLogResponse {
  success: boolean;
  data: ActivityLogData;
}

export interface ActivityLogQueryParams {
  salesRep?: string;
  time?: "today" | "week" | "month";
  status?: "active" | "closed";
  page?: number;
  limit?: number;
}

// Staff Performance Types
export interface StaffMember {
  _id: string;
  name: string;
  staffId: string;
}

export interface StaffPerformanceItem {
  staff: StaffMember;
  messagesHandled: number;
  avgResponse: string;
  unread: number;
  chatsClosed: number;
}

export interface StaffPerformanceData {
  performance: StaffPerformanceItem[];
}

export interface StaffPerformanceResponse {
  success: boolean;
  data: StaffPerformanceData;
}

// Integration Settings Types
export interface IntegrationStatus {
  status: "connected" | "error";
  message: string;
}

export interface Integrations {
  whatsapp: IntegrationStatus;
  instagram: IntegrationStatus;
}

export interface IntegrationSettingsData {
  integrations: Integrations;
  lastSync: string;
  platformsOffline: boolean;
}

export interface IntegrationSettingsResponse {
  success: boolean;
  data: IntegrationSettingsData;
}

// Admin Alerts Types
export type AlertType = "integration" | "unread" | "closure";
export type AlertSeverity = "error" | "warning" | "info";

export interface AdminAlert {
  type: AlertType;
  severity: AlertSeverity;
  message: string;
  timestamp: string;
  staffId?: string;
  staffName?: string;
  unreadCount?: number;
  channel?: string;
}

export interface AdminAlertsData {
  alerts: AdminAlert[];
}

export interface AdminAlertsResponse {
  success: boolean;
  data: AdminAlertsData;
}

// Error Response Type
export interface AnalyticsErrorResponse {
  success?: boolean;
  error?: string;
  message?: string;
}

// ---------------------------------------------------------------------------
// 📡 API Functions
// ---------------------------------------------------------------------------

export const crossMessagingAnalyticsApi = {
  /**
   * Get Cross Messaging Overview Metrics
   * GET /api/analytics/cross-messaging/overview
   */
  getOverview: async (): Promise<OverviewResponse> => {
    const response = await api.get<OverviewResponse>(
      "/analytics/cross-messaging/overview"
    );
    return response.data;
  },

  /**
   * Get Message Activity Log
   * GET /api/analytics/cross-messaging/activity-log
   */
  getActivityLog: async (
    params?: ActivityLogQueryParams
  ): Promise<ActivityLogResponse> => {
    const response = await api.get<ActivityLogResponse>(
      "/analytics/cross-messaging/activity-log",
      { params }
    );
    return response.data;
  },

  /**
   * Get Staff Performance Panel
   * GET /api/analytics/cross-messaging/staff-performance
   */
  getStaffPerformance: async (): Promise<StaffPerformanceResponse> => {
    const response = await api.get<StaffPerformanceResponse>(
      "/analytics/cross-messaging/staff-performance"
    );
    return response.data;
  },

  /**
   * Get Integration Settings/Status
   * GET /api/analytics/cross-messaging/integration-settings
   */
  getIntegrationSettings: async (): Promise<IntegrationSettingsResponse> => {
    const response = await api.get<IntegrationSettingsResponse>(
      "/analytics/cross-messaging/integration-settings"
    );
    return response.data;
  },

  /**
   * Get Admin Alerts
   * GET /api/analytics/cross-messaging/admin-alerts
   */
  getAdminAlerts: async (): Promise<AdminAlertsResponse> => {
    const response = await api.get<AdminAlertsResponse>(
      "/analytics/cross-messaging/admin-alerts"
    );
    return response.data;
  },
};

// ---------------------------------------------------------------------------
// 🎣 React Query Hooks
// ---------------------------------------------------------------------------

/**
 * Hook to fetch cross-messaging overview metrics
 */
export const useCrossMessagingOverview = (
  options?: Omit<
    UseQueryOptions<OverviewResponse, AxiosError<AnalyticsErrorResponse>>,
    "queryKey" | "queryFn"
  >
) => {
  return useQuery<OverviewResponse, AxiosError<AnalyticsErrorResponse>>({
    queryKey: ["cross-messaging-overview"],
    queryFn: () => crossMessagingAnalyticsApi.getOverview(),
    ...options,
  });
};

/**
 * Hook to fetch message activity log
 */
export const useCrossMessagingActivityLog = (
  params?: ActivityLogQueryParams,
  options?: Omit<
    UseQueryOptions<ActivityLogResponse, AxiosError<AnalyticsErrorResponse>>,
    "queryKey" | "queryFn"
  >
) => {
  return useQuery<ActivityLogResponse, AxiosError<AnalyticsErrorResponse>>({
    queryKey: ["cross-messaging-activity-log", params],
    queryFn: () => crossMessagingAnalyticsApi.getActivityLog(params),
    ...options,
  });
};

/**
 * Hook to fetch staff performance metrics
 */
export const useCrossMessagingStaffPerformance = (
  options?: Omit<
    UseQueryOptions<
      StaffPerformanceResponse,
      AxiosError<AnalyticsErrorResponse>
    >,
    "queryKey" | "queryFn"
  >
) => {
  return useQuery<
    StaffPerformanceResponse,
    AxiosError<AnalyticsErrorResponse>
  >({
    queryKey: ["cross-messaging-staff-performance"],
    queryFn: () => crossMessagingAnalyticsApi.getStaffPerformance(),
    ...options,
  });
};

/**
 * Hook to fetch integration settings/status
 */
export const useCrossMessagingIntegrationSettings = (
  options?: Omit<
    UseQueryOptions<
      IntegrationSettingsResponse,
      AxiosError<AnalyticsErrorResponse>
    >,
    "queryKey" | "queryFn"
  >
) => {
  return useQuery<
    IntegrationSettingsResponse,
    AxiosError<AnalyticsErrorResponse>
  >({
    queryKey: ["cross-messaging-integration-settings"],
    queryFn: () => crossMessagingAnalyticsApi.getIntegrationSettings(),
    ...options,
  });
};

/**
 * Hook to fetch admin alerts
 */
export const useCrossMessagingAdminAlerts = (
  options?: Omit<
    UseQueryOptions<AdminAlertsResponse, AxiosError<AnalyticsErrorResponse>>,
    "queryKey" | "queryFn"
  >
) => {
  return useQuery<AdminAlertsResponse, AxiosError<AnalyticsErrorResponse>>({
    queryKey: ["cross-messaging-admin-alerts"],
    queryFn: () => crossMessagingAnalyticsApi.getAdminAlerts(),
    ...options,
  });
};

