"use client";

import Link from "next/link";
import React, { useState, useEffect } from "react";
import {
  Search,
  Download,
  Plus,
  ArrowUpRight,
  TrendingUp,
  TrendingDown,
  ShoppingBag,
  Users,
  Package,
  Loader2,
  AlertCircle,
  X,
} from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  BarChart,
  Bar,
  Legend,
  ResponsiveContainer,
} from "recharts";
import ProtectedRoute from "../../../components/ProtectedRoute";
import { useFinancialAnalytics } from "../../../hooks/useFinancialAnalytics";
import { useBranches } from "../../../hooks/useBranches";
import { useInvoiceAnalytics } from "../../../hooks/useInvoiceAnalytics";
import { useSalesAnalytics } from "../../../hooks/useSalesAnalytics";
import { useDailyRevenueAnalytics } from "../../../hooks/useDailyRevenueAnalytics";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { getBranchName } from "@/lib/helper-functions";
import { exportData } from "@/utils/exportData";
import { toast } from "sonner";

const Dashboard = () => {
  const [mounted, setMounted] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState("All Branches");
  const [selectedPeriod, setSelectedPeriod] = useState<
    "week" | "month" | "quarter" | "year"
  >("month");

  // Use branches hook to fetch real branch data
  const {
    branches,
    loading: branchesLoading,
    error: branchesError,
    clearError: clearBranchesError,
  } = useBranches();

  // Use financial analytics hook
  const {
    data: financialData,
    loading: financialLoading,
    error: financialError,
    clearError,
  } = useFinancialAnalytics({
    branch: selectedLocation === "All Branches" ? undefined : selectedLocation,
    period: selectedPeriod,
  });

  // Use invoice analytics hook
  const {
    data: invoiceData,
    loading: invoiceLoading,
    error: invoiceError,
    clearError: clearInvoiceError,
  } = useInvoiceAnalytics({
    branch: selectedLocation === "All Branches" ? undefined : selectedLocation,
  });

  // Use sales analytics hook
  const {
    todaySales,
    data: salesData,
    loading: salesLoading,
    error: salesError,
    clearError: clearSalesError,
  } = useSalesAnalytics({
    branch: selectedLocation === "All Branches" ? undefined : selectedLocation,
  });

  // Use daily revenue analytics hook for the Total Revenue chart
  const {
    data: dailyRevenueData,
    loading: dailyRevenueLoading,
    error: dailyRevenueError,
    clearError: clearDailyRevenueError,
  } = useDailyRevenueAnalytics({
    branch: selectedLocation === "All Branches" ? undefined : selectedLocation,
  });

  // Ensure component is mounted before rendering charts
  useEffect(() => {
    setMounted(true);
  }, []);

  // Utility function to format currency
  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  // Handle location change
  const handleLocationChange = (location: string) => {
    setSelectedLocation(location);
  };

  // Handle download report - export comprehensive dashboard data
  const handleDownloadReport = () => {
    try {
      const reportData = [
        {
          Period: selectedPeriod,
          Branch: getBranchName(selectedLocation, branches),
          "Total Revenue": formatCurrency(financialData?.revenue?.total || 0),
          "Invoice Revenue": formatCurrency(
            financialData?.revenue?.invoiceRevenue || 0
          ),
          "Total Expenses": formatCurrency(financialData?.expenses?.total || 0),
          "Net Profit": formatCurrency(financialData?.profitLoss?.amount || 0),
          "Profit Margin": financialData?.profitLoss?.margin
            ? `${financialData.profitLoss.margin.toFixed(1)}%`
            : "0%",
          "Total Invoices": invoiceData?.total_invoices || 0,
          "Invoice Revenue Total": formatCurrency(
            invoiceData?.total_revenue || 0
          ),
           "Today's Total Sales": formatCurrency(todaySales?.totalSales?.amount || 0),
           "Today's Total Orders": todaySales?.totalOrders?.count || 0,
           "Today's Products Sold": todaySales?.productsSold?.count || 0,
           "Today's New Customers": todaySales?.newCustomers?.count || 0,
        },
      ];

      exportData(reportData, {
        filename: `accounting-dashboard-report-${
          new Date().toISOString().split("T")[0]
        }`,
        headers: [
          "Period",
          "Branch",
          "Total Revenue",
          "Invoice Revenue",
          "Total Expenses",
          "Net Profit",
          "Profit Margin",
          "Total Invoices",
          "Invoice Revenue Total",
          "Today's Total Sales",
          "Today's Total Orders",
          "Today's Products Sold",
          "Today's New Customers",
        ],
      });

      toast.success("Dashboard report exported successfully");
    } catch (error) {
      console.error("Export error:", error);
      toast.error("Failed to export dashboard report");
    }
  };

  // Handle export today's sales
  const handleExportTodaySales = () => {
    if (!todaySales) {
      toast.error("No sales data to export");
      return;
    }

    try {
      const salesExportData = [
         {
           "Total Sales": formatCurrency(todaySales.totalSales?.amount || 0),
           "Total Orders": todaySales.totalOrders?.count || 0,
           "Products Sold": todaySales.productsSold?.count || 0,
           "New Customers": todaySales.newCustomers?.count || 0,
           "Sales Change (%)": `${todaySales.totalSales?.percentageChange || 0}%`,
           "Orders Change (%)": `${todaySales.totalOrders?.percentageChange || 0}%`,
           "Products Change (%)": `${todaySales.productsSold?.percentageChange || 0}%`,
           "Customers Change (%)": `${todaySales.newCustomers?.percentageChange || 0}%`,
         },
      ];

      exportData(salesExportData, {
        filename: `today-sales-${new Date().toISOString().split("T")[0]}`,
        headers: [
          "Total Sales",
          "Total Orders",
          "Products Sold",
          "New Customers",
          "Sales Change (%)",
          "Orders Change (%)",
          "Products Change (%)",
          "Customers Change (%)",
        ],
      });

      toast.success("Today's sales exported successfully");
    } catch (error) {
      console.error("Export error:", error);
      toast.error("Failed to export today's sales");
    }
  };

  // Chart data for Income vs Expenses - daily trend from API, fallback to monthly
  const incomeExpensesData = React.useMemo(() => {
    if (financialData?.dailyTrend && financialData.dailyTrend.length > 0) {
      return financialData.dailyTrend.map((point) => ({
        name: new Date(point.date).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        }),
        income: point.income,
        expenses: point.expenses,
      }));
    }
    if (financialData?.monthlyTrend && financialData.monthlyTrend.length > 0) {
      return financialData.monthlyTrend.map((point) => ({
        name: point.month,
        income: point.revenue,
        expenses: point.expenses,
      }));
    }
    return [];
  }, [financialData]);

  // Bar chart data for Total Revenue - real daily sales from business analytics
  const revenueData =
    dailyRevenueData?.barGraphData?.map((item) => ({
      day: item.day,
      revenue: item.revenue,
    })) ?? [];

  // Show loading state for initial load
  if (financialLoading && !financialData) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-[#E866B7]" />
          <p className="text-muted-foreground">
            Loading accounting dashboard...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 !font-nunito-sans">
      {/* Error Messages */}
      {financialError && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
          <div className="flex items-center">
            <AlertCircle className="w-5 h-5 text-red-500 mr-2" />
            <div className="flex-1">
              <p className="text-red-800 font-medium">
                Error Loading Financial Data
              </p>
              <p className="text-red-600 text-sm">{financialError}</p>
            </div>
            <button
              onClick={clearError}
              className="text-red-500 hover:text-red-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {branchesError && (
        <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 mb-6">
          <div className="flex items-center">
            <AlertCircle className="w-5 h-5 text-orange-500 mr-2" />
            <div className="flex-1">
              <p className="text-orange-800 font-medium">
                Error Loading Branches
              </p>
              <p className="text-orange-600 text-sm">{branchesError}</p>
            </div>
            <button
              onClick={clearBranchesError}
              className="text-orange-500 hover:text-orange-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {invoiceError && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <div className="flex items-center">
            <AlertCircle className="w-5 h-5 text-blue-500 mr-2" />
            <div className="flex-1">
              <p className="text-blue-800 font-medium">
                Error Loading Invoice Data
              </p>
              <p className="text-blue-600 text-sm">{invoiceError}</p>
            </div>
            <button
              onClick={clearInvoiceError}
              className="text-blue-500 hover:text-blue-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {salesError && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
          <div className="flex items-center">
            <AlertCircle className="w-5 h-5 text-green-500 mr-2" />
            <div className="flex-1">
              <p className="text-green-800 font-medium">
                Error Loading Sales Data
              </p>
              <p className="text-green-600 text-sm">{salesError}</p>
            </div>
            <button
              onClick={clearSalesError}
              className="text-green-500 hover:text-green-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {dailyRevenueError && (
        <div className="bg-purple-50 border border-purple-200 rounded-lg p-4 mb-6">
          <div className="flex items-center">
            <AlertCircle className="w-5 h-5 text-purple-500 mr-2" />
            <div className="flex-1">
              <p className="text-purple-800 font-medium">
                Error Loading Revenue Chart Data
              </p>
              <p className="text-purple-600 text-sm">{dailyRevenueError}</p>
            </div>
            <button
              onClick={clearDailyRevenueError}
              className="text-purple-500 hover:text-purple-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
      <div className="flex flex-col sm:flex-row items-stretch justify-between sm:items-center gap-3">
        {/* Search Bar */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Search"
            className="pl-10 pr-16 h-10 bg-background border-border text-sm"
          />
          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1">
            <kbd className="pointer-events-none hidden h-5 select-none items-center gap-1 rounded border border-border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground opacity-100 sm:flex">
              <span className="text-xs">⌘</span>K
            </kbd>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Location Dropdown */}
          <div className="flex items-center gap-2">
            <Select
              value={selectedLocation}
              onValueChange={handleLocationChange}
              // disabled={isLoading}
            >
              <SelectTrigger className="h-10 min-w-[140px] rounded-lg font-archivo border-border bg-background text-sm shadow-none hover:bg-muted">
                <div className="flex items-center gap-1.5 font-medium">
                  <span className="text-muted-foreground">Location:</span>
                  <span className="text-[#FBB906] font-semibold">
                    {getBranchName(selectedLocation, branches)}
                  </span>
                </div>
              </SelectTrigger>
              <SelectContent align="end" className="min-w-[200px]">
                <SelectItem value="All Branches">
                  <span className="text-sm font-medium">All Branches</span>
                </SelectItem>
                {branches.map((branch) => (
                  <SelectItem key={branch._id} value={branch._id}>
                    {branch.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Download Report Button */}
          <Button
            variant="outline"
            size="sm"
            className="h-10 gap-2 border-border bg-background hover:bg-muted"
            onClick={handleDownloadReport}
            disabled={financialLoading || invoiceLoading || salesLoading}
          >
            <Download className="h-4 w-4" />
            <span className="hidden sm:inline">Download report</span>
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {/* Total Revenue */}
        <Link href="/dashboard/accounting/reports/overview">
          <div className="card-shadow bg-card p-6 rounded-xl border border-border">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-muted-foreground">
                Total Revenue
              </span>
              <select
                value={selectedPeriod}
                onChange={(e) =>
                  setSelectedPeriod(
                    e.target.value as "week" | "month" | "quarter" | "year"
                  )
                }
                className="text-xs text-[#FBB906] bg-transparent border-none focus:ring-0"
              >
                <option value="week">Week</option>
                <option value="month">Month</option>
                <option value="quarter">Quarter</option>
                <option value="year">Year</option>
              </select>
            </div>
            <div className="text-xl font-bold text-foreground mb-2">
              {financialLoading ? (
                <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
              ) : (
                formatCurrency(financialData?.revenue?.total || 0)
              )}
            </div>
            <div className="flex items-center text-sm">
              {/* <TrendingUp className="w-4 h-4 text-green-500 mr-1" /> */}
              <span className="text-green-500">
                {financialData?.revenue?.salesCount || 0} sales
              </span>
            </div>
          </div>
        </Link>

        {/* Invoice Revenue */}
        <Link href="/dashboard/accounting/reports/transaction">
          <div className="card-shadow bg-card p-6 rounded-xl border border-border">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-muted-foreground">
                Invoice Revenue
              </span>
              <select
                value={selectedPeriod}
                onChange={(e) =>
                  setSelectedPeriod(
                    e.target.value as "week" | "month" | "quarter" | "year"
                  )
                }
                className="text-xs text-[#FBB906] bg-transparent border-none focus:ring-0"
              >
                <option value="week">Week</option>
                <option value="month">Month</option>
                <option value="quarter">Quarter</option>
                <option value="year">Year</option>
              </select>
            </div>
            <div className="text-xl font-bold text-foreground mb-2">
              {financialLoading ? (
                <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
              ) : (
                formatCurrency(financialData?.revenue?.invoiceRevenue || 0)
              )}
            </div>
            <div className="flex items-center text-sm">
              {/* <TrendingUp className="w-4 h-4 text-green-500 mr-1" /> */}
              <span className="text-green-500">From invoices</span>
            </div>
          </div>
        </Link>

        {/* Total Expenses */}
        <Link href="/dashboard/accounting/reports/financial">
          <div className="card-shadow bg-card p-6 rounded-xl border border-border">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-muted-foreground">
                Total Expenses
              </span>
              <select
                value={selectedPeriod}
                onChange={(e) =>
                  setSelectedPeriod(
                    e.target.value as "week" | "month" | "quarter" | "year"
                  )
                }
                className="text-xs text-[#FBB906] bg-transparent border-none focus:ring-0"
              >
                <option value="week">Week</option>
                <option value="month">Month</option>
                <option value="quarter">Quarter</option>
                <option value="year">Year</option>
              </select>
            </div>
            <div className="text-xl font-bold text-foreground mb-2">
              {financialLoading ? (
                <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
              ) : (
                formatCurrency(financialData?.expenses?.total || 0)
              )}
            </div>
            <div className="flex items-center text-sm">
              {/* <TrendingDown className="w-4 h-4 text-red-500 mr-1" /> */}
              <span className="text-red-500">
                {financialData?.expenses?.vendorExpenses
                  ? formatCurrency(financialData.expenses.vendorExpenses)
                  : "0"}{" "}
                vendors
              </span>
            </div>
          </div>
        </Link>

        {/* Net Profit */}
        <Link href="/dashboard/accounting/reports/financial">
          <div className="card-shadow bg-card p-6 rounded-xl border border-border">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-muted-foreground">Net Profit</span>
              <select
                value={selectedPeriod}
                onChange={(e) =>
                  setSelectedPeriod(
                    e.target.value as "week" | "month" | "quarter" | "year"
                  )
                }
                className="text-xs text-[#FBB906] bg-transparent border-none focus:ring-0"
              >
                <option value="week">Week</option>
                <option value="month">Month</option>
                <option value="quarter">Quarter</option>
                <option value="year">Year</option>
              </select>
            </div>
            <div className="text-xl font-bold text-foreground mb-2">
              {financialLoading ? (
                <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
              ) : (
                formatCurrency(financialData?.profitLoss?.amount || 0)
              )}
            </div>
            <div className="flex items-center text-sm">
              {financialData?.profitLoss?.isProfit ? (
                <>
                  <TrendingUp className="w-4 h-4 text-green-500 mr-1" />
                  <span className="text-green-500">
                    {financialData.profitLoss.margin?.toFixed(1)}% margin
                  </span>
                </>
              ) : (
                <>
                  <TrendingDown className="w-4 h-4 text-red-500 mr-1" />
                  <span className="text-red-500">
                    {financialData?.profitLoss?.margin?.toFixed(1)}% loss
                  </span>
                </>
              )}
            </div>
          </div>
        </Link>
      </div>

      {/* Charts and Invoice Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Income vs Expenses Chart */}
        <div className="lg:col-span-2 bg-card p-6 rounded-xl card-shadow border border-border">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-foreground">
              Income vs Expenses
            </h3>
            <Select
              value={selectedLocation}
              onValueChange={(value) => handleLocationChange(value)}
              disabled={branchesLoading}
            >
              <SelectTrigger className="font-archivo">
                <SelectValue placeholder="Select a branch" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All Branches">All Branches</SelectItem>
                {branches.map((branch) => (
                  <SelectItem key={branch._id} value={branch._id}>
                    {branch.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="h-80">
            {financialLoading ? (
              <div className="h-full flex items-center justify-center">
                <div className="text-center">
                  <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-[#E866B7]" />
                  <p className="text-muted-foreground">
                    Loading financial data...
                  </p>
                </div>
              </div>
            ) : mounted && incomeExpensesData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={incomeExpensesData}>
                  <XAxis
                    dataKey="name"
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
                    tickFormatter={(value: number) =>
                      value >= 1000000
                        ? `${(value / 1000000).toFixed(1)}M`
                        : value >= 1000
                          ? `${(value / 1000).toFixed(0)}k`
                          : `${value}`
                    }
                  />
                  <Line
                    type="monotone"
                    dataKey="income"
                    stroke="#E866B7"
                    strokeWidth={3}
                    dot={true}
                    name="Revenue"
                  />
                  <Line
                    type="monotone"
                    dataKey="expenses"
                    stroke="#F59E0B"
                    strokeWidth={3}
                    dot={true}
                    name="Expenses"
                  />
                  <Legend
                    wrapperStyle={{ paddingTop: "20px" }}
                    iconType="line"
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-muted-foreground">
                <div className="text-center">
                  <p className="text-lg font-medium mb-2">No Data Available</p>
                  <p className="text-sm">
                    Select a different period or branch to view data
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Invoice Status */}
        <div className="bg-card rounded-xl card-shadow border border-border">
          <div className="flex justify-between gap-5 mb-6 p-6 items-center rounded-b-xl border-b border-border shadow-sm">
            <div className="">
              <h3 className="text-foreground">
                Monitor all invoices past their due date
              </h3>
            </div>
            <Link
              href="/dashboard/accounting/transaction/new-invoice"
              className="bg-[#E866B7] text-white px-2 py-2 rounded-lg font-medium text-sm flex items-center gap-2 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200"
            >
              <Plus className="w-4 h-4" />
              New Invoice
            </Link>
          </div>

          <div className="space-y-4 p-6">
            {invoiceLoading ? (
              <div className="space-y-4">
                {[1, 2].map((i) => (
                  <div key={i} className="flex items-center justify-between">
                    <div className="h-4 w-32 bg-muted rounded animate-pulse"></div>
                    <div className="h-4 w-16 bg-muted rounded animate-pulse"></div>
                  </div>
                ))}
              </div>
            ) : (
              <>
                {/* Invoice Types */}
                {invoiceData?.invoices_by_type &&
                  invoiceData.invoices_by_type.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="text-sm font-medium text-foreground mb-2">
                        By Type
                      </h4>
                      {invoiceData.invoices_by_type.map((type) => (
                        <div
                          key={type._id}
                          className="flex items-center justify-between"
                        >
                          <span className="text-sm text-muted-foreground capitalize">
                            {type._id}
                          </span>
                          <span className="text-sm text-foreground font-medium">
                            {type.count}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                {/* Payment Types */}
                {invoiceData?.invoices_by_payment_type &&
                  invoiceData.invoices_by_payment_type.length > 0 && (
                    <div className="space-y-3 mt-4">
                      <h4 className="text-sm font-medium text-foreground mb-2">
                        By Payment Type
                      </h4>
                      {invoiceData.invoices_by_payment_type.map((payment) => (
                        <div
                          key={payment._id}
                          className="flex items-center justify-between"
                        >
                          <span className="text-sm text-muted-foreground capitalize">
                            {payment._id}
                          </span>
                          <span className="text-sm text-foreground font-medium">
                            {payment.count}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                {(!invoiceData?.invoices_by_type ||
                  invoiceData.invoices_by_type.length === 0) &&
                  (!invoiceData?.invoices_by_payment_type ||
                    invoiceData.invoices_by_payment_type.length === 0) && (
                    <div className="space-y-3">
                      {financialData?.invoices ? (
                        <>
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-muted-foreground">
                              Total Invoices (period)
                            </span>
                            <span className="text-sm font-medium">
                              {financialData.invoices.total}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-muted-foreground">
                              Paid
                            </span>
                            <span className="text-sm font-medium text-green-600">
                              {financialData.invoices.paid}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-muted-foreground">
                              Unpaid / Overdue
                            </span>
                            <span className="text-sm font-medium text-amber-600">
                              {financialData.invoices.unpaid}
                            </span>
                          </div>
                          {financialData.invoices.unpaidAmount > 0 && (
                            <div className="flex items-center justify-between">
                              <span className="text-sm text-muted-foreground">
                                Unpaid Amount
                              </span>
                              <span className="text-sm font-medium">
                                {formatCurrency(
                                  financialData.invoices.unpaidAmount
                                )}
                              </span>
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="text-center py-8">
                          <p className="text-muted-foreground text-sm">
                            No invoice data available for this period
                          </p>
                        </div>
                      )}
                    </div>
                  )}
              </>
            )}
          </div>

          <div className="mt-6 border-t border-border space-y-3 p-6">
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">
                Total Invoices
              </span>
              <span className="text-sm text-foreground font-medium">
                {invoiceLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin inline" />
                ) : (
                  invoiceData?.total_invoices ??
                  financialData?.invoices?.total ??
                  0
                )}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">
                Total Revenue
              </span>
              <span className="text-sm text-foreground font-medium">
                {invoiceLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin inline" />
                ) : (
                  formatCurrency(
                    invoiceData?.total_revenue ??
                      financialData?.revenue?.invoiceRevenue ??
                      0
                  )
                )}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Today's Sales and Low Quantity Stock */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Today's Sales */}
        <div className="lg:col-span-2 bg-card p-6 rounded-xl card-shadow border border-border">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-xl font-semibold text-foreground">
                Today&apos;s Sales
              </h3>
              <p className="text-sm text-muted-foreground">Sales Summary</p>
            </div>
            <button
              onClick={handleExportTodaySales}
              disabled={!todaySales || salesLoading}
              className="flex text-foreground text-sm items-center gap-2 px-3 py-2 border border-border rounded-lg hover:bg-muted transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ArrowUpRight className="w-4 h-4" />
              Export
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Total Sales */}
            <div className="bg-pink-50 dark:bg-pink-950/30 p-4 rounded-xl">
              <div className="w-10 h-10 bg-pink-500 rounded-lg flex items-center justify-center mb-3">
                <ShoppingBag className="w-5 h-5 text-white" />
              </div>
              <div className="text-xl font-bold text-foreground">
                 {salesLoading ? (
                   <Loader2 className="w-5 h-5 animate-spin" />
                 ) : (
                   formatCurrency(todaySales?.totalSales?.amount || 0)
                 )}
               </div>
               <div className="text-sm text-muted-foreground mb-1">
                 Total Sales
               </div>
               {/* <div className="text-xs text-pink-500">
                 {salesLoading ? (
                   <div className="h-3 w-12 bg-muted rounded animate-pulse"></div>
                 ) : (
                   `${(todaySales?.totalSales?.percentageChange || 0) >= 0 ? "+" : ""}${todaySales?.totalSales?.percentageChange || 0}% from yesterday`
                 )}
              </div> */}
            </div>

            {/* Total Orders */}
            <div className="bg-orange-50 dark:bg-orange-950/30 p-4 rounded-xl">
              <div className="w-10 h-10 bg-orange-500 rounded-lg flex items-center justify-center mb-3">
                <Package className="w-5 h-5 text-white" />
              </div>
              <div className="text-xl font-bold text-foreground">
                 {salesLoading ? (
                   <Loader2 className="w-5 h-5 animate-spin" />
                 ) : (
                   todaySales?.totalOrders?.count || 0
                 )}
               </div>
               <div className="text-sm text-muted-foreground mb-1">
                 Total Orders
               </div>
               {/* <div className="text-xs text-orange-500">
                 {salesLoading ? (
                   <div className="h-3 w-12 bg-muted rounded animate-pulse"></div>
                 ) : (
                   `${(todaySales?.totalOrders?.percentageChange || 0) >= 0 ? "+" : ""}${todaySales?.totalOrders?.percentageChange || 0}% from yesterday`
                 )}
              </div> */}
            </div>

            {/* Products Sold */}
            <div className="bg-purple-50 dark:bg-purple-950/30 p-4 rounded-xl">
              <div className="w-10 h-10 bg-purple-500 rounded-lg flex items-center justify-center mb-3">
                <ShoppingBag className="w-5 h-5 text-white" />
              </div>
              <div className="text-xl font-bold text-foreground">
                 {salesLoading ? (
                   <Loader2 className="w-5 h-5 animate-spin" />
                 ) : (
                   todaySales?.productsSold?.count || 0
                 )}
               </div>
               <div className="text-sm text-muted-foreground mb-1">
                 Products Sold
               </div>
               {/* <div className="text-xs text-purple-500">
                 {salesLoading ? (
                   <div className="h-3 w-12 bg-muted rounded animate-pulse"></div>
                 ) : (
                   `${(todaySales?.productsSold?.percentageChange || 0) >= 0 ? "+" : ""}${todaySales?.productsSold?.percentageChange || 0}% from yesterday`
                 )}
              </div> */}
            </div>

            {/* New Customers */}
            <div className="bg-yellow-50 dark:bg-yellow-950/30 p-4 rounded-xl">
              <div className="w-10 h-10 bg-yellow-500 rounded-lg flex items-center justify-center mb-3">
                <Users className="w-5 h-5 text-white" />
              </div>
              <div className="text-xl font-bold text-foreground">
                 {salesLoading ? (
                   <Loader2 className="w-5 h-5 animate-spin" />
                 ) : (
                   todaySales?.newCustomers?.count || 0
                 )}
               </div>
               <div className="text-sm text-muted-foreground mb-1">
                 New Customers
               </div>
               {/* <div className="text-xs text-yellow-500">
                 {salesLoading ? (
                   <div className="h-3 w-12 bg-muted rounded animate-pulse"></div>
                 ) : (
                   `${(todaySales?.newCustomers?.percentageChange || 0) >= 0 ? "+" : ""}${todaySales?.newCustomers?.percentageChange || 0}% from yesterday`
                 )}
              </div> */}
            </div>
          </div>
        </div>

        {/* Low Quantity Stock */}
        <div className="bg-card p-6 rounded-xl card-shadow border border-border">
          <h3 className="text-xl font-semibold text-foreground mb-6">
            Low Quantity Stock
          </h3>

          <div className="space-y-4">
            {salesLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between py-2"
                  >
                    <div>
                      <div className="h-4 w-32 bg-muted rounded animate-pulse mb-2"></div>
                      <div className="h-3 w-24 bg-muted rounded animate-pulse"></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : salesData?.inventory?.lowStockAlert?.products &&
              salesData.inventory.lowStockAlert.products.length > 0 ? (
              salesData.inventory.lowStockAlert.products
                .slice(0, 3)
                .map((product, index) => (
                  <div
                    key={product._id || index}
                    className="flex items-center justify-between py-2"
                  >
                    <div>
                      <div className="font-medium text-foreground uppercase">
                        {product.itemName}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        Remaining Quantity:{" "}
                        <span className="text-red-500">
                          {product.quantity} Pieces
                        </span>
                      </div>
                    </div>
                  </div>
                ))
            ) : (
              <div className="text-center py-8">
                <Package className="w-12 h-12 text-muted-foreground/30 mx-auto mb-2" />
                <p className="text-muted-foreground text-sm">
                  No low stock items
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Total Revenue Bar Chart */}
      <div className="bg-card p-6 rounded-xl card-shadow border border-border">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-foreground">
            Total Revenue
          </h3>
          <Select
            value={selectedLocation}
            onValueChange={(value) => handleLocationChange(value)}
          >
            <SelectTrigger className="font-archivo">
              <SelectValue placeholder="Select a branch" />
            </SelectTrigger>

            <SelectContent>
              <SelectItem value="All Branches">All Branches</SelectItem>
              {branches.map((branch) => (
                <SelectItem key={branch._id} value={branch._id}>
                  {branch.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="h-80">
          {dailyRevenueLoading ? (
            <div className="h-full flex items-center justify-center">
              <div className="text-center">
                <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-[#E866B7]" />
                <p className="text-muted-foreground">Loading revenue data...</p>
              </div>
            </div>
          ) : mounted && revenueData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revenueData} barCategoryGap="20%">
                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                  tickFormatter={(value: number) =>
                    value >= 1000 ? `${(value / 1000).toFixed(0)}k` : `${value}`
                  }
                />
                <Legend wrapperStyle={{ paddingTop: "20px" }} />
                <Bar
                  dataKey="revenue"
                  fill="#E866B7"
                  radius={[4, 4, 0, 0]}
                  name="Sales Revenue"
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-muted-foreground">
              <div className="text-center">
                <p className="text-lg font-medium mb-2">
                  No Revenue Data Available
                </p>
                <p className="text-sm">
                  Select a different period or branch to view data
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const AccountingDashboard = () => {
  return <Dashboard />;
};

export default AccountingDashboard;
