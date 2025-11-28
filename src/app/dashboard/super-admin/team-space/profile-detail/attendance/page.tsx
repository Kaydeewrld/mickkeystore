"use client";
import React, { useState, useEffect, Suspense } from "react";
import { Icon } from "@iconify/react";
import {
  useUserAttendance,
  useCurrentDayAttendance,
  useAttendanceOperations,
  useAttendanceStats,
} from "../../../hooks/useEmployeeOperations";
import { useAuth } from "../../../../../../hooks/useAuth";
import ProtectedRoute from "../../../../../../components/ProtectedRoute";
import { useSearchParams } from "next/navigation";

function AttendanceTableContent() {
  const [employeeId, setEmployeeId] = useState<string | null>(null);
  const [dateRange, setDateRange] = useState({
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
      .toISOString()
      .split("T")[0], // 30 days ago
    endDate: new Date().toISOString().split("T")[0], // Today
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
    data: attendance,
    isLoading: attendanceLoading,
    error: attendanceError,
    refetch: refetchAttendance,
  } = useUserAttendance(employeeId || "", {
    startDate: dateRange.startDate,
    endDate: dateRange.endDate,
  });

  const {
    data: currentAttendance,
    isLoading: currentLoading,
    error: currentError,
  } = useCurrentDayAttendance();
  const {
    clockIn,
    clockOut,
    loading: operationLoading,
  } = useAttendanceOperations();
  const {
    data: stats,
    isLoading: statsLoading,
    error: statsError,
  } = useAttendanceStats({
    startDate: dateRange.startDate,
    endDate: dateRange.endDate,
    userId: employeeId || undefined,
  });

  const handleClockIn = async () => {
    try {
      await clockIn();
      refetchAttendance();
    } catch (error) {
      console.error("Error clocking in:", error);
    }
  };

  const handleClockOut = async () => {
    try {
      await clockOut();
      refetchAttendance();
    } catch (error) {
      console.error("Error clocking out:", error);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "2-digit",
      year: "numeric",
    });
  };

  const formatTime = (timeString: string) => {
    return new Date(timeString).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };
  return (
    <div className="space-y-6">
      {/* Clock In/Out Section */}
      <div className="bg-card rounded-lg p-6 shadow-sm border border-border">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h3 className="text-lg font-semibold text-foreground mb-2">
              Today&apos;s Attendance
            </h3>
            {currentLoading ? (
              <div className="flex items-center">
                <Icon
                  icon="mage:loader"
                  className="w-4 h-4 animate-spin text-primary mr-2"
                />
                <span className="text-muted-foreground">Loading...</span>
              </div>
            ) : currentAttendance ? (
              <div className="text-sm text-muted-foreground">
                <p>
                  Clock In:{" "}
                  {formatTime(currentAttendance?.attendance?.clockInTime || "")}
                </p>
                {currentAttendance?.attendance?.clockOutTime && (
                  <p>
                    Clock Out:{" "}
                    {formatTime(
                      currentAttendance?.attendance?.clockOutTime || ""
                    )}
                  </p>
                )}
                <p>
                  Status:{" "}
                  <span
                    className={`font-medium ${
                      currentAttendance?.attendance?.status === "Late"
                        ? "text-destructive"
                        : "text-green-600 dark:text-green-400"
                    }`}
                  >
                    {currentAttendance?.attendance?.status}
                  </span>
                </p>
              </div>
            ) : (
              <p className="text-muted-foreground">
                No attendance record for today
              </p>
            )}
          </div>
          <div className="flex gap-3">
            {!currentAttendance?.hasClockedIn && (
              <button
                onClick={handleClockIn}
                disabled={operationLoading}
                className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Icon icon="mage:play" className="w-4 h-4" />
                Clock In
              </button>
            )}
            {currentAttendance?.hasClockedIn &&
              !currentAttendance?.hasClockedOut && (
                <button
                  onClick={handleClockOut}
                  disabled={operationLoading}
                  className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Icon icon="mage:stop" className="w-4 h-4" />
                  Clock Out
                </button>
              )}
            {currentAttendance?.hasClockedIn &&
              currentAttendance?.hasClockedOut && (
                <span className="px-4 py-2 bg-muted text-muted-foreground rounded-lg">
                  Completed for today
                </span>
              )}
          </div>
        </div>
      </div>

      {/* Attendance Stats */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-card p-4 rounded-lg shadow-sm border border-border">
            <div className="text-2xl font-bold text-yellow-500">
              {stats?.data?.presentDays}
            </div>
            <div className="text-sm text-muted-foreground">Present Days</div>
          </div>
          <div className="bg-card p-4 rounded-lg shadow-sm border border-border">
            <div className="text-2xl font-bold text-red-600 dark:text-red-400">
              {stats?.data?.absentDays}
            </div>
            <div className="text-sm text-muted-foreground">Absent Days</div>
          </div>
          <div className="bg-card p-4 rounded-lg shadow-sm border border-border">
            <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">
              {stats?.data?.lateDays}
            </div>
            <div className="text-sm text-muted-foreground">Late Days</div>
          </div>
          <div className="bg-card p-4 rounded-lg shadow-sm border border-border">
            <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
              {stats?.data?.attendanceRate}%
            </div>
            <div className="text-sm text-muted-foreground">Attendance Rate</div>
          </div>
        </div>
      )}

      {/* Date Range Filter */}
      <div className="bg-card p-4 rounded-lg shadow-sm border border-border">
        <div className="flex items-center gap-4 flex-wrap">
          <label className="text-sm font-medium text-foreground">
            Date Range:
          </label>
          <input
            type="date"
            value={dateRange.startDate}
            onChange={(e) =>
              setDateRange((prev) => ({ ...prev, startDate: e.target.value }))
            }
            className="px-3 py-2 border border-input rounded-lg text-sm bg-card text-foreground"
          />
          <span className="text-muted-foreground">to</span>
          <input
            type="date"
            value={dateRange.endDate}
            onChange={(e) =>
              setDateRange((prev) => ({ ...prev, endDate: e.target.value }))
            }
            className="px-3 py-2 border border-input rounded-lg text-sm bg-card text-foreground"
          />
        </div>
      </div>

      {/* Attendance Table */}
      <div className="bg-card rounded-lg shadow-sm border border-border">
        <div className="px-6 py-4 border-b border-border">
          <h3 className="text-lg font-semibold text-foreground">
            Attendance History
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
                  Clock In
                </th>
                <th className="px-6 py-3 text-left text-xs text-muted-foreground tracking-wider">
                  Clock Out
                </th>
                <th className="px-6 py-3 text-left text-xs text-muted-foreground tracking-wider">
                  Break
                </th>
                <th className="px-6 py-3 text-left text-xs text-muted-foreground tracking-wider">
                  Work Hours
                </th>
                <th className="px-6 py-3 text-left text-xs text-muted-foreground tracking-wider">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {attendanceLoading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center">
                    <div className="flex items-center justify-center">
                      <Icon
                        icon="mage:loader"
                        className="w-6 h-6 animate-spin text-primary mr-2"
                      />
                      <span className="text-muted-foreground">
                        Loading attendance...
                      </span>
                    </div>
                  </td>
                </tr>
              ) : attendanceError ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-12 text-center text-destructive"
                  >
                    Error loading attendance: {attendanceError?.error}
                  </td>
                </tr>
              ) : attendance?.attendance?.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-12 text-center text-muted-foreground"
                  >
                    No attendance records found
                  </td>
                </tr>
              ) : (
                attendance?.attendance?.map((record, index) => (
                  <tr key={record._id || index} className="hover:bg-muted">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground">
                      {formatDate(record.date)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground">
                      {formatTime(record.clockInTime)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground">
                      {record.clockOutTime
                        ? formatTime(record.clockOutTime)
                        : "-"}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground">
                      {record.breakTime || "-"}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground">
                      {record.workHours || "-"}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex px-3 py-1 text-xs font-medium rounded-sm ${
                          record.status === "Late"
                            ? "bg-red-500 text-white"
                            : record.status === "On Time"
                            ? "bg-green-500 text-white"
                            : "bg-muted-foreground text-white"
                        }`}
                      >
                        {record.status}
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

const AttendanceTableLoadingFallback = () => (
  <div className="flex-1 bg-background min-h-screen flex items-center justify-center">
    <div className="text-center">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
      <p className="text-muted-foreground">Loading attendance management...</p>
    </div>
  </div>
);

const AttendancePage = () => {
  return (
    <ProtectedRoute requiredRoles={["Super Admin", "Admin", "Staff"]}>
      <Suspense fallback={<AttendanceTableLoadingFallback />}>
        <AttendanceTableContent />
      </Suspense>
    </ProtectedRoute>
  );
};

export default AttendancePage;
