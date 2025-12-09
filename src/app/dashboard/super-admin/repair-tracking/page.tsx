"use client";

import React, { useState } from "react";
import { Icon } from "@iconify/react";
import { Calendar } from "@/components/ui/calendar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { format } from "date-fns";
import {
  useRepairs,
  useRepairStats,
  useRepairActivityLogs,
} from "../hooks/useRepairs";
import { useAuth } from "../../../../hooks/useAuth";
import ProtectedRoute from "../../../../components/ProtectedRoute";
import { frontdeskApi } from "../../../../api/frontdeskApi";
import { useBranchStore } from "@/stores/branch-store";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import Link from "next/link";

interface Repair {
  _id: string;
  ticketId: string;
  customerName: string;
  customerPhoneNumber: string;
  customerEmail?: string;
  device: string;
  imei?: string;
  issueReported: string;
  assignedEngineer?: unknown;
  status: string;
  priorityLevel: string;
  createdAt: string;
  expectedCompletionDate?: string;
  price?: string;
  diagnosis?: string;
}

const RepairTrackingPage = () => {
  const [selectedTicket, setSelectedTicket] = useState<Repair | null>(null);
  const [showModal, setShowModal] = useState(false);
  const { selectedBranch } = useBranchStore();
  const [statusFilter, setStatusFilter] = useState("");
  const [engineerFilter, setEngineerFilter] = useState("");
  const [dateFilter, setDateFilter] = useState<Date | undefined>(undefined);
  const [engineerComboboxOpen, setEngineerComboboxOpen] = useState(false);

  // Get current user
  const { isLoading: userLoading } = useAuth();

  // Fetch engineers using useQuery
  const { data: engineers = [], isLoading: engineersLoading } = useQuery({
    queryKey: ["engineers"],
    queryFn: async () => {
      const res = await frontdeskApi.getUsers({
        role: "Engineer",
        limit: 100,
      });
      const data: unknown = res?.data;
      if (
        data &&
        typeof data === "object" &&
        "users" in data &&
        Array.isArray((data as { users: unknown }).users)
      ) {
        return (
          data as {
            users: Array<{
              _id: string;
              firstName?: string;
              lastName?: string;
            }>;
          }
        ).users;
      }
      return [];
    },
  });

  // Get selected engineer name for display
  const selectedEngineer = engineers.find((eng) => eng._id === engineerFilter);
  const selectedEngineerName = selectedEngineer
    ? `${selectedEngineer.firstName ?? "Unknown"} ${
        selectedEngineer.lastName ?? ""
      }`.trim()
    : "";

  // Fetch repairs with filters
  const {
    repairs,
    loading: repairsLoading,
    error: repairsError,
    pagination: repairsPagination,
  } = useRepairs({
    status:
      statusFilter === "all"
        ? undefined
        : (statusFilter as
            | "Pending"
            | "In progress"
            | "Repaired"
            | "Repaired and sent back"
            | "Completed"
            | "Completed and ready for pick up"
            | undefined),
    assignedEngineer: engineerFilter || undefined,
    start_date: dateFilter ? format(dateFilter, "yyyy-MM-dd") : undefined,
    limit: 50,
  });

  // Fetch repair statistics
  useRepairStats({
    start_date: dateFilter ? format(dateFilter, "yyyy-MM-dd") : undefined,
  });

  // Fetch activity logs for selected ticket
  const {
    activityLogs,
    loading: activityLogsLoading,
    error: activityLogsError,
  } = useRepairActivityLogs(selectedTicket?._id || "");

  // Helper functions
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "2-digit",
    });
  };

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString("en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Pending":
        return "bg-yellow-100/20 text-yellow-600 dark:text-yellow-400 border border-yellow-200/30";
      case "In progress":
        return "bg-orange-100/20 text-orange-600 dark:text-orange-400 border border-orange-200/30";
      case "Repaired":
        return "bg-blue-100/20 text-blue-600 dark:text-blue-400 border border-blue-200/30";
      case "Repaired and sent back":
        return "bg-purple-100/20 text-purple-600 dark:text-purple-400 border border-purple-200/30";
      case "Completed":
        return "bg-green-100/20 text-green-600 dark:text-green-400 border border-green-200/30";
      case "Completed and ready for pick up":
        return "bg-green-100/20 text-green-600 dark:text-green-400 border border-green-200/30";
      default:
        return "bg-muted text-muted-foreground border border-border";
    }
  };

  const handleTicketClick = (ticket: Repair) => {
    setSelectedTicket(ticket);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
  };

  return (
    <div>
      <div className="space-y-6">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h1 className="text-2xl font-semibold text-foreground">
                {userLoading ? (
                  <div className="animate-pulse bg-muted h-8 w-48 rounded"></div>
                ) : (
                  `All Repair Logs`
                )}
              </h1>
              <p className="text-muted-foreground">Repair tracking</p>
            </div>
            <Link href="/dashboard/super-admin/repair-tracking/new-repair">
              <Button>
                <Icon icon="mage:plus" className="w-4 h-4" />
                New Repair
              </Button>
            </Link>
          </div>
        </div>

        {/* Filters */}
        <div className="mb-6">
          <div className="p-4 border border-border mb-12 bg-card rounded-[14px]">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <h2 className="font-medium text-foreground">
                All Repair logs ({repairsPagination.total_items || 0})
              </h2>
              <div className="flex items-center gap-4 flex-wrap">
                <Popover>
                  <PopoverTrigger asChild>
                    <button className="flex items-center gap-2 text-sm text-muted-foreground border border-input rounded px-3 py-1.5 hover:bg-muted">
                      <Icon
                        icon="mage:calendar"
                        className="w-4 h-4 text-muted-foreground"
                      />
                      {dateFilter ? format(dateFilter, "PPP") : "Select date"}
                    </button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={dateFilter}
                      onSelect={setDateFilter}
                      initialFocus
                    />
                    {dateFilter && (
                      <div className="p-2 border-t border-border">
                        <button
                          onClick={() => setDateFilter(undefined)}
                          className="w-full text-xs text-muted-foreground hover:text-foreground py-1"
                        >
                          Clear date
                        </button>
                      </div>
                    )}
                  </PopoverContent>
                </Popover>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-[180px] text-sm text-muted-foreground border border-input rounded px-2 py-1">
                    <SelectValue placeholder="All Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="Pending">Pending</SelectItem>
                    <SelectItem value="In progress">In Progress</SelectItem>
                    <SelectItem value="Repaired">Repaired</SelectItem>
                    <SelectItem value="Repaired and sent back">
                      Repaired and sent back
                    </SelectItem>
                    <SelectItem value="Completed">Completed</SelectItem>
                    <SelectItem value="Completed and ready for pick up">
                      Ready for Pickup
                    </SelectItem>
                  </SelectContent>
                </Select>
                <Popover
                  open={engineerComboboxOpen}
                  onOpenChange={setEngineerComboboxOpen}
                >
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      aria-expanded={engineerComboboxOpen}
                      className="w-[200px] justify-between text-sm text-muted-foreground border border-input rounded px-2 py-1 h-auto"
                    >
                      {selectedEngineerName || "Select engineer..."}
                      <Icon
                        icon="mage:chevron-up-down"
                        className="ml-2 h-4 w-4 shrink-0 opacity-50"
                      />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[200px] p-0" align="start">
                    <Command>
                      <CommandInput placeholder="Search engineer..." />
                      <CommandList>
                        <CommandEmpty>
                          {engineersLoading
                            ? "Loading..."
                            : "No engineer found."}
                        </CommandEmpty>
                        <CommandGroup>
                          {engineers.map((engineer) => {
                            const engineerName = `${
                              engineer.firstName ?? "Unknown"
                            } ${engineer.lastName ?? ""}`.trim();
                            return (
                              <CommandItem
                                key={engineer._id}
                                value={engineerName}
                                onSelect={() => {
                                  setEngineerFilter(
                                    engineer._id === engineerFilter
                                      ? ""
                                      : engineer._id
                                  );
                                  setEngineerComboboxOpen(false);
                                }}
                              >
                                <Icon
                                  icon="mage:check"
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    engineerFilter === engineer._id
                                      ? "opacity-100"
                                      : "opacity-0"
                                  )}
                                />
                                {engineerName}
                              </CommandItem>
                            );
                          })}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
                {engineerFilter && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setEngineerFilter("")}
                    className="h-auto p-1"
                  >
                    <Icon icon="mage:multiply" className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto bg-card rounded-[14px] border border-border">
            <table className="w-full">
              <thead className="bg-muted">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">
                    Ticket ID
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">
                    Device
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">
                    Issue
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">
                    Branch
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">
                    Engineer Assigned
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">
                    Tag Date
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">
                    Due Date
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {repairsLoading ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center">
                      <div className="flex items-center justify-center">
                        <Icon
                          icon="mage:loader"
                          className="w-6 h-6 animate-spin mr-2"
                        />
                        <span className="text-muted-foreground">
                          Loading repairs...
                        </span>
                      </div>
                    </td>
                  </tr>
                ) : repairsError ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-4 py-8 text-center text-destructive"
                    >
                      Error: {repairsError}
                    </td>
                  </tr>
                ) : repairs.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-4 py-8 text-center text-muted-foreground"
                    >
                      No repairs found
                    </td>
                  </tr>
                ) : (
                  repairs.map((repair) => (
                    <tr
                      key={repair._id}
                      className="hover:bg-muted cursor-pointer"
                      onClick={() => handleTicketClick(repair)}
                    >
                      <td className="px-4 py-4">
                        <span className="text-primary text-xs font-medium">
                          {repair.ticketId}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-xs text-foreground">
                        {repair.device}
                      </td>
                      <td className="px-4 py-4 text-xs text-foreground">
                        {repair.issueReported}
                      </td>
                      <td className="px-4 py-4 text-xs text-foreground">
                        {selectedBranch}
                      </td>
                      <td className="px-4 py-4 text-xs text-foreground">
                        {repair.assignedEngineer
                          ? `${
                              (
                                repair.assignedEngineer as {
                                  firstName?: string;
                                }
                              ).firstName || ""
                            } ${
                              (repair.assignedEngineer as { lastName?: string })
                                .lastName || ""
                            }`.trim() || "Assigned"
                          : "Unassigned"}
                      </td>
                      <td className="px-4 py-4 text-xs text-foreground">
                        {formatDate(repair.createdAt)}
                      </td>
                      <td className="px-4 py-4 text-xs text-foreground">
                        {repair.expectedCompletionDate
                          ? formatDate(repair.expectedCompletionDate)
                          : "N/A"}
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(
                            repair.status
                          )}`}
                        >
                          {repair.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Activity Logs - Full Width */}
        <div className="bg-card rounded-lg shadow-sm border border-border">
          <div className="p-4 border-b border-border flex items-center justify-between">
            <h3 className="font-medium text-foreground">Activity Logs</h3>
            <div className="flex items-center gap-1">
              <span className="text-sm text-muted-foreground">
                {selectedTicket
                  ? formatDate(selectedTicket.createdAt)
                  : "Select a repair"}
              </span>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">
                    Time
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">
                    Action
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">
                    Description
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">
                    Performed By
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {activityLogsLoading ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center">
                      <div className="flex items-center justify-center">
                        <Icon
                          icon="mage:loader"
                          className="w-4 h-4 animate-spin mr-2"
                        />
                        <span className="text-muted-foreground">
                          Loading activity logs...
                        </span>
                      </div>
                    </td>
                  </tr>
                ) : activityLogsError ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-4 py-8 text-center text-destructive"
                    >
                      Error: {activityLogsError}
                    </td>
                  </tr>
                ) : activityLogs.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-4 py-8 text-center text-muted-foreground"
                    >
                      {selectedTicket
                        ? "No activity logs found"
                        : "Select a repair to view activity logs"}
                    </td>
                  </tr>
                ) : (
                  activityLogs.map((log, index) => (
                    <tr key={index} className="hover:bg-muted">
                      <td className="px-4 py-3 text-xs text-foreground">
                        {formatDateTime(log.timestamp)}
                      </td>
                      <td className="px-4 py-3 text-xs text-foreground capitalize">
                        {log.action.replace("_", " ")}
                      </td>
                      <td className="px-4 py-3 text-xs text-foreground">
                        {log.description}
                      </td>
                      <td className="px-4 py-3 text-xs text-foreground">
                        {log.performedBy
                          ? `${log.performedBy.firstName} ${log.performedBy.lastName}`
                          : "System"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Repair Insights and Top Engineers - 50/50 Layout */}
        {/* <div className="grid grid-cols-1 lg:grid-cols-2 gap-6"> */}
        {/* Repair Insights */}
        {/* <div className="bg-white rounded-lg shadow-sm border p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-medium text-gray-900">Repair insights</h3>
            <div className="flex items-center gap-1">
              <span className="text-sm text-gray-600">
                {dateFilter ? formatDate(dateFilter) : 'All Time'}
              </span>
              <ChevronDown className="w-4 h-4 text-gray-400" />
            </div>
          </div>
          <div className="space-y-4">
            {statsLoading ? (
              <div className="flex items-center justify-center py-4">
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
                <span className="text-gray-600">Loading stats...</span>
              </div>
            ) : statsError ? (
              <div className="text-center text-red-600 py-4">
                Error: {statsError}
              </div>
            ) : (
              <>
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-sm text-gray-600">Average Completion time</span>
                    <span className="text-sm font-medium text-gray-900">
                      {repairStats?.averageCompletionTime || 'N/A'}
                    </span>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-sm text-gray-600">Repairs completed</span>
                    <span className="text-sm font-medium text-gray-900">
                      {repairStats?.completedRepairs || 0}
                    </span>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-sm text-gray-600">Total repairs</span>
                    <span className="text-sm font-medium text-gray-900">
                      {repairStats?.totalRepairs || 0}
                    </span>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-sm text-gray-600">Overdue repairs</span>
                    <span className="text-sm font-medium text-red-600">
                      {repairStats?.overdueRepairs || 0}
                    </span>
                  </div>
                </div>
              </>
            )}
          </div>
        </div> */}

        {/* Top Engineers */}
        {/* <div className="bg-white rounded-lg shadow-sm border p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-medium text-gray-900">Top Engineers</h3>
            <div className="flex items-center gap-1">
              <span className="text-sm text-gray-600">
                {dateFilter ? formatDate(dateFilter) : 'All Time'}
              </span>
              <ChevronDown className="w-4 h-4 text-gray-400" />
            </div>
          </div>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Engineer</span>
              <div className="flex gap-8">
                <span className="text-sm text-gray-600">Repairs done</span>
                <span className="text-sm text-gray-600">Avg Time</span>
              </div>
            </div>
            {statsLoading ? (
              <div className="flex items-center justify-center py-4">
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
                <span className="text-gray-600">Loading engineer stats...</span>
              </div>
            ) : statsError ? (
              <div className="text-center text-red-600 py-4">
                Error: {statsError}
              </div>
            ) : repairStats?.engineerStats && repairStats.engineerStats.length > 0 ? (
              repairStats.engineerStats.slice(0, 5).map((stat: any, index: number) => (
                <div key={index} className="flex justify-between items-center">
                  <span className="text-sm text-gray-900">{stat.engineerName}</span>
                  <div className="flex gap-12">
                    <span className="text-sm text-gray-900">{stat.repairsDone}</span>
                    <span className="text-sm text-gray-900">{stat.avgTime}</span>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center text-gray-500 py-4">
                No engineer data available
              </div>
            )}
          </div>
        </div>
      </div> */}

        {/* Delay Alert */}
        {/* <div className="mt-6 bg-white rounded-lg shadow-sm border border-red-200 p-4">
        <div className="flex items-center justify-between">
          <span className="text-red-600 font-medium">Delay Alerts</span>
          <div className="bg-red-50 border border-red-200 rounded-full px-4 py-2">
            <span className="text-red-600 text-sm font-medium">
              {statsLoading ? (
                <div className="flex items-center">
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  Loading...
                </div>
              ) : statsError ? (
                'Error loading alerts'
              ) : (
                `${repairStats?.overdueRepairs || 0} tickets exceeded due date`
              )}
            </span>
          </div>
        </div>
      </div> */}

        {/* Modal */}
        {showModal && selectedTicket && (
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4 backdrop-blur-sm bg-black/50 font-archivo">
            <div className="bg-card rounded-lg shadow-xl w-full max-w-sm sm:max-w-md border border-border">
              <aside className="p-4 border-b border-border bg-muted rounded-t-lg">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-foreground">
                    Repair Detail
                  </h2>
                  <button
                    onClick={closeModal}
                    className="p-1 hover:bg-yellow-500 bg-yellow-500 rounded-full transition-colors cursor-pointer"
                  >
                    <Icon icon="mage:multiply" className="w-5 h-5 text-white" />
                  </button>
                </div>
                <div className="flex items-center gap-1">
                  <label className="block text-xs font-medium text-muted-foreground">
                    Ticket ID:
                  </label>
                  <span className="text-sm text-foreground">
                    {selectedTicket.ticketId}
                  </span>
                </div>
              </aside>
              <div className="p-4 space-y-3 max-h-140 overflow-y-auto">
                <div className="flex items-center gap-1 justify-between">
                  <label className="block text-xs font-medium text-muted-foreground mb-1">
                    Customer Name:
                  </label>
                  <span className="text-sm text-foreground">
                    {selectedTicket.customerName || "N/A"}
                  </span>
                </div>

                <div className="flex items-center gap-1 justify-between">
                  <label className="block text-xs font-medium text-muted-foreground mb-1">
                    Phone Number:
                  </label>
                  <span className="text-sm text-foreground">
                    {selectedTicket.customerPhoneNumber || "N/A"}
                  </span>
                </div>

                <div className="flex items-center gap-1 justify-between">
                  <label className="block text-xs font-medium text-muted-foreground mb-1">
                    Email:
                  </label>
                  <span className="text-sm text-foreground">
                    {selectedTicket.customerEmail || "N/A"}
                  </span>
                </div>

                <div className="flex items-center gap-1 justify-between">
                  <label className="block text-xs font-medium text-muted-foreground mb-1">
                    Device:
                  </label>
                  <span className="text-sm text-foreground">
                    {selectedTicket.device}
                  </span>
                </div>

                <div className="flex items-center gap-1 justify-between">
                  <label className="block text-xs font-medium text-muted-foreground mb-1">
                    Serial/IMEI:
                  </label>
                  <span className="text-sm text-foreground">
                    {selectedTicket.imei || "N/A"}
                  </span>
                </div>

                <div className="flex items-center gap-1 justify-between">
                  <label className="block text-xs font-medium text-muted-foreground mb-1">
                    Issue Reported:
                  </label>
                  <span className="text-sm text-foreground">
                    {selectedTicket.issueReported}
                  </span>
                </div>

                <div className="flex items-center gap-1 justify-between">
                  <label className="block text-xs font-medium text-muted-foreground mb-1">
                    Assigned Engineer:
                  </label>
                  <span className="text-sm text-foreground">
                    {selectedTicket.assignedEngineer
                      ? `${
                          (
                            selectedTicket.assignedEngineer as {
                              firstName?: string;
                            }
                          ).firstName || ""
                        } ${
                          (
                            selectedTicket.assignedEngineer as {
                              lastName?: string;
                            }
                          ).lastName || ""
                        }`.trim() || "Assigned"
                      : "Unassigned"}
                  </span>
                </div>

                <div className="flex items-center gap-1 justify-between">
                  <label className="block text-xs font-medium text-muted-foreground mb-1">
                    Status:
                  </label>
                  <span
                    className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(
                      selectedTicket.status
                    )}`}
                  >
                    {selectedTicket.status}
                  </span>
                </div>

                <div className="flex items-center gap-1 justify-between">
                  <label className="block text-xs font-medium text-muted-foreground mb-1">
                    Priority Level:
                  </label>
                  <span className="text-sm text-foreground">
                    {selectedTicket.priorityLevel || "N/A"}
                  </span>
                </div>

                <div className="flex items-center gap-1 justify-between">
                  <label className="block text-xs font-medium text-muted-foreground mb-1">
                    Date Created:
                  </label>
                  <span className="text-sm text-foreground">
                    {formatDate(selectedTicket.createdAt)}
                  </span>
                </div>

                <div className="flex items-center gap-1 justify-between">
                  <label className="block text-xs font-medium text-muted-foreground mb-1">
                    Expected Completion Date:
                  </label>
                  <span className="text-sm text-foreground">
                    {selectedTicket.expectedCompletionDate
                      ? formatDate(selectedTicket.expectedCompletionDate)
                      : "N/A"}
                  </span>
                </div>

                <div className="flex items-center gap-1 justify-between">
                  <label className="block text-xs font-medium text-muted-foreground mb-1">
                    Price:
                  </label>
                  <span className="text-sm text-foreground">
                    {selectedTicket.price || "N/A"}
                  </span>
                </div>

                <div className="flex items-center gap-1 justify-between">
                  <label className="block text-xs font-medium text-muted-foreground mb-2">
                    Diagnosis/Notes:
                  </label>
                  <div className="border border-border rounded p-2 bg-muted min-h-[60px] text-sm">
                    <span className="text-muted-foreground">
                      {selectedTicket.diagnosis || "No diagnosis available"}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default RepairTrackingPage;
