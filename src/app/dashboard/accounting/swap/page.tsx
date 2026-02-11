"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Search,
  Download,
  ChevronLeft,
  ChevronRight,
  Loader2,
  AlertCircle,
  X,
  Eye,
  Filter,
  CalendarIcon,
} from "lucide-react";
import { useBranches } from "@/hooks/useBranches";
import { productSalesApi, ProductSales, ProductSalesView } from "@/api/productSalesApi";
import { toast } from "sonner";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectItem,
  SelectContent,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { format } from "date-fns";
import { exportData } from "@/utils/exportData";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";

interface SwapDetailDialogProps {
  swap: ProductSalesView | null;
  isOpen: boolean;
  onClose: () => void;
}

const SwapDetailDialog: React.FC<SwapDetailDialogProps> = ({
  swap,
  isOpen,
  onClose,
}) => {
  if (!swap) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Swap Details</DialogTitle>
          <DialogDescription>
            Complete information about this swap transaction
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 mt-4">
          {/* Customer Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h3 className="text-sm font-semibold text-muted-foreground mb-2">
                Customer Information
              </h3>
              <div className="space-y-2 text-sm">
                <p>
                  <span className="font-medium">Name:</span> {swap.customer_name}
                </p>
                <p>
                  <span className="font-medium">Phone:</span>{" "}
                  {swap.customer_phone_number}
                </p>
                <p>
                  <span className="font-medium">Address:</span>{" "}
                  {swap.customer_address}
                </p>
                {swap.nin && (
                  <p>
                    <span className="font-medium">NIN:</span> {swap.nin}
                  </p>
                )}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-muted-foreground mb-2">
                Transaction Information
              </h3>
              <div className="space-y-2 text-sm">
                <p>
                  <span className="font-medium">Receipt #:</span>{" "}
                  {swap.reference || swap._id}
                </p>
                <p>
                  <span className="font-medium">Date:</span>{" "}
                  {swap.createdAt
                    ? format(new Date(swap.createdAt), "PPP")
                    : "N/A"}
                </p>
                <p>
                  <span className="font-medium">Branch:</span>{" "}
                  {swap.branch?.name || "N/A"}
                </p>
                <p>
                  <span className="font-medium">Payment Mode:</span>{" "}
                  {swap.payment_mode}
                </p>
                <p>
                  <span className="font-medium">Status:</span>{" "}
                  <Badge
                    variant={
                      swap.status === "Paid" ? "default" : "secondary"
                    }
                  >
                    {swap.status || "Unpaid"}
                  </Badge>
                </p>
              </div>
            </div>
          </div>

          {/* NIN Image */}
          {swap.nin_image_url && (
            <div>
              <h3 className="text-sm font-semibold text-muted-foreground mb-2">
                NIN Image
              </h3>
              <a
                href={swap.nin_image_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline"
              >
                View NIN Image
              </a>
            </div>
          )}

          {/* Seller Items */}
          {swap.seller_item && swap.seller_item.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-muted-foreground mb-3">
                Products Sold to Customer
              </h3>
              <div className="space-y-3">
                {swap.seller_item.map((item, index) => (
                  <div
                    key={index}
                    className="border border-border rounded-lg p-4"
                  >
                    <p className="font-medium uppercase">
                      {item.product_id?.itemName || "Product"}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Quantity: {item.product_id?.quantity || 0}
                    </p>
                    {item.imeis && item.imeis?.length > 0 && (
                      <p className="text-sm text-muted-foreground">
                        IMEIs: {item.imeis?.join(", ")}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Buyer Items */}
          {swap.buyer_item && swap.buyer_item.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-muted-foreground mb-3">
                Trade-In Items (Received from Customer)
              </h3>
              <div className="space-y-3">
                {swap.buyer_item.map((item, index) => (
                  <div
                    key={index}
                    className="border border-border rounded-lg p-4"
                  >
                    <p className="font-medium uppercase">{item.product_id.itemName}</p>
                    <div className="grid grid-cols-2 gap-2 mt-2 text-sm">
                      <p>
                        <span className="text-muted-foreground">Quantity:</span>{" "}
                        {item.product_id.quantity}
                      </p>
                      <p>
                        <span className="text-muted-foreground">Cost Price:</span>{" "}
                        ₦{item.product_id.costPrice?.toLocaleString() || "0"}
                      </p>
                      {item.product_id.sellingPrice && (
                        <p>
                          <span className="text-muted-foreground">
                            Selling Price:
                          </span>{" "}
                          ₦{item.product_id.sellingPrice?.toLocaleString() || "0"}
                        </p>
                      )}
                      <p>
                        <span className="text-muted-foreground">Profit:</span>{" "}
                        ₦{item.product_id.profit || "0"}
                      </p>
                    </div>
                    {item.product_id.productUnits.length > 0 && (
                      <p className="text-sm text-muted-foreground mt-2">
                        IMEIs: {item.product_id.productUnits.map((unit) => unit.imei).join(", ")}
                      </p>
                    )}
                    {item.product_id.purchaseDescription && (
                      <p className="text-sm text-muted-foreground mt-2">
                        {item.product_id.purchaseDescription}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Financial Summary */}
          <div className="border-t border-border pt-4">
            <h3 className="text-sm font-semibold text-muted-foreground mb-3">
              Financial Summary
            </h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span className="font-medium">
                  ₦{swap.sub_total?.toLocaleString() || "0"}
                </span>
              </div>
              {swap.delivery_fee && swap.delivery_fee > 0 && (
                <div className="flex justify-between">
                  <span>Delivery Fee:</span>
                  <span className="font-medium">
                    ₦{swap.delivery_fee.toLocaleString()}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-base font-semibold border-t border-border pt-2">
                <span>Total:</span>
                <span>₦{swap.total?.toLocaleString() || "0"}</span>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default function SwapsPage() {
  const [swaps, setSwaps] = useState<ProductSalesView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedBranch, setSelectedBranch] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const [selectedPaymentMode, setSelectedPaymentMode] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [startDate, setStartDate] = useState<Date | undefined>(undefined);
  const [endDate, setEndDate] = useState<Date | undefined>(undefined);
  const [selectedSwap, setSelectedSwap] = useState<ProductSalesView | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [pagination, setPagination] = useState({
    current_page: 1,
    total_pages: 0,
    total_items: 0,
    items_per_page: 10,
  });

  const { branches, loading: branchesLoading } = useBranches();

  const fetchSwaps = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await productSalesApi.getSwaps({
        page: currentPage,
        limit: 10,
        branch: selectedBranch || undefined,
        status: selectedStatus || undefined,
        search: searchTerm || undefined,
        payment_mode: selectedPaymentMode || undefined,
        start_date: startDate ? format(startDate, "yyyy-MM-dd") : undefined,
        end_date: endDate ? format(endDate, "yyyy-MM-dd") : undefined,
      });

      if (response.data.success) {
        setSwaps(response.data.data);
        setPagination(response.data.pagination);
      } else {
        setError(response.data.message || "Failed to fetch swaps");
        setSwaps([]);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to fetch swaps");
      setSwaps([]);
      toast.error("Failed to load swaps");
    } finally {
      setLoading(false);
    }
  }, [
    currentPage,
    selectedBranch,
    selectedStatus,
    searchTerm,
    selectedPaymentMode,
    startDate,
    endDate,
  ]);

  useEffect(() => {
    fetchSwaps();
  }, [fetchSwaps]);

  // Handle search with debouncing
  useEffect(() => {
    const timer = setTimeout(() => {
      setCurrentPage(1);
    }, 500);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handleClearFilters = () => {
    setSelectedBranch("");
    setSelectedStatus("");
    setSelectedPaymentMode("");
    setSearchTerm("");
    setStartDate(undefined);
    setEndDate(undefined);
    setCurrentPage(1);
  };

  const hasActiveFilters =
    selectedBranch ||
    selectedStatus ||
    selectedPaymentMode ||
    searchTerm ||
    startDate ||
    endDate;

  const handleViewSwap = (swap: ProductSalesView) => {
    setSelectedSwap(swap);
    setIsDialogOpen(true);
  };

  const handleExport = () => {
    try {
      const dataToExport = swaps.map((swap) => {
        const sellerItemsSummary =
          swap.seller_item
            ?.map(
              (item) =>
                `${item.product_id?.itemName.toUpperCase() || "Product"} (x${item.product_id?.quantity || 0})`
            )
            .join("; ") || "N/A";

        const buyerItemsSummary =
          swap.buyer_item
            ?.map((item) => `${item.product_id.itemName.toUpperCase()} (x${item.product_id?.quantity || 0})`)
            .join("; ") || "N/A";

        return {
          "Receipt #": swap.reference || swap._id || "N/A",
          Date: swap.createdAt
            ? format(new Date(swap.createdAt), "yyyy-MM-dd")
            : "N/A",
          "Customer Name": swap.customer_name || "N/A",
          "Customer Phone": swap.customer_phone_number || "N/A",
          "Customer Address": swap.customer_address || "N/A",
          Branch: swap.branch?.name || "N/A",
          "Payment Mode": swap.payment_mode || "N/A",
          Status: swap.status || "Unpaid",
          "Products Sold": sellerItemsSummary,
          "Trade-In Items": buyerItemsSummary,
          "Delivery Fee": `₦${(swap.delivery_fee || 0).toLocaleString()}`,
          "Subtotal": `₦${(swap.sub_total || 0).toLocaleString()}`,
          Total: `₦${(swap.total || 0).toLocaleString()}`,
          NIN: swap.nin || "N/A",
        };
      });

      if (dataToExport.length === 0) {
        toast.info("No swap data available to export.");
        return;
      }

      exportData(dataToExport, {
        filename: `swaps-report-${
          selectedBranch
            ? branches.find((b) => b._id === selectedBranch)?.name ||
              "all-branches"
            : "all-branches"
        }-${new Date().toISOString().split("T")[0]}`,
        format: "csv",
      });

      toast.success("Swaps data exported successfully!");
    } catch (error) {
      console.error("Error exporting swaps data:", error);
      toast.error("Failed to export swaps data.");
    }
  };

  return (
    <div className="space-y-6 font-inter p-4 lg:p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Swap Deals</h1>
          <p className="text-sm text-muted-foreground mt-1">
            View and manage all swap transactions
          </p>
        </div>
        <Button
          onClick={handleExport}
          disabled={loading || swaps.length === 0}
          variant="outline"
          className="w-full sm:w-auto"
        >
          <Download className="h-4 w-4 mr-2" />
          Export
        </Button>
      </div>

      {/* Filters Card */}
      <div className="bg-card rounded-lg shadow-sm border border-border p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Filter className="h-5 w-5 text-muted-foreground" />
            <h2 className="text-lg font-semibold text-foreground">Filters</h2>
          </div>
          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClearFilters}
              className="text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4 mr-1" />
              Clear All
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <Input
              type="text"
              placeholder="Search customer, phone, receipt..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Branch Filter */}
          <Select
            value={selectedBranch || "all"}
            onValueChange={(value) => {
              setSelectedBranch(value === "all" ? "" : value);
              setCurrentPage(1);
            }}
            disabled={branchesLoading}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select branch" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Branches</SelectItem>
              {branches.map((branch) => (
                <SelectItem key={branch._id} value={branch._id}>
                  {branch.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Status Filter */}
          <Select
            value={selectedStatus || "all"}
            onValueChange={(value) => {
              setSelectedStatus(value === "all" ? "" : value);
              setCurrentPage(1);
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="paid">Paid</SelectItem>
              <SelectItem value="unpaid">Unpaid</SelectItem>
            </SelectContent>
          </Select>

          {/* Payment Mode Filter */}
          <Select
            value={selectedPaymentMode || "all"}
            onValueChange={(value) => {
              setSelectedPaymentMode(value === "all" ? "" : value);
              setCurrentPage(1);
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="Payment mode" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Payment Modes</SelectItem>
              <SelectItem value="cash">Cash</SelectItem>
              <SelectItem value="POS">POS</SelectItem>
              <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
            </SelectContent>
          </Select>

          {/* Start Date */}
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "w-full justify-start text-left font-normal",
                  !startDate && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {startDate ? format(startDate, "PPP") : "Start date"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={startDate}
                onSelect={(date) => {
                  setStartDate(date);
                  setCurrentPage(1);
                }}
                initialFocus
              />
            </PopoverContent>
          </Popover>

          {/* End Date */}
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "w-full justify-start text-left font-normal",
                  !endDate && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {endDate ? format(endDate, "PPP") : "End date"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={endDate}
                onSelect={(date) => {
                  setEndDate(date);
                  setCurrentPage(1);
                }}
                disabled={(date) =>
                  startDate ? date < startDate : date > new Date()
                }
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>
      </div>

      {/* Error Messages */}
      {error && (
        <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg p-4">
          <div className="flex items-center">
            <AlertCircle className="w-5 h-5 text-red-500 mr-2" />
            <div className="flex-1">
              <p className="text-red-800 dark:text-red-200 font-medium">
                Error Loading Swaps
              </p>
              <p className="text-red-600 dark:text-red-400 text-sm">{error}</p>
            </div>
            <button
              onClick={() => setError(null)}
              className="text-red-500 hover:text-red-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Table Section */}
      <div className="bg-card rounded-lg shadow-sm border border-border">
        {/* Table Header */}
        <div className="p-6 border-b border-border">
          <h2 className="text-xl font-semibold text-foreground">Swaps</h2>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <span className="ml-2 text-muted-foreground">Loading swaps...</span>
          </div>
        )}

        {/* Empty State */}
        {!loading && swaps.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12">
            <AlertCircle className="w-12 h-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground font-medium">
              No swaps found
            </p>
            <p className="text-sm text-muted-foreground mt-1">
              {hasActiveFilters
                ? "Try adjusting your search or filters"
                : "No swap transactions available"}
            </p>
          </div>
        )}

        {/* Table */}
        {!loading && swaps.length > 0 && (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-muted border-b border-border">
                  <tr>
                    <th className="text-left p-4 font-medium text-sm text-muted-foreground min-w-[120px]">
                      Receipt #
                    </th>
                    <th className="text-left p-4 font-medium text-sm text-muted-foreground min-w-[150px]">
                      Customer
                    </th>
                    <th className="text-left p-4 font-medium text-sm text-muted-foreground min-w-[120px]">
                      Date
                    </th>
                    <th className="text-left p-4 font-medium text-sm text-muted-foreground min-w-[120px]">
                      Branch
                    </th>
                    <th className="text-left p-4 font-medium text-sm text-muted-foreground min-w-[120px]">
                      Payment Mode
                    </th>
                    <th className="text-left p-4 font-medium text-sm text-muted-foreground min-w-[100px]">
                      Status
                    </th>
                    <th className="text-left p-4 font-medium text-sm text-muted-foreground min-w-[120px]">
                      Total
                    </th>
                    <th className="text-left p-4 font-medium text-sm text-muted-foreground min-w-[80px]">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {swaps.map((swap) => (
                    <tr
                      key={swap._id}
                      className="border-b border-border hover:bg-muted/50 transition-colors"
                    >
                      <td className="p-4">
                        <span className="font-medium text-foreground">
                          {swap.reference || swap._id?.slice(-8) || "N/A"}
                        </span>
                      </td>
                      <td className="p-4">
                        <div>
                          <p className="font-medium text-foreground">
                            {swap.customer_name || "N/A"}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {swap.customer_phone_number || "N/A"}
                          </p>
                        </div>
                      </td>
                      <td className="p-4 text-sm text-muted-foreground">
                        {swap.createdAt
                          ? format(new Date(swap.createdAt), "MMM dd, yyyy")
                          : "N/A"}
                      </td>
                      <td className="p-4 text-sm text-foreground">
                        {swap.branch?.name || "N/A"}
                      </td>
                      <td className="p-4">
                        <Badge variant="outline">{swap.payment_mode}</Badge>
                      </td>
                      <td className="p-4">
                        <Badge
                          variant={
                            swap.status === "Paid" ? "default" : "secondary"
                          }
                        >
                          {swap.status || "Unpaid"}
                        </Badge>
                      </td>
                      <td className="p-4 font-medium text-foreground">
                        ₦{swap.total?.toLocaleString() || "0"}
                      </td>
                      <td className="p-4">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleViewSwap(swap)}
                          className="h-8 w-8 p-0"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {pagination.total_pages > 1 && (
              <div className="flex items-center justify-between p-4 border-t border-border">
                <div className="text-sm text-muted-foreground">
                  Showing {((pagination.current_page - 1) * pagination.items_per_page) + 1} to{" "}
                  {Math.min(
                    pagination.current_page * pagination.items_per_page,
                    pagination.total_items
                  )}{" "}
                  of {pagination.total_items} swaps
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1 || loading}
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                  </Button>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: pagination.total_pages }, (_, i) => i + 1)
                      .filter(
                        (page) =>
                          page === 1 ||
                          page === pagination.total_pages ||
                          (page >= currentPage - 1 && page <= currentPage + 1)
                      )
                      .map((page, index, array) => (
                        <React.Fragment key={page}>
                          {index > 0 && array[index - 1] !== page - 1 && (
                            <span className="px-2 text-muted-foreground">...</span>
                          )}
                          <Button
                            variant={currentPage === page ? "default" : "outline"}
                            size="sm"
                            onClick={() => handlePageChange(page)}
                            disabled={loading}
                            className="min-w-[40px]"
                          >
                            {page}
                          </Button>
                        </React.Fragment>
                      ))}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={
                      currentPage === pagination.total_pages || loading
                    }
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Swap Detail Dialog */}
      <SwapDetailDialog
        swap={selectedSwap}
        isOpen={isDialogOpen}
        onClose={() => {
          setIsDialogOpen(false);
          setSelectedSwap(null);
        }}
      />
    </div>
  );
}

