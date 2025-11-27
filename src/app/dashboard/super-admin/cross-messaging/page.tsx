"use client";

import React from "react";
import {
  ChevronDown,
  MessageSquare,
  AlertTriangle,
  Clock,
  Users,
  AlertCircle,
  CheckCircle,
} from "lucide-react";
import { useAuth } from "../../../../hooks/useAuth";
import ProtectedRoute from "../../../../components/ProtectedRoute";
import MetricCard from "./_components/metricCard";

interface IntegrationStatus {
  whatsapp: {
    status: "Connected" | "Error";
    message?: string;
  };
  instagram: {
    status: "Connected" | "Error";
    message?: string;
  };
  facebook: {
    status: "Connected" | "Error";
    message?: string;
  };
}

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

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusStyles(
        status
      )}`}
    >
      {status}
    </span>
  );
};

const CrossMessagingMain = () => {
  const { user } = useAuth();

  // Dummy analytics data while APIs are not ready
  const messagingStats = {
    totalMessages: {
      count: 128,
      percentageChange: 1.8,
      timeframe: "today",
    },
    unreadMessages: {
      count: 14,
      percentageChange: -4.3,
      timeframe: "today",
    },
    avgResponseTime: {
      time: "3 mins",
      percentageChange: -0.8,
      timeframe: "today",
    },
    onlineSalesRep: {
      active: 3,
      total: 4,
      percentageChange: 2.1,
      timeframe: "today",
    },
  };

  const messageActivities = [
    {
      id: "1",
      customer: "Adékéke Semiu",
      channel: "WhatsApp",
      assignedTo: "Nifemi",
      firstMessage: "10:02 AM",
      lastReply: "10:18 AM",
      status: "Active" as const,
    },
    {
      id: "2",
      customer: "Osas Chibuzor",
      channel: "Instagram",
      assignedTo: "Dennis",
      firstMessage: "09:50 AM",
      lastReply: "11:18 AM",
      status: "Closed" as const,
    },
    {
      id: "3",
      customer: "Osas Chibuzor",
      channel: "Facebook",
      assignedTo: "Dennis",
      firstMessage: "09:50 AM",
      lastReply: "11:18 AM",
      status: "Active" as const,
    },
  ];

  const staffPerformance = [
    {
      id: "1",
      name: "Nifemi",
      messagesHandled: 48,
      avgResponse: "2m 12s",
      unread: 3,
      chatsClosed: 41,
    },
    {
      id: "2",
      name: "Dennis",
      messagesHandled: 48,
      avgResponse: "2m 12s",
      unread: 3,
      chatsClosed: 41,
    },
  ];

  const integrationStatus: IntegrationStatus = {
    whatsapp: { status: "Connected" },
    instagram: { status: "Connected" },
    facebook: { status: "Error", message: "Token expired" },
  };

  const adminAlerts = [
    { id: "1", message: "WhatsApp integration healthy", type: "info" as const },
    {
      id: "2",
      message: "Instagram rate limit approaching",
      type: "warning" as const,
    },
    { id: "3", message: "Facebook integration failed", type: "error" as const },
  ];

  const platformStatus = {
    isOffline: false,
    lastSync: "Today, 09:30 AM",
  };

  const handleExportData = () => {
    console.log("Export data clicked");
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <MetricCard
            title="Total Messages today"
            value={messagingStats.totalMessages.count}
            percentageChange={messagingStats.totalMessages.percentageChange}
            timeframe={messagingStats.totalMessages.timeframe}
            bgColor="bg-orange-100 dark:bg-orange-900/50"
            icon={
              <MessageSquare className="w-6 h-6 text-orange-600 dark:text-orange-400" />
            }
          />
          <MetricCard
            title="Unread messages"
            value={messagingStats.unreadMessages.count}
            percentageChange={messagingStats.unreadMessages.percentageChange}
            timeframe={messagingStats.unreadMessages.timeframe}
            bgColor="bg-pink-100 dark:bg-pink-900/50"
            icon={
              <AlertTriangle className="w-6 h-6 text-pink-600 dark:text-pink-400" />
            }
          />
          <MetricCard
            title="Avg response time"
            value={messagingStats.avgResponseTime.time}
            percentageChange={messagingStats.avgResponseTime.percentageChange}
            timeframe={messagingStats.avgResponseTime.timeframe}
            bgColor="bg-purple-100 dark:bg-purple-900/50"
            icon={
              <Clock className="w-6 h-6 text-purple-600 dark:text-purple-400" />
            }
          />
          <MetricCard
            title="Online sales rep active"
            value={`${messagingStats.onlineSalesRep.active}/${messagingStats.onlineSalesRep.total}`}
            percentageChange={messagingStats.onlineSalesRep.percentageChange}
            timeframe={messagingStats.onlineSalesRep.timeframe}
            bgColor="bg-green-100 dark:bg-green-900/50"
            icon={
              <Users className="w-6 h-6 text-green-600 dark:text-green-400" />
            }
          />
        </div>

        {/* Message Activity Log */}
        <div className="">
          <div className="flex items-center justify-between mb-6 bg-card border border-border p-6 rounded-[14px]">
            <h2 className="text-lg font-semibold text-foreground">
              Message Activity Log
            </h2>
            <div className="flex items-center space-x-4">
              <button className="flex items-center space-x-1 text-sm text-muted-foreground border border-border px-3 py-1 rounded hover:bg-muted">
                <span>Sales rep</span>
                <ChevronDown className="w-4 h-4" />
              </button>
              <button className="flex items-center space-x-1 text-sm text-muted-foreground border border-border px-3 py-1 rounded hover:bg-muted">
                <span>Time</span>
                <ChevronDown className="w-4 h-4" />
              </button>
              <button className="flex items-center space-x-1 text-sm text-muted-foreground border border-border px-3 py-1 rounded hover:bg-muted">
                <span>Status</span>
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="overflow-x-auto bg-card rounded-[14px] border border-border p-6">
            {messageActivities && messageActivities.length > 0 ? (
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
                  {messageActivities.map((activity) => (
                    <tr key={activity.id} className="border-b border-border">
                      <td className="py-3 text-sm text-foreground">
                        {activity.customer}
                      </td>
                      <td className="py-3 text-sm text-muted-foreground">
                        {activity.channel}
                      </td>
                      <td className="py-3 text-sm text-muted-foreground">
                        {activity.assignedTo}
                      </td>
                      <td className="py-3 text-sm text-muted-foreground">
                        {activity.firstMessage}
                      </td>
                      <td className="py-3 text-sm text-muted-foreground">
                        {activity.lastReply}
                      </td>
                      <td className="py-3">
                        <StatusBadge status={activity.status} />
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

          <div className="flex justify-center pt-4">
            <button className="text-orange-500 dark:text-orange-400 text-sm font-medium hover:text-orange-600 dark:hover:text-orange-300">
              View More
            </button>
          </div>
        </div>

        {/* Staff Performance Panel - Full Width */}
        <div className="">
          <div className="flex items-center justify-between mb-6 bg-card border border-border p-6 rounded-[14px]">
            <h2 className="text-lg font-semibold text-foreground">
              Staff Performance Panel
            </h2>
            <button
              onClick={handleExportData}
              className="flex items-center space-x-1 text-sm text-muted-foreground border border-border px-3 py-1 rounded hover:bg-muted"
            >
              <span>Export</span>
              <ChevronDown className="w-4 h-4" />
            </button>
          </div>

          <div className="overflow-x-auto bg-card rounded-[14px] border border-border p-6">
            {staffPerformance && staffPerformance.length > 0 ? (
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
                  {staffPerformance.map((staff) => (
                    <tr key={staff.id} className="border-b border-border">
                      <td className="py-3 text-sm text-foreground">
                        {staff.name}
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

            {integrationStatus ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    {integrationStatus.whatsapp.status === "Connected" ? (
                      <CheckCircle className="w-5 h-5 text-green-500" />
                    ) : (
                      <AlertCircle className="w-5 h-5 text-red-500" />
                    )}
                    <span className="text-sm font-medium text-foreground">
                      WhatsApp API status:
                    </span>
                  </div>
                  <StatusBadge status={integrationStatus.whatsapp.status} />
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    {integrationStatus.instagram.status === "Connected" ? (
                      <CheckCircle className="w-5 h-5 text-green-500" />
                    ) : (
                      <AlertCircle className="w-5 h-5 text-red-500" />
                    )}
                    <span className="text-sm font-medium text-foreground">
                      Instagram API:
                    </span>
                  </div>
                  <StatusBadge status={integrationStatus.instagram.status} />
                </div>
                {integrationStatus.instagram.message && (
                  <p className="text-sm text-destructive ml-7">
                    {integrationStatus.instagram.message}
                  </p>
                )}

                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    {integrationStatus.facebook.status === "Connected" ? (
                      <CheckCircle className="w-5 h-5 text-green-500" />
                    ) : (
                      <AlertCircle className="w-5 h-5 text-red-500" />
                    )}
                    <span className="text-sm font-medium text-foreground">
                      Facebook Messenger:
                    </span>
                  </div>
                  <StatusBadge status={integrationStatus.facebook.status} />
                </div>
                {integrationStatus.facebook.message && (
                  <p className="text-sm text-destructive ml-7">
                    {integrationStatus.facebook.message}
                  </p>
                )}
              </div>
            ) : (
              <div className="flex items-center justify-center py-8">
                <div className="text-center text-muted-foreground">
                  <AlertCircle className="w-8 h-8 mx-auto mb-2" />
                  <p>No integration status available</p>
                </div>
              </div>
            )}

            {/* Platform Status */}
            {platformStatus && platformStatus.isOffline ? (
              <div className="mt-6 p-4 bg-yellow-50 dark:bg-yellow-900/30 border border-yellow-200 dark:border-yellow-800 rounded-lg">
                <div className="flex items-center space-x-2">
                  <AlertTriangle className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
                  <span className="text-sm font-medium text-yellow-800 dark:text-yellow-300">
                    A platform has gone offline
                  </span>
                </div>
                <p className="text-sm text-yellow-700 dark:text-yellow-400 mt-1">
                  Last sync: {platformStatus.lastSync}
                </p>
              </div>
            ) : platformStatus && !platformStatus.isOffline ? (
              <div className="mt-6 p-4 bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-800 rounded-lg">
                <div className="flex items-center space-x-2">
                  <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
                  <span className="text-sm font-medium text-green-800 dark:text-green-300">
                    All platforms are online
                  </span>
                </div>
                <p className="text-sm text-green-700 dark:text-green-400 mt-1">
                  Last sync: {platformStatus.lastSync}
                </p>
              </div>
            ) : null}
          </div>
          {/* Admin Alerts */}
          <div className="bg-card rounded-lg p-6 shadow-sm border border-border">
            <h2 className="text-lg font-semibold text-foreground mb-6">
              Admin Alerts
            </h2>
            {adminAlerts && adminAlerts.length > 0 ? (
              <div className="space-y-4">
                {adminAlerts.map((alert) => (
                  <div
                    key={alert.id}
                    className={`text-sm p-3 rounded-lg ${
                      alert.type === "error"
                        ? "bg-red-50 text-red-700 border border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800"
                        : alert.type === "warning"
                        ? "bg-yellow-50 text-yellow-700 border border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-300 dark:border-yellow-800"
                        : "bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800"
                    }`}
                  >
                    {alert.message}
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
