"use client";

import Link from "next/link";
import React, { useState, useEffect } from "react";
import {
  Search,
  Plus,
  ChevronLeft,
  ChevronRight,
  Loader2,
  AlertCircle,
  X,
  Eye,
  Download,
  Calendar as CalendarIcon,
  Filter,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useProductSales } from "../../../../hooks/useProductSales";
import { useBranches } from "../../../../hooks/useBranches";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectItem,
  SelectContent,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Icon } from "@iconify/react";
import { toast } from "sonner";
import { SalesDetailDialog } from "@/components/sales/sales-detail-dialog";
import { ProductSales } from "@/api/productSalesApi";
import { exportData } from "@/utils/exportData";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { format } from "date-fns";

// Helper function to calculate total amount for a sale
const calculateSaleAmount = (sale: {
  seller_item?: { price?: number; quantity: number }[];
  buyer_item?: { price?: number; quantity: number }[];
  delivery_fee?: number;
}): number => {
  let total = 0;

  // Calculate seller items total (what customer is selling to us)
  if (sale.seller_item && sale.seller_item.length > 0) {
    total += sale.seller_item.reduce(
      (sum: number, item: { price?: number; quantity: number }) =>
        sum + (item.price || 0) * item.quantity,
      0
    );
  }

  // Calculate buyer items total (what customer is buying from us)
  if (sale.buyer_item && sale.buyer_item.length > 0) {
    total += sale.buyer_item.reduce(
      (sum: number, item: { price?: number; quantity: number }) =>
        sum + (item.price || 0) * item.quantity,
      0
    );
  }

  // Add delivery fee if applicable
  if (sale.delivery_fee) {
    total += sale.delivery_fee;
  }

  return total;
};

// Helper function to get branch name
const getBranchName = (
  branchId: string,
  branches: { _id: string; name: string }[]
): string => {
  const branch = branches.find((b) => b._id === branchId);
  return branch ? branch.name : "Unknown Branch";
};

