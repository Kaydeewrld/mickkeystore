"use client";

import { useState, useEffect } from "react";
import { Search, Filter, Plus, Loader2, AlertCircle } from "lucide-react";
import { Icon } from "@iconify/react";
import {
  useEngineerRepairs,
  useRepairStats,
  useRepairOperations,
} from "@/app/dashboard/super-admin/hooks/useRepairs";
import { useAuth } from "@/hooks/useAuth";
import ProtectedRoute from "@/components/ProtectedRoute";
import {
  Repair as ApiRepair,
  UpdateRepairStatusRequest,
} from "@/api/repairsApi";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

// Types
type StatusType = "pending" | "in progress" | "completed" | "delayed";
type PriorityType = "urgent" | "normal" | "low";

interface RepairDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  repair: ApiRepair | null;
}

const statusColors: Record<StatusType, string> = {
  pending: "bg-red-100/20 text-red-400 border-red-200/20",
  "in progress": "bg-yellow-100/20 text-yellow-400 border-yellow-200/20",
  completed: "bg-green-100/20 text-green-400 border-green-200/20",
  delayed: "bg-orange-100/20 text-orange-400 border-orange-200/20",
};

const priorityColors: Record<PriorityType, string> = {
  urgent: "bg-red-100/20 text-red-400 border-red-200/20",
  normal: "bg-muted text-muted-foreground border-border",
  low: "bg-blue-100/20 text-blue-400 border-blue-200/20",
};

