"use client";

import { useState } from "react";
import { useInventorySalesAnalytics } from "../../hooks/useAnalytics";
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
  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState<string>(
    String(now.getMonth() + 1).padStart(2, "0")
  );
  const [selectedYear, setSelectedYear] = useState<string>(
    String(now.getFullYear())
  );

  // Generate month options (1-12 with names)
  const months = [
    { value: "01", label: "January" },
    { value: "02", label: "February" },
    { value: "03", label: "March" },
    { value: "04", label: "April" },
    { value: "05", label: "May" },
    { value: "06", label: "June" },
    { value: "07", label: "July" },
    { value: "08", label: "August" },
    { value: "09", label: "September" },
    { value: "10", label: "October" },
    { value: "11", label: "November" },
    { value: "12", label: "December" },
  ];

  // Generate year options (current year ± 5 years)
  const currentYear = now.getFullYear();
  const years = Array.from({ length: 11 }, (_, i) => {
    const year = currentYear - 5 + i;
    return String(year);
  });

  // Helper to format date as YYYY-MM-DD in local time (no timezone conversion)
  const formatDateLocal = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  // Get date range for the selected month and year
  const getDateRange = () => {
    const month = parseInt(selectedMonth) - 1; // JavaScript months are 0-indexed
    const year = parseInt(selectedYear);
    const startOfMonth = new Date(year, month, 1);
    const endOfMonth = new Date(year, month + 1, 0);
    return {
      start_date: formatDateLocal(startOfMonth),
      end_date: formatDateLocal(endOfMonth),
    };
  };

  const {
    data: purchaseOrderData,
    loading: purchaseOrderLoading,
    error: purchaseOrderError,
  } = useInventorySalesAnalytics({
    branch: selectedBranch !== "All Branches" ? selectedBranch : undefined,
    ...getDateRange(),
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
          <div className="flex items-center gap-2">
            <Select value={selectedMonth} onValueChange={setSelectedMonth}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Select month" />
              </SelectTrigger>
              <SelectContent>
                {months.map((month) => (
                  <SelectItem key={month.value} value={month.value}>
                    {month.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={selectedYear} onValueChange={setSelectedYear}>
              <SelectTrigger className="w-[120px]">
                <SelectValue placeholder="Select year" />
              </SelectTrigger>
              <SelectContent>
                {years.map((year) => (
                  <SelectItem key={year} value={year}>
                    {year}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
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
