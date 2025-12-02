"use client";

import React, { useMemo, useState } from "react";
import { Search, Filter, Loader2, AlertCircle } from "lucide-react";
import { Icon } from "@iconify/react";
import {
  useEngineerRepairs,
  useRepairStats,
  useRepairOperations,
} from "@/app/dashboard/super-admin/hooks/useRepairs";
import { useAuth } from "@/hooks/useAuth";
import ProtectedRoute from "@/components/ProtectedRoute";
import { Repair as ApiRepair } from "@/api/repairsApi";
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
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
} from "recharts";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";

type StatusType =
  | "Pending"
  | "In progress"
  | "Repaired"
  | "Repaired and sent back"
  | "Completed"
  | "Completed and ready for pick up";

type PriorityType = "Low" | "Medium" | "High" | "Urgent";

const statusFilterOptions: Array<{
  label: string;
  value: StatusType | "All Status";
}> = [
  { label: "All Status", value: "All Status" },
  { label: "Pending", value: "Pending" },
  { label: "In progress", value: "In progress" },
  { label: "Repaired", value: "Repaired" },
  { label: "Repaired & Sent Back", value: "Repaired and sent back" },
  { label: "Completed", value: "Completed" },
  { label: "Ready for Pick Up", value: "Completed and ready for pick up" },
];

const priorityFilterOptions: Array<{
  label: string;
  value: PriorityType | "All Priority";
}> = [
  { label: "All Priority", value: "All Priority" },
  { label: "Urgent", value: "Urgent" },
  { label: "High", value: "High" },
  { label: "Medium", value: "Medium" },
  { label: "Low", value: "Low" },
];

const STATUS_COLOR_MAP: Record<StatusType, string> = {
  Pending: "#f97316",
  "In progress": "#facc15",
  Repaired: "#38bdf8",
  "Repaired and sent back": "#a855f7",
  Completed: "#22c55e",
  "Completed and ready for pick up": "#16a34a",
};

const PRIORITY_COLOR_MAP: Record<PriorityType, string> = {
  Low: "#60a5fa",
  Medium: "#f59e0b",
  High: "#fb923c",
  Urgent: "#ef4444",
};

const STATUS_BADGE_VARIANTS: Record<StatusType, string> = {
  Pending: "bg-orange-100/20 text-orange-400 border-orange-200/20",
  "In progress": "bg-amber-100/20 text-amber-400 border-amber-200/20",
  Repaired: "bg-sky-100/20 text-sky-400 border-sky-200/20",
  "Repaired and sent back":
    "bg-purple-100/20 text-purple-400 border-purple-200/20",
  Completed: "bg-emerald-100/20 text-emerald-400 border-emerald-200/20",
  "Completed and ready for pick up":
    "bg-green-100/20 text-green-400 border-green-200/20",
};

const PRIORITY_BADGE_VARIANTS: Record<PriorityType, string> = {
  Low: "bg-blue-100/20 text-blue-400 border-blue-200/20",
  Medium: "bg-amber-100/20 text-amber-400 border-amber-200/20",
  High: "bg-orange-100/20 text-orange-400 border-orange-200/20",
  Urgent: "bg-red-100/20 text-red-400 border-red-200/20",
};

// Custom Tooltip Component for Recharts with dark mode support
interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    name?: string;
    value?: number;
    color?: string;
  }>;
}

const CustomTooltip = ({ active, payload }: CustomTooltipProps) => {
  if (active && payload && payload.length) {
    const data = payload[0];
    return (
      <div className="bg-card border border-border rounded-lg p-3 shadow-lg">
        <p className="text-sm font-medium text-foreground">{data.name}</p>
        <p className="text-sm text-muted-foreground">
          {`${data.value?.toLocaleString() ?? 0} repairs`}
        </p>
      </div>
    );
  }
  return null;
};

interface RepairDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  repair: ApiRepair | null;
}

