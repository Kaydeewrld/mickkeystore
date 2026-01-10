"use client";

import React, { ReactNode, useState, useEffect, Suspense } from "react";
import { Icon } from "@iconify/react";
import { usePathname, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useEmployee } from "../../hooks/useEmployees";
import { useAuth } from "../../../../../hooks/useAuth";
import { EditEmployeeModal } from "./_components/EditEmployeeModal";

interface EmployeeLayoutProps {
  children: ReactNode;
  params?: Promise<Record<string, string | string[]>>; // For App Router dynamic route parameters
}

const sidebarItems = [
  {
    id: "profile",
    label: "Profile",
    icon: "mage:user",
    href: "/dashboard/super-admin/team-space/profile-detail",
  },
  {
    id: "attendance",
    label: "Attendance",
    icon: "mage:calendar",
    href: "/dashboard/super-admin/team-space/profile-detail/attendance",
  },
  // {
  //   id: "projects",
  //   label: "Projects",
  //   icon: "mage:check-square",
  //   href: "/dashboard/super-admin/team-space/profile-detail/projects",
  // },
  {
    id: "leave",
    label: "Leave",
    icon: "mage:user-minus",
    href: "/dashboard/super-admin/team-space/profile-detail/leave",
  },
];

function EmployeeLayoutContent({ children }: EmployeeLayoutProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const [employeeId, setEmployeeId] = useState<string | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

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
    refetch: refetchEmployee,
  } = useEmployee(employeeId || "");

  const isActive = (href: string) => {
    // Exact match for the profile route
    if (href === "/dashboard/super-admin/team-space/profile-detail") {
      return pathname === href;
    }
    // For other routes, check if current path starts with the href
    return pathname.startsWith(href);
  };

  // Show loading state while fetching employee data
  if (employeeLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Icon
            icon="mage:loader"
            className="w-8 h-8 animate-spin text-primary mx-auto mb-4"
          />
          <p className="text-muted-foreground">Loading employee details...</p>
        </div>
      </div>
    );
  }

  // Show error state if employee data failed to load
  if (employeeError || !employee) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-destructive mb-4">
            {employeeError || "Employee not found"}
          </p>
          <Link
            href="/dashboard/super-admin/team-space"
            className="text-primary hover:underline"
          >
            Back to Team Space
          </Link>
        </div>
      </div>
    );
  }

  const employeeName = `${employee.firstName} ${employee.lastName}`;

  return (
    <div className="min-h-screen bg-background">
      {/* Header Section */}
      <div className="bg-none border-b border-border px-4 sm:px-0 pb-3 mt-0">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-foreground font-bold">{employeeName}</h2>
          {/* Breadcrumb */}
          <div className="flex items-center text-sm text-muted-foreground mb-4 mt-0">
            <span>All Employee</span>
            <span className="mx-2">{">"}</span>
            <span className="text-foreground">{employeeName}</span>
          </div>

          {/* Employee Info */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-20 h-20 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                <div className="w-full h-full bg-yellow-500 flex items-center justify-center">
                  <Icon icon="mage:user" className="w-10 h-10 text-white" />
                </div>
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="text-1xl font-bold text-foreground truncate">
                  {employeeName}
                </h1>
                <div className="flex items-center gap-2 mt-1">
                  <Icon
                    icon="mage:check-square"
                    className="w-4 h-4 text-muted-foreground"
                  />
                  <span className="text-muted-foreground text-sm">
                    {employee.jobTitle || employee.role}
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <Icon
                    icon="mage:email"
                    className="w-4 h-4 text-muted-foreground"
                  />
                  <span className="text-muted-foreground text-sm">
                    {employee.email}
                  </span>
                </div>
              </div>
            </div>

            <button
              onClick={() => setIsEditModalOpen(true)}
              className="bg-primary text-primary-foreground px-4 sm:px-6 py-2 rounded-lg font-medium transition-colors flex-shrink-0 hover:bg-primary/90 text-sm sm:text-base"
            >
              Edit Profile
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="bg-none px-4 sm:px-0 pb-3 mt-2">
        <div className="flex flex-col lg:flex-row gap-2">
          {/* Sidebar */}
          <div className="lg:w-64 flex-shrink-0 px-0">
            <div className="bg-none rounded-lg border border-border">
              <div className="p-0 space-y-1">
                {sidebarItems.map((item) => {
                  const active = isActive(item.href);

                  return (
                    <Link
                      key={item.id}
                      href={item.href}
                      className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg text-left transition-colors ${
                        active
                          ? "bg-primary text-primary-foreground"
                          : "text-foreground hover:bg-muted"
                      }`}
                    >
                      <Icon
                        icon={item.icon}
                        className={`w-4 h-4 ${
                          active ? "text-primary-foreground" : "text-yellow-500"
                        }`}
                      />
                      <span className="font-medium text-sm">{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Dynamic Content Area */}
          <div className="flex-1 min-w-0">{children}</div>
        </div>
      </div>

      {/* Edit Employee Modal */}
      <EditEmployeeModal
        open={isEditModalOpen}
        onOpenChange={setIsEditModalOpen}
        employee={employee}
        onSuccess={() => {
          // Refresh employee data after successful update
          refetchEmployee();
        }}
      />
    </div>
  );
}

const EmployeeLayoutLoadingFallback = () => (
  <div className="min-h-screen bg-background flex items-center justify-center">
    <div className="text-center">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
      <p className="text-muted-foreground">Loading employee layout...</p>
    </div>
  </div>
);

export default function EmployeeLayout({ children }: EmployeeLayoutProps) {
  return (
    <Suspense fallback={<EmployeeLayoutLoadingFallback />}>
      <EmployeeLayoutContent>{children}</EmployeeLayoutContent>
    </Suspense>
  );
}
