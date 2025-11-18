"use client";

import { useState } from "react";
import { useInventorySalesAnalytics } from "../../hooks/useAnalytics";
import { useProductStats } from "../../hooks/useProducts";
import { DateRangePicker } from "./date-range-picker";
import {
  Select,
  SelectItem,
  SelectContent,
  SelectValue,
  SelectTrigger,
} from "@/components/ui/select";

interface ProductDetailsProps {
  selectedBranch: string;
}

export function ProductDetails({ selectedBranch }: ProductDetailsProps) {
  const [filter, setFilter] = useState("current");
  const [dateRange, setDateRange] = useState({ start: "", end: "" });

  // Helper to format date as YYYY-MM-DD in local time (no timezone conversion)
  const formatDateLocal = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const getDateRange = (filter: string) => {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);

    switch (filter) {
      case "previous":
        return {
          start_date: formatDateLocal(startOfLastMonth),
          end_date: formatDateLocal(endOfLastMonth),
        };
      case "current":
        return {
          start_date: formatDateLocal(startOfMonth),
          end_date: formatDateLocal(endOfMonth),
        };
      case "custom":
        return {
          start_date: dateRange.start,
          end_date: dateRange.end,
        };
      default:
        return {};
    }
  };

  const { data: inventorySalesData, loading: inventorySalesLoading } =
    useInventorySalesAnalytics({
      branch: selectedBranch !== "All Branches" ? selectedBranch : undefined,
      ...getDateRange(filter),
    });

  const { stats, loading: statsLoading } = useProductStats(
    selectedBranch !== "All Branches" ? selectedBranch : undefined
  );

  const formatCurrency = (amount: number, currency: string) => {
    if (currency === "₦") {
      return `₦${amount.toLocaleString()}`;
    }
    return `${currency}${amount.toLocaleString()}`;
  };

  return (
    <div className="bg-white rounded-lg shadow-sm ">
      <div className="mb-6">
        <div className="flex px-6 py-2 items-center justify-between mb-4 bg-gray-100 ">
          <h2 className="text-lg font-semibold text-gray-900">
            Product Details
          </h2>
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger className="flex items-center space-x-1 text-sm text-gray-600 border border-gray-300 px-3 py-2 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent w-[170px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="current">Current Month</SelectItem>
              <SelectItem value="previous">Previous Month</SelectItem>
              <SelectItem value="custom">Custom Range</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {filter === "custom" && (
          <div className="mb-4">
            <DateRangePicker
              startDate={dateRange.start}
              endDate={dateRange.end}
              onStartDateChange={(date) =>
                setDateRange((prev) => ({ ...prev, start: date }))
              }
              onEndDateChange={(date) =>
                setDateRange((prev) => ({ ...prev, end: date }))
              }
            />
          </div>
        )}
      </div>
      <div className="space-y-4 px-6 pb-6">
        <div className="flex items-center justify-between">
          <span className="text-red-500 font-medium">Low Stock Items</span>
          <span className="text-lg font-semibold text-gray-900">
            {inventorySalesLoading
              ? "..."
              : inventorySalesData?.inventory?.lowStockAlert?.count || 0}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-red-500 font-medium">Out of Stock</span>
          <span className="text-lg font-semibold text-gray-900">
            {statsLoading ? "..." : stats.outOfStockProducts}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-gray-700 font-medium">Total Stock</span>
          <span className="text-lg font-semibold text-gray-900">
            {inventorySalesLoading
              ? "..."
              : inventorySalesData?.inventory?.totalStock || 0}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-gray-700 font-medium">Total Value</span>
          <span className="text-lg font-semibold text-gray-900">
            {inventorySalesLoading
              ? "..."
              : formatCurrency(
                  inventorySalesData?.inventory?.totalStockValue || 0,
                  "₦"
                )}
          </span>
        </div>
      </div>
    </div>
  );
}
