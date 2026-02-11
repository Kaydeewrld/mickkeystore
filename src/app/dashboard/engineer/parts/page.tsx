"use client";

import React, { useState, useMemo } from "react";
import {
  Search,
  Filter,
  Plus,
  Loader2,
  AlertCircle,
  Package,
  Edit,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useBranchStore } from "@/stores/branch-store";
import ProtectedRoute from "@/components/ProtectedRoute";
import {
  useCreateSparePartRequest,
  useUpdateSparePartRequest,
  useGetSpareParts,
  SparePartRequestData,
  SparePartRequestResponse,
} from "@/api/engineerApi";
import { useQuery, useQueryClient } from "@tanstack/react-query";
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
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandInput,
  CommandList,
  CommandGroup,
  CommandItem,
  CommandEmpty,
} from "@/components/ui/command";
import { superAdminProductsApi } from "@/api/superAdminProductsApi";

// Types for parts/inventory
interface PartsStats {
  totalParts: number;
  totalValue: number;
  lowStockParts: number;
  outOfStockParts: number;
  categoriesCount: number;
}

// API Response type for spare part requests
interface SparePartRequest {
  _id: string;
  product?: string | {
    _id: string;
    itemName: string;
  };
  part_name: string;
  part_number?: string;
  quantity: number;
  priority?: string;
  preferred_supplier?: string;
  notes?: string;
  status?: string;
  requestedBy?: {
    name?: string;
    _id?: string;
  };
  user?: {
    _id: string;
    firstName: string;
    lastName: string;
  };
  createdAt?: string;
  updatedAt?: string;
}

const statusColors = {
  pending: "bg-yellow-100/20 text-yellow-400 border-yellow-200/20",
  approved: "bg-blue-100/20 text-blue-400 border-blue-200/20",
  ordered: "bg-purple-100/20 text-purple-400 border-purple-200/20",
  delivered: "bg-green-100/20 text-green-400 border-green-200/20",
  rejected: "bg-red-100/20 text-red-400 border-red-200/20",
};

// Parts Request Modal Component
interface PartsRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (request: SparePartRequestData) => void;
  isSubmitting: boolean;
}

function PartsRequestModal({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting,
}: PartsRequestModalProps) {
  // Fetch products
  const { data: productsData, isLoading: productsLoading } = useQuery({
    queryKey: ["products", { limit: 100 }],
    queryFn: () =>
      superAdminProductsApi.getProducts({
        limit: 100,
      }),
  });

  const products = productsData?.data?.products || [];
  const [formData, setFormData] = useState<SparePartRequestData>({
    part_name: "",
    part_number: "",
    quantity: 1,
    priority: "urgent",
    preferred_supplier: "",
    notes: "",
    price: 0,
  });
  const [open, setOpen] = useState(false);
  const [productName, setProductName] = useState("");
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
    setFormData({
      part_name: "",
      part_number: "",
      quantity: 1,
      priority: "urgent",
      preferred_supplier: "",
      notes: "",
      price: 0,
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="w-5 h-5" />
            Request Parts
          </DialogTitle>
          <DialogDescription>Add new parts request</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="part_name">Part Name *</Label>
            <Input
              id="part_name"
              placeholder="Enter part name"
              value={formData.part_name}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, part_name: e.target.value }))
              }
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="part_number">Part Number</Label>
            <Input
              id="part_number"
              placeholder="Enter part number"
              value={formData.part_number}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  part_number: e.target.value,
                }))
              }
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="price">Price *</Label>
            <Input
              id="price"
              type="number"
              placeholder="Enter price"
              value={formData.price}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  price: parseFloat(e.target.value),
                }))
              }
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="quantity">Quantity *</Label>
              <Input
                id="quantity"
                type="number"
                min="1"
                value={formData.quantity}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    quantity: parseInt(e.target.value) || 1,
                  }))
                }
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="priority">Priority *</Label>
              <Select
                value={formData.priority}
                onValueChange={(value) =>
                  setFormData((prev) => ({ ...prev, priority: value }))
                }
              >
                <SelectTrigger id="priority">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="urgent">Urgent</SelectItem>
                  <SelectItem value="non_urgent">Not Urgent</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="preferred_supplier">Preferred Supplier</Label>
            <Input
              id="preferred_supplier"
              placeholder="Enter preferred supplier"
              value={formData.preferred_supplier}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  preferred_supplier: e.target.value,
                }))
              }
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes (Optional)</Label>
            <Textarea
              id="notes"
              rows={3}
              placeholder="Add any additional notes..."
              value={formData.notes}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, notes: e.target.value }))
              }
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="bg-[#E866B7] hover:bg-[#D840A3] text-white"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4 mr-2" />
                  Request Part
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// Update Parts Request Modal Component
interface UpdatePartsRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (id: string, request: Partial<SparePartRequestData>) => void;
  isSubmitting: boolean;
  initialData: SparePartRequest | null;
}

