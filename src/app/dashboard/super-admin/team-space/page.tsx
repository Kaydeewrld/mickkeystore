"use client";

import React, { useState, useEffect } from "react";
import { Icon } from "@iconify/react";
import {
  useEmployees,
  useEmployeeStats,
  useEmployeeOperations,
} from "../hooks/useEmployees";
import ProtectedRoute from "../../../../components/ProtectedRoute";
import Link from "next/link";
import { useBranches } from "@/hooks/useBranches";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";

const EmployeeManagementMain = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
  const [selectedBranchId, setSelectedBranchId] = useState<string>("");
  const [currentPage, setCurrentPage] = useState(1);

  // Fetch branches for the dropdown
  const { branches, loading: branchesLoading } = useBranches({
    status: "Active",
    limit: 100,
  });

  // Debounce search term to prevent too many API calls
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
      setCurrentPage(1); // Reset to first page when search changes
    }, 500); // 500ms delay

    return () => clearTimeout(timer);
  }, [searchTerm]);

  const { deleteEmployee } = useEmployeeOperations();

  // Single API hook with all parameters - using branch and name
  const {
    employees,
    loading,
    error,
    pagination,
    refetch: refetchEmployees,
  } = useEmployees({
    page: currentPage,
    limit: 10,
    name: debouncedSearchTerm.trim() || undefined,
    branch: selectedBranchId === "All Branches" ? undefined : selectedBranchId,
    status: "Active", // Only show active employees by default
  });

  const getWorkModeColor = (mode: string): string => {
    switch (mode) {
      case "Remote":
        return "bg-blue-100/20 text-blue-700 dark:text-blue-400";
      case "Office":
        return "bg-purple-100/20 text-purple-700 dark:text-purple-400";
      case "Hybrid":
        return "bg-green-100/20 text-green-700 dark:text-green-400";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  const getStatusColor = (status: string): string => {
    switch (status) {
      case "Active":
        return "bg-green-100/20 text-green-700 dark:text-green-400";
      case "Resigned":
        return "bg-orange-100/20 text-orange-700 dark:text-orange-400";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  const handleBranchSelect = (branchId: string) => {
    setSelectedBranchId(branchId);
    setCurrentPage(1); // Reset to first page when filtering
  };

  const handleDeleteEmployee = async (employeeId: string) => {
    if (window.confirm("Are you sure you want to delete this employee?")) {
      try {
        await deleteEmployee(employeeId);
        refetchEmployees(); // Refresh the list
      } catch (error) {
        console.error("Error deleting employee:", error);
      }
    }
  };

  return (
    <div className="space-y-6  min-h-screen">
      {/* Top Section */}
      <div className="grid grid-cols-1 items-center w-full">
        <div className="flex flex-col lg:flex-row items-start lg:items-center gap-2 lg:gap-6">
          <div className="flex justify-between items-center">
            <article className="flex flex-row lg:flex-col gap-2 items-center lg:items-start min-w-[100px] flex-1">
              <p className="text-2xl font-bold text-secondary inter">20</p>
              <p className="w-full">Total Staff</p>
            </article>
            {/* Action Links */}

            <Popover>
              <PopoverTrigger>
                <Button
                  variant="ghost"
                  size="icon"
                  className="lg:hidden relative h-10 w-10 rounded-full border border-border/70 bg-background transition-colors hover:bg-muted/80"
                >
                  <Icon icon="mage:dots-vertical" className="h-4 w-4" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-fit">
                <div className="flex flex-col gap-2">
                  <Button variant={"ghost"}>
                    <Link href="/dashboard/super-admin/team-space/add-employee">
                      Add New Employee
                    </Link>
                  </Button>
                  <Button variant={"ghost"}>
                    <Link href="/dashboard/super-admin/team-space/task-management">
                      Task Management
                    </Link>
                  </Button>
                  {/* <Button variant={"ghost"}>
                    <Link href="/dashboard/super-admin/team-space/task-management">
                      Payroll
                    </Link>
                  </Button> */}
                </div>
              </PopoverContent>
            </Popover>
          </div>
          {/* Search Section - Search by name */}
          <div className="w-full">
            <label className="block text-sm font-medium text-muted-foreground mb-2">
              Search users by name
            </label>
            <div className="relative">
              <InputGroup>
                <InputGroupInput
                  placeholder="Enter name to search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                <InputGroupAddon align="inline-end">
                  <Icon icon="mage:search" className="h-4 w-4" />
                </InputGroupAddon>
              </InputGroup>
            </div>
          </div>

          {/* Filter Section - Filter by branch */}
          <div className="w-full">
            <label className="block text-sm font-medium text-muted-foreground mb-2">
              Filter users by branch
            </label>
            <div>
              <Select
                value={selectedBranchId}
                onValueChange={handleBranchSelect}
                disabled={branchesLoading}
              >
                <SelectTrigger className="w-full py-3 px-4 border border-input rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent bg-card text-foreground flex items-center justify-between">
                  <SelectValue placeholder="All Branches" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem
                    value="All Branches"
                    className="w-full px-4 py-3 text-left hover:bg-muted text-foreground text-sm"
                  >
                    All Branches
                  </SelectItem>
                  {branches.map((branch) => (
                    <SelectItem
                      key={branch._id}
                      value={branch._id}
                      className="w-full px-4 py-3 text-left hover:bg-muted text-foreground text-sm"
                    >
                      {branch.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </div>
      <div className="hidden lg:flex items-center gap-2 justify-end">
        <Button variant={"outline"}>
          <Link href="/dashboard/super-admin/team-space/add-employee">
            Add New Employee
          </Link>
        </Button>
        <Button>
          <Link href="/dashboard/super-admin/team-space/task-management">
            Task Management
          </Link>
        </Button>
      </div>

      {/* Employee Table */}
      <div className="bg-card rounded-xl shadow-sm overflow-hidden border border-border">
        {/* Table Header */}
        <div className="px-6 py-5 border-b border-border flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">
            All Employee
          </h2>
          <div className="text-sm text-muted-foreground">
            {pagination ? (
              <>
                Showing{" "}
                <span className="font-medium">{pagination.items_per_page}</span>{" "}
                per page
              </>
            ) : (
              <>Loading...</>
            )}
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-muted border-b border-border">
                <th className="px-3 py-4 text-left text-xs font-semibold text-foreground uppercase tracking-wider">
                  S/N
                </th>
                <th className="px-3 py-4 text-left text-xs font-semibold text-foreground uppercase tracking-wider">
                  Name
                </th>
                <th className="px-3 py-4 text-left text-xs font-semibold text-foreground uppercase tracking-wider">
                  Work mode
                </th>
                <th className="px-3 py-4 text-left text-xs font-semibold text-foreground uppercase tracking-wider">
                  Gender
                </th>
                <th className="px-3 py-4 text-left text-xs font-semibold text-foreground uppercase tracking-wider">
                  Staff ID
                </th>
                <th className="px-3 py-4 text-left text-xs font-semibold text-foreground uppercase tracking-wider">
                  Phone Number
                </th>
                <th className="px-3 py-4 text-left text-xs font-semibold text-foreground uppercase tracking-wider">
                  System role
                </th>
                <th className="px-3 py-4 text-left text-xs font-semibold text-foreground uppercase tracking-wider">
                  Job title
                </th>
                <th className="px-3 py-4 text-left text-xs font-semibold text-foreground uppercase tracking-wider">
                  Status
                </th>
                <th className="px-3 py-4 text-left text-xs font-semibold text-foreground uppercase tracking-wider">
                  Action
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                // Skeleton loading rows to maintain table structure
                Array.from({ length: 5 }).map((_, index) => (
                  <tr
                    key={`skeleton-${index}`}
                    className="border-b border-border"
                  >
                    <td className="px-3 py-4 text-xs text-foreground">
                      <div className="h-4 bg-muted rounded animate-pulse"></div>
                    </td>
                    <td className="px-3 py-4 text-xs text-foreground">
                      <div className="h-4 bg-muted rounded animate-pulse"></div>
                    </td>
                    <td className="px-3 py-4">
                      <div className="h-6 bg-muted rounded animate-pulse"></div>
                    </td>
                    <td className="px-3 py-4 text-xs text-foreground">
                      <div className="h-4 bg-muted rounded animate-pulse"></div>
                    </td>
                    <td className="px-3 py-4 text-xs text-foreground">
                      <div className="h-4 bg-muted rounded animate-pulse"></div>
                    </td>
                    <td className="px-3 py-4 text-xs text-foreground">
                      <div className="h-4 bg-muted rounded animate-pulse"></div>
                    </td>
                    <td className="px-3 py-4 text-xs text-foreground">
                      <div className="h-4 bg-muted rounded animate-pulse"></div>
                    </td>
                    <td className="px-3 py-4 text-xs text-foreground">
                      <div className="h-4 bg-muted rounded animate-pulse"></div>
                    </td>
                    <td className="px-3 py-4">
                      <div className="h-6 bg-muted rounded animate-pulse"></div>
                    </td>
                    <td className="px-3 py-4">
                      <div className="flex items-center gap-2">
                        <div className="h-8 w-8 bg-muted rounded animate-pulse"></div>
                        <div className="h-8 w-8 bg-muted rounded animate-pulse"></div>
                        <div className="h-8 w-8 bg-muted rounded animate-pulse"></div>
                      </div>
                    </td>
                  </tr>
                ))
              ) : error ? (
                <tr>
                  <td
                    colSpan={10}
                    className="px-6 py-12 text-center text-destructive"
                  >
                    Error loading employees: {error}
                  </td>
                </tr>
              ) : employees.length === 0 ? (
                <tr>
                  <td
                    colSpan={10}
                    className="px-6 py-12 text-center text-muted-foreground"
                  >
                    No employees found
                  </td>
                </tr>
              ) : (
                employees.map((employee, index) => (
                  <tr
                    key={employee._id}
                    className="border-b border-border hover:bg-muted transition-colors"
                  >
                    <td className="px-3 py-4 text-xs text-foreground">
                      {index + 1 + (currentPage - 1) * 10}
                    </td>
                    <td className="px-3 py-4 text-xs text-foreground">
                      {employee.name}
                    </td>
                    <td className="px-3 py-4">
                      <span
                        className={`inline-flex px-2 py-1 text-xs font-medium rounded-md ${getWorkModeColor(
                          employee.workMode
                        )}`}
                      >
                        {employee.workMode}
                      </span>
                    </td>
                    <td className="px-3 py-4 text-xs text-foreground">
                      {employee.gender}
                    </td>
                    <td className="px-3 py-4 text-xs text-foreground">
                      {employee.staffId}
                    </td>
                    <td className="px-3 py-4 text-xs text-foreground">
                      {employee.phoneNumber}
                    </td>
                    <td className="px-3 py-4 text-xs text-foreground">
                      {employee.role}
                    </td>
                    <td className="px-3 py-4 text-xs text-foreground">
                      {employee.jobTitle}
                    </td>
                    <td className="px-3 py-4">
                      <span
                        className={`inline-flex px-3 py-1 text-xs font-medium rounded-full ${getStatusColor(
                          employee.status
                        )}`}
                      >
                        {employee.status}
                      </span>
                    </td>
                    <td className="px-3 py-4">
                      <div className="flex items-center gap-2">
                        <a
                          href={`/dashboard/super-admin/team-space/profile-detail?employeeId=${employee._id}`}
                          className="p-2 text-primary bg-muted rounded-md hover:bg-primary hover:text-primary-foreground transition-colors"
                        >
                          <Icon icon="mage:eye" className="h-3.5 w-3.5" />
                        </a>
                        <a
                          href={`/dashboard/super-admin/team-space/add-employee?edit=${employee._id}`}
                          className="p-2 text-primary bg-muted rounded-md hover:bg-primary hover:text-primary-foreground transition-colors"
                        >
                          <Icon icon="mage:edit" className="h-3.5 w-3.5" />
                        </a>
                        <button
                          onClick={() => handleDeleteEmployee(employee._id)}
                          className="p-2 text-primary bg-muted rounded-md hover:bg-primary hover:text-primary-foreground transition-colors"
                        >
                          <Icon icon="mage:trash" className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pagination && pagination.total_pages > 1 && (
          <div className="px-6 py-4 border-t border-border">
            <div className="flex justify-center gap-2">
              {/* Previous button */}
              <button
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
                className="w-9 h-9 rounded-md border bg-card text-muted-foreground border-border hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium transition-colors"
              >
                ‹
              </button>

              {/* Page numbers */}
              {Array.from(
                { length: Math.min(5, pagination.total_pages) },
                (_, i) => {
                  const pageNum = i + 1;
                  return (
                    <button
                      key={pageNum}
                      onClick={() => setCurrentPage(pageNum)}
                      className={`w-9 h-9 rounded-md border text-sm font-medium transition-colors ${
                        currentPage === pageNum
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-card text-muted-foreground border-border hover:bg-muted"
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                }
              )}

              {/* Next button */}
              <button
                onClick={() =>
                  setCurrentPage(
                    Math.min(pagination.total_pages, currentPage + 1)
                  )
                }
                disabled={currentPage === pagination.total_pages}
                className="w-9 h-9 rounded-md border bg-card text-muted-foreground border-border hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium transition-colors"
              >
                ›
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const EmployeeManagementPage = () => {
  return (
    <ProtectedRoute requiredRoles={["Super Admin", "Admin"]}>
      <EmployeeManagementMain />
    </ProtectedRoute>
  );
};

export default EmployeeManagementPage;