export default function AccountingDashboard() {
  const [selectedReceipts, setSelectedReceipts] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedBranch, setSelectedBranch] = useState("");
  const [selectedSalesType, setSelectedSalesType] = useState<
    "sale" | "swap" | ""
  >("");
  const [selectedPaymentMode, setSelectedPaymentMode] = useState<
    "Bank Transfer" | "POS" | "cash" | ""
  >("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedSale, setSelectedSale] = useState<ProductSales | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  // API hooks
  const { branches, loading: branchesLoading } = useBranches();
  const {
    sales,
    loading: salesLoading,
    error: salesError,
    pagination,
    clearError: clearSalesError,
    deleteSale,
  } = useProductSales({
    page: currentPage,
    limit: 10,
    search: searchTerm || undefined,
    branch: selectedBranch || undefined,
    sales_type: selectedSalesType || undefined,
    payment_mode: selectedPaymentMode || undefined,
    start_date: startDate || undefined,
    end_date: endDate || undefined,
  });

  const handleDeleteSale = async (id: string) => {
    try {
      await deleteSale(id);
      toast.success("Sale deleted successfully");
    } catch (error) {
      toast.error("Failed to delete sale");
      console.error("Error deleting sale:", error);
    }
  };

  // Handle search with debouncing
  useEffect(() => {
    const timer = setTimeout(() => {
      setCurrentPage(1);
    }, 500);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Handle pagination
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  // Handle filter changes
  const handleFilterChange = (filterType: string, value: string) => {
    switch (filterType) {
      case "branch":
        setSelectedBranch(value === "All Branches" ? "" : value);
        break;
      case "sales_type":
        setSelectedSalesType(
          value === "All Types" ? "" : (value as "sale" | "swap" | "")
        );
        break;
      case "payment_mode":
        setSelectedPaymentMode(
          value === "All Payment Modes"
            ? ""
            : (value as "Bank Transfer" | "POS" | "cash" | "")
        );
        break;
    }
    setCurrentPage(1);
  };

  // Handle date changes
  const handleDateChange = (type: "start" | "end", value: string) => {
    if (type === "start") {
      setStartDate(value);
    } else {
      setEndDate(value);
    }
    setCurrentPage(1);
  };

  // Clear date filters
  const clearDateFilters = () => {
    setStartDate("");
    setEndDate("");
    setCurrentPage(1);
  };

  const toggleReceipt = (id: string) => {
    setSelectedReceipts((prev) =>
      prev.includes(id)
        ? prev.filter((receiptId) => receiptId !== id)
        : [...prev, id]
    );
  };

  const toggleAll = () => {
    setSelectedReceipts((prev) =>
      prev.length === sales.length ? [] : sales.map((s) => s._id || "")
    );
  };

  const handleExport = () => {
    try {
      const dataToExport: Array<Record<string, string | number>> = [];

      // Export Sales Data
      if (sales && sales.length > 0) {
        sales.forEach((sale) => {
          const saleAmount = calculateSaleAmount(sale);
          const branchName = sale.branch?.name || "Unknown Branch";
          const saleDate = sale.createdAt
            ? new Date(sale.createdAt).toLocaleDateString()
            : "N/A";

          // Calculate seller items summary
          const sellerItemsSummary =
            sale.seller_item && sale.seller_item.length > 0
              ? sale.seller_item
                  .map(
                    (item) => `${item.quantity}x ${item.product_id || "Item"}`
                  )
                  .join("; ")
              : "N/A";

          // Calculate buyer items summary
          const buyerItemsSummary =
            sale.buyer_item && sale.buyer_item.length > 0
              ? sale.buyer_item
                  .map(
                    (item) => `${item.quantity}x ${item.product_id || "Item"}`
                  )
                  .join("; ")
              : "N/A";

          dataToExport.push({
            "Receipt Date": saleDate,
            "Receipt Number": sale.reference || "N/A",
            "Payment Mode": sale.payment_mode || "N/A",
            Status: sale.delivery_status || "Pending",
            "Customer Name": sale.customer_name || "N/A",
            "Customer Phone": sale.customer_phone_number || "N/A",
            "Customer Address": sale.customer_address || "N/A",
            Branch: branchName,
            "Sales Type": sale.sales_type || "N/A",
            "Seller Items": sellerItemsSummary,
            "Buyer Items": buyerItemsSummary,
            "Delivery Fee": `₦${(sale.delivery_fee || 0).toLocaleString()}`,
            Amount: `₦${saleAmount.toLocaleString()}`,
            "Loyalty ID": sale.loyalty_id || "N/A",
            Bank: sale.bank || "N/A",
            Reference: sale.reference || "N/A",
            "Email Receipt": Array.isArray(sale.email_receipt)
              ? sale.email_receipt.join(", ")
              : sale.email_receipt || "N/A",
            Points: sale.points || 0,
          });
        });
      }

      if (dataToExport.length === 0) {
        toast.info("No sales data available to export.");
        return;
      }

      exportData(dataToExport, {
        filename: `sales-report-${
          selectedBranch
            ? getBranchName(selectedBranch, branches)
            : "all-branches"
        }-${new Date().toISOString().split("T")[0]}`,
        format: "csv",
      });

      toast.success("Sales data exported successfully!");
    } catch (error) {
      console.error("Error exporting sales data:", error);
      toast.error("Failed to export sales data.");
    }
  };

  return (
    <div className="space-y-6 font-inter">
      {/* Controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        {/* Search */}
        <div className="relative w-full sm:flex-1 sm:max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
          <input
            type="text"
            placeholder="Search by customer name, phone, or receipt"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-16 py-2.5 text-foreground bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E866B7] focus:border-transparent"
          />
          <span className="absolute right-3 top-1/2 transform -translate-y-1/2 bg-muted text-muted-foreground px-2 py-1 rounded text-xs font-medium">
            ⌘ K
          </span>
        </div>

        {/* Right Controls */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
          <Link
            href="/dashboard/accounting/transaction/new-invoice"
            className="bg-[#E866B7] text-white px-4 py-2.5 rounded-lg font-medium text-sm flex items-center justify-center gap-2 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200"
          >
            <Plus className="w-4 h-4" />
            New Invoice
          </Link>
          <button
            onClick={handleExport}
            disabled={salesLoading}
            className="px-4 py-2 border border-border text-foreground rounded-lg hover:bg-muted transition-colors flex items-center justify-center gap-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Download className="h-4 w-4" />
            Download Report
          </button>
        </div>
      </div>

      {/* Error Messages */}
      {salesError && (
        <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg p-4">
          <div className="flex items-center">
            <AlertCircle className="w-5 h-5 text-red-500 mr-2" />
            <div className="flex-1">
              <p className="text-red-800 dark:text-red-200 font-medium">
                Error Loading Sales Data
              </p>
              <p className="text-red-600 dark:text-red-400 text-sm">
                {salesError}
              </p>
            </div>
            <button
              onClick={clearSalesError}
              className="text-red-500 hover:text-red-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Products Section */}
      <div className="bg-card rounded-lg shadow-sm border border-border">
        {/* Products Header */}
        <div className="p-6 border-b border-border">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 mb-6">
            <div>
              <h2 className="text-2xl font-bold text-foreground mb-1">Sales</h2>
              <p className="text-sm text-muted-foreground">
                View and manage all sales transactions
              </p>
            </div>
            <Link
              href="/dashboard/super-admin/sales/new-receipt"
              className="bg-[#FBB906] hover:bg-yellow-500 text-white px-5 py-2.5 rounded-lg font-medium transition-colors flex items-center gap-2 shadow-sm hover:shadow-md"
            >
              <Plus className="w-4 h-4" />
              New Receipt
            </Link>
          </div>

          {/* Filters Section */}
          <div className="space-y-4">
            {/* First Row: Search and Quick Filters */}
            <div className="flex flex-wrap items-end gap-4">
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <Input
                  type="text"
                  placeholder="Search sales..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>

              {/* Branch Filter */}
              <Select
                value={selectedBranch || "All Branches"}
                onValueChange={(value) => handleFilterChange("branch", value)}
                disabled={branchesLoading}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select branch" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="All Branches">All Branches</SelectItem>
                  {branches.map((branch: { _id: string; name: string }) => (
                    <SelectItem key={branch._id} value={branch._id}>
                      {branch.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Sales Type Filter */}
              <Select
                value={selectedSalesType || "All Types"}
                onValueChange={(value) =>
                  handleFilterChange("sales_type", value)
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Sales type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="All Types">All Types</SelectItem>
                  <SelectItem value="sale">Sale</SelectItem>
                  <SelectItem value="swap">Swap</SelectItem>
                </SelectContent>
              </Select>

              {/* Payment Mode Filter */}
              <Select
                value={selectedPaymentMode || "All Payment Modes"}
                onValueChange={(value) =>
                  handleFilterChange("payment_mode", value)
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Payment mode" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="All Payment Modes">
                    All Payment Modes
                  </SelectItem>
                  <SelectItem value="cash">Cash</SelectItem>
                  <SelectItem value="POS">POS</SelectItem>
                  <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
                </SelectContent>
              </Select>

              <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className="w-full justify-between"
                      >
                        {startDate
                          ? endDate
                            ? `${format(new Date(startDate), "PPP")} - ${format(new Date(endDate), "PPP")}`
                            : `${format(new Date(startDate), "PPP")} - …`
                          : "Select date range"}
                        <CalendarIcon className="h-4 w-4 text-muted-foreground" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="range"
                        defaultMonth={
                          startDate ? new Date(startDate) : undefined
                        }
                        selected={
                          startDate && endDate
                            ? {
                                from: new Date(startDate),
                                to: new Date(endDate),
                              }
                            : undefined
                        }
                        onSelect={(range) => {
                          handleDateChange(
                            "start",
                            range?.from ? range.from.toISOString() : ""
                          );
                          setEndDate(
                            range?.to ? range.to.toISOString() : ""
                          );
                        }}
                        numberOfMonths={2}
                        className="rounded-lg border shadow-sm"
                      />
                    </PopoverContent>
                  </Popover>

                  {(startDate || endDate) && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={clearDateFilters}
                      className="h-10 w-10"
                      title="Clear date filters"
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-muted border-b border-border">
              <tr>
                <th className="text-left p-4 font-medium text-sm text-muted-foreground min-w-[300px]">
                  Product
                </th>
                <th className="text-left p-4 font-medium text-sm text-muted-foreground min-w-[100px]">
                  Receipt date#
                </th>
                <th className="text-left p-4 font-medium text-sm text-muted-foreground min-w-[120px]">
                  Payment Mode
                </th>
                <th className="text-left p-4 font-medium text-sm text-muted-foreground min-w-[120px]">
                  Receipt number#
                </th>
                <th className="text-left p-4 font-medium text-sm text-muted-foreground min-w-[80px]">
                  Status
                </th>
                <th className="text-left p-4 font-medium text-sm text-muted-foreground min-w-[120px]">
                  Customer Name
                </th>
                <th className="text-left p-4 font-medium text-sm text-muted-foreground min-w-[100px]">
                  Branch
                </th>
                <th className="text-left p-4 font-medium text-sm text-muted-foreground min-w-[120px]">
                  Amount
                </th>
                <th className="text-left p-4 font-medium text-sm text-muted-foreground min-w-[120px]">
                  Counter Balance
                </th>
                <th className="text-left p-4 font-medium text-sm text-muted-foreground min-w-[120px]">
                  Salesperson
                </th>
                <th className="text-left p-4 font-medium text-sm text-muted-foreground min-w-[120px]">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {salesLoading ? (
                <tr>
                  <td colSpan={9} className="p-8 text-center">
                    <div className="flex items-center justify-center">
                      <Loader2 className="w-6 h-6 animate-spin text-muted-foreground mr-2" />
                      <span className="text-muted-foreground">
                        Loading sales data...
                      </span>
                    </div>
                  </td>
                </tr>
              ) : sales.length > 0 ? (
                sales.map((sale, index) => {
                  const saleAmount = sale.total;
                  const branchName = sale.branch.name;
                  const saleDate = sale.createdAt
                    ? new Date(sale.createdAt).toLocaleDateString()
                    : "N/A";

                  return (
                    <tr
                      key={sale._id}
                      className={`border-b border-border hover:bg-muted/50 ${
                        index % 2 === 0 ? "bg-background" : "bg-muted/30"
                      }`}
                    >
                      <td className="p-4 text-xs text-foreground uppercase">
                        {sale.seller_item
                          ?.map((item) => item.product_id?.itemName)
                          .join(", ") || "N/A"}
                      </td>
                      <td className="p-4 text-xs text-foreground">
                        {saleDate}
                      </td>
                      <td className="p-4 text-xs text-foreground">
                        {sale.payment_mode}
                      </td>
                      <td className="p-4 text-xs text-foreground">
                        {sale.reference || "N/A"}
                      </td>
                      <td className="p-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 text-xs font-medium rounded-full ${
                            sale.delivery_status === "Delivered"
                              ? "text-green-700 bg-green-100 dark:text-green-400 dark:bg-green-950"
                              : sale.delivery_status === "In Transit"
                              ? "text-yellow-700 bg-yellow-100 dark:text-yellow-400 dark:bg-yellow-950"
                              : sale.delivery_status === "Pending"
                              ? "text-orange-700 bg-orange-100 dark:text-orange-400 dark:bg-orange-950"
                              : "text-red-700 bg-red-100 dark:text-red-400 dark:bg-red-950"
                          }`}
                        >
                          {sale.delivery_status || "Pending"}
                        </span>
                      </td>
                      <td className="p-4 text-xs text-foreground">
                        {sale.customer_name}
                      </td>
                      <td className="p-4 text-xs text-foreground">
                        {branchName}
                      </td>
                      <td className="p-4 text-xs text-foreground">
                        ₦{saleAmount.toLocaleString()}
                      </td>
                      <td className="p-4 text-xs text-foreground">
                        ₦{sale.counter_balance || 0}
                      </td>
                      <td className="p-4 text-xs text-foreground">
                        {sale.sales_person?.name || "N/A"}
                      </td>
                      <td>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setSelectedSale(sale);
                              setIsDialogOpen(true);
                            }}
                            disabled={salesLoading}
                            className="hover:bg-primary/10"
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleDeleteSale(sale._id || "")}
                            disabled={salesLoading}
                          >
                            {salesLoading ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Icon icon="mage:trash" className="w-4 h-4" />
                            )}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td
                    colSpan={9}
                    className="p-8 text-center text-muted-foreground"
                  >
                    No sales found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pagination && (
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4 p-6 border-t border-border">
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage <= 1 || salesLoading}
              className="flex items-center gap-2 px-4 py-2 text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </button>

            <span className="text-sm text-muted-foreground">
              Page {pagination.current_page} of {pagination.total_pages} (
              {pagination.total_items} total items)
            </span>

            <button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage >= pagination.total_pages || salesLoading}
              className="flex items-center gap-2 px-4 py-2 text-foreground hover:text-foreground/80 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {/* Sales Detail Dialog */}
      <SalesDetailDialog
        sale={selectedSale}
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
      />
    </div>
  );
}
