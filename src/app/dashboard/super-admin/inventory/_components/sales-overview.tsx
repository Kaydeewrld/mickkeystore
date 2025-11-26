"use client";

import { useState } from "react";
import { useInventorySalesAnalytics } from "../../hooks/useAnalytics";
import { DateRangePicker } from "./date-range-picker";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface SalesOverviewProps {
  selectedBranch: string;
}

export function SalesOverview({ selectedBranch }: SalesOverviewProps) {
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

  const { data: salesOverviewData, loading: salesOverviewLoading } =
    useInventorySalesAnalytics({
      branch: selectedBranch !== "All Branches" ? selectedBranch : undefined,
      ...getDateRange(filter),
    });

  return (
    <div className="bg-card rounded-lg shadow-sm border border-border">
      <div className="mb-6">
        <div className="flex px-6 py-2 bg-muted rounded-t-lg items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-foreground">
            Sales Overview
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
      <div className="space-y-4 px-6 pb-6">
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground font-medium">
            Online Sales Rep
          </span>
          <span className="text-lg font-semibold text-foreground">
            {salesOverviewLoading
              ? "..."
              : salesOverviewData?.salesOverview?.onlineSalesRep || 0}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground font-medium">
            Walk In Customers
          </span>
          <span className="text-lg font-semibold text-foreground">
            {salesOverviewLoading
              ? "..."
              : salesOverviewData?.salesOverview?.walkInCustomers || 0}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground font-medium">
            Referral System
          </span>
          <span className="text-lg font-semibold text-foreground">
            {salesOverviewLoading
              ? "..."
              : salesOverviewData?.salesOverview?.referralSystem || 0}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground font-medium">
            Engineering System
          </span>
          <span className="text-lg font-semibold text-foreground">
            {salesOverviewLoading
              ? "..."
              : salesOverviewData?.salesOverview?.engineeringSystem || 0}
          </span>
        </div>
      </div>
    </div>
  );
}
