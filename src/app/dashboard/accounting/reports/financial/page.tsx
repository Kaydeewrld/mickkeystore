"use client";

import React, { useMemo } from "react";
import { useFinancialAnalytics } from "../../../../../hooks/useFinancialAnalytics";
import { useReportsFilterStore } from "../../../../../stores/reports-filter-store";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function FinancialReportPage() {
  // Get filters from Zustand store
  const { branch, period, year, month, startDate, endDate } = useReportsFilterStore();

  // Helper to get month number from name (e.g. "January" -> 1)
  const getMonthNumber = (monthName: string) => {
    const months: Record<string, string> = {
      January: "01",
      February: "02",
      March: "03",
      April: "04",
      May: "05",
      June: "06",
      July: "07",
      August: "08",
      September: "09",
      October: "10",
      November: "11",
      December: "12",
    };
    return months[monthName] || "01";
  };

  // Convert year/month to ISO date strings for the API fallback
  const calculatedDateRange = useMemo(() => {
    const monthNum = getMonthNumber(month);
    const start = `${year}-${monthNum}-01`;
    // Get last day of month
    const date = new Date(parseInt(year), parseInt(monthNum), 0);
    const end = `${year}-${monthNum}-${date.getDate()}`;
    return { start, end };
  }, [year, month]);

  const { data: financialData, loading: financialLoading } =
    useFinancialAnalytics({
      branch: branch === "All Branches" ? undefined : branch,
      period: period as any,
      start_date: startDate || calculatedDateRange.start,
      end_date: endDate || calculatedDateRange.end,
    });

  // Format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      minimumFractionDigits: 0,
    }).format(amount);
  };

  // Calculate financial summaries
  const incomeStatement = useMemo(() => {
    const revenue = financialData?.revenue?.total || 0;
    const costOfProductsSold = financialData?.expenses?.total || 1430000;
    const grossProfit = revenue - costOfProductsSold;
    const operatingExpenses = financialData?.expenses?.total || 425000;
    const netIncome = grossProfit - operatingExpenses;

    return {
      revenue,
      costOfProductsSold,
      grossProfit,
      operatingExpenses,
      netIncome,
    };
  }, [financialData]);

  const balanceSheet = useMemo(() => {
    // Placeholder data - would come from API in real implementation
    const cashAndEquivalents = 1250000;
    const accountsReceivable = 2350000;
    const inventory = 12825000;
    const totalAssets = cashAndEquivalents + accountsReceivable + inventory;

    return {
      cashAndEquivalents,
      accountsReceivable,
      inventory,
      totalAssets,
    };
  }, []);

  const cashFlow = useMemo(() => {
    const cashInflows = financialData?.revenue?.total || 2850000;
    const cashOutflows = financialData?.expenses?.total || 1855000;
    const netCashFlow = cashInflows - cashOutflows;
    const ownersCapital = 0; // Would come from API

    return {
      cashInflows,
      cashOutflows,
      netCashFlow,
      ownersCapital,
    };
  }, [financialData]);

  return (
    <div className="space-y-6">
      {/* Income Statement Summary */}
      <Card>
        <CardContent className="p-6">
          <CardTitle className="text-lg font-semibold text-foreground mb-6">
            Income Statement Summary
          </CardTitle>
          {financialLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex justify-between items-center py-2 border-b border-border">
                <span className="text-sm text-muted-foreground">Revenue</span>
                <span className="text-sm font-semibold text-green-600 dark:text-green-400">
                  {formatCurrency(incomeStatement.revenue)}
                </span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-border">
                <span className="text-sm text-muted-foreground">
                  Cost of Products sold
                </span>
                <span className="text-sm font-semibold text-red-600 dark:text-red-400">
                  {formatCurrency(incomeStatement.costOfProductsSold)}
                </span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-border">
                <span className="text-sm text-muted-foreground">
                  Gross Profit
                </span>
                <span className="text-sm font-semibold text-green-600 dark:text-green-400">
                  {formatCurrency(incomeStatement.grossProfit)}
                </span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-border">
                <span className="text-sm text-muted-foreground">
                  Operating Expenses
                </span>
                <span className="text-sm font-semibold text-red-600 dark:text-red-400">
                  {formatCurrency(incomeStatement.operatingExpenses)}
                </span>
              </div>
              <div className="flex justify-between items-center py-2 pt-4">
                <span className="text-base font-semibold text-foreground">
                  Net Income
                </span>
                <span className="text-base font-bold text-green-600 dark:text-green-400">
                  {formatCurrency(incomeStatement.netIncome)}
                </span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Balance Sheet Summary */}
      {/* <Card>
        <CardContent className="p-6">
          <CardTitle className="text-lg font-semibold text-foreground mb-6">
            Balance Sheet Summary
          </CardTitle>
          <div className="space-y-4">
            <div>
              <h4 className="text-sm font-medium text-foreground mb-3">
                Assets
              </h4>
              <div className="space-y-3 pl-4">
                <div className="flex justify-between items-center py-2">
                  <span className="text-sm text-muted-foreground">
                    Cash & Cash Equivalents
                  </span>
                  <span className="text-sm font-semibold text-foreground">
                    {formatCurrency(balanceSheet.cashAndEquivalents)}
                  </span>
                </div>
                <div className="flex justify-between items-center py-2">
                  <span className="text-sm text-muted-foreground">
                    Accounts Receivable
                  </span>
                  <span className="text-sm font-semibold text-foreground">
                    {formatCurrency(balanceSheet.accountsReceivable)}
                  </span>
                </div>
                <div className="flex justify-between items-center py-2">
                  <span className="text-sm text-muted-foreground">
                    Inventory
                  </span>
                  <span className="text-sm font-semibold text-foreground">
                    {formatCurrency(balanceSheet.inventory)}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex justify-between items-center py-2 pt-4 border-t border-border">
              <span className="text-base font-semibold text-foreground">
                Total Assets
              </span>
              <span className="text-base font-bold text-green-600 dark:text-green-400">
                {formatCurrency(balanceSheet.totalAssets)}
              </span>
            </div>
          </div>
        </CardContent>
      </Card> */}

      {/* Cash Flow Summary */}
      <Card>
        <CardContent className="p-6">
          <CardTitle className="text-lg font-semibold text-foreground mb-6">
            Cash Flow Summary
          </CardTitle>
          {financialLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex justify-between items-center py-2 border-b border-border">
                <span className="text-sm text-muted-foreground">
                  Cash Inflows
                </span>
                <span className="text-sm font-semibold text-green-600 dark:text-green-400">
                  {formatCurrency(cashFlow.cashInflows)}
                </span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-border">
                <span className="text-sm text-muted-foreground">
                  Cash Outflows
                </span>
                <span className="text-sm font-semibold text-red-600 dark:text-red-400">
                  {formatCurrency(cashFlow.cashOutflows)}
                </span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-border">
                <span className="text-sm text-muted-foreground">
                  Net Cash Flow
                </span>
                <span className="text-sm font-semibold text-foreground">
                  {formatCurrency(cashFlow.netCashFlow)}
                </span>
              </div>
              <div className="flex justify-between items-center py-2 pt-4">
                <span className="text-sm text-muted-foreground">
                  (Owner&apos;s Capital or Retained Earnings)
                </span>
                <span className="text-sm font-semibold text-foreground">
                  {formatCurrency(cashFlow.ownersCapital)}
                </span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
