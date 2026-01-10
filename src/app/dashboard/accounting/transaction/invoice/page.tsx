"use client";

import Link from "next/link";
import React, { useState } from "react";
import {
  Search,
  Download,
  ChevronDown,
  Plus,
  Loader2,
  AlertCircle,
  X,
  FileText,
  User,
  Calendar,
  Building,
  CreditCard,
  Mail,
} from "lucide-react";
import { useInvoices, useInvoiceStats } from "@/hooks/useInvoices";
import { useBranchStore } from "@/stores/branch-store";
import { format } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { Invoice } from "@/api/invoicesApi";
import { exportData } from "@/utils/exportData";
import { toast } from "sonner";

export default function InvoicePage() {
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { selectedBranchId } = useBranchStore();

  // Fetch invoices
  const {
    data: invoices,
    loading: invoicesLoading,
    error: invoicesError,
    pagination,
  } = useInvoices({
    page: currentPage,
    limit: 10,
    search: searchTerm || undefined,
    branch:
      selectedBranchId && selectedBranchId !== "All Branches"
        ? selectedBranchId
        : undefined,
  });

  // Fetch invoice stats
  const { data: stats, loading: statsLoading } = useInvoiceStats({
    branch:
      selectedBranchId && selectedBranchId !== "All Branches"
        ? selectedBranchId
        : undefined,
  });

  // Helper function to format date
  const formatDate = (dateString: string) => {
    try {
      return format(new Date(dateString), "M/d/yyyy");
    } catch {
      return dateString;
    }
  };

  // Helper function to format currency
  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case "paid":
        return "text-teal-600 dark:text-teal-400";
      case "overdue":
        return "text-red-500 dark:text-red-400";
      case "unpaid":
        return "text-blue-500 dark:text-blue-400";
      case "cancelled":
        return "text-gray-500 dark:text-gray-400";
      default:
        return "text-gray-600 dark:text-gray-400";
    }
  };

  const getStatusBadgeColor = (status: string) => {
    switch (status.toLowerCase()) {
      case "paid":
        return "bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400";
      case "overdue":
        return "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400";
      case "unpaid":
        return "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400";
      case "cancelled":
        return "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400";
      default:
        return "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400";
    }
  };

  const handleRowClick = (invoice: Invoice) => {
    setSelectedInvoice(invoice);
    setIsModalOpen(true);
  };

  // Calculate summary stats
  const totalInvoices = stats?.total_invoices || 0;
  const totalRevenue = stats?.total_revenue || 0;

  // Handle export
  const handleExport = () => {
    try {
      if (!invoices || invoices.length === 0) {
        toast.info("No invoices available to export.");
        return;
      }

      const dataToExport = invoices.map((invoice) => ({
        "Invoice #": invoice.invoice_receipt,
        "Invoice Date": formatDate(invoice.date_of_invoice),
        "Due Date": formatDate(invoice.due_date),
        "Invoice Type": invoice.invoice_type,
        Status: invoice.status,
        Customer: invoice.customer_name || "N/A",
        "Customer Phone": invoice.customer_number || "N/A",
        "Sub Total": formatCurrency(invoice.sub_total),
        "Delivery Fee": formatCurrency(invoice.delivery_fee || 0),
        Total: formatCurrency(invoice.sub_total + (invoice.delivery_fee || 0)),
        Branch: invoice.branch?.name || "N/A",
        "Payment Type": invoice.payment_type || "N/A",
        Bank: invoice.bank || "N/A",
        Reference: invoice.reference || "N/A",
      }));

      exportData(dataToExport, {
        filename: `invoices-${new Date().toISOString().split("T")[0]}`,
        format: "csv",
      });

      toast.success("Invoices exported successfully!");
    } catch (error) {
      console.error("Error exporting invoices:", error);
      toast.error("Failed to export invoices.");
    }
  };

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        {/* Search */}
        <div className="relative w-full sm:flex-1 sm:max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
          <input
            type="text"
            placeholder="Search"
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
          <Button
            variant="outline"
            size="sm"
            onClick={handleExport}
            disabled={invoicesLoading}
            className="px-4 py-2 border border-border text-foreground rounded-lg hover:bg-muted transition-colors flex items-center justify-center gap-2 text-sm"
          >
            <Download className="h-4 w-4" />
            Download Report
          </Button>
        </div>
      </div>

      <div className="space-y-3">
        {/* Payment Summary */}
        <div className="bg-card rounded-lg shadow-sm border border-border mb-4">
          <div className="px-4 md:px-6 py-3">
            <div className="flex items-center gap-3">
              <h2 className="text-sm font-semibold text-foreground">
                Payment Summary
              </h2>
              {statsLoading && (
                <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
              )}
            </div>
          </div>

          <div className="px-4 md:px-6 py-3 bg-muted/30">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 lg:gap-8">
              <div>
                <p className="text-xs text-muted-foreground mb-1">
                  Total Invoices
                </p>
                <p className="text-sm font-bold text-foreground">
                  {statsLoading ? "..." : totalInvoices}
                </p>
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <p className="text-xs text-muted-foreground">Total Revenue</p>
                </div>
                <p className="text-sm font-bold text-foreground">
                  {statsLoading ? "..." : formatCurrency(totalRevenue)}
                </p>
              </div>
              {stats?.invoices_by_type && stats.invoices_by_type.length > 0 && (
                <div>
                  <p className="text-xs text-muted-foreground mb-1">
                    {stats.invoices_by_type[0]._id.charAt(0).toUpperCase() +
                      stats.invoices_by_type[0]._id.slice(1)}{" "}
                    Invoices
                  </p>
                  <p className="text-sm font-bold text-foreground">
                    {statsLoading
                      ? "..."
                      : stats.invoices_by_type[0].count || 0}
                  </p>
                </div>
              )}
              {stats?.invoices_by_payment_type &&
                stats.invoices_by_payment_type.length > 0 && (
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">
                      {stats.invoices_by_payment_type[0]._id
                        .charAt(0)
                        .toUpperCase() +
                        stats.invoices_by_payment_type[0]._id.slice(1)}{" "}
                      Payments
                    </p>
                    <p className="text-sm font-bold text-foreground">
                      {statsLoading
                        ? "..."
                        : stats.invoices_by_payment_type[0].count || 0}
                    </p>
                  </div>
                )}
            </div>
          </div>
        </div>

        {/* Invoice Table */}
        <div className="bg-card rounded-lg shadow-sm border border-border">
          {/* Table Container with Horizontal Scroll */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px]">
              <thead className="bg-muted top-0 border-b border-border">
                <tr>
                  <th className="text-left p-2 sm:p-3 md:p-4 font-medium text-muted-foreground text-xs sm:text-sm">
                    Invoice date
                  </th>
                  <th className="text-left p-2 sm:p-3 md:p-4 font-medium text-muted-foreground text-xs sm:text-sm">
                    Invoice number#
                  </th>
                  <th className="text-left p-2 sm:p-3 md:p-4 font-medium text-muted-foreground text-xs sm:text-sm">
                    Invoice Type
                  </th>
                  <th className="text-left p-2 sm:p-3 md:p-4 font-medium text-muted-foreground text-xs sm:text-sm">
                    Status
                  </th>
                  <th className="text-left p-2 sm:p-3 md:p-4 font-medium text-muted-foreground text-xs sm:text-sm">
                    Customer Name
                  </th>
                  <th className="text-left p-2 sm:p-3 md:p-4 font-medium text-muted-foreground text-xs sm:text-sm">
                    Due date
                  </th>
                  <th className="text-left p-2 sm:p-3 md:p-4 font-medium text-muted-foreground text-xs sm:text-sm">
                    Balance
                  </th>
                  <th className="text-left p-2 sm:p-3 md:p-4 font-medium text-muted-foreground text-xs sm:text-sm">
                    Branch
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {invoicesLoading ? (
                  <tr>
                    <td
                      colSpan={9}
                      className="p-8 text-center text-muted-foreground"
                    >
                      <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-[#E866B7]" />
                      <p>Loading invoices...</p>
                    </td>
                  </tr>
                ) : invoicesError ? (
                  <tr>
                    <td
                      colSpan={9}
                      className="p-8 text-center text-red-500 dark:text-red-400"
                    >
                      <AlertCircle className="w-6 h-6 mx-auto mb-2" />
                      <p>Error loading invoices: {invoicesError}</p>
                    </td>
                  </tr>
                ) : invoices.length === 0 ? (
                  <tr>
                    <td
                      colSpan={9}
                      className="p-8 text-center text-muted-foreground"
                    >
                      No invoices found
                    </td>
                  </tr>
                ) : (
                  invoices.map((invoice) => (
                    <tr
                      key={invoice._id}
                      onClick={() => handleRowClick(invoice)}
                      className="hover:bg-muted/50 cursor-pointer transition-colors"
                    >
                      <td className="p-2 sm:p-3 md:p-4 text-xs sm:text-sm text-foreground whitespace-nowrap">
                        {formatDate(invoice.date_of_invoice)}
                      </td>
                      <td className="p-2 sm:p-3 md:p-4 whitespace-nowrap">
                        <p className="text-xs sm:text-sm text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 cursor-pointer font-medium">
                          {invoice.invoice_receipt}
                        </p>
                      </td>
                      <td className="p-2 sm:p-3 md:p-4 text-xs sm:text-sm text-muted-foreground whitespace-nowrap capitalize">
                        {invoice.invoice_type}
                      </td>
                      <td className="p-2 sm:p-3 md:p-4 whitespace-nowrap">
                        <span
                          className={`text-xs sm:text-sm font-medium capitalize ${getStatusColor(
                            invoice.status
                          )}`}
                        >
                          {invoice.status}
                        </span>
                      </td>
                      <td className="p-2 sm:p-3 md:p-4 text-xs sm:text-sm text-foreground whitespace-nowrap">
                        {invoice.customer_name}
                      </td>
                      <td className="p-2 sm:p-3 md:p-4 text-xs sm:text-sm text-foreground whitespace-nowrap">
                        {formatDate(invoice.due_date)}
                      </td>
                      <td className="p-2 sm:p-3 md:p-4 text-xs sm:text-sm text-foreground font-medium whitespace-nowrap">
                        {formatCurrency(
                          invoice.sub_total + (invoice.delivery_fee || 0)
                        )}
                      </td>
                      <td className="p-2 sm:p-3 md:p-4 text-xs sm:text-sm text-foreground whitespace-nowrap">
                        {invoice.branch.name}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center px-4 md:px-6 py-4 border-t border-border bg-card gap-3">
            <button
              onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
              disabled={currentPage === 1 || invoicesLoading}
              className="px-4 py-2 text-muted-foreground hover:text-foreground font-medium text-center sm:text-left text-sm disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <span className="text-sm text-muted-foreground text-center">
              Page {pagination?.current_page || 1} of{" "}
              {pagination?.total_pages || 1}
            </span>
            <button
              onClick={() => setCurrentPage((prev) => prev + 1)}
              disabled={
                currentPage >= (pagination?.total_pages || 1) || invoicesLoading
              }
              className="px-4 py-2 text-muted-foreground hover:text-foreground font-medium text-center sm:text-right text-sm disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Invoice Details Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5" />
              Invoice Details
            </DialogTitle>
            <DialogDescription>
              {selectedInvoice?.invoice_receipt}
            </DialogDescription>
          </DialogHeader>

          {selectedInvoice && (
            <div className="space-y-6 mt-4">
              {/* Invoice Header */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <h3 className="text-sm font-semibold text-muted-foreground mb-2">
                      Customer Information
                    </h3>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <User className="w-4 h-4 text-muted-foreground" />
                        <span className="text-sm text-foreground">
                          {selectedInvoice.customer_name}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-muted-foreground">
                          Phone:
                        </span>
                        <span className="text-sm text-foreground">
                          {selectedInvoice.customer_number}
                        </span>
                      </div>
                      {selectedInvoice.email_receipt &&
                        selectedInvoice.email_receipt.length > 0 && (
                          <div className="flex items-center gap-2">
                            <Mail className="w-4 h-4 text-muted-foreground" />
                            <span className="text-sm text-foreground">
                              {selectedInvoice.email_receipt.join(", ")}
                            </span>
                          </div>
                        )}
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <h3 className="text-sm font-semibold text-muted-foreground mb-2">
                      Invoice Information
                    </h3>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-muted-foreground" />
                        <div className="flex-1">
                          <span className="text-xs text-muted-foreground">
                            Date:{" "}
                          </span>
                          <span className="text-sm text-foreground">
                            {formatDate(selectedInvoice.date_of_invoice)}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-muted-foreground" />
                        <div className="flex-1">
                          <span className="text-xs text-muted-foreground">
                            Due Date:{" "}
                          </span>
                          <span className="text-sm text-foreground">
                            {formatDate(selectedInvoice.due_date)}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Building className="w-4 h-4 text-muted-foreground" />
                        <div className="flex-1">
                          <span className="text-xs text-muted-foreground">
                            Branch:{" "}
                          </span>
                          <span className="text-sm text-foreground">
                            {selectedInvoice.branch.name}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground">
                          Type:{" "}
                        </span>
                        <span className="text-sm text-foreground capitalize">
                          {selectedInvoice.invoice_type}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Status Badge */}
              <div>
                <span
                  className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${getStatusBadgeColor(
                    selectedInvoice.status
                  )}`}
                >
                  {selectedInvoice.status.toUpperCase()}
                </span>
              </div>

              {/* Invoice Items */}
              <div>
                <h3 className="text-sm font-semibold text-muted-foreground mb-3">
                  Items
                </h3>
                <div className="border border-border rounded-lg overflow-hidden">
                  <table className="w-full">
                    <thead className="bg-muted">
                      <tr>
                        <th className="text-left p-3 text-xs font-medium text-muted-foreground">
                          Product
                        </th>
                        <th className="text-right p-3 text-xs font-medium text-muted-foreground">
                          Quantity
                        </th>
                        <th className="text-right p-3 text-xs font-medium text-muted-foreground">
                          Price
                        </th>
                        <th className="text-right p-3 text-xs font-medium text-muted-foreground">
                          Total
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {selectedInvoice.invoice_items?.map((item, index) => (
                        <tr key={index}>
                          <td className="p-3 text-sm text-foreground">
                            {item.product_id?.name || "N/A"}
                          </td>
                          <td className="p-3 text-sm text-foreground text-right">
                            {item.quantity}
                          </td>
                          <td className="p-3 text-sm text-foreground text-right">
                            {formatCurrency(
                              item.product_id?.price ||
                                item.product_id?.sellingPrice ||
                                0
                            )}
                          </td>
                          <td className="p-3 text-sm font-medium text-foreground text-right">
                            {formatCurrency(
                              (item.product_id?.price ||
                                item.product_id?.sellingPrice ||
                                0) * item.quantity
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Payment Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-sm font-semibold text-muted-foreground mb-2">
                    Payment Information
                  </h3>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-muted-foreground" />
                      <div className="flex-1">
                        <span className="text-xs text-muted-foreground">
                          Payment Type:{" "}
                        </span>
                        <span className="text-sm text-foreground capitalize">
                          {selectedInvoice.payment_type}
                        </span>
                      </div>
                    </div>
                    {selectedInvoice.bank && (
                      <div>
                        <span className="text-xs text-muted-foreground">
                          Bank:{" "}
                        </span>
                        <span className="text-sm text-foreground">
                          {selectedInvoice.bank}
                        </span>
                      </div>
                    )}
                    {selectedInvoice.reference && (
                      <div>
                        <span className="text-xs text-muted-foreground">
                          Reference:{" "}
                        </span>
                        <span className="text-sm text-foreground">
                          {selectedInvoice.reference}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-muted-foreground mb-2">
                    Totals
                  </h3>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">
                        Subtotal:
                      </span>
                      <span className="text-sm text-foreground">
                        {formatCurrency(selectedInvoice.sub_total)}
                      </span>
                    </div>
                    {selectedInvoice.delivery_fee > 0 && (
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">
                          Delivery Fee:
                        </span>
                        <span className="text-sm text-foreground">
                          {formatCurrency(selectedInvoice.delivery_fee)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between pt-2 border-t border-border">
                      <span className="text-sm font-semibold text-foreground">
                        Total:
                      </span>
                      <span className="text-sm font-semibold text-foreground">
                        {formatCurrency(
                          selectedInvoice.sub_total +
                            (selectedInvoice.delivery_fee || 0)
                        )}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Customer Note */}
              {selectedInvoice.customer_note && (
                <div>
                  <h3 className="text-sm font-semibold text-muted-foreground mb-2">
                    Customer Note
                  </h3>
                  <p className="text-sm text-foreground bg-muted/30 p-3 rounded-lg">
                    {selectedInvoice.customer_note}
                  </p>
                </div>
              )}

              {/* Salesperson */}
              {selectedInvoice.sales_person && (
                <div>
                  <h3 className="text-sm font-semibold text-muted-foreground mb-2">
                    Salesperson
                  </h3>
                  <div className="text-sm text-foreground">
                    {selectedInvoice.sales_person.username ||
                      selectedInvoice.sales_person.email}
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
