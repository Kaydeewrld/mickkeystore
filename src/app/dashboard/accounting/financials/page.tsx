"use client";

import React, { useState, useMemo, useEffect } from "react";
import { useQuery, UseQueryOptions } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import {
  Search,
  Download,
  Loader2,
  AlertCircle,
  X,
  TrendingUp,
  DollarSign,
  ArrowUpRight,
  ArrowDownRight,
  Calendar,
  BarChart3,
  Activity,
} from "lucide-react";
import { useBranches } from "../../../../hooks/useBranches";
import { useFinancialAnalytics } from "../../../../hooks/useFinancialAnalytics";
import { accountingApi } from "../../../../api/accountingApi";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverAnchor,
} from "@/components/ui/popover";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
} from "@/components/ui/chart";
import {
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { exportData } from "@/utils/exportData";
import {
  buildFinancialAnalyticsParams,
  formatDateRangeLabel,
  getDateRangeFromPeriod,
  getPeriodLabel,
} from "@/lib/reports-filter-utils";
import { getBranchName } from "@/lib/helper-functions";
import Link from "next/link";

// Transaction interface
interface Transaction {
  _id: string;
  transaction_id: string;
  date: string;
  description: string;
  category: string;
  amount: number;
  status: "paid" | "unpaid" | "approved" | "unapproved";
  payment_method: string;
  transaction_type?: "sale" | "expense" | "budget" | "invoice";
  createdAt: string;
  updatedAt: string;
}

// Branch interface
interface Branch {
  _id: string;
  name: string;
}

const FinancialOverview = () => {
  const router = useRouter();
  const [selectedLocation, setSelectedLocation] = useState("All Branches");
  const [selectedPeriod, setSelectedPeriod] = useState<
    "week" | "month" | "quarter" | "year"
  >("month");
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState("");
  const [debouncedSearchQueryForApi, setDebouncedSearchQueryForApi] =
    useState("");
  const [searchPopoverOpen, setSearchPopoverOpen] = useState(false);

  // Debounce search query for main transactions list
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 500);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Debounce search query for search API call
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQueryForApi(searchQuery);
    }, 500);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Control popover open state based on search query and results
  useEffect(() => {
    if (debouncedSearchQueryForApi.length >= 2) {
      setSearchPopoverOpen(true);
    } else {
      setSearchPopoverOpen(false);
    }
  }, [debouncedSearchQueryForApi]);

  const branchParam = useMemo(
    () =>
      selectedLocation === "All Branches" || !selectedLocation
        ? undefined
        : selectedLocation,
    [selectedLocation]
  );

  const periodDateRange = useMemo(
    () => getDateRangeFromPeriod(selectedPeriod),
    [selectedPeriod]
  );

  const financialParams = useMemo(
    () =>
      buildFinancialAnalyticsParams({
        branch: branchParam,
        period: selectedPeriod,
        startDate: periodDateRange.start,
        endDate: periodDateRange.end,
      }),
    [branchParam, selectedPeriod, periodDateRange]
  );

  const { branches, loading: branchesLoading } = useBranches();

  const selectedBranchLabel = useMemo(() => {
    if (selectedLocation === "All Branches") return "All Branches";
    return getBranchName(selectedLocation, branches);
  }, [selectedLocation, branches]);

  const activeFilterLabel = useMemo(
    () =>
      `${selectedBranchLabel} · ${getPeriodLabel(selectedPeriod)} · ${formatDateRangeLabel(periodDateRange.start, periodDateRange.end)}`,
    [selectedBranchLabel, selectedPeriod, periodDateRange]
  );

  // API hooks
  const {
    data: financialData,
    loading: financialLoading,
    error: financialError,
    refetch: refetchFinancial,
  } = useFinancialAnalytics(financialParams);

  // Fetch transactions with useQuery
  const {
    data: transactionsData,
    isLoading: transactionsLoading,
    error: transactionsError,
  } = useQuery({
    queryKey: [
      "transactions",
      debouncedSearchQuery,
      branchParam,
      selectedPeriod,
    ] as const,
    queryFn: async (): Promise<Transaction[]> => {
      const response = await accountingApi.getTransactions({
        search: debouncedSearchQuery || undefined,
        category: undefined,
        status: undefined,
        branch: branchParam,
        start_date: periodDateRange.start,
        end_date: periodDateRange.end,
        limit: 50,
        page: 1,
      });

      if (response.data.success && response.data.data) {
        return response.data.data as Transaction[];
      }
      throw new Error("Failed to fetch transactions");
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
  } as UseQueryOptions<Transaction[], Error>);

  const transactions: Transaction[] = useMemo(
    () => transactionsData || [],
    [transactionsData]
  );

  // Search transactions with useQuery (debounced)
  const { data: searchResults, isLoading: searchLoading } = useQuery({
    queryKey: [
      "transactionSearch",
      debouncedSearchQueryForApi,
      branchParam,
      periodDateRange.start,
      periodDateRange.end,
    ] as const,
    queryFn: async (): Promise<Transaction[]> => {
      if (!debouncedSearchQueryForApi || debouncedSearchQueryForApi.length < 2)
        return [];
      const response = await accountingApi.getTransactions({
        search: debouncedSearchQueryForApi,
        branch: branchParam,
        start_date: periodDateRange.start,
        end_date: periodDateRange.end,
        limit: 10,
        page: 1,
      });

      if (response.data.success && response.data.data) {
        return response.data.data as Transaction[];
      }
      return [];
    },
    enabled: debouncedSearchQueryForApi.length >= 2,
    staleTime: 0,
  } as UseQueryOptions<Transaction[], Error>);

  // Format month string for display (e.g., "2025-11" -> "Nov 2025")
  const formatMonth = (monthString: string) => {
    try {
      const [year, month] = monthString.split("-");
      const date = new Date(parseInt(year), parseInt(month) - 1);
      return date.toLocaleDateString("en-US", {
        month: "short",
        year: "numeric",
      });
    } catch {
      return monthString;
    }
  };

  // Use daily trend for shorter periods, monthly for longer ones
  const incomeExpensesData = useMemo(() => {
    if (!financialData) return [];

    if (
      (selectedPeriod === "week" || selectedPeriod === "month") &&
      financialData.dailyTrend?.length
    ) {
      return financialData.dailyTrend.map((trend) => ({
        date: new Date(`${trend.date}T00:00:00`).toLocaleDateString("en-GB", {
          day: "numeric",
          month: "short",
        }),
        income: trend.income,
        expenses: trend.expenses,
      }));
    }

    if (!financialData.monthlyTrend?.length) return [];

    return financialData.monthlyTrend.map((trend) => ({
      date: formatMonth(trend.month),
      income: trend.revenue,
      expenses: trend.expenses,
    }));
  }, [financialData, selectedPeriod]);

  // Generate pie chart data for inflow vs outflow
  const pieChartData = useMemo(() => {
    if (!financialData) return [];
    const totalInflow = financialData.revenue?.total || 0;
    const totalOutflow = financialData.expenses?.total || 0;

    if (totalInflow === 0 && totalOutflow === 0) return [];

    return [
      {
        name: "Inflow",
        value: totalInflow,
        color: "#10b981",
      },
      {
        name: "Outflow",
        value: totalOutflow,
        color: "#ef4444",
      },
    ];
  }, [financialData]);

  // Calculate totals from transactions
  const totalIncome = useMemo(
    () =>
      transactions
        .filter(
          (t) =>
            t.transaction_type === "sale" ||
            t.transaction_type === "invoice" ||
            t.category === "sales"
        )
        .reduce((sum, t) => sum + t.amount, 0),
    [transactions]
  );

  const totalExpenses = useMemo(
    () =>
      transactions
        .filter(
          (t) =>
            t.transaction_type === "expense" ||
            t.transaction_type === "budget" ||
            ["expenses", "budget", "msc", "local_purchase", "petty_cash"].includes(
              t.category
            )
        )
        .reduce((sum, t) => sum + t.amount, 0),
    [transactions]
  );

  const netProfit = useMemo(
    () => totalIncome - totalExpenses,
    [totalIncome, totalExpenses]
  );

  // Calculate profit margin
  const profitMargin = useMemo(() => {
    if (!financialData?.revenue?.total) return 0;
    return (
      ((financialData.revenue.total - (financialData.expenses?.total || 0)) /
        financialData.revenue.total) *
      100
    );
  }, [financialData]);

  // Chart configurations
  const lineChartConfig = {
    income: {
      label: "Income",
      color: "#10b981",
    },
    expenses: {
      label: "Expenses",
      color: "#f59e0b",
    },
  };

  const pieChartConfig = {
    Inflow: {
      label: "Inflow",
      color: "#10b981",
    },
    Outflow: {
      label: "Outflow",
      color: "#ef4444",
    },
  };

  // Handle export
  const handleExport = async () => {
    try {
      if (!financialData) {
        toast.error("No financial data available to export");
        return;
      }

      // Prepare export data from financial analytics
      const exportDataArray: Array<{
        Month: string;
        Revenue: number;
        Expenses: number;
        Profit: number;
        "Profit Margin (%)": number;
      }> = [];

      // Add monthly trend data
      if (financialData.monthlyTrend && financialData.monthlyTrend.length > 0) {
        financialData.monthlyTrend.forEach((trend) => {
          const profit = trend.revenue - trend.expenses;
          const profitMargin =
            trend.revenue > 0
              ? ((profit / trend.revenue) * 100).toFixed(2)
              : "0.00";

          exportDataArray.push({
            Month: formatMonth(trend.month),
            Revenue: trend.revenue,
            Expenses: trend.expenses,
            Profit: profit,
            "Profit Margin (%)": parseFloat(profitMargin),
          });
        });
      }

      // Add summary row if we have totals
      if (financialData.revenue?.total || financialData.expenses?.total) {
        const totalProfit =
          (financialData.revenue?.total || 0) -
          (financialData.expenses?.total || 0);
        const totalProfitMargin =
          (financialData.revenue?.total || 0) > 0
            ? (
                (totalProfit / (financialData.revenue?.total || 1)) *
                100
              ).toFixed(2)
            : "0.00";

        exportDataArray.push({
          Month: "TOTAL",
          Revenue: financialData.revenue?.total || 0,
          Expenses: financialData.expenses?.total || 0,
          Profit: totalProfit,
          "Profit Margin (%)": parseFloat(totalProfitMargin),
        });
      }

      if (exportDataArray.length === 0) {
        toast.error("No data available to export");
        return;
      }

      // Export the data
      exportData(exportDataArray, {
        filename: `financial-overview-${selectedPeriod}-${
          selectedLocation || "all-branches"
        }-${new Date().toISOString().split("T")[0]}`,
        format: "csv",
      });

      toast.success("Financial data exported successfully!");
    } catch (error) {
      console.error("Error exporting financial data:", error);
      toast.error("Failed to export financial data");
    }
  };

  // Handle search result click
  const handleSearchResultClick = (transactionId: string) => {
    router.push(
      `/dashboard/accounting/transaction/transaction-details/${transactionId}`
    );
    setSearchPopoverOpen(false);
    setSearchQuery("");
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
            Financial Overview
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Comprehensive financial analytics and insights
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={handleExport}>
            <Download className="w-4 h-4 mr-2" />
            Export Report
          </Button>
        </div>
      </div>

      {/* Error Messages */}
      {financialError && (
        <Card className="border-destructive bg-destructive/10">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <AlertCircle className="w-5 h-5 text-destructive" />
                <div>
                  <p className="text-destructive font-medium">
                    Error Loading Financial Data
                  </p>
                  <p className="text-destructive/80 text-sm">
                    {financialError}
                  </p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => refetchFinancial()}
                className="text-destructive hover:text-destructive/80"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {transactionsError && (
        <Card className="border-destructive bg-destructive/10">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <AlertCircle className="w-5 h-5 text-destructive" />
                <div>
                  <p className="text-destructive font-medium">
                    Error Loading Transactions
                  </p>
                  <p className="text-destructive/80 text-sm">
                    {(transactionsError as Error)?.message ||
                      "Failed to load transactions"}
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Filters Section */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col lg:flex-row gap-4">
            <Popover
              open={searchPopoverOpen}
              onOpenChange={setSearchPopoverOpen}
              modal={false}
            >
              <PopoverAnchor asChild>
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4 z-10 pointer-events-none" />
                  <Input
                    type="text"
                    placeholder="Search by transaction ID or description..."
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                    }}
                    onFocus={() => {
                      if (debouncedSearchQueryForApi.length >= 2) {
                        setSearchPopoverOpen(true);
                      }
                    }}
                    className="pl-10"
                  />
                </div>
              </PopoverAnchor>
              {debouncedSearchQueryForApi.length >= 2 && (
                <PopoverContent
                  className="w-[400px] p-0"
                  align="start"
                  side="bottom"
                  sideOffset={4}
                >
                  <div className="max-h-[300px] overflow-y-auto">
                    {searchLoading ? (
                      <div className="p-4 text-center">
                        <Loader2 className="w-4 h-4 animate-spin mx-auto text-muted-foreground" />
                        <p className="text-sm text-muted-foreground mt-2">
                          Searching...
                        </p>
                      </div>
                    ) : searchResults && searchResults.length > 0 ? (
                      <div className="p-2">
                        {searchResults.map((transaction) => (
                          <button
                            key={transaction._id}
                            onClick={() =>
                              handleSearchResultClick(transaction._id)
                            }
                            className="w-full text-left p-3 rounded-lg hover:bg-muted transition-colors border-b border-border last:border-b-0"
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex-1">
                                <p className="text-sm font-medium text-foreground">
                                  {transaction.transaction_id ||
                                    transaction._id}
                                </p>
                                <p className="text-xs text-muted-foreground mt-1">
                                  {transaction.description}
                                </p>
                              </div>
                              <div className="text-right">
                                <p className="text-sm font-semibold text-foreground">
                                  ₦{transaction.amount.toLocaleString()}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {new Date(
                                    transaction.createdAt
                                  ).toLocaleDateString()}
                                </p>
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="p-4 text-center">
                        <p className="text-sm text-muted-foreground">
                          No transactions found
                        </p>
                      </div>
                    )}
                  </div>
                </PopoverContent>
              )}
            </Popover>
            <Select
              value={selectedLocation}
              onValueChange={setSelectedLocation}
              disabled={branchesLoading}
            >
              <SelectTrigger className="w-full lg:w-[200px]">
                <SelectValue placeholder="All Branches" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All Branches">All Branches</SelectItem>
                {branches.map((branch: Branch) => (
                  <SelectItem key={branch._id} value={branch._id}>
                    {branch.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={selectedPeriod}
              onValueChange={(value) =>
                setSelectedPeriod(
                  value as "week" | "month" | "quarter" | "year"
                )
              }
            >
              <SelectTrigger className="w-full lg:w-[150px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="week">This Week</SelectItem>
                <SelectItem value="month">This Month</SelectItem>
                <SelectItem value="quarter">This Quarter</SelectItem>
                <SelectItem value="year">This Year</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <p className="text-sm text-muted-foreground mt-4">
            Showing data for{" "}
            <span className="font-medium text-foreground">{activeFilterLabel}</span>
            {financialLoading && (
              <span className="inline-flex items-center ml-2">
                <Loader2 className="w-3 h-3 animate-spin" />
              </span>
            )}
          </p>
        </CardContent>
      </Card>

      {/* Key Metrics Cards - Colorful */}
      <div className="flex flex-wrap gap-4">
        {/* Total Revenue */}
        <Link
          href="/dashboard/accounting/reports/financial"
          className="min-w-[210px] flex-1"
        >
          <Card className="border-0 shadow-lg bg-gradient-to-br from-emerald-500 to-green-600">
            <CardContent className="py-6">
              <div className="flex items-center justify-between mb-4">
                <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                  <DollarSign className="w-5 h-5 text-white" />
                </div>
                <span className="text-xs font-medium text-white/80 uppercase tracking-wide">
                  Revenue
                </span>
              </div>
              <div className="space-y-2">
                <p className="text-2xl font-bold text-white">
                  ₦{financialData?.revenue?.total?.toLocaleString() || "0"}
                </p>
                <div className="flex items-center gap-1 text-xs text-white/90">
                  <TrendingUp className="w-3 h-3" />
                  <span>{getPeriodLabel(selectedPeriod)}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </Link>

        {/* Total Expenses */}
        <Link
          href="/dashboard/accounting/reports/financial"
          className="min-w-[210px] flex-1"
        >
          <Card className="border-0 shadow-lg bg-gradient-to-br from-amber-500 to-orange-600 ">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                  <ArrowDownRight className="w-5 h-5 text-white" />
                </div>
                <span className="text-xs font-medium text-white/80 uppercase tracking-wide">
                  Expenses
                </span>
              </div>
              <div className="space-y-2">
                <p className="text-2xl font-bold text-white">
                  ₦{financialData?.expenses?.total?.toLocaleString() || "0"}
                </p>
                <div className="flex items-center gap-1 text-xs text-white/90">
                  <span>{getPeriodLabel(selectedPeriod)}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </Link>

        {/* Net Profit */}
        <Link
          href="/dashboard/accounting/reports/financial"
          className="min-w-[210px] flex-1"
        >
          <Card
            className={`border-0 shadow-lg  ${
              (financialData?.revenue?.total || 0) -
                (financialData?.expenses?.total || 0) >=
              0
                ? "bg-gradient-to-br from-blue-500 to-cyan-600"
                : "bg-gradient-to-br from-red-500 to-rose-600"
            }`}
          >
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                  <TrendingUp className="w-5 h-5 text-white" />
                </div>
                <span className="text-xs font-medium text-white/80 uppercase tracking-wide">
                  Net Profit
                </span>
              </div>
              <div className="space-y-2">
                <p className="text-2xl font-bold text-white">
                  ₦
                  {(
                    (financialData?.revenue?.total || 0) -
                    (financialData?.expenses?.total || 0)
                  )?.toLocaleString() || "0"}
                </p>
                <div className="flex items-center gap-1 text-xs text-white/90">
                  {(financialData?.revenue?.total || 0) -
                    (financialData?.expenses?.total || 0) >=
                  0 ? (
                    <ArrowUpRight className="w-3 h-3" />
                  ) : (
                    <ArrowDownRight className="w-3 h-3" />
                  )}
                  <span>Current period</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </Link>
        {/* Profit Margin */}
        <Link
          href="/dashboard/accounting/reports/financial"
          className="min-w-[210px] flex-1"
        >
          <Card className="border-0 shadow-lg bg-gradient-to-br from-purple-500 to-indigo-600">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                  <BarChart3 className="w-5 h-5 text-white" />
                </div>
                <span className="text-xs font-medium text-white/80 uppercase tracking-wide">
                  Profit Margin
                </span>
              </div>
              <div className="space-y-2">
                <p className="text-2xl font-bold text-white">
                  {profitMargin.toFixed(1)}%
                </p>
                <div className="flex items-center gap-1 text-xs text-white/90">
                  <span>{getPeriodLabel(selectedPeriod)}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </Link>
        {/* Net Inflow */}
        <Link
          href="/dashboard/accounting/reports/financial"
          className="min-w-[210px] flex-1"
        >
          <Card
            className={`border-0 shadow-lg  ${
              netProfit >= 0
                ? "bg-gradient-to-br from-teal-500 to-cyan-600"
                : "bg-gradient-to-br from-red-500 to-pink-600"
            }`}
          >
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                  <Activity className="w-5 h-5 text-white" />
                </div>
                <span className="text-xs font-medium text-white/80 uppercase tracking-wide">
                  Net Inflow
                </span>
              </div>
              <div className="space-y-2">
                <p className="text-2xl font-bold text-white">
                  ₦{netProfit?.toLocaleString() || "0"}
                </p>
                <div className="flex items-center gap-1 text-xs text-white/90">
                  {netProfit >= 0 ? (
                    <ArrowUpRight className="w-3 h-3" />
                  ) : (
                    <ArrowDownRight className="w-3 h-3" />
                  )}
                  <span>From transactions</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </Link>
        {/* Closing Balance */}
        <Link
          href="/dashboard/accounting/reports/financial"
          className="min-w-[210px] flex-1"
        >
          <Card className="border-0 shadow-lg bg-gradient-to-br from-slate-600 to-gray-700 ">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                  <DollarSign className="w-5 h-5 text-white" />
                </div>
                <span className="text-xs font-medium text-white/80 uppercase tracking-wide">
                  Closing Balance
                </span>
              </div>
              <div className="space-y-2">
                <p className="text-2xl font-bold text-white">
                  ₦
                  {(
                    (financialData?.revenue?.total || 0) -
                    (financialData?.expenses?.total || 0)
                  )?.toLocaleString() || "0"}
                </p>
                <div className="flex items-center gap-1 text-xs text-white/90">
                  <span>{getPeriodLabel(selectedPeriod)}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Charts Section - Side by Side */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Income vs Expenses Chart */}

        <Card>
          <CardContent className="p-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
              <div>
                <h3 className="text-lg font-semibold text-foreground mb-1">
                  Income vs Expenses
                </h3>
                <p className="text-sm text-muted-foreground">
                  Track revenue and expenses over time
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant={selectedPeriod === "week" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedPeriod("week")}
                  className={
                    selectedPeriod === "week"
                      ? "bg-primary text-primary-foreground hover:bg-primary/90"
                      : ""
                  }
                >
                  Week
                </Button>
                <Button
                  variant={selectedPeriod === "month" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedPeriod("month")}
                  className={
                    selectedPeriod === "month"
                      ? "bg-primary text-primary-foreground hover:bg-primary/90"
                      : ""
                  }
                >
                  Month
                </Button>
                <Button
                  variant={selectedPeriod === "year" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedPeriod("year")}
                  className={
                    selectedPeriod === "year"
                      ? "bg-primary text-primary-foreground hover:bg-primary/90"
                      : ""
                  }
                >
                  Year
                </Button>
              </div>
            </div>
            <div className="h-80">
              {financialLoading ? (
                <Skeleton className="h-full w-full" />
              ) : incomeExpensesData.length > 0 ? (
                <ChartContainer
                  config={lineChartConfig}
                  className="h-full w-full"
                >
                  <LineChart data={incomeExpensesData}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      className="stroke-border"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="date"
                      axisLine={false}
                      tickLine={false}
                      tick={{
                        fontSize: 12,
                        fill: "hsl(var(--muted-foreground))",
                      }}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{
                        fontSize: 12,
                        fill: "hsl(var(--muted-foreground))",
                      }}
                      tickFormatter={(value: unknown) =>
                        `₦${(Number(value) / 1000).toFixed(0)}K`
                      }
                    />
                    <ChartTooltip
                      content={<ChartTooltipContent />}
                      cursor={{ stroke: "hsl(var(--border))", strokeWidth: 1 }}
                    />
                    <ChartLegend />
                    <Line
                      type="monotone"
                      dataKey="income"
                      stroke="var(--color-income)"
                      strokeWidth={2.5}
                      dot={false}
                      activeDot={{ r: 5 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="expenses"
                      stroke="var(--color-expenses)"
                      strokeWidth={2.5}
                      dot={false}
                      activeDot={{ r: 5 }}
                    />
                  </LineChart>
                </ChartContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-muted-foreground">
                  <div className="text-center">
                    <BarChart3 className="w-12 h-12 mx-auto mb-4 text-muted-foreground/30" />
                    <p className="text-lg font-medium mb-2">
                      No Data Available
                    </p>
                    <p className="text-sm">
                      Select a different period or branch to view data
                    </p>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Inflow vs Outflow Pie Chart */}
        <Card>
          <CardContent className="p-6">
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-foreground mb-1">
                Inflow vs Outflow
              </h3>
              <p className="text-sm text-muted-foreground">
                Cash flow distribution
              </p>
            </div>
            <div className="h-80">
              {financialLoading ? (
                <Skeleton className="h-full w-full" />
              ) : pieChartData.length > 0 ? (
                <ChartContainer
                  config={pieChartConfig}
                  className="h-full w-full"
                >
                  <PieChart>
                    <Pie
                      data={pieChartData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({
                        name,
                        percent,
                      }: {
                        name: string;
                        percent: number;
                      }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                      outerRadius={100}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {pieChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <ChartTooltip
                      content={<ChartTooltipContent />}
                      formatter={(value: unknown) => [
                        `₦${Number(value).toLocaleString()}`,
                        "Amount",
                      ]}
                    />
                  </PieChart>
                </ChartContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-muted-foreground">
                  <div className="text-center">
                    <BarChart3 className="w-12 h-12 mx-auto mb-4 text-muted-foreground/30" />
                    <p className="text-lg font-medium mb-2">
                      No Data Available
                    </p>
                    <p className="text-sm">
                      Select a different period or branch to view data
                    </p>
                  </div>
                </div>
              )}
            </div>
            {pieChartData.length > 0 && (
              <div className="flex justify-center gap-6 mt-4">
                {pieChartData.map((item, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-sm text-muted-foreground">
                      {item.name}
                    </span>
                    <span className="text-sm font-semibold text-foreground">
                      ₦{item.value.toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Transaction Table */}
      <Card>
        <CardContent className="p-0">
          <div className="p-6 border-b border-border">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-foreground mb-1">
                  Recent Transactions
                </h3>
                <p className="text-sm text-muted-foreground">
                  Latest financial transactions
                </p>
              </div>
            </div>
          </div>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted">
                  <TableHead className="text-xs font-semibold text-muted-foreground uppercase px-6">
                    Date
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-muted-foreground uppercase px-6">
                    Description
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-muted-foreground uppercase px-6">
                    Type
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-muted-foreground uppercase px-6">
                    Category
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-muted-foreground uppercase text-right px-6">
                    Amount (₦)
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-muted-foreground uppercase px-6">
                    Direction
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactionsLoading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-32 px-6">
                      <div className="flex items-center justify-center">
                        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground mr-2" />
                        <span className="text-muted-foreground">
                          Loading transactions...
                        </span>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : transactions.length > 0 ? (
                  transactions.map((transaction: Transaction) => (
                    <TableRow
                      key={transaction._id}
                      className="hover:bg-muted/50 transition-colors"
                    >
                      <TableCell className="text-sm text-foreground px-6">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-muted-foreground" />
                          {new Date(transaction.createdAt).toLocaleDateString()}
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-foreground px-6">
                        {transaction.description}
                      </TableCell>
                      <TableCell className="px-6">
                        <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-muted text-muted-foreground capitalize">
                          {transaction.transaction_type || "N/A"}
                        </span>
                      </TableCell>
                      <TableCell className="text-sm text-foreground capitalize px-6">
                        {transaction.category}
                      </TableCell>
                      <TableCell className="text-right px-6">
                        <span className="text-sm font-semibold text-foreground">
                          ₦{transaction.amount.toLocaleString()}
                        </span>
                      </TableCell>
                      <TableCell className="px-6">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium text-white ${
                            transaction.transaction_type === "sale" ||
                            transaction.transaction_type === "invoice" ||
                            transaction.category === "sales"
                              ? "bg-emerald-500"
                              : "bg-red-500"
                          }`}
                        >
                          {transaction.transaction_type === "sale" ||
                          transaction.transaction_type === "invoice" ||
                          transaction.category === "sales"
                            ? "InFlow"
                            : "OutFlow"}
                        </span>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="h-32 text-center px-6">
                      <div className="flex flex-col items-center justify-center">
                        <Activity className="w-12 h-12 text-muted-foreground/30 mb-2" />
                        <p className="text-muted-foreground font-medium">
                          No transactions found
                        </p>
                        <p className="text-sm text-muted-foreground/70">
                          Try adjusting your filters or search terms
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default FinancialOverview;
