"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Download, Plus, Search, Wrench, Building2 } from "lucide-react";
import { frontdeskApi } from "../../../../api/frontdeskApi";
import { useRepairs } from "@/app/dashboard/super-admin/hooks/useRepairs";
import { useBranches } from "@/hooks/useBranches";
import { Repair } from "../../../../api/repairsApi";
import { exportData } from "@/utils/exportData";
import { toast } from "sonner";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { cn } from "@/lib/utils";

interface Engineer {
  _id: string;
  firstName?: string;
  lastName?: string;
}

const RepairTrackingPage = () => {
  const [selectedRepair, setSelectedRepair] = useState<Repair | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [engineerFilter, setEngineerFilter] = useState<string>("");
  const [branchFilter, setBranchFilter] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Fetch branches
  const { branches, loading: branchesLoading } = useBranches({
    status: "Active",
    limit: 100,
  });

  // Fetch engineers
  const { data: engineersData, isLoading: engineersLoading } = useQuery({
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
            users: Engineer[];
          }
        ).users;
      }
      return [];
    },
  });

  const engineers = engineersData || [];

  // Build filter params for useRepairs hook
  const repairParams = useMemo(() => {
    const params: {
      status?:
        | "Pending"
        | "In progress"
        | "Repaired"
        | "Repaired and sent back"
        | "Completed"
        | "Completed and ready for pick up";
      assignedEngineer?: string;
      search?: string;
    } = {};

    if (statusFilter) {
      params.status = statusFilter as
        | "Pending"
        | "In progress"
        | "Repaired"
        | "Repaired and sent back"
        | "Completed"
        | "Completed and ready for pick up";
    }

    if (engineerFilter) {
      params.assignedEngineer = engineerFilter;
    }

    if (searchQuery.trim()) {
      params.search = searchQuery.trim();
    }

    return params;
  }, [statusFilter, engineerFilter, searchQuery]);

  // Fetch repairs using the hook
  const { repairs, loading, error, refetch } = useRepairs(repairParams);

  // Get branch name for a repair
  // For now, we'll use the branch filter or show "N/A"
  // In the future, repairs might have branch information attached
  const getBranchName = (): string => {
    return branchFilter
      ? branches.find((b) => b._id === branchFilter)?.name || "N/A"
      : "N/A";
  };

  const handleRepairClick = (repair: Repair) => {
    setSelectedRepair(repair);
    setIsDialogOpen(true);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Pending":
      case "In progress":
        return "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400 border-orange-200 dark:border-orange-800";
      case "Completed":
      case "Completed and ready for pick up":
        return "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 border-green-200 dark:border-green-800";
      case "Repaired":
      case "Repaired and sent back":
        return "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 border-blue-200 dark:border-blue-800";
      default:
        return "bg-muted text-muted-foreground dark:bg-muted/80 dark:text-muted-foreground border-border dark:border-border";
    }
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return "N/A";
    try {
      return new Date(dateString).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch {
      return "N/A";
    }
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground dark:text-foreground">
            Repair Tracking
          </h1>
          <p className="text-sm text-muted-foreground dark:text-muted-foreground mt-1">
            Monitor and manage all repair requests
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <Button
            asChild
            className="bg-[#E866B7] hover:bg-[#D840A3] text-white"
          >
            <Link href="/dashboard/front-desk/repairs/new-repair">
              <Plus className="w-4 h-4 mr-2" />
              New Repair
            </Link>
          </Button>
          <Button
            variant="outline"
            className="gap-2"
            onClick={() => {
              try {
                if (!repairs || repairs.length === 0) {
                  toast.error("No repair data to export");
                  return;
                }

                // Prepare data for export
                const exportDataArray = repairs.map((repair) => ({
                  "Ticket ID": repair.ticketId || "N/A",
                  Device: repair.device || "N/A",
                  IMEI: repair.imei || "N/A",
                  "Customer Name": repair.customerName || "N/A",
                  "Customer Phone": repair.customerPhoneNumber || "N/A",
                  "Customer Email": repair.customerEmail || "N/A",
                  Status: repair.status || "N/A",
                  Priority: repair.priorityLevel || "N/A",
                  "Issue Reported": repair.issueReported || "N/A",
                  Diagnosis: repair.diagnosis || "N/A",
                  "Assigned Engineer": repair.assignedEngineer
                    ? `${repair.assignedEngineer.firstName || ""} ${
                        repair.assignedEngineer.lastName || ""
                      }`.trim() || "N/A"
                    : "N/A",
                  Price: repair.price || "N/A",
                  "Created Date": repair.createdAt
                    ? new Date(repair.createdAt).toLocaleDateString()
                    : "N/A",
                  "Expected Completion": repair.expectedCompletionDate
                    ? new Date(
                        repair.expectedCompletionDate
                      ).toLocaleDateString()
                    : "N/A",
                }));

                exportData(exportDataArray, {
                  filename: `repairs-report-${
                    new Date().toISOString().split("T")[0]
                  }`,
                  format: "csv",
                });

                toast.success("Repair report exported successfully!");
              } catch (error) {
                console.error("Error exporting repairs:", error);
                toast.error("Failed to export repair report");
              }
            }}
          >
            <Download className="h-4 w-4" />
            Download Report
          </Button>
        </div>
      </div>

      {/* Filters Card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold">
            All Repair Logs
          </CardTitle>
          <CardDescription>Filter and search repair requests</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col lg:flex-row gap-4 mb-6">
            {/* Search */}
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by ticket ID, device, customer name..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 dark:bg-muted/80 dark:text-foreground"
                />
              </div>
            </div>

            {/* Status Filter */}
            <Select
              value={statusFilter}
              onValueChange={(value) => {
                if (value === "All Status") {
                  setStatusFilter("");
                } else {
                  setStatusFilter(value);
                }
              }}
            >
              <SelectTrigger className="w-full lg:w-[180px] dark:bg-muted/80">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All Status">All Status</SelectItem>
                <SelectItem value="Pending">Pending</SelectItem>
                <SelectItem value="In progress">In Progress</SelectItem>
                <SelectItem value="Repaired">Repaired</SelectItem>
                <SelectItem value="Repaired and sent back">
                  Repaired and sent back
                </SelectItem>
                <SelectItem value="Completed">Completed</SelectItem>
                <SelectItem value="Completed and ready for pick up">
                  Completed and ready for pick up
                </SelectItem>
              </SelectContent>
            </Select>

            {/* Engineer Filter */}
            <Select
              value={engineerFilter}
              onValueChange={(value) => {
                if (value === "All Engineers") {
                  setEngineerFilter("");
                } else {
                  setEngineerFilter(value);
                }
              }}
              disabled={engineersLoading}
            >
              <SelectTrigger className="w-full lg:w-[200px] dark:bg-muted/80">
                <SelectValue placeholder="All Engineers" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All Engineers">All Engineers</SelectItem>
                {engineers.map((engineer) => (
                  <SelectItem key={engineer._id} value={engineer._id}>
                    {`${engineer.firstName || ""} ${
                      engineer.lastName || ""
                    }`.trim() || "Unknown"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Branch Filter */}
            <Select
              value={branchFilter}
              onValueChange={(value) => {
                if (value === "All Branches") {
                  setBranchFilter("");
                } else {
                  setBranchFilter(value);
                }
              }}
              disabled={branchesLoading}
            >
              <SelectTrigger className="w-full lg:w-[180px] dark:bg-muted/80">
                <SelectValue placeholder="All Branches" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All Branches">All Branches</SelectItem>
                {branches.map((branch) => (
                  <SelectItem key={branch._id} value={branch._id}>
                    {branch.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Table */}
          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : error ? (
            <Alert variant="destructive">
              <AlertDescription className="flex items-center justify-between">
                <span>{error}</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => refetch()}
                  className="ml-4"
                >
                  Retry
                </Button>
              </AlertDescription>
            </Alert>
          ) : repairs.length === 0 ? (
            <div className="text-center py-12">
              <Wrench className="h-12 w-12 text-muted-foreground dark:text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground dark:text-muted-foreground">
                No repairs found. Try adjusting your filters.
              </p>
            </div>
          ) : (
            <div className="rounded-md border dark:border-border">
              <Table>
                <TableHeader>
                  <TableRow className="bg-background dark:bg-muted/80">
                    <TableHead className="font-semibold text-foreground dark:text-foreground">
                      Ticket ID
                    </TableHead>
                    <TableHead className="font-semibold text-foreground dark:text-foreground">
                      Device
                    </TableHead>
                    <TableHead className="font-semibold text-foreground dark:text-foreground">
                      Issue
                    </TableHead>
                    <TableHead className="font-semibold text-foreground dark:text-foreground">
                      Branch
                    </TableHead>
                    <TableHead className="font-semibold text-foreground dark:text-foreground">
                      Engineer
                    </TableHead>
                    <TableHead className="font-semibold text-foreground dark:text-foreground">
                      Tag Date
                    </TableHead>
                    <TableHead className="font-semibold text-foreground dark:text-foreground">
                      Due Date
                    </TableHead>
                    <TableHead className="font-semibold text-foreground dark:text-foreground">
                      Status
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {repairs.map((repair: Repair) => (
                    <TableRow
                      key={repair._id}
                      className="cursor-pointer hover:bg-muted/70 dark:hover:bg-muted/60 transition-colors"
                      onClick={() => handleRepairClick(repair)}
                    >
                      <TableCell className="font-medium">
                        <span className="text-blue-600 dark:text-blue-400 text-sm">
                          {repair.ticketId}
                        </span>
                      </TableCell>
                      <TableCell className="text-sm text-foreground dark:text-foreground">
                        {repair.device}
                      </TableCell>
                      <TableCell className="text-sm text-foreground dark:text-foreground max-w-xs truncate">
                        {repair.issueReported}
                      </TableCell>
                      <TableCell className="text-sm text-foreground dark:text-foreground">
                        <div className="flex items-center gap-2">
                          <Building2 className="h-4 w-4 text-muted-foreground" />
                          {getBranchName()}
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-foreground dark:text-foreground">
                        {repair.assignedEngineer
                          ? `${repair.assignedEngineer.firstName || ""} ${
                              repair.assignedEngineer.lastName || ""
                            }`.trim() || "Unassigned"
                          : "Unassigned"}
                      </TableCell>
                      <TableCell className="text-sm text-foreground dark:text-foreground">
                        {formatDate(repair.createdAt)}
                      </TableCell>
                      <TableCell className="text-sm text-foreground dark:text-foreground">
                        {formatDate(repair.expectedCompletionDate)}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-xs font-medium border",
                            getStatusColor(repair.status)
                          )}
                        >
                          {repair.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Repair Detail Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto dark:bg-background dark:border-border">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold text-foreground dark:text-foreground">
              Repair Details
            </DialogTitle>
            <DialogDescription>
              Complete information about the repair request
            </DialogDescription>
          </DialogHeader>

          {selectedRepair && (
            <div className="space-y-6 mt-4">
              {/* Basic Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium text-muted-foreground dark:text-muted-foreground mb-1 block">
                    Ticket ID
                  </label>
                  <p className="text-sm font-medium text-foreground dark:text-foreground">
                    {selectedRepair.ticketId}
                  </p>
                </div>

                <div>
                  <label className="text-xs font-medium text-muted-foreground dark:text-muted-foreground mb-1 block">
                    Status
                  </label>
                  <Badge
                    variant="outline"
                    className={cn(
                      "text-xs font-medium border",
                      getStatusColor(selectedRepair.status)
                    )}
                  >
                    {selectedRepair.status}
                  </Badge>
                </div>

                <div>
                  <label className="text-xs font-medium text-muted-foreground dark:text-muted-foreground mb-1 block">
                    Priority Level
                  </label>
                  <p className="text-sm text-foreground dark:text-foreground">
                    {selectedRepair.priorityLevel}
                  </p>
                </div>

                <div>
                  <label className="text-xs font-medium text-muted-foreground dark:text-muted-foreground mb-1 block">
                    Device
                  </label>
                  <p className="text-sm text-foreground dark:text-foreground">
                    {selectedRepair.device}
                  </p>
                </div>

                <div>
                  <label className="text-xs font-medium text-muted-foreground dark:text-muted-foreground mb-1 block">
                    Serial/IMEI
                  </label>
                  <p className="text-sm text-foreground dark:text-foreground">
                    {selectedRepair.imei || "N/A"}
                  </p>
                </div>

                <div>
                  <label className="text-xs font-medium text-muted-foreground dark:text-muted-foreground mb-1 block">
                    Assigned Engineer
                  </label>
                  <p className="text-sm text-foreground dark:text-foreground">
                    {selectedRepair.assignedEngineer
                      ? `${selectedRepair.assignedEngineer.firstName || ""} ${
                          selectedRepair.assignedEngineer.lastName || ""
                        }`.trim() || "Unassigned"
                      : "Unassigned"}
                  </p>
                </div>
              </div>

              {/* Customer Information */}
              <div className="border-t dark:border-border pt-4">
                <h3 className="text-sm font-semibold text-foreground dark:text-foreground mb-3">
                  Customer Information
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-medium text-muted-foreground dark:text-muted-foreground mb-1 block">
                      Customer Name
                    </label>
                    <p className="text-sm text-foreground dark:text-foreground">
                      {selectedRepair.customerName || "N/A"}
                    </p>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-muted-foreground dark:text-muted-foreground mb-1 block">
                      Phone Number
                    </label>
                    <p className="text-sm text-foreground dark:text-foreground">
                      {selectedRepair.customerPhoneNumber || "N/A"}
                    </p>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-muted-foreground dark:text-muted-foreground mb-1 block">
                      Email
                    </label>
                    <p className="text-sm text-foreground dark:text-foreground">
                      {selectedRepair.customerEmail || "N/A"}
                    </p>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-muted-foreground dark:text-muted-foreground mb-1 block">
                      Address
                    </label>
                    <p className="text-sm text-foreground dark:text-foreground">
                      {selectedRepair.customerAddress || "N/A"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Issue and Diagnosis */}
              <div className="border-t dark:border-border pt-4">
                <h3 className="text-sm font-semibold text-foreground dark:text-foreground mb-3">
                  Issue & Diagnosis
                </h3>
                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-medium text-muted-foreground dark:text-muted-foreground mb-1 block">
                      Issue Reported
                    </label>
                    <p className="text-sm text-foreground dark:text-foreground">
                      {selectedRepair.issueReported}
                    </p>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-muted-foreground dark:text-muted-foreground mb-1 block">
                      Diagnosis/Notes
                    </label>
                    <div className="border dark:border-border rounded-md p-3 bg-background dark:bg-muted/80 min-h-[80px]">
                      <p className="text-sm text-muted-foreground dark:text-muted-foreground">
                        {selectedRepair.diagnosis || "No diagnosis available"}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Dates and Pricing */}
              <div className="border-t dark:border-border pt-4">
                <h3 className="text-sm font-semibold text-foreground dark:text-foreground mb-3">
                  Timeline & Pricing
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-medium text-muted-foreground dark:text-muted-foreground mb-1 block">
                      Date Tagged
                    </label>
                    <p className="text-sm text-foreground dark:text-foreground">
                      {formatDate(selectedRepair.createdAt)}
                    </p>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-muted-foreground dark:text-muted-foreground mb-1 block">
                      Expected Completion Date
                    </label>
                    <p className="text-sm text-foreground dark:text-foreground">
                      {formatDate(selectedRepair.expectedCompletionDate)}
                    </p>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-muted-foreground dark:text-muted-foreground mb-1 block">
                      Price
                    </label>
                    <p className="text-sm text-foreground dark:text-foreground">
                      {selectedRepair.price || "N/A"}
                    </p>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-muted-foreground dark:text-muted-foreground mb-1 block">
                      Created By
                    </label>
                    <p className="text-sm text-foreground dark:text-foreground">
                      {selectedRepair.createdBy
                        ? `${selectedRepair.createdBy.firstName || ""} ${
                            selectedRepair.createdBy.lastName || ""
                          }`.trim()
                        : "N/A"}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default RepairTrackingPage;
