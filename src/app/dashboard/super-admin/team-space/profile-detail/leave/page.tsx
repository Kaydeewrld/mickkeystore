"use client";
import React, { useState, useEffect, Suspense } from "react";
import { Icon } from "@iconify/react";
import {
  useUserLeaveRequests,
  useLeaveOperations,
  useLeaveStats,
} from "../../../hooks/useEmployeeOperations";
import { useAuth } from "../../../../../../hooks/useAuth";
import ProtectedRoute from "../../../../../../components/ProtectedRoute";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";

function LeaveTableContent() {
  const [employeeId, setEmployeeId] = useState<string | null>(null);
  const [showNewLeaveForm, setShowNewLeaveForm] = useState(false);
  const [newLeaveData, setNewLeaveData] = useState({
    startDate: "",
    endDate: "",
    reason: "",
  });

  const { user } = useAuth();
  const searchParams = useSearchParams();

  // Get employee ID from URL params or use current user
  useEffect(() => {
    const empId = searchParams.get("employeeId");
    setEmployeeId(empId || user?._id || null);
  }, [searchParams, user]);

  // API hooks
  const {
    leaveRequests,
    loading: leaveLoading,
    error: leaveError,
    refetch: refetchLeaveRequests,
  } = useUserLeaveRequests(employeeId || "");
  const { createLeaveRequest, loading: operationLoading } =
    useLeaveOperations();
  const { stats } = useLeaveStats();

  const handleCreateLeaveRequest = async () => {
    if (
      !newLeaveData.startDate ||
      !newLeaveData.endDate ||
      !newLeaveData.reason
    ) {
      toast.warning("Please fill in all required fields");
      return;
    }

    try {
      await createLeaveRequest({
        startDate: newLeaveData.startDate,
        endDate: newLeaveData.endDate,
        reason: newLeaveData.reason,
        manager: employeeId || user?._id || "",
      });

      setNewLeaveData({
        startDate: "",
        endDate: "",
        reason: "",
      });
      setShowNewLeaveForm(false);
      refetchLeaveRequests();
      toast.success("Leave request submitted successfully");
    } catch (error) {
      console.error("Error creating leave request:", error);
      toast.error("Error creating leave request");
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "2-digit",
      year: "numeric",
    });
  };

  const calculateDays = (startDate: string, endDate: string) => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    return diffDays;
  };
  return (
    <div className="space-y-6">
      {/* Leave Stats */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-card p-4 rounded-lg shadow-sm border border-border">
            <div className="text-2xl font-bold text-yellow-500">
              {stats.totalRequests}
            </div>
            <div className="text-sm text-muted-foreground">Total Requests</div>
          </div>
          <div className="bg-card p-4 rounded-lg shadow-sm border border-border">
            <div className="text-2xl font-bold text-green-600 dark:text-green-400">
              {stats.approvedRequests}
            </div>
            <div className="text-sm text-muted-foreground">Approved</div>
          </div>
          <div className="bg-card p-4 rounded-lg shadow-sm border border-border">
            <div className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">
              {stats.pendingRequests}
            </div>
            <div className="text-sm text-muted-foreground">Pending</div>
          </div>
          <div className="bg-card p-4 rounded-lg shadow-sm border border-border">
            <div className="text-2xl font-bold text-red-600 dark:text-red-400">
              {stats.rejectedRequests}
            </div>
            <div className="text-sm text-muted-foreground">Rejected</div>
          </div>
        </div>
      )}

      {/* New Leave Request Button */}
      <div className="flex justify-end">
        <button
          onClick={() => setShowNewLeaveForm(true)}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90"
        >
          <Icon icon="mage:plus" className="w-4 h-4" />
          New Leave Request
        </button>
      </div>

      {/* New Leave Request Form Modal */}
      {showNewLeaveForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-card rounded-lg p-6 w-full max-w-md border border-border">
            <h3 className="text-lg font-semibold text-foreground mb-4">
              New Leave Request
            </h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Start Date
                </label>
                <input
                  type="date"
                  value={newLeaveData.startDate}
                  onChange={(e) =>
                    setNewLeaveData((prev) => ({
                      ...prev,
                      startDate: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 border border-input rounded-lg text-sm bg-card text-foreground"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  End Date
                </label>
                <input
                  type="date"
                  value={newLeaveData.endDate}
                  onChange={(e) =>
                    setNewLeaveData((prev) => ({
                      ...prev,
                      endDate: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 border border-input rounded-lg text-sm bg-card text-foreground"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Reason
                </label>
                <textarea
                  value={newLeaveData.reason}
                  onChange={(e) =>
                    setNewLeaveData((prev) => ({
                      ...prev,
                      reason: e.target.value,
                    }))
                  }
                  rows={3}
                  className="w-full px-3 py-2 border border-input rounded-lg text-sm bg-card text-foreground"
                  placeholder="Enter reason for leave..."
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setShowNewLeaveForm(false)}
                className="px-4 py-2 text-muted-foreground bg-muted rounded-lg hover:bg-muted/80"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateLeaveRequest}
                disabled={operationLoading}
                className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {operationLoading ? "Submitting..." : "Submit Request"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Leave Requests Table */}
      <div className="bg-card rounded-lg shadow-sm border border-border">
        <div className="px-6 py-4 border-b border-border">
          <h3 className="text-lg font-semibold text-foreground">
            Leave Requests
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-muted">
              <tr>
                <th className="px-6 py-3 text-left text-xs text-muted-foreground tracking-wider">
                  Date
                </th>
                <th className="px-6 py-3 text-left text-xs text-muted-foreground tracking-wider">
                  Duration
                </th>
                <th className="px-6 py-3 text-left text-xs text-muted-foreground tracking-wider">
                  Days
                </th>
                <th className="px-6 py-3 text-left text-xs text-muted-foreground tracking-wider">
                  Type
                </th>
                <th className="px-6 py-3 text-left text-xs text-muted-foreground tracking-wider">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {leaveLoading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center">
                    <div className="flex items-center justify-center">
                      <Icon
                        icon="mage:loader"
                        className="w-6 h-6 animate-spin text-primary mr-2"
                      />
                      <span className="text-muted-foreground">
                        Loading leave requests...
                      </span>
                    </div>
                  </td>
                </tr>
              ) : leaveError ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-6 py-12 text-center text-destructive"
                  >
                    Error loading leave requests: {leaveError?.error}
                  </td>
                </tr>
              ) : leaveRequests.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-6 py-12 text-center text-muted-foreground"
                  >
                    No leave requests found
                  </td>
                </tr>
              ) : (
                leaveRequests.map((request, index) => (
                  <tr key={request._id || index} className="hover:bg-muted">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground">
                      {formatDate(request.createdAt)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground">
                      {formatDate(request.startDate)} -{" "}
                      {formatDate(request.endDate)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground">
                      {calculateDays(request.startDate, request.endDate)} Days
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground capitalize">
                      {request.reason}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex px-3 py-1 text-xs font-medium rounded-sm ${
                          request.status === "Approved"
                            ? "bg-green-500 text-white"
                            : request.status === "Pending"
                            ? "bg-yellow-500 text-white"
                            : "bg-red-500 text-white"
                        }`}
                      >
                        {request.status.charAt(0).toUpperCase() +
                          request.status.slice(1)}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

const LeaveTableLoadingFallback = () => (
  <div className="flex-1 bg-background min-h-screen flex items-center justify-center">
    <div className="text-center">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
      <p className="text-muted-foreground">Loading leave management...</p>
    </div>
  </div>
);

const LeavePage = () => {
  return (
    <ProtectedRoute requiredRoles={["Super Admin", "Admin", "Staff"]}>
      <Suspense fallback={<LeaveTableLoadingFallback />}>
        <LeaveTableContent />
      </Suspense>
    </ProtectedRoute>
  );
};

export default LeavePage;