function RepairDetailModal({
  isOpen,
  onClose,
  repair,
}: RepairDetailModalProps) {
  const queryClient = useQueryClient();
  const {
    updateRepair,
    updateRepairStatus,
    loading: isUpdating,
  } = useRepairOperations();

  // Form state
  const [formData, setFormData] = useState({
    device: "",
    issueReported: "",
    diagnosis: "",
    imei: "",
    customerName: "",
    customerPhoneNumber: "",
    customerEmail: "",
    customerAddress: "",
    expectedCompletionDate: "",
    price: "",
    status: "",
    priorityLevel: "",
  });

  // Initialize form data when repair changes
  React.useEffect(() => {
    if (repair) {
      setFormData({
        device: repair.device || "",
        issueReported: repair.issueReported || "",
        diagnosis: repair.diagnosis || "",
        imei: repair.imei || "",
        customerName: repair.customerName || "",
        customerPhoneNumber: repair.customerPhoneNumber || "",
        customerEmail: repair.customerEmail || "",
        customerAddress: repair.customerAddress || "",
        expectedCompletionDate: repair.expectedCompletionDate
          ? new Date(repair.expectedCompletionDate).toISOString().split("T")[0]
          : "",
        price: repair.price || "",
        status: repair.status || "",
        priorityLevel: repair.priorityLevel || "",
      });
    }
  }, [repair]);

  const handleSave = async () => {
    if (!repair?._id) return;

    try {
      const updatePayload: {
        device?: string;
        issueReported?: string;
        diagnosis?: string;
        imei?: string;
        customerName?: string;
        customerPhoneNumber?: string;
        customerEmail?: string;
        customerAddress?: string;
        expectedCompletionDate?: string;
        price?: string;
      } = {};

      // Only include fields that have changed or are not empty
      if (formData.device) updatePayload.device = formData.device;
      if (formData.issueReported)
        updatePayload.issueReported = formData.issueReported;
      if (formData.diagnosis) updatePayload.diagnosis = formData.diagnosis;
      if (formData.imei) updatePayload.imei = formData.imei;
      if (formData.customerName)
        updatePayload.customerName = formData.customerName;
      if (formData.customerPhoneNumber)
        updatePayload.customerPhoneNumber = formData.customerPhoneNumber;
      if (formData.customerEmail)
        updatePayload.customerEmail = formData.customerEmail;
      if (formData.customerAddress)
        updatePayload.customerAddress = formData.customerAddress;
      if (formData.expectedCompletionDate)
        updatePayload.expectedCompletionDate = formData.expectedCompletionDate;
      if (formData.price) updatePayload.price = formData.price;

      // Update repair details if there are any changes
      if (Object.keys(updatePayload).length > 0) {
        await updateRepair(repair._id, updatePayload);
      }

      // Update status separately if it has changed
      if (formData.status && formData.status !== repair.status) {
        await updateRepairStatus(
          repair._id,
          formData.status as
            | "Pending"
            | "In progress"
            | "Repaired"
            | "Repaired and sent back"
            | "Completed"
            | "Completed and ready for pick up"
        );
      }

      // Invalidate queries to refresh the data
      queryClient.invalidateQueries({ queryKey: ["engineer-repairs"] });
      queryClient.invalidateQueries({ queryKey: ["repair-stats"] });
      queryClient.invalidateQueries({
        queryKey: ["repair-detail", repair._id],
      });

      toast.success("Repair updated successfully");
      onClose();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to update repair. Please try again."
      );
    }
  };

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
                    value={formData.status}
                    onValueChange={(value) =>
                      setFormData((prev) => ({ ...prev, status: value }))
                    }
                  >
                    <SelectTrigger id="status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Pending">Pending</SelectItem>
                      <SelectItem value="In progress">In progress</SelectItem>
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
                  <Select
                    value={formData.priorityLevel}
                    onValueChange={(value) =>
                      setFormData((prev) => ({ ...prev, priorityLevel: value }))
                    }
                  >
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
                  value={formData.diagnosis}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      diagnosis: e.target.value,
                    }))
                  }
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
                  value={formData.price}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, price: e.target.value }))
                  }
                />
              </div>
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
            <Button
              className="w-full sm:w-auto bg-[#E866B7] hover:bg-[#D840A3] text-white"
              onClick={handleSave}
              disabled={isUpdating}
            >
              {isUpdating ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Changes"
              )}
            </Button>
            <Link href={`/dashboard/engineer/parts`}>
              <Button
                variant="outline"
                className="w-full sm:w-auto flex items-center gap-2"
              >
                <Search className="w-4 h-4" />
                Request Part
              </Button>
            </Link>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}

