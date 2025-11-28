"use client";

import React, { useState, useEffect, Suspense } from "react";
import { Icon } from "@iconify/react";
import { useEmployee } from "../../hooks/useEmployees";
import { useAuth } from "../../../../../hooks/useAuth";
import ProtectedRoute from "../../../../../components/ProtectedRoute";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

interface TabItem {
  id: string;
  label: string;
  icon: string;
}

const tabs: TabItem[] = [
  { id: "personal", label: "Personal Information", icon: "mage:users" },
  { id: "job", label: "Job Information", icon: "mage:briefcase" },
  { id: "account", label: "Account Access", icon: "mage:shield" },
  { id: "attendance", label: "Attendance", icon: "mage:clock" },
  { id: "leave", label: "Leave Management", icon: "mage:calendar" },
];

function EmployeePageContent() {
  const [activeTab, setActiveTab] = useState("personal");
  const [employeeId, setEmployeeId] = useState<string | null>(null);

  const { user } = useAuth();
  const searchParams = useSearchParams();

  // Get employee ID from URL params or use current user
  useEffect(() => {
    const empId = searchParams.get("employeeId");
    setEmployeeId(empId || user?._id || null);
  }, [searchParams, user]);

  // Fetch employee data
  const {
    employee,
    loading: employeeLoading,
    error: employeeError,
  } = useEmployee(employeeId || "");

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "2-digit",
      year: "numeric",
    });
  };

  const renderTabContent = () => {
    if (employeeLoading) {
      return (
        <div className="p-6 flex items-center justify-center">
          <div className="text-center">
            <Icon
              icon="mage:loader"
              className="w-8 h-8 animate-spin text-primary mx-auto mb-4"
            />
            <p className="text-muted-foreground">Loading employee data...</p>
          </div>
        </div>
      );
    }

    if (employeeError) {
      return (
        <div className="p-6 text-center text-destructive">
          <p>Error loading employee: {employeeError}</p>
        </div>
      );
    }

    if (!employee) {
      return (
        <div className="p-6 text-center text-muted-foreground">
          <p>Employee not found</p>
        </div>
      );
    }

    switch (activeTab) {
      case "personal":
        return (
          <div className="p-6 bg-none">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="border-b border-border">
                <h3 className="text-sm font-medium text-muted-foreground mb-2">
                  First Name
                </h3>
                <p className="text-sm text-foreground">
                  {employee.firstName || "N/A"}
                </p>
              </div>
              <div className="border-b border-border">
                <h3 className="text-sm font-medium text-muted-foreground mb-2">
                  Last Name
                </h3>
                <p className="text-sm text-foreground">
                  {employee.lastName || "N/A"}
                </p>
              </div>
              <div className="border-b border-border">
                <h3 className="text-sm font-medium text-muted-foreground mb-2">
                  Mobile Number
                </h3>
                <p className="text-sm text-foreground">
                  {employee.phoneNumber || "N/A"}
                </p>
              </div>
              <div className="border-b border-border">
                <h3 className="text-sm font-medium text-muted-foreground mb-2">
                  Email Address
                </h3>
                <p className="text-sm text-foreground">
                  {employee.email || "N/A"}
                </p>
              </div>
              <div className="border-b border-border">
                <h3 className="text-sm font-medium text-muted-foreground mb-2">
                  Date of Birth
                </h3>
                <p className="text-sm text-foreground">
                  {employee.dateOfBirth
                    ? formatDate(employee.dateOfBirth)
                    : "N/A"}
                </p>
              </div>
              <div className="border-b border-border">
                <h3 className="text-sm font-medium text-muted-foreground mb-2">
                  Marital Status
                </h3>
                <p className="text-sm text-foreground">
                  {employee.maritalStatus || "N/A"}
                </p>
              </div>
              <div className="border-b border-border">
                <h3 className="text-sm font-medium text-muted-foreground mb-2">
                  Gender
                </h3>
                <p className="text-sm text-foreground">
                  {employee.gender || "N/A"}
                </p>
              </div>
              <div className="border-b border-border">
                <h3 className="text-sm font-medium text-muted-foreground mb-2">
                  Nationality
                </h3>
                <p className="text-sm text-foreground">
                  {employee.nationality || "N/A"}
                </p>
              </div>
              <div className="border-b border-border">
                <h3 className="text-sm font-medium text-muted-foreground mb-2">
                  Address
                </h3>
                <p className="text-sm text-foreground">
                  {employee.address || "N/A"}
                </p>
              </div>
              <div className="border-b border-border">
                <h3 className="text-sm font-medium text-muted-foreground mb-2">
                  City
                </h3>
                <p className="text-sm text-foreground">
                  {employee.city || "N/A"}
                </p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-muted-foreground mb-2">
                  State
                </h3>
                <p className="text-sm text-foreground">
                  {employee.state || "N/A"}
                </p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-muted-foreground mb-2">
                  Zip Code
                </h3>
                <p className="text-sm text-foreground">
                  {employee.zipCode || "N/A"}
                </p>
              </div>
            </div>
          </div>
        );

      case "job":
        return (
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="border-b border-border">
                <h3 className="text-sm font-medium text-muted-foreground mb-2">
                  Staff ID
                </h3>
                <p className="text-sm text-foreground">
                  {employee.staffId || "N/A"}
                </p>
              </div>
              <div className="border-b border-border">
                <h3 className="text-sm font-medium text-muted-foreground mb-2">
                  User Name
                </h3>
                <p className="text-sm text-foreground">
                  {employee.name || "N/A"}
                </p>
              </div>
              <div className="border-b border-border">
                <h3 className="text-sm font-medium text-muted-foreground mb-2">
                  Employee Type
                </h3>
                <p className="text-sm text-foreground">
                  {employee.workMode || "N/A"}
                </p>
              </div>
              <div className="border-b border-border">
                <h3 className="text-sm font-medium text-muted-foreground mb-2">
                  Email Address
                </h3>
                <p className="text-sm text-foreground">
                  {employee.email || "N/A"}
                </p>
              </div>
              <div className="border-b border-border">
                <h3 className="text-sm font-medium text-muted-foreground mb-2">
                  Department
                </h3>
                <p className="text-sm text-foreground">
                  {employee.department || "N/A"}
                </p>
              </div>
              <div className="border-b border-border">
                <h3 className="text-sm font-medium text-muted-foreground mb-2">
                  Job title
                </h3>
                <p className="text-sm text-foreground">
                  {employee.jobTitle || "N/A"}
                </p>
              </div>
              <div className="border-b border-border">
                <h3 className="text-sm font-medium text-muted-foreground mb-2">
                  Working Days
                </h3>
                <p className="text-sm text-foreground">
                  {employee.expectedWorkingDays?.join(", ") || "N/A"}
                </p>
              </div>
              <div className="border-b border-border">
                <h3 className="text-sm font-medium text-muted-foreground mb-2">
                  Joining Date
                </h3>
                <p className="text-sm text-foreground">
                  {employee.resumptionDate
                    ? formatDate(employee.resumptionDate)
                    : "N/A"}
                </p>
              </div>
              <div className="border-b border-border">
                <h3 className="text-sm font-medium text-muted-foreground mb-2">
                  Salary
                </h3>
                <p className="text-sm text-foreground">₦200,000</p>
              </div>
              <div className="md:col-span-2">
                <h3 className="text-sm font-medium text-muted-foreground mb-2">
                  Office Location
                </h3>
                <p className="text-sm text-foreground">
                  {employee.address || "N/A"}
                </p>
              </div>
            </div>
          </div>
        );

      case "account":
        return (
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="border-b border-border">
                <h3 className="text-sm font-medium text-muted-foreground mb-2">
                  Email Address
                </h3>
                <p className="text-sm text-foreground">
                  {employee.email || "N/A"}
                </p>
              </div>
              <div className="border-b border-border">
                <h3 className="text-sm font-medium text-muted-foreground mb-2">
                  Employee ID
                </h3>
                <p className="text-sm text-foreground">
                  {employee.staffId || "N/A"}
                </p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-muted-foreground mb-2">
                  System Role
                </h3>
                <p className="text-sm text-foreground">
                  {employee.role || "N/A"}
                </p>
              </div>
            </div>
          </div>
        );

      case "attendance":
        return (
          <div className="p-6">
            <div className="text-center">
              <h3 className="text-lg font-semibold text-foreground mb-4">
                Attendance Management
              </h3>
              <p className="text-muted-foreground mb-6">
                View and manage attendance records for this employee
              </p>
              <Link
                href={`/dashboard/super-admin/team-space/profile-detail/attendance?employeeId=${employeeId}`}
                className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
              >
                <Icon icon="mage:clock" className="w-5 h-5" />
                View Attendance Records
              </Link>
            </div>
          </div>
        );

      case "leave":
        return (
          <div className="p-6">
            <div className="text-center">
              <h3 className="text-lg font-semibold text-foreground mb-4">
                Leave Management
              </h3>
              <p className="text-muted-foreground mb-6">
                View and manage leave requests for this employee
              </p>
              <Link
                href={`/dashboard/super-admin/team-space/profile-detail/leave?employeeId=${employeeId}`}
                className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
              >
                <Icon icon="mage:calendar" className="w-5 h-5" />
                View Leave Records
              </Link>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Employee Header */}
      {employee && (
        <div className="bg-card rounded-lg p-6 shadow-sm border border-border">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center text-primary-foreground text-xl font-bold">
              {employee.firstName?.charAt(0) || "E"}
            </div>
            <div>
              <h1 className="text-2xl font-semibold text-foreground">
                {employee.firstName} {employee.lastName}
              </h1>
              <p className="text-muted-foreground">
                {employee.jobTitle} • {employee.department}
              </p>
              <p className="text-sm text-muted-foreground">
                Staff ID: {employee.staffId}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="bg-card rounded-lg shadow-sm border border-border overflow-hidden">
        <div className="flex flex-wrap border-b border-border overflow-x-auto">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 min-w-0 flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium transition-colors border-b-2 whitespace-nowrap ${
                  isActive
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
              >
                <Icon icon={tab.icon} className="w-4 h-4 flex-shrink-0" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        <div className="bg-card">{renderTabContent()}</div>
      </div>
    </div>
  );
}

const EmployeePageLoadingFallback = () => (
  <div className="flex-1 bg-background min-h-screen flex items-center justify-center">
    <div className="text-center">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
      <p className="text-muted-foreground">Loading employee profile...</p>
    </div>
  </div>
);

const EmployeePage = () => {
  return (
    <Suspense fallback={<EmployeePageLoadingFallback />}>
      <EmployeePageContent />
    </Suspense>
  );
};

const EmployeeProfilePage = () => {
  return (
    <ProtectedRoute requiredRoles={["Super Admin", "Admin", "Staff"]}>
      <EmployeePage />
    </ProtectedRoute>
  );
};

export default EmployeeProfilePage;
