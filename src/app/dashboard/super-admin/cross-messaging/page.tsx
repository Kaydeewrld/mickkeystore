"use client";

import React, { useState } from "react";
import {
  ChevronDown,
  MessageSquare,
  AlertTriangle,
  Clock,
  Users,
  AlertCircle,
  CheckCircle,
  Loader2,
} from "lucide-react";
import { useAuth } from "../../../../hooks/useAuth";
import ProtectedRoute from "../../../../components/ProtectedRoute";
import MetricCard from "./_components/metricCard";
import {
  useCrossMessagingOverview,
  useCrossMessagingActivityLog,
  useCrossMessagingStaffPerformance,
  useCrossMessagingIntegrationSettings,
  useCrossMessagingAdminAlerts,
  type ActivityLogQueryParams,
} from "../../../../api/crossMessagingAnalyticsApi";
import { toast } from "sonner";
import { AxiosError } from "axios";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";

interface StatusBadgeProps {
  status: string;
}

const StatusBadge = ({ status }: StatusBadgeProps) => {
  const getStatusStyles = (status: string) => {
    switch (status.toLowerCase()) {
      case "active":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-400";
      case "closed":
        return "bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-400";
      case "connected":
        return "bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-400";
      case "error":
        return "bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-400";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  const formatStatusDisplay = (status: string): string => {
    const lowerStatus = status.toLowerCase();
    if (lowerStatus === "connected") return "Connected";
    if (lowerStatus === "error") return "Error";
    if (lowerStatus === "active") return "Active";
    if (lowerStatus === "closed") return "Closed";
    return status;
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusStyles(
        status
      )}`}
    >
      {formatStatusDisplay(status)}
    </span>
  );
};

const CrossMessagingMain = () => {
  const { user } = useAuth();

  // Filter states for activity log
  const [activityLogFilters, setActivityLogFilters] =
    useState<ActivityLogQueryParams>({
      page: 1,
      limit: 20,
    });

  // Fetch all data using hooks
  const {
    data: overviewData,
    isLoading: overviewLoading,
    error: overviewError,
  } = useCrossMessagingOverview({
    onError: (error: AxiosError<{ error?: string; message?: string }>) => {
      const errorMessage =
        error.response?.data?.error ||
        error.response?.data?.message ||
        "Failed to load overview metrics";
      toast.error(errorMessage);
    },
  });

  const {
    data: activityLogData,
    isLoading: activityLogLoading,
    error: activityLogError,
  } = useCrossMessagingActivityLog(activityLogFilters, {
    onError: (error: AxiosError<{ error?: string; message?: string }>) => {
      const errorMessage =
        error.response?.data?.error ||
        error.response?.data?.message ||
        "Failed to load activity log";
      toast.error(errorMessage);
    },
  });

  const {
    data: staffPerformanceData,
    isLoading: staffPerformanceLoading,
    error: staffPerformanceError,
  } = useCrossMessagingStaffPerformance({
    onError: (error: AxiosError<{ error?: string; message?: string }>) => {
      const errorMessage =
        error.response?.data?.error ||
        error.response?.data?.message ||
        "Failed to load staff performance";
      toast.error(errorMessage);
    },
  });

  const {
    data: integrationSettingsData,
    isLoading: integrationSettingsLoading,
    error: integrationSettingsError,
  } = useCrossMessagingIntegrationSettings({
    onError: (error: AxiosError<{ error?: string; message?: string }>) => {
      const errorMessage =
        error.response?.data?.error ||
        error.response?.data?.message ||
        "Failed to load integration settings";
      toast.error(errorMessage);
    },
  });

  const {
    data: adminAlertsData,
    isLoading: adminAlertsLoading,
    error: adminAlertsError,
  } = useCrossMessagingAdminAlerts({
    onError: (error: AxiosError<{ error?: string; message?: string }>) => {
      const errorMessage =
        error.response?.data?.error ||
        error.response?.data?.message ||
        "Failed to load admin alerts";
      toast.error(errorMessage);
    },
  });

  // Format time helper (for activity log timestamps)
  const formatTime = (dateString: string): string => {
    try {
      const date = new Date(dateString);
      return format(date, "h:mm a");
    } catch {
      return dateString;
    }
  };

  // Format last sync date
  const formatLastSync = (dateString: string): string => {
    try {
      const date = new Date(dateString);
      const now = new Date();
      const diffInHours = Math.abs(now.getTime() - date.getTime()) / 36e5;

      if (diffInHours < 24) {
        return format(date, "h:mm a");
      } else {
        return format(date, "MMM d, h:mm a");
      }
    } catch {
      return dateString;
    }
  };

  // Handle filter changes
  const handleSalesRepFilter = (value: string) => {
    setActivityLogFilters((prev) => ({
      ...prev,
      salesRep: value === "all" ? undefined : value,
      page: 1,
    }));
  };

  const handleTimeFilter = (value: string) => {
    setActivityLogFilters((prev) => ({
      ...prev,
      time:
        value === "all"
          ? undefined
          : (value as "today" | "week" | "month" | undefined),
      page: 1,
    }));
  };

  const handleStatusFilter = (value: string) => {
    setActivityLogFilters((prev) => ({
      ...prev,
      status:
        value === "all"
          ? undefined
          : (value as "active" | "closed" | undefined),
      page: 1,
    }));
  };

  const handleExportData = () => {
    // TODO: Implement export functionality
    console.log("Export data clicked");
    toast.info("Export functionality coming soon");
  };

  // Format channel name for display
  const formatChannel = (channel: string): string => {
    return channel.charAt(0).toUpperCase() + channel.slice(1);
  };

  // Get alert type for UI styling
  const getAlertType = (severity: string): "error" | "warning" | "info" => {
    if (severity === "error") return "error";
    if (severity === "warning") return "warning";
    return "info";
  };

  return (
    <ProtectedRoute requiredRoles={["admin", "Super Admin"]}>
      <div className="space-y-6">
        {/* Header Section */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">
              {user
                ? `Hello ${user.name || "User"}`
                : "Cross Messaging Overview"}
            </h1>
            <p className="text-muted-foreground">
              Here is an overview of your cross messaging system
            </p>
          </div>
        </div>

        {/* Stats Cards */}
        {overviewLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="bg-card rounded-lg shadow-sm border border-border p-6 animate-pulse"
              >
                <div className="h-4 bg-muted rounded w-24 mb-2"></div>
                <div className="h-8 bg-muted rounded w-16 mb-2"></div>
                <div className="h-3 bg-muted rounded w-20"></div>
              </div>
            ))}
          </div>
        ) : overviewError ? (
          <div className="bg-card rounded-lg shadow-sm border border-border p-6">
            <p className="text-destructive">
              Failed to load overview metrics. Please try again.
            </p>
          </div>
        ) : overviewData?.data ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <MetricCard
              title="Total Messages today"
              value={overviewData.data.totalMessagesToday.value}
              percentageChange={overviewData.data.totalMessagesToday.change}
              timeframe="today"
              bgColor="bg-orange-100 dark:bg-orange-900/50"
              icon={
                <MessageSquare className="w-6 h-6 text-orange-600 dark:text-orange-400" />
              }
            />
            <MetricCard
              title="Unread messages"
              value={overviewData.data.unreadMessages.value}
              percentageChange={overviewData.data.unreadMessages.change}
              timeframe="today"
              bgColor="bg-pink-100 dark:bg-pink-900/50"
              icon={
                <AlertTriangle className="w-6 h-6 text-pink-600 dark:text-pink-400" />
              }
            />
            <MetricCard
              title="Avg response time"
              value={overviewData.data.avgResponseTime.value}
              percentageChange={overviewData.data.avgResponseTime.change}
              timeframe="today"
              bgColor="bg-purple-100 dark:bg-purple-900/50"
              icon={
                <Clock className="w-6 h-6 text-purple-600 dark:text-purple-400" />
              }
            />
            <MetricCard
              title="Online sales rep active"
              value={overviewData.data.onlineSalesRepActive.value}
              percentageChange={overviewData.data.onlineSalesRepActive.change}
              timeframe="today"
              bgColor="bg-green-100 dark:bg-green-900/50"
              icon={
                <Users className="w-6 h-6 text-green-600 dark:text-green-400" />
              }
            />
          </div>
        ) : null}

        {/* Message Activity Log */}
        <div className="">
          <div className="flex items-center justify-between mb-6 bg-card border border-border p-6 rounded-[14px]">
            <h2 className="text-lg font-semibold text-foreground">
              Message Activity Log
            </h2>
            <div className="flex items-center space-x-4">
              <Select
                value={activityLogFilters.salesRep || "all"}
                onValueChange={handleSalesRepFilter}
              >
                <SelectTrigger className="w-[140px] h-8 text-sm">
                  <SelectValue placeholder="Sales rep" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Reps</SelectItem>
                  {/* TODO: Populate with actual sales reps */}
                </SelectContent>
              </Select>
              <Select
                value={activityLogFilters.time || "all"}
                onValueChange={handleTimeFilter}
              >
                <SelectTrigger className="w-[120px] h-8 text-sm">
                  <SelectValue placeholder="Time" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Time</SelectItem>
                  <SelectItem value="today">Today</SelectItem>
                  <SelectItem value="week">This Week</SelectItem>
                  <SelectItem value="month">This Month</SelectItem>
                </SelectContent>
              </Select>
              <Select
                value={activityLogFilters.status || "all"}
                onValueChange={handleStatusFilter}
              >
                <SelectTrigger className="w-[120px] h-8 text-sm">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="closed">Closed</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="overflow-x-auto bg-card rounded-[14px] border border-border p-6">
            {activityLogLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
              </div>
            ) : activityLogError ? (
              <div className="flex items-center justify-center py-8">
                <div className="text-center text-destructive">
                  <AlertCircle className="w-8 h-8 mx-auto mb-2" />
                  <p>Failed to load activity log</p>
                </div>
              </div>
            ) : activityLogData?.data.activityLog &&
              activityLogData.data.activityLog.length > 0 ? (
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left text-sm font-medium text-muted-foreground pb-3">
                      Customer
                    </th>
                    <th className="text-left text-sm font-medium text-muted-foreground pb-3">
                      Channel
                    </th>
                    <th className="text-left text-sm font-medium text-muted-foreground pb-3">
                      Assigned To
                    </th>
                    <th className="text-left text-sm font-medium text-muted-foreground pb-3">
                      First Message
                    </th>
                    <th className="text-left text-sm font-medium text-muted-foreground pb-3">
                      Last Reply
                    </th>
                    <th className="text-left text-sm font-medium text-muted-foreground pb-3">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {activityLogData.data.activityLog.map((activity, index) => (
                    <tr
                      key={`${activity.customer}-${index}`}
                      className="border-b border-border"
                    >
                      <td className="py-3 text-sm text-foreground">
                        {activity.customer}
                      </td>
                      <td className="py-3 text-sm text-muted-foreground">
                        {formatChannel(activity.channel)}
                      </td>
                      <td className="py-3 text-sm text-muted-foreground">
                        {activity.assignedTo}
                      </td>
                      <td className="py-3 text-sm text-muted-foreground">
                        {formatTime(activity.firstMessage)}
                      </td>
                      <td className="py-3 text-sm text-muted-foreground">
                        {formatTime(activity.lastReply)}
                      </td>
                      <td className="py-3">
                        <StatusBadge
                          status={
                            activity.status.charAt(0).toUpperCase() +
                            activity.status.slice(1)
                          }
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="flex items-center justify-center py-8">
                <div className="text-center text-muted-foreground">
                  <MessageSquare className="w-8 h-8 mx-auto mb-2" />
                  <p>No message activities found</p>
                </div>
              </div>
            )}
          </div>

          {activityLogData?.data.pagination &&
            activityLogData.data.pagination.totalPages > 1 && (
              <div className="flex justify-center items-center gap-4 pt-4">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setActivityLogFilters((prev) => ({
                      ...prev,
                      page: Math.max(1, (prev.page || 1) - 1),
                    }))
                  }
                  disabled={
                    !activityLogFilters.page ||
                    activityLogFilters.page <= 1 ||
                    activityLogLoading
                  }
                >
                  Previous
                </Button>
                <span className="text-sm text-muted-foreground">
                  Page {activityLogData.data.pagination.page} of{" "}
                  {activityLogData.data.pagination.totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setActivityLogFilters((prev) => ({
                      ...prev,
                      page: (prev.page || 1) + 1,
                    }))
                  }
                  disabled={
                    !activityLogFilters.page ||
                    activityLogFilters.page >=
                      activityLogData.data.pagination.totalPages ||
                    activityLogLoading
                  }
                >
                  Next
                </Button>
              </div>
            )}
        </div>

        {/* Staff Performance Panel - Full Width */}
        <div className="">
          <div className="flex items-center justify-between mb-6 bg-card border border-border p-6 rounded-[14px]">
            <h2 className="text-lg font-semibold text-foreground">
              Staff Performance Panel
            </h2>
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportData}
              className="flex items-center space-x-1"
            >
              <span>Export</span>
              <ChevronDown className="w-4 h-4" />
            </Button>
          </div>

          <div className="overflow-x-auto bg-card rounded-[14px] border border-border p-6">
            {staffPerformanceLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
              </div>
            ) : staffPerformanceError ? (
              <div className="flex items-center justify-center py-8">
                <div className="text-center text-destructive">
                  <AlertCircle className="w-8 h-8 mx-auto mb-2" />
                  <p>Failed to load staff performance</p>
                </div>
              </div>
            ) : staffPerformanceData?.data.performance &&
              staffPerformanceData.data.performance.length > 0 ? (
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left text-sm font-medium text-muted-foreground pb-3">
                      Staff
                    </th>
                    <th className="text-left text-sm font-medium text-muted-foreground pb-3">
                      Messages Handled
                    </th>
                    <th className="text-left text-sm font-medium text-muted-foreground pb-3">
                      Avg Response
                    </th>
                    <th className="text-left text-sm font-medium text-muted-foreground pb-3">
                      Unread
                    </th>
                    <th className="text-left text-sm font-medium text-muted-foreground pb-3">
                      Chats Closed
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {staffPerformanceData.data.performance.map((staff) => (
                    <tr
                      key={staff.staff._id}
                      className="border-b border-border"
                    >
                      <td className="py-3 text-sm text-foreground">
                        {staff.staff.name}
                      </td>
                      <td className="py-3 text-sm text-muted-foreground">
                        {staff.messagesHandled}
                      </td>
                      <td className="py-3 text-sm text-muted-foreground">
                        {staff.avgResponse}
                      </td>
                      <td className="py-3 text-sm text-muted-foreground">
                        {staff.unread}
                      </td>
                      <td className="py-3 text-sm text-muted-foreground">
                        {staff.chatsClosed}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="flex items-center justify-center py-8">
                <div className="text-center text-muted-foreground">
                  <Users className="w-8 h-8 mx-auto mb-2" />
                  <p>No staff performance data found</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Admin Alerts and Integration Settings - 50/50 Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Integration Settings */}
          <div className="bg-card rounded-lg p-6 shadow-sm border border-border">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-foreground">
                Integration Settings
              </h2>
            </div>

            {integrationSettingsLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
              </div>
            ) : integrationSettingsError ? (
              <div className="flex items-center justify-center py-8">
                <div className="text-center text-destructive">
                  <AlertCircle className="w-8 h-8 mx-auto mb-2" />
                  <p>Failed to load integration settings</p>
                </div>
              </div>
            ) : integrationSettingsData?.data ? (
              <>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      {integrationSettingsData.data.integrations.whatsapp
                        .status === "connected" ? (
                        <CheckCircle className="w-5 h-5 text-green-500" />
                      ) : (
                        <AlertCircle className="w-5 h-5 text-red-500" />
                      )}
                      <span className="text-sm font-medium text-foreground">
                        WhatsApp API status:
                      </span>
                    </div>
                    <StatusBadge
                      status={
                        integrationSettingsData.data.integrations.whatsapp
                          .status
                      }
                    />
                  </div>
                  {integrationSettingsData.data.integrations.whatsapp.status ===
                    "error" && (
                    <p className="text-sm text-destructive ml-7">
                      {
                        integrationSettingsData.data.integrations.whatsapp
                          .message
                      }
                    </p>
                  )}

                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      {integrationSettingsData.data.integrations.instagram
                        .status === "connected" ? (
                        <CheckCircle className="w-5 h-5 text-green-500" />
                      ) : (
                        <AlertCircle className="w-5 h-5 text-red-500" />
                      )}
                      <span className="text-sm font-medium text-foreground">
                        Instagram API:
                      </span>
                    </div>
                    <StatusBadge
                      status={
                        integrationSettingsData.data.integrations.instagram
                          .status
                      }
                    />
                  </div>
                  {integrationSettingsData.data.integrations.instagram
                    .status === "error" && (
                    <p className="text-sm text-destructive ml-7">
                      {
                        integrationSettingsData.data.integrations.instagram
                          .message
                      }
                    </p>
                  )}
                </div>

                {/* Platform Status */}
                {integrationSettingsData.data.platformsOffline ? (
                  <div className="mt-6 p-4 bg-yellow-50 dark:bg-yellow-900/30 border border-yellow-200 dark:border-yellow-800 rounded-lg">
                    <div className="flex items-center space-x-2">
                      <AlertTriangle className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
                      <span className="text-sm font-medium text-yellow-800 dark:text-yellow-300">
                        A platform has gone offline
                      </span>
                    </div>
                    <p className="text-sm text-yellow-700 dark:text-yellow-400 mt-1">
                      Last sync:{" "}
                      {formatLastSync(integrationSettingsData.data.lastSync)}
                    </p>
                  </div>
                ) : (
                  <div className="mt-6 p-4 bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-800 rounded-lg">
                    <div className="flex items-center space-x-2">
                      <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
                      <span className="text-sm font-medium text-green-800 dark:text-green-300">
                        All platforms are online
                      </span>
                    </div>
                    <p className="text-sm text-green-700 dark:text-green-400 mt-1">
                      Last sync:{" "}
                      {formatLastSync(integrationSettingsData.data.lastSync)}
                    </p>
                  </div>
                )}
              </>
            ) : (
              <div className="flex items-center justify-center py-8">
                <div className="text-center text-muted-foreground">
                  <AlertCircle className="w-8 h-8 mx-auto mb-2" />
                  <p>No integration status available</p>
                </div>
              </div>
            )}
          </div>
          {/* Admin Alerts */}
          <div className="bg-card rounded-lg p-6 shadow-sm border border-border">
            <h2 className="text-lg font-semibold text-foreground mb-6">
              Admin Alerts
            </h2>
            {adminAlertsLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
              </div>
            ) : adminAlertsError ? (
              <div className="flex items-center justify-center py-8">
                <div className="text-center text-destructive">
                  <AlertCircle className="w-8 h-8 mx-auto mb-2" />
                  <p>Failed to load admin alerts</p>
                </div>
              </div>
            ) : adminAlertsData?.data.alerts &&
              adminAlertsData.data.alerts.length > 0 ? (
              <div className="space-y-4">
                {adminAlertsData.data.alerts.map((alert, index) => (
                  <div
                    key={`${alert.type}-${alert.timestamp}-${index}`}
                    className={`text-sm p-3 rounded-lg ${
                      getAlertType(alert.severity) === "error"
                        ? "bg-red-50 text-red-700 border border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800"
                        : getAlertType(alert.severity) === "warning"
                        ? "bg-yellow-50 text-yellow-700 border border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-300 dark:border-yellow-800"
                        : "bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800"
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <p>{alert.message}</p>
                      {alert.timestamp && (
                        <span className="text-xs opacity-70 ml-2">
                          {formatTime(alert.timestamp)}
                        </span>
                      )}
                    </div>
                    {alert.staffName && (
                      <p className="text-xs mt-1 opacity-80">
                        Staff: {alert.staffName}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center justify-center py-8">
                <div className="text-center text-muted-foreground">
                  <AlertCircle className="w-8 h-8 mx-auto mb-2" />
                  <p>No admin alerts</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
};

export default CrossMessagingMain;