interface OverviewMetric {
  key: string;
  label: string;
  value: number;
  helper?: string;
  icon: string;
  accent?: string;
}

const OverviewMetricCard = ({ metric }: { metric: OverviewMetric }) => (
  <Card className="border border-border bg-card shadow-sm">
    <CardContent className="p-4 flex items-center gap-4">
      <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary">
        <Icon icon={metric.icon} className="w-5 h-5" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-muted-foreground">{metric.label}</p>
        <p className="text-2xl font-semibold text-foreground">
          {metric.value?.toLocaleString() ?? "0"}
        </p>
        {metric.helper && (
          <p className="text-xs text-muted-foreground mt-1">{metric.helper}</p>
        )}
      </div>
    </CardContent>
  </Card>
);

interface BreakdownChartCardProps {
  title: string;
  description: string;
  data: Array<{ name: string; value: number; color: string }>;
  isLoading: boolean;
  emptyMessage: string;
}

const BreakdownChartCard = ({
  title,
  description,
  data,
  isLoading,
  emptyMessage,
}: BreakdownChartCardProps) => (
  <Card className="border border-border bg-card shadow-sm">
    <CardHeader className="space-y-1">
      <CardTitle className="text-lg">{title}</CardTitle>
      <CardDescription>{description}</CardDescription>
    </CardHeader>
    <CardContent className="space-y-4">
      {isLoading ? (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-5 w-40" />
        </div>
      ) : data.length ? (
        <>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  cx="50%"
                  cy="50%"
                  innerRadius={70}
                  outerRadius={95}
                  paddingAngle={4}
                  dataKey="value"
                  nameKey="name"
                >
                  {data.map((entry, index) => (
                    <Cell
                      key={`cell-${entry.name}-${index}`}
                      fill={entry.color}
                      stroke="transparent"
                    />
                  ))}
                </Pie>
                <RechartsTooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid gap-3">
            {data.map((item) => (
              <div
                key={item.name}
                className="flex items-center justify-between text-sm"
              >
                <div className="flex items-center gap-3">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-foreground">{item.name}</span>
                </div>
                <span className="font-semibold text-foreground">
                  {item.value.toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </>
      ) : (
        <div className="py-10 text-center text-sm text-muted-foreground">
          {emptyMessage}
        </div>
      )}
    </CardContent>
  </Card>
);

export default function RepairDashboard() {
  const { user } = useAuth();
  const [selectedRepair, setSelectedRepair] = useState<ApiRepair | null>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [statusFilter, setStatusFilter] = useState<StatusType | "All Status">(
    "All Status"
  );
  const [priorityFilter, setPriorityFilter] = useState<
    PriorityType | "All Priority"
  >("All Priority");
  const [searchTerm, setSearchTerm] = useState<string>("");

  const engineerId = user?._id;

  // API hooks
  const {
    repairs,
    loading: repairsLoading,
    error: repairsError,
    refetch: refetchRepairs,
  } = useEngineerRepairs({
    assignedEngineer: engineerId || undefined,
    status: statusFilter !== "All Status" ? statusFilter : undefined,
    priorityLevel:
      priorityFilter !== "All Priority" ? priorityFilter : undefined,
    search: searchTerm || undefined,
    page: 1,
    limit: 50,
  });

  const { stats, loading: statsLoading, error: statsError } = useRepairStats();

  const overviewMetrics: OverviewMetric[] = useMemo(
    () => [
      {
        key: "repairsToday",
        label: "Repairs Today",
        value: stats?.overview?.repairsToday ?? 0,
        helper: "Tickets received today",
        icon: "mage:calendar",
      },
      {
        key: "activeRepairsToday",
        label: "Active Repairs",
        value: stats?.overview?.activeRepairsToday ?? 0,
        helper: "Repairs currently in progress",
        icon: "mage:activity",
      },
      {
        key: "completedJobs",
        label: "Completed Jobs",
        value: stats?.overview?.completedJobs ?? 0,
        helper: "Jobs closed this week",
        icon: "mage:check-circle",
      },
      {
        key: "awaitingParts",
        label: "Awaiting Parts",
        value: stats?.overview?.awaitingParts ?? 0,
        helper: "Pending part approvals",
        icon: "mage:box",
      },
    ],
    [stats]
  );

  const statusChartData = useMemo(
    () =>
      (stats?.breakdown?.byStatus ?? []).map((item) => ({
        name: item.status,
        value: item.count,
        color:
          STATUS_COLOR_MAP[item.status as StatusType] ?? "hsl(var(--primary))",
      })),
    [stats?.breakdown?.byStatus]
  );

  const priorityChartData = useMemo(
    () =>
      (stats?.breakdown?.byPriority ?? []).map((item) => ({
        name: item.priority,
        value: item.count,
        color:
          PRIORITY_COLOR_MAP[item.priority as PriorityType] ??
          "hsl(var(--secondary))",
      })),
    [stats?.breakdown?.byPriority]
  );

  const handleViewDetails = (repair: ApiRepair): void => {
    setSelectedRepair(repair);
    setIsModalOpen(true);
  };

  return (
    <ProtectedRoute requiredRoles={["Engineer", "Super Admin"]}>
      <div className="p-4 lg:p-6 bg-background min-h-screen space-y-6">
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <h1 className="text-2xl lg:text-3xl font-semibold text-foreground">
                Hi {user?.firstName || "Engineer"}, welcome back 👋
              </h1>
              <p className="text-muted-foreground">
                Track, prioritize, and close your assigned repair jobs in
                real-time.
              </p>
            </div>
            <Badge className="bg-green-500/90 text-white text-xs px-3 py-1 rounded-full">
              Online
            </Badge>
          </div>
          {statsError && (
            <div className="flex items-center gap-2 text-sm text-destructive">
              <AlertCircle className="w-4 h-4" />
              <span>
                Failed to load statistics – showing latest cached values.
              </span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {statsLoading
            ? Array.from({ length: 4 }).map((_, index) => (
                <Card
                  key={`metric-skeleton-${index}`}
                  className="border border-border bg-card"
                >
                  <CardContent className="p-4 space-y-3">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-8 w-20" />
                    <Skeleton className="h-4 w-32" />
                  </CardContent>
                </Card>
              ))
            : overviewMetrics.map((metric) => (
                <OverviewMetricCard key={metric.key} metric={metric} />
              ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <BreakdownChartCard
            title="Status Breakdown"
            description="Current distribution of your repair tickets."
            data={statusChartData}
            isLoading={statsLoading}
            emptyMessage="No status data available."
          />
          <BreakdownChartCard
            title="Priority Breakdown"
            description="How repairs are prioritized across your queue."
            data={priorityChartData}
            isLoading={statsLoading}
            emptyMessage="No priority data available."
          />
        </div>

        {/* Filters */}
        <Card className="border border-border bg-card shadow-sm">
          <CardHeader className="space-y-4">
            <div className="flex flex-col lg:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-5 h-5" />
                <Input
                  type="text"
                  placeholder="Search by ticket ID, device, customer, or IMEI..."
                  className="w-full pl-10 pr-4 text-sm"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  className="flex items-center gap-2 text-sm"
                >
                  <Filter className="w-4 h-4" />
                  Filters
                </Button>
                <Select
                  value={statusFilter}
                  onValueChange={(value) =>
                    setStatusFilter(value as StatusType | "All Status")
                  }
                >
                  <SelectTrigger className="w-[170px]">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    {statusFilterOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select
                  value={priorityFilter}
                  onValueChange={(value) =>
                    setPriorityFilter(value as PriorityType | "All Priority")
                  }
                >
                  <SelectTrigger className="w-[170px]">
                    <SelectValue placeholder="Priority" />
                  </SelectTrigger>
                  <SelectContent>
                    {priorityFilterOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-0">
            {/* Repairs List */}
            {repairsLoading ? (
              <div className="p-10 text-center">
                <Loader2 className="w-8 h-8 animate-spin mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">Loading repairs...</p>
              </div>
            ) : repairsError ? (
              <div className="p-8 text-center space-y-4">
                <AlertCircle className="w-8 h-8 mx-auto text-destructive" />
                <div>
                  <p className="text-destructive font-medium">
                    Failed to load repairs
                  </p>
                  <p className="text-sm text-muted-foreground">
                    There was a problem while contacting the server. Please try
                    again.
                  </p>
                </div>
                <Button
                  onClick={() => refetchRepairs()}
                  className="bg-[#E866B7] hover:bg-[#D840A3] text-white"
                >
                  Retry
                </Button>
              </div>
            ) : repairs.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <Icon
                  icon="mage:smartphone"
                  className="w-12 h-12 mx-auto text-muted-foreground"
                />
                <p className="text-foreground font-medium">No repairs found</p>
                <p className="text-sm text-muted-foreground">
                  Try adjusting your filters or search terms
                </p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {repairs.map((repair: ApiRepair, index: number) => (
                  <div
                    key={repair._id || index}
                    className="p-4 hover:bg-muted/40 transition-colors"
                  >
                    <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                      <div className="flex items-center gap-4 flex-1 min-w-0">
                        <div className="w-12 h-12 bg-primary/10 text-primary rounded-xl flex items-center justify-center">
                          <Icon icon="mage:smartphone" className="w-6 h-6" />
                        </div>
                        <div className="flex-1 min-w-0 grid grid-cols-1 lg:grid-cols-4 gap-4">
                          <div>
                            <p className="text-xs text-muted-foreground uppercase tracking-wide">
                              Ticket ID
                            </p>
                            <p className="font-semibold text-foreground">
                              {repair.ticketId}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {new Date(repair.createdAt).toLocaleDateString()}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground uppercase tracking-wide">
                              Device
                            </p>
                            <p className="font-medium text-foreground">
                              {repair.device}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              IMEI: {repair.imei || "N/A"}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground uppercase tracking-wide">
                              Customer
                            </p>
                            <p className="font-medium text-foreground">
                              {repair.customerName}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {repair.customerPhoneNumber}
                            </p>
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs text-muted-foreground uppercase tracking-wide">
                              Reported Issue
                            </p>
                            <p className="text-sm text-muted-foreground line-clamp-2">
                              {repair.issueReported || "No issue provided"}
                            </p>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge
                          className={cn(
                            "px-3 py-1 text-xs rounded-full border",
                            STATUS_BADGE_VARIANTS[
                              repair.status as StatusType
                            ] ?? "bg-muted text-muted-foreground border-border"
                          )}
                        >
                          {repair.status}
                        </Badge>
                        {repair.priorityLevel && (
                          <Badge
                            className={cn(
                              "px-3 py-1 text-xs rounded-full border capitalize",
                              PRIORITY_BADGE_VARIANTS[
                                repair.priorityLevel as PriorityType
                              ] ??
                                "bg-muted text-muted-foreground border-border"
                            )}
                          >
                            {repair.priorityLevel}
                          </Badge>
                        )}
                        <Button
                          variant="outline"
                          onClick={() => handleViewDetails(repair)}
                          className="text-sm"
                        >
                          View Details
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Modal */}
        <RepairDetailModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          repair={selectedRepair}
        />
      </div>
    </ProtectedRoute>
  );
}
