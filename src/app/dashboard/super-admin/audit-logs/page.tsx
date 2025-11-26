"use client";

import React, { useState } from "react";
import {
  Download,
  AlertTriangle,
  Calendar,
  CandlestickChart,
  Loader2,
} from "lucide-react";
import {
  useActivityLogs,
  useActivityLogsStats,
  formatActivityLogForAudit,
} from "../hooks/useActivityLogs";
import ProtectedRoute from "../../../../components/ProtectedRoute";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { exportTableData } from "@/utils/exportData";
import { toast } from "sonner";

const AuditLogsPage = () => {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(20);
  const [actionTypeFilter, setActionTypeFilter] = useState<string>("");
  const [moduleFilter, setModuleFilter] = useState<
    "product" | "repair" | "notification" | ""
  >("");
  const [severityFilter, setSeverityFilter] = useState<
    "low" | "medium" | "high" | "critical" | ""
  >("");

  // API Hooks
  const {
    logs,
    summary,
    loading: logsLoading,
    error: logsError,
    pagination,
    refetch: refetchLogs,
  } = useActivityLogs({
    page: currentPage,
    limit: pageSize,
    module: moduleFilter || undefined,
    action: actionTypeFilter || undefined,
    severity: severityFilter || undefined,
  });

  const { stats: activityStats, loading: statsLoading } =
    useActivityLogsStats();

  // Transform API data for display
  const auditData = logs.map(formatActivityLogForAudit);

  // Filter security events (high/critical severity)
  const securityEvents = logs
    .filter((log) => log.severity === "high" || log.severity === "critical")
    .slice(0, 5)
    .map((log) => ({
      time: new Date(log.timestamp).toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      }),
      event: log.description,
    }));

  // Generate admin alerts from recent activity
  const adminAlerts = logs
    .filter((log) => log.severity === "medium" || log.severity === "high")
    .slice(0, 3)
    .map((log) => log.description);

  // Handle export functionality
  const handleExportAuditLogs = () => {
    if (!auditData || auditData.length === 0) {
      toast.error("No audit logs to export");
      return;
    }

    try {
      const columnMapping = {
        id: "Action ID",
        staff: "Staff",
        role: "Role",
        actionType: "Action Type",
        description: "Description",
        branch: "Branch",
        timestamp: "Timestamp",
      };

      exportTableData(auditData, columnMapping, {
        filename: `audit-logs-${new Date().toISOString().split("T")[0]}`,
      });

      toast.success("Audit logs exported successfully");
    } catch (error) {
      console.error("Export error:", error);
      toast.error("Failed to export audit logs");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
        <div className="font-inter">
          <h1 className="text-2xl font-semibold text-foreground">Audit Logs</h1>
          <p className="text-muted-foreground text-sm">
            View the system&apos;s Audit log
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={handleExportAuditLogs}
            disabled={!auditData || auditData.length === 0 || logsLoading}
            className="flex text-foreground items-center gap-2 px-4 py-2 border border-border rounded-lg text-sm hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Export
            <Download className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-card rounded-lg p-6 shadow-sm border border-border">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-muted-foreground text-sm mb-1">
                Total Actions Logged
              </p>
              {statsLoading ? (
                <div className="flex items-center">
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  <span className="text-sm text-muted-foreground">
                    Loading...
                  </span>
                </div>
              ) : (
                <p className="text-2xl font-bold text-foreground">
                  {activityStats?.total_logs || summary?.total_logs || 0}
                </p>
              )}
            </div>
            <div className="w-8 h-8 bg-purple-100 dark:bg-purple-900/50 rounded-lg flex items-center justify-center">
              <Calendar className="w-5 h-5 text-green-500 dark:text-green-400" />
            </div>
          </div>
        </div>

        <div className="bg-card rounded-lg p-6 shadow-sm border border-border">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-muted-foreground text-sm mb-1">
                Product Activities
              </p>
              {statsLoading ? (
                <div className="flex items-center">
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  <span className="text-sm text-muted-foreground">
                    Loading...
                  </span>
                </div>
              ) : (
                <p className="text-2xl font-bold text-foreground">
                  {activityStats?.product_logs || summary?.product_logs || 0}
                </p>
              )}
            </div>
            <div className="w-8 h-8 bg-purple-100 dark:bg-purple-900/50 rounded-lg flex items-center justify-center">
              <CandlestickChart className="w-5 h-5 text-yellow-500 dark:text-yellow-400" />
            </div>
          </div>
        </div>

        <div className="bg-card rounded-lg p-6 shadow-sm border border-border">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-muted-foreground text-sm mb-1">
                Security Events
              </p>
              {statsLoading ? (
                <div className="flex items-center">
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  <span className="text-sm text-muted-foreground">
                    Loading...
                  </span>
                </div>
              ) : (
                <p className="text-2xl font-bold text-foreground">
                  {securityEvents.length} Events
                </p>
              )}
            </div>
            <div className="w-8 h-8 bg-purple-100 dark:bg-purple-900/50 rounded-lg flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-red-500 dark:text-red-400" />
            </div>
          </div>
        </div>

        <div className="bg-card rounded-lg p-6 shadow-sm border border-border">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-muted-foreground text-sm mb-1">
                Repair Activities
              </p>
              {statsLoading ? (
                <div className="flex items-center">
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  <span className="text-sm text-muted-foreground">
                    Loading...
                  </span>
                </div>
              ) : (
                <p className="text-2xl font-bold text-foreground">
                  {activityStats?.repair_logs || summary?.repair_logs || 0}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Audit Log Table */}
      <div className=" mb-6">
        <div className="p-4 border-b border-border bg-card mb-6 rounded-[14px]">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <h2 className="text-lg font-semibold text-foreground font-inter">
              Audit Log
            </h2>
            <div className="flex flex-wrap gap-3">
              <Select
                value={moduleFilter}
                onValueChange={(value) =>
                  setModuleFilter(
                    value as "product" | "repair" | "notification" | ""
                  )
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="All Modules" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="All">All Modules</SelectItem>
                  <SelectItem value="product">Product</SelectItem>
                  <SelectItem value="repair">Repair</SelectItem>
                  <SelectItem value="notification">Notification</SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={severityFilter}
                onValueChange={(value) =>
                  setSeverityFilter(
                    value as "low" | "medium" | "high" | "critical" | ""
                  )
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="All Severity" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="All">All Severity</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="critical">Critical</SelectItem>
                </SelectContent>
              </Select>

              <button
                onClick={() => {
                  setModuleFilter("");
                  setSeverityFilter("");
                  setActionTypeFilter("");
                }}
                className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground px-3 py-1.5 border border-border rounded"
              >
                Clear Filters
              </button>

              <button
                onClick={handleExportAuditLogs}
                disabled={!auditData || auditData.length === 0 || logsLoading}
                className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground px-3 py-1.5 border border-border rounded disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Export
                <Download className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto bg-card rounded-[14px] border border-border">
          <table className="w-full">
            <thead className="bg-muted font-archivo">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Action ID
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Staff
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Role
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Action Type
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Description
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Branch
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Timestamp
                </th>
              </tr>
            </thead>
            <tbody className="bg-card divide-y divide-border font-inter">
              {logsLoading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center">
                    <div className="flex items-center justify-center">
                      <Loader2 className="w-6 h-6 animate-spin text-[#E866B7] mr-2" />
                      <span className="text-muted-foreground">
                        Loading audit logs...
                      </span>
                    </div>
                  </td>
                </tr>
              ) : logsError ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-12 text-center text-destructive"
                  >
                    Error loading audit logs: {logsError}
                  </td>
                </tr>
              ) : auditData.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-12 text-center text-muted-foreground"
                  >
                    No audit logs found
                  </td>
                </tr>
              ) : (
                auditData.map((item, index) => (
                  <tr key={item.id || index} className="hover:bg-muted/50">
                    <td className="px-6 py-5.5 text-sm text-foreground">
                      {item.id}
                    </td>
                    <td className="px-6 py-5.5 text-sm text-foreground">
                      {item.staff}
                    </td>
                    <td className="px-6 py-5.5 text-sm text-muted-foreground">
                      {item.role}
                    </td>
                    <td className="px-6 py-5.5 text-sm text-muted-foreground">
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${
                          item.severity === "critical"
                            ? "bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-400"
                            : item.severity === "high"
                            ? "bg-orange-100 text-orange-800 dark:bg-orange-900/50 dark:text-orange-400"
                            : item.severity === "medium"
                            ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-400"
                            : "bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-400"
                        }`}
                      >
                        {item.actionType}
                      </span>
                    </td>
                    <td className="px-6 py-5.5 text-sm text-muted-foreground">
                      {item.description}
                    </td>
                    <td className="px-6 py-5.5 text-sm text-muted-foreground">
                      {String(item.branch)}
                    </td>
                    <td className="px-6 py-5.5 text-sm text-muted-foreground">
                      {item.timestamp}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="p-4 border-t border-border flex items-center justify-between">
          <div className="text-sm text-muted-foreground">
            {pagination && (
              <>
                Showing {(pagination.page - 1) * pagination.limit + 1} to{" "}
                {Math.min(pagination.page * pagination.limit, pagination.total)}{" "}
                of {pagination.total} results
              </>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
              disabled={currentPage === 1 || logsLoading}
              className="px-3 py-1 border border-border rounded text-sm hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed text-foreground"
            >
              Previous
            </button>
            <span className="px-3 py-1 text-sm text-foreground">
              Page {currentPage} of {pagination?.pages || 1}
            </span>
            <button
              onClick={() => setCurrentPage((prev) => prev + 1)}
              disabled={currentPage >= (pagination?.pages || 1) || logsLoading}
              className="px-3 py-1 border border-border rounded text-sm hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed text-foreground"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Admin Alerts */}
        <div className="bg-card rounded-lg shadow-sm border border-border">
          <div className="p-4 border-b border-border bg-muted">
            <h3 className="text-lg font-semibold text-foreground font-archivo">
              Admin Alerts
            </h3>
          </div>
          <div className="p-4 font-inter">
            <div className="space-y-3">
              {logsLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-5 h-5 animate-spin text-[#E866B7] mr-2" />
                  <span className="text-muted-foreground text-sm">
                    Loading alerts...
                  </span>
                </div>
              ) : adminAlerts.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground text-sm">
                  No recent alerts
                </div>
              ) : (
                adminAlerts.map((alert, index) => (
                  <div
                    key={index}
                    className="text-sm text-foreground py-2 border-b border-border last:border-b-0"
                  >
                    {alert}
                  </div>
                ))
              )}
            </div>
            {adminAlerts.length > 0 && (
              <div className="mt-4 text-center">
                <button
                  onClick={() => refetchLogs()}
                  className="text-orange-500 dark:text-orange-400 text-sm hover:text-orange-600 dark:hover:text-orange-300"
                >
                  Refresh Alerts
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Security Event Log */}
        <div className="bg-card rounded-lg shadow-sm border border-border">
          <div className="p-4 border-b border-border flex justify-between items-center bg-muted">
            <h3 className="text-lg font-semibold text-foreground font-archivo">
              Security Event Log
            </h3>
            <button
              onClick={() => {
                if (securityEvents.length === 0) {
                  toast.error("No security events to export");
                  return;
                }
                try {
                  exportTableData(
                    securityEvents.map((event) => ({
                      time: event.time,
                      event: event.event,
                    })),
                    {
                      time: "Time",
                      event: "Event",
                    },
                    {
                      filename: `security-events-${
                        new Date().toISOString().split("T")[0]
                      }`,
                    }
                  );
                  toast.success("Security events exported successfully");
                } catch (error) {
                  console.error("Export error:", error);
                  toast.error("Failed to export security events");
                }
              }}
              disabled={securityEvents.length === 0 || logsLoading}
              className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Export
              <Download className="w-4 h-4" />
            </button>
          </div>
          <div className="p-4 font-inter">
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-xs font-medium text-muted-foreground uppercase tracking-wider pb-2 border-b border-border">
                <div>Time</div>
                <div>Event</div>
              </div>
              {logsLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-5 h-5 animate-spin text-[#E866B7] mr-2" />
                  <span className="text-muted-foreground text-sm">
                    Loading security events...
                  </span>
                </div>
              ) : securityEvents.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground text-sm">
                  No security events found
                </div>
              ) : (
                securityEvents.map((event, index) => (
                  <div key={index} className="grid grid-cols-2 gap-4 text-sm">
                    <div className="text-foreground">{event.time}</div>
                    <div className="text-muted-foreground">{event.event}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const ProtectedAuditLogsPage = () => {
  return (
    <ProtectedRoute requiredRoles={["Super Admin", "Admin"]}>
      <AuditLogsPage />
    </ProtectedRoute>
  );
};

export default ProtectedAuditLogsPage;
