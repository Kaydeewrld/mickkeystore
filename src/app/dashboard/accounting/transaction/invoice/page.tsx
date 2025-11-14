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
} from "lucide-react";
import { useInvoices, useInvoiceStats } from "@/hooks/useInvoices";
import { useBranchStore } from "@/stores/branch-store";
import { format } from "date-fns";

export default function InvoicePage() {
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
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
        return "text-teal-600";
      case "overdue":
        return "text-red-500";
      case "unpaid":
        return "text-blue-500";
      case "cancelled":
        return "text-gray-500";
      default:
        return "text-gray-600";
    }
  };

  // Calculate summary stats
  const totalOutstanding = stats?.unpaid_amount || 0;
  const overdueCount = stats?.overdue_count || 0;
  const totalInvoices = stats?.total_invoices || 0;

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        {/* Search */}
        <div className="relative w-full sm:flex-1 sm:max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-900 w-4 h-4" />
          <input
            type="text"
            placeholder="Search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-16 py-2.5 text-black border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E866B7] focus:border-transparent"
          />
          <span className="absolute right-3 top-1/2 transform -translate-y-1/2 bg-gray-100 text-gray-600 px-2 py-1 rounded text-xs font-medium">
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
          <button className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors flex items-center justify-center gap-2 text-sm">
            <Download className="h-4 w-4" />
            Download Report
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {/* Payment Summary */}
        <div className="bg-gray-50 rounded-lg shadow-sm border border-gray-200 mb-4">
          <div className="px-4 md:px-6 py-3">
            <div className="flex items-center gap-3">
              <h2 className="text-sm font-semibold text-gray-900">
                Payment Summary
              </h2>
              {statsLoading && (
                <Loader2 className="w-4 h-4 animate-spin text-gray-400" />
              )}
            </div>
          </div>

          <div className="px-4 md:px-6 py-3 bg-gray-50">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 lg:gap-8">
              <div>
                <p className="text-xs text-gray-600 mb-1">Total Outstanding</p>
                <p className="text-sm font-bold text-red-600">
                  {statsLoading ? "..." : formatCurrency(totalOutstanding)}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-600 mb-1">Total Invoices</p>
                <p className="text-sm font-bold text-gray-900">
                  {statsLoading ? "..." : totalInvoices}
                </p>
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <p className="text-xs text-gray-600">Total Revenue</p>
                </div>
                <p className="text-sm font-bold text-gray-900">
                  {statsLoading
                    ? "..."
                    : formatCurrency(stats?.total_revenue || 0)}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-600 mb-1">
                  Total Overdue invoices
                </p>
                <p className="text-sm font-bold text-red-600">
                  {statsLoading ? "..." : overdueCount}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-600 mb-1">Paid Invoices</p>
                <p className="text-sm font-bold text-green-600">
                  {statsLoading
                    ? "..."
                    : stats?.invoices_by_status?.find((s) => s._id === "paid")
                        ?.count || 0}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-600 mb-1">Unpaid Invoices</p>
                <p className="text-sm font-bold text-yellow-600">
                  {statsLoading
                    ? "..."
                    : stats?.invoices_by_status?.find((s) => s._id === "unpaid")
                        ?.count || 0}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Invoice Table */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          {/* Table Container with Horizontal Scroll */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px]">
              <thead className="bg-gray-50 top-0 border-b border-gray-200">
                <tr>
                  <th className="text-left p-2 sm:p-3 md:p-4 font-medium text-gray-700 w-12">
                    <input
                      type="checkbox"
                      className="rounded border-gray-300 text-pink-500 focus:ring-pink-500"
                    />
                  </th>
                  <th className="text-left p-2 sm:p-3 md:p-4 font-medium text-gray-700 text-xs sm:text-sm">
                    Invoice date
                  </th>
                  <th className="text-left p-2 sm:p-3 md:p-4 font-medium text-gray-700 text-xs sm:text-sm">
                    Invoice number#
                  </th>
                  <th className="text-left p-2 sm:p-3 md:p-4 font-medium text-gray-700 text-xs sm:text-sm">
                    Invoice Type
                  </th>
                  <th className="text-left p-2 sm:p-3 md:p-4 font-medium text-gray-700 text-xs sm:text-sm">
                    Status
                  </th>
                  <th className="text-left p-2 sm:p-3 md:p-4 font-medium text-gray-700 text-xs sm:text-sm">
                    Customer Name
                  </th>
                  <th className="text-left p-2 sm:p-3 md:p-4 font-medium text-gray-700 text-xs sm:text-sm">
                    Due date
                  </th>
                  <th className="text-left p-2 sm:p-3 md:p-4 font-medium text-gray-700 text-xs sm:text-sm">
                    Balance
                  </th>
                  <th className="text-left p-2 sm:p-3 md:p-4 font-medium text-gray-700 text-xs sm:text-sm">
                    Branch
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {invoicesLoading ? (
                  <tr>
                    <td colSpan={9} className="p-8 text-center text-gray-500">
                      <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-[#E866B7]" />
                      <p>Loading invoices...</p>
                    </td>
                  </tr>
                ) : invoicesError ? (
                  <tr>
                    <td colSpan={9} className="p-8 text-center text-red-500">
                      <AlertCircle className="w-6 h-6 mx-auto mb-2" />
                      <p>Error loading invoices: {invoicesError}</p>
                    </td>
                  </tr>
                ) : invoices.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="p-8 text-center text-gray-500">
                      No invoices found
                    </td>
                  </tr>
                ) : (
                  invoices.map((invoice) => (
                    <tr key={invoice._id} className="hover:bg-gray-50">
                      <td className="p-2 sm:p-3 md:p-4">
                        <input
                          type="checkbox"
                          className="rounded border-gray-300 text-pink-500 focus:ring-pink-500"
                        />
                      </td>
                      <td className="p-2 sm:p-3 md:p-4 text-xs sm:text-sm text-gray-900 whitespace-nowrap">
                        {formatDate(invoice.date_of_invoice)}
                      </td>
                      <td className="p-2 sm:p-3 md:p-4 whitespace-nowrap">
                        <Link
                          href={`/dashboard/accounting/transaction/invoice/${invoice._id}`}
                          className="text-xs sm:text-sm text-blue-600 hover:text-blue-800 cursor-pointer font-medium"
                        >
                          {invoice.invoice_receipt}
                        </Link>
                      </td>
                      <td className="p-2 sm:p-3 md:p-4 text-xs sm:text-sm text-gray-600 whitespace-nowrap capitalize">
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
                      <td className="p-2 sm:p-3 md:p-4 text-xs sm:text-sm text-gray-900 whitespace-nowrap">
                        {invoice.customer_name}
                      </td>
                      <td className="p-2 sm:p-3 md:p-4 text-xs sm:text-sm text-gray-900 whitespace-nowrap">
                        {formatDate(invoice.due_date)}
                      </td>
                      <td className="p-2 sm:p-3 md:p-4 text-xs sm:text-sm text-gray-900 font-medium whitespace-nowrap">
                        {formatCurrency(
                          invoice.sub_total + (invoice.delivery_fee || 0)
                        )}
                      </td>
                      <td className="p-2 sm:p-3 md:p-4 text-xs sm:text-sm text-gray-900 whitespace-nowrap">
                        {invoice.branch.name}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center px-4 md:px-6 py-4 border-t border-gray-200 bg-white gap-3">
            <button
              onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
              disabled={currentPage === 1 || invoicesLoading}
              className="px-4 py-2 text-gray-600 hover:text-gray-800 font-medium text-center sm:text-left text-sm disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <span className="text-sm text-gray-600 text-center">
              Page {pagination?.current_page || 1} of{" "}
              {pagination?.total_pages || 1}
            </span>
            <button
              onClick={() => setCurrentPage((prev) => prev + 1)}
              disabled={
                currentPage >= (pagination?.total_pages || 1) || invoicesLoading
              }
              className="px-4 py-2 text-gray-600 hover:text-gray-800 font-medium text-center sm:text-right text-sm disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