function UpdatePartsRequestModal({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting,
  initialData,
}: UpdatePartsRequestModalProps) {
  const [formData, setFormData] = useState<SparePartRequestData>({
    part_name: "",
    part_number: "",
    quantity: 1,
    priority: "urgent",
    preferred_supplier: "",
    notes: "",
    price: 0,
  });

  // Update form data when initialData changes
  React.useEffect(() => {
    if (initialData) {
      setFormData({
        part_name: initialData.part_name || "",
        part_number: initialData.part_number || "",
        quantity: initialData.quantity || 1,
        priority: initialData.priority || "urgent",
        preferred_supplier: initialData.preferred_supplier || "",
        notes: initialData.notes || "",
        price: 0,
      });
    }
  }, [initialData]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (initialData?._id) {
      onSubmit(initialData._id, formData);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Edit className="w-5 h-5" />
            Update Parts Request
          </DialogTitle>
          <DialogDescription>Update existing parts request</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="update_part_name">Part Name *</Label>
            <Input
              id="update_part_name"
              placeholder="Enter part name"
              value={formData.part_name}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, part_name: e.target.value }))
              }
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="update_part_number">Part Number</Label>
            <Input
              id="update_part_number"
              placeholder="Enter part number"
              value={formData.part_number}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  part_number: e.target.value,
                }))
              }
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="update_quantity">Quantity *</Label>
              <Input
                id="update_quantity"
                type="number"
                min="1"
                value={formData.quantity}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    quantity: parseInt(e.target.value) || 1,
                  }))
                }
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="update_priority">Priority *</Label>
              <Select
                value={formData.priority}
                onValueChange={(value) =>
                  setFormData((prev) => ({ ...prev, priority: value }))
                }
              >
                <SelectTrigger id="update_priority">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="urgent">Urgent</SelectItem>
                  <SelectItem value="non_urgent">Not Urgent</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="update_preferred_supplier">Preferred Supplier</Label>
            <Input
              id="update_preferred_supplier"
              placeholder="Enter preferred supplier"
              value={formData.preferred_supplier}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  preferred_supplier: e.target.value,
                }))
              }
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="update_notes">Notes (Optional)</Label>
            <Textarea
              id="update_notes"
              rows={3}
              placeholder="Add any additional notes..."
              value={formData.notes}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, notes: e.target.value }))
              }
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="bg-[#E866B7] hover:bg-[#D840A3] text-white"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Updating...
                </>
              ) : (
                <>
                  <Edit className="w-4 h-4 mr-2" />
                  Update Request
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function PartsDashboard() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<SparePartRequest | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("All Status");
  const [priorityFilter, setPriorityFilter] = useState<string>("All Priority");
  const branchId = user?.branchId?._id || "";
  // Fetch spare parts using the hook
  const {
    data: sparePartsData,
    isLoading: partsLoading,
    error: partsError,
  } = useGetSpareParts(
    {
      branchId: branchId,
      status:
        statusFilter !== "All Status" ? statusFilter.toLowerCase() : undefined,
      priority:
        priorityFilter !== "All Priority"
          ? priorityFilter.toLowerCase()
          : undefined,
    },
    { enabled: !!branchId }
  );

  // Create spare part request mutation
  const { mutateAsync: createRequest, isPending: isSubmitting } =
    useCreateSparePartRequest();

  // Update spare part request mutation
  const { mutateAsync: updateRequest, isPending: isUpdating } =
    useUpdateSparePartRequest();

  // Mock stats (can be replaced with real API call later)
  const stats: PartsStats = {
    totalParts: 0,
    totalValue: 0,
    lowStockParts: 0,
    outOfStockParts: 0,
    categoriesCount: 0,
  };

  const handleRequestPart = async (request: SparePartRequestData) => {
    try {
      await createRequest(request);
      setIsRequestModalOpen(false);
      // Invalidate and refetch spare parts
      queryClient.invalidateQueries({ queryKey: ["spare-parts"] });
    } catch {
      // Error handled by mutation
    }
  };

  const handleUpdatePart = async (id: string, request: Partial<SparePartRequestData>) => {
    try {
      await updateRequest({ id, data: request });
      setIsUpdateModalOpen(false);
      setSelectedRequest(null);
      // Invalidate and refetch spare parts
      queryClient.invalidateQueries({ queryKey: ["spare-parts"] });
    } catch {
      // Error handled by mutation
    }
  };

  const handleOpenUpdateModal = (request: SparePartRequest) => {
    setSelectedRequest(request);
    setIsUpdateModalOpen(true);
  };

  const filteredRequests = useMemo(() => {
    const data = sparePartsData?.data?.data || [];
    // Filter by search term
    if (searchTerm.trim()) {
      const query = searchTerm.toLowerCase();
      const filtered = data?.map(
        (request) =>
          request.part_name?.toLowerCase().includes(query) ||
          request.part_number?.toLowerCase().includes(query) ||
          request.product?.itemName?.toLowerCase().includes(query)
      );
      return filtered || [];
    }
    return data;
  }, [searchTerm, sparePartsData]);

  const formatDate = (dateString?: string) => {
    if (!dateString) return "N/A";
    try {
      return new Date(dateString).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch {
      return dateString;
    }
  };

  return (
    <div className="p-4 lg:p-4 bg-background min-h-screen">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl lg:text-2xl font-semibold text-foreground">
              Hello, {user?.name || "Engineer"}{" "}
              <span className="text-muted-foreground text-lg">
                Parts & Inventory
              </span>
            </h1>
            <Badge className="bg-green-500 text-white text-xs px-2 py-1">
              Online
            </Badge>
          </div>
          <Button
            onClick={() => setIsRequestModalOpen(true)}
            className="flex items-center gap-2 bg-[#E866B7] hover:bg-[#D840A3] text-white"
          >
            <Plus className="w-4 h-4" />
            Request Parts
          </Button>
        </div>
        <p className="text-muted-foreground">
          Manage parts inventory and track parts requests
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {partsLoading ? (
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
                      Total Parts
                    </p>
                    <p className="text-2xl text-foreground font-bold">
                      {stats?.totalParts || 0}
                    </p>
                  </div>
                  <Badge className="bg-blue-100/20 text-blue-400 border-blue-200/20 text-xs">
                    Available
                  </Badge>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">
                      Low Stock
                    </p>
                    <p className="text-2xl text-foreground font-bold">
                      {stats?.lowStockParts || 0}
                    </p>
                  </div>
                  <Badge className="bg-yellow-100/20 text-yellow-400 border-yellow-200/20 text-xs">
                    Warning
                  </Badge>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">
                      Out of Stock
                    </p>
                    <p className="text-2xl text-foreground font-bold">
                      {stats?.outOfStockParts || 0}
                    </p>
                  </div>
                  <Badge className="bg-red-100/20 text-red-400 border-red-200/20 text-xs">
                    Critical
                  </Badge>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">
                      Total Value
                    </p>
                    <p className="text-2xl text-foreground font-bold">
                      ₦{(stats?.totalValue || 0).toLocaleString()}
                    </p>
                  </div>
                  <div className="w-6 h-6 bg-green-500 text-white rounded-full flex items-center justify-center text-xs">
                    ₦
                  </div>
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>

      {/* Search and Filters */}
      <Card className="mb-6">
        <div className="p-4 border-b border-border">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-5 h-5" />
              <Input
                type="text"
                placeholder="Search parts by name, number, or product..."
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
                  <SelectItem value="Approved">Approved</SelectItem>
                  <SelectItem value="Ordered">Ordered</SelectItem>
                  <SelectItem value="Delivered">Delivered</SelectItem>
                  <SelectItem value="Rejected">Rejected</SelectItem>
                </SelectContent>
              </Select>
              <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="All Priority">All Priority</SelectItem>
                  <SelectItem value="Low">Low</SelectItem>
                  <SelectItem value="Medium">Medium</SelectItem>
                  <SelectItem value="High">High</SelectItem>
                  <SelectItem value="Urgent">Urgent</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Parts Requests List */}
        <div className="divide-y divide-border">
          {partsLoading ? (
            <div className="p-8 text-center">
              <Loader2 className="w-8 h-8 animate-spin mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">Loading parts requests...</p>
            </div>
          ) : sparePartsData?.data?.data?.length === 0 ? (
            <div className="p-8 text-center">
              <Package className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No parts requests found</p>
              <p className="text-sm text-muted-foreground/70">
                Try adjusting your filters or create a new request
              </p>
            </div>
          ) : (
            sparePartsData?.data?.data?.map((request) => (
              <div
                key={request?._id}
                className="p-4 hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4 flex-1 min-w-0">
                    <div className="w-10 h-10 bg-muted rounded flex items-center justify-center">
                      <Package className="w-6 h-6 text-muted-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-col lg:flex-row lg:items-center gap-2 lg:gap-6">
                        <div className="lg:w-32">
                          <div className="font-medium text-foreground text-sm">
                            {request._id.slice(-8)}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {formatDate(request.createdAt)}
                          </div>
                        </div>
                        <div className="lg:w-40">
                          <div className="font-medium text-foreground text-sm">
                            {request.part_name}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            Qty: {request.quantity}
                          </div>
                        </div>
                        {request.product && (
                          <div className="lg:w-32">
                            <div className="text-sm text-foreground">
                              {request.product?.itemName.toUpperCase()}
                            </div>
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="text-sm text-muted-foreground truncate">
                            {request.notes || "No notes"}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge
                            className={cn(
                              "px-2 py-1 text-xs rounded-full border",
                              statusColors[
                                (request.status?.toLowerCase() ||
                                  "pending") as keyof typeof statusColors
                              ] || statusColors.pending
                            )}
                          >
                            {request.status || "pending"}
                          </Badge>
                          {request.priority && (
                            <Badge variant="outline" className="text-xs">
                              {request.priority}
                            </Badge>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => handleOpenUpdateModal(request)}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                  {request.user && (
                    <div className="ml-4 text-sm text-muted-foreground">
                      {request.user?.firstName} {request.user?.lastName}
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </Card>

      {/* Modals */}
      <PartsRequestModal
        isOpen={isRequestModalOpen}
        onClose={() => setIsRequestModalOpen(false)}
        onSubmit={handleRequestPart}
        isSubmitting={isSubmitting}
      />

      <UpdatePartsRequestModal
        isOpen={isUpdateModalOpen}
        onClose={() => {
          setIsUpdateModalOpen(false);
          setSelectedRequest(null);
        }}
        onSubmit={handleUpdatePart}
        isSubmitting={isUpdating}
        initialData={selectedRequest}
      />
    </div>
  );
}