function RepairDetailModal({
  isOpen,
  onClose,
  repair,
}: RepairDetailModalProps) {
  const { updateRepairStatus, loading: updateLoading } = useRepairOperations();
  const [selectedStatus, setSelectedStatus] = useState<string>("Pending");

  // Sync status when repair changes
  useEffect(() => {
    if (repair?.status) {
      setSelectedStatus(repair.status);
    }
  }, [repair?.status]);

  if (!isOpen || !repair) return null;

  const formatDate = (dateString?: string) => {
    if (!dateString) return "N/A";
    try {
      return new Date(dateString).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
    } catch {
      return dateString;
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Icon icon="mage:smartphone" className="w-5 h-5" />
            {repair.ticketId}
          </DialogTitle>
          <DialogDescription>{repair.device}</DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Device Information */}
          <Card>
            <CardContent className="p-4">
              <h3 className="font-medium text-foreground mb-4">
                Device Information
              </h3>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <div className="text-muted-foreground mb-1">Device</div>
                  <div className="text-foreground">
                    {repair.device || "N/A"}
                  </div>
                </div>
                <div>
                  <div className="text-muted-foreground mb-1">IMEI</div>
                  <div className="text-foreground">{repair.imei || "N/A"}</div>
                </div>
                <div>
                  <div className="text-muted-foreground mb-1">Customer</div>
                  <div className="text-foreground">
                    {repair.customerName || "N/A"}
                  </div>
                </div>
                <div>
                  <div className="text-muted-foreground mb-1">Phone</div>
                  <div className="text-foreground">
                    {repair.customerPhoneNumber || "N/A"}
                  </div>
                </div>
                {repair.customerEmail && (
                  <div>
                    <div className="text-muted-foreground mb-1">Email</div>
                    <div className="text-foreground">
                      {repair.customerEmail}
                    </div>
                  </div>
                )}
                {repair.customerAddress && (
                  <div>
                    <div className="text-muted-foreground mb-1">Address</div>
                    <div className="text-foreground">
                      {repair.customerAddress}
                    </div>
                  </div>
                )}
                <div>
                  <div className="text-muted-foreground mb-1">Received</div>
                  <div className="text-foreground">
                    {formatDate(repair.createdAt)}
                  </div>
                </div>
                {repair.expectedCompletionDate && (
                  <div>
                    <div className="text-muted-foreground mb-1">
                      Expected Completion
                    </div>
                    <div className="text-foreground">
                      {formatDate(repair.expectedCompletionDate)}
                    </div>
                  </div>
                )}
                {repair.assignedEngineer && (
                  <div>
                    <div className="text-muted-foreground mb-1">
                      Assigned Engineer
                    </div>
                    <div className="text-foreground">
                      {repair.assignedEngineer.firstName}{" "}
                      {repair.assignedEngineer.lastName}
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Reported Fault */}
          <Card>
            <CardContent className="p-4">
              <h3 className="font-medium mb-2 text-foreground">
                Reported Fault
              </h3>
              <p className="text-sm text-muted-foreground">
                {repair.issueReported || "No issue reported"}
              </p>
            </CardContent>
          </Card>

          {/* Status & Priority */}
          <Card>
            <CardContent className="p-4">
              <h3 className="font-medium mb-4 text-foreground">
                Status & Priority
              </h3>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="status">Status</Label>
                  <Select
                    value={selectedStatus}
                    onValueChange={async (newStatus) => {
                      try {
                        setSelectedStatus(newStatus);
                        await updateRepairStatus(
                          repair._id,
                          newStatus as UpdateRepairStatusRequest["status"]
                        );
                        toast.success("Status updated successfully");
                        // Update the repair object locally
                        repair.status =
                          newStatus as UpdateRepairStatusRequest["status"];
                        // Close modal and refetch will happen in parent
                        onClose();
                      } catch (error: unknown) {
                        // Revert on error
                        setSelectedStatus(repair.status);
                        const errorMessage =
                          (error as { message?: string })?.message ||
                          "Failed to update status";
                        toast.error(errorMessage);
                      }
                    }}
                    disabled={updateLoading}
                  >
                    <SelectTrigger id="status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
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
                </div>
                <div className="space-y-2">
                  <Label htmlFor="priority">Priority</Label>
                  <Select defaultValue={repair.priorityLevel}>
                    <SelectTrigger id="priority">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Urgent">Urgent</SelectItem>
                      <SelectItem value="High">High</SelectItem>
                      <SelectItem value="Medium">Medium</SelectItem>
                      <SelectItem value="Low">Low</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Engineer Diagnosis */}
          <Card>
            <CardContent className="p-4">
              <h3 className="font-medium mb-2 text-foreground">
                Engineer Diagnosis
              </h3>
              <div className="space-y-2">
                <Label htmlFor="diagnosis">Diagnosis</Label>
                <Textarea
                  id="diagnosis"
                  rows={3}
                  placeholder="State what the issue is..."
                  className="resize-none"
                  defaultValue={repair.diagnosis || ""}
                />
              </div>
            </CardContent>
          </Card>

          {/* Estimated Cost */}
          <Card>
            <CardContent className="p-4">
              <h3 className="font-medium mb-4 text-foreground">
                Estimated Cost (NGN)
              </h3>
              <div className="space-y-2">
                <Label htmlFor="estimated-cost">NGN</Label>
                <Input
                  id="estimated-cost"
                  type="text"
                  placeholder="Type the estimated amount (Optional)"
                  defaultValue={repair.price || ""}
                />
              </div>
            </CardContent>
          </Card>

          {/* Spare Parts */}
          <Card>
            <CardContent className="p-4">
              <h3 className="font-medium mb-4 text-foreground">Spare Parts</h3>
              <div className="space-y-3">
                <div className="space-y-2">
                  <Input
                    type="text"
                    placeholder="Enter Part Name"
                    className="text-sm"
                  />
                  <div className="flex gap-2">
                    <Input
                      type="number"
                      placeholder="Enter quantity"
                      className="flex-1 text-sm"
                      min="1"
                    />
                    <Input
                      type="number"
                      placeholder="Enter amount (NGN)"
                      className="flex-1 text-sm"
                      min="0"
                    />
                  </div>
                </div>
                <Button
                  variant="outline"
                  className="w-full flex items-center justify-center gap-2"
                >
                  Add Part
                  <Plus className="w-4 h-4 text-primary" />
                </Button>
                <p className="text-xs text-muted-foreground text-center">
                  Add spare parts needed for this repair
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Progress Notes */}
          <Card>
            <CardContent className="p-4">
              <h3 className="font-medium mb-4 text-foreground">
                Progress Notes
              </h3>
              <div className="space-y-2">
                <Label htmlFor="progress-note">Progress</Label>
                <Textarea
                  id="progress-note"
                  rows={4}
                  placeholder="Add progress note..."
                  className="resize-none"
                />
              </div>
              <Button
                variant="outline"
                className="w-full mt-4 flex items-center justify-center gap-2"
              >
                Add Note
                <Plus className="w-4 h-4 text-primary" />
              </Button>
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button
              variant="outline"
              className="w-full sm:w-auto"
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button className="w-full sm:w-auto bg-[#E866B7] hover:bg-[#D840A3] text-white">
              Save Changes
            </Button>
            <Button
              variant="outline"
              className="w-full sm:w-auto flex items-center gap-2"
            >
              <Search className="w-4 h-4" />
              Request Part
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function RepairDashboard() {
  const { user } = useAuth();
  const [selectedRepair, setSelectedRepair] = useState<ApiRepair | null>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [statusFilter, setStatusFilter] = useState<string>("All Status");
  const [priorityFilter, setPriorityFilter] = useState<string>("All Priority");
  const [searchTerm, setSearchTerm] = useState<string>("");

  // API hooks
  const {
    repairs,
    loading: repairsLoading,
    error: repairsError,
    refetch: refetchRepairs,
  } = useEngineerRepairs({
    status:
      statusFilter !== "All Status"
        ? (statusFilter.replace(" ", "_") as
            | "Pending"
            | "In progress"
            | "Repaired"
            | "Repaired and sent back"
            | "Completed"
            | "Completed and ready for pick up")
        : undefined,
    priorityLevel:
      priorityFilter !== "All Priority"
        ? (priorityFilter as "Low" | "Medium" | "High" | "Urgent")
        : undefined,
    search: searchTerm || undefined,
    page: 1,
    limit: 50,
  });

  const { stats, loading: statsLoading, error: statsError } = useRepairStats();

  const handleViewDetails = (repair: ApiRepair): void => {
    setSelectedRepair(repair);
    setIsModalOpen(true);
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    // Refetch repairs to get updated status
    refetchRepairs();
  };

  return (
    <ProtectedRoute requiredRoles={["Engineer", "Super Admin"]}>
      <div className="p-4 lg:p-4 bg-background min-h-screen">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-2">
            <h1 className="text-2xl lg:text-2xl font-semibold text-foreground">
              Hello, {user?.name || "Engineer"}{" "}
              <span className="text-muted-foreground text-lg">My Repairs</span>
            </h1>
            <Badge className="bg-green-500 text-white text-xs px-2 py-1">
              Online
            </Badge>
          </div>
          <p className="text-muted-foreground">
            Manage and track your assigned repair jobs
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {statsLoading ? (
            Array.from({ length: 4 }).map((_, index) => (
              <Card key={index}>
                <CardContent className="p-4">
                  <Skeleton className="h-4 w-24 mb-2" />
                  <Skeleton className="h-8 w-16" />
                </CardContent>
              </Card>
            ))
          ) : (
            <>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">
                        Pending
                      </p>
                      <p className="text-2xl text-foreground font-bold">
                        {stats?.breakdown?.byStatus?.[0]?.count || 0}
                      </p>
                    </div>
                    <Badge className="bg-red-100/20 text-red-400 border-red-200/20 text-xs">
                      Active
                    </Badge>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">
                        In Progress
                      </p>
                      <p className="text-2xl text-foreground font-bold">
                        {stats?.breakdown?.byStatus?.[1]?.count || 0}
                      </p>
                    </div>
                    <Badge className="bg-yellow-100/20 text-yellow-400 border-yellow-200/20 text-xs">
                      Active
                    </Badge>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">
                        Completed
                      </p>
                      <p className="text-2xl text-foreground font-bold">
                        {stats?.breakdown?.byStatus?.[2]?.count || 0}
                      </p>
                    </div>
                    <Badge className="bg-green-100/20 text-green-400 border-green-200/20 text-xs">
                      This month
                    </Badge>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">
                        Total Repairs
                      </p>
                      <p className="text-2xl text-foreground font-bold">
                        {stats?.overview?.totalRepairs || 0}
                      </p>
                    </div>
                    <div className="w-6 h-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-xs">
                      #
                    </div>
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </div>

        {/* Error Message */}
        {statsError && (
          <Card className="mb-6 border-destructive/20 bg-destructive/10">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-destructive">
                <AlertCircle className="w-5 h-5" />
                <span>Failed to load statistics - showing default values</span>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Search and Filters */}
        <Card className="mb-6">
          <div className="p-4 border-b border-border">
            <div className="flex flex-col lg:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-5 h-5" />
                <Input
                  type="text"
                  placeholder="Search by Job ID, device name, or customer..."
                  className="w-full pl-10 pr-4 text-sm"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex items-center gap-2 text-sm"
                >
                  <Filter className="w-4 h-4" />
                  <span className="hidden sm:inline">Filters:</span>
                </Button>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-[140px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All Status">All Status</SelectItem>
                    <SelectItem value="Pending">Pending</SelectItem>
                    <SelectItem value="In Progress">In Progress</SelectItem>
                    <SelectItem value="Completed">Completed</SelectItem>
                    <SelectItem value="Delayed">Delayed</SelectItem>
                  </SelectContent>
                </Select>
                <Select
                  value={priorityFilter}
                  onValueChange={setPriorityFilter}
                >
                  <SelectTrigger className="w-[140px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All Priority">All Priority</SelectItem>
                    <SelectItem value="Urgent">Urgent</SelectItem>
                    <SelectItem value="Normal">Normal</SelectItem>
                    <SelectItem value="Low">Low</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Repairs List */}
          {repairsLoading ? (
            <div className="p-8 text-center">
              <Loader2 className="w-8 h-8 animate-spin mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">Loading repairs...</p>
            </div>
          ) : repairsError ? (
            <div className="p-8 text-center">
              <AlertCircle className="w-8 h-8 mx-auto text-destructive mb-4" />
              <p className="text-destructive mb-4">Failed to load repairs</p>
              <Button
                onClick={() => refetchRepairs()}
                className="bg-[#E866B7] hover:bg-[#D840A3] text-white"
              >
                Retry
              </Button>
            </div>
          ) : repairs.length === 0 ? (
            <div className="p-8 text-center">
              <Icon
                icon="mage:smartphone"
                className="w-12 h-12 mx-auto text-muted-foreground mb-4"
              />
              <p className="text-muted-foreground">No repairs found</p>
              <p className="text-sm text-muted-foreground/70">
                Try adjusting your filters or search terms
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {repairs.map((repair: ApiRepair, index: number) => (
                <div
                  key={repair._id || index}
                  className="p-4 hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4 flex-1 min-w-0">
                      <div className="w-10 h-10 bg-muted rounded flex items-center justify-center">
                        <Icon
                          icon="mage:smartphone"
                          className="w-6 h-6 text-muted-foreground"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-col lg:flex-row lg:items-center gap-2 lg:gap-6">
                          <div className="lg:w-32">
                            <div className="font-medium text-foreground text-sm">
                              {repair.ticketId}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {new Date(repair.createdAt).toLocaleDateString()}
                            </div>
                          </div>
                          <div className="lg:w-40">
                            <div className="font-medium text-foreground text-sm">
                              {repair.device}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              Imei: {repair.imei || "N/A"}
                            </div>
                          </div>
                          <div className="lg:w-32">
                            <div className="text-sm text-foreground">
                              {repair.customerName}
                            </div>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-sm text-muted-foreground truncate">
                              {repair.issueReported}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge
                              className={cn(
                                "px-2 py-1 text-xs rounded-full border",
                                statusColors[
                                  repair.status
                                    .toLowerCase()
                                    .replace(
                                      " ",
                                      "_"
                                    ) as keyof typeof statusColors
                                ] ||
                                  "bg-muted text-muted-foreground border-border"
                              )}
                            >
                              {repair.status}
                            </Badge>
                            {repair.priorityLevel === "Urgent" && (
                              <Badge
                                className={cn(
                                  "px-2 py-1 text-xs rounded-full border",
                                  priorityColors[
                                    repair.priorityLevel.toLowerCase() as keyof typeof priorityColors
                                  ] ||
                                    "bg-red-100/20 text-red-400 border-red-200/20"
                                )}
                              >
                                urgent
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      onClick={() => handleViewDetails(repair)}
                      className="ml-4 text-sm"
                    >
                      View Details
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Modal */}
        <RepairDetailModal
          isOpen={isModalOpen}
          onClose={handleModalClose}
          repair={selectedRepair}
        />
      </div>
    </ProtectedRoute>
  );
}
