"use client";

import { useState } from "react";
import { useInventorySalesAnalytics } from "../../hooks/useAnalytics";
import { DateRangePicker } from "./date-range-picker";
import {
  Select,
  SelectTrigger,
  SelectItem,
  SelectContent,
  SelectValue,
} from "@/components/ui/select";

interface PurchaseOrderProps {
  selectedBranch: string;
}

export function PurchaseOrder({ selectedBranch }: PurchaseOrderProps) {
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

  const {
    data: purchaseOrderData,
    loading: purchaseOrderLoading,
    error: purchaseOrderError,
  } = useInventorySalesAnalytics({
    branch: selectedBranch !== "All Branches" ? selectedBranch : undefined,
    ...getDateRange(filter),
  });

  const formatCurrency = (amount: number, currency: string) => {
    if (currency === "₦") {
      return `₦${amount.toLocaleString()}`;
    }
    return `${currency}${amount.toLocaleString()}`;
  };

  return (
    <div className="bg-card rounded-lg shadow-sm border border-border">
      <div className="mb-6">
        <div className="flex px-6 py-2 bg-muted rounded-t-lg items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-foreground">
            Purchase Order
          </h2>
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger className="flex items-center space-x-1 text-sm text-muted-foreground border border-border px-3 py-2 rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent w-[170px]">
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
          <div className="mb-4 px-6">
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
      <div className="text-center py-4">
        <h4 className="text-xl font-semibold text-foreground mb-4">
          Total Stocks Purchased
        </h4>
        <div className="text-5xl font-bold text-orange-500 dark:text-orange-400">
          {purchaseOrderLoading
            ? "..."
            : purchaseOrderError
            ? "Error"
            : purchaseOrderData?.totalStockPurchased
            ? formatCurrency(purchaseOrderData.totalStockPurchased, "₦")
            : "0"}
        </div>
      </div>
    </div>
  );
}
