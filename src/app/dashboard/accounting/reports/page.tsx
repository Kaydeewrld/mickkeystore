"use client";

import Link from "next/link";
import React, { useState, useMemo } from "react";
import {
  TrendingUp,
  TrendingDown,
  Package,
  ShoppingCart,
  Search,
  AlertTriangle,
  Plus,
  Download,
  AlertCircle,
  X,
} from "lucide-react";
import { useDashboardAnalytics } from "../../../../hooks/useDashboardAnalytics";
import { useFinancialAnalytics } from "../../../../hooks/useFinancialAnalytics";
import { useInventorySalesAnalytics } from "../../../../hooks/useInventorySalesAnalytics";
import { useProductSalesStats } from "../../../../hooks/useProductSalesStats";
import { useBranches } from "../../../../hooks/useBranches";
import { useInvoiceAnalytics } from "../../../../hooks/useInvoiceAnalytics";
import {
  Card,
  CardContent,
  CardDescription,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
} from "@/components/ui/chart";
import { LineChart, Line, XAxis, YAxis, CartesianGrid } from "recharts";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { exportData } from "@/utils/exportData";
import { toast } from "sonner";

const Dashboard = () => {
  const [selectedLocation, setSelectedLocation] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedPeriod, setSelectedPeriod] = useState<
    "daily" | "weekly" | "monthly"
  >("monthly");

  // API hooks
  const { branches, loading: branchesLoading } = useBranches();
  const {
    data: dashboardData,
    loading: dashboardLoading,
    error: dashboardError,
    clearError: clearDashboardError,
  } = useDashboardAnalytics({
    branch: selectedLocation || undefined,
  });

  const {
    data: financialData,
    loading: financialLoading,
    error: financialError,
    clearError: clearFinancialError,
  } = useFinancialAnalytics({
    branch: selectedLocation || undefined,
    period:
      selectedPeriod === "daily"
        ? "week"
        : selectedPeriod === "weekly"
        ? "month"
        : "year",
  });

  const {
    data: inventorySalesData,
    loading: inventorySalesLoading,
    error: inventorySalesError,
    clearError: clearInventorySalesError,
  } = useInventorySalesAnalytics({
    branch: selectedLocation || undefined,
  });

  const {
    data: productSalesStats,
    loading: productSalesStatsLoading,
    error: productSalesStatsError,
    clearError: clearProductSalesStatsError,
  } = useProductSalesStats({
    branch: selectedLocation || undefined,
  });

  const {
    data: invoiceStats,
    loading: invoiceStatsLoading,
    error: invoiceStatsError,
    clearError: clearInvoiceStatsError,
  } = useInvoiceAnalytics({
    branch: selectedLocation || undefined,
  });

  // Handle location change
  const handleLocationChange = (location: string) => {
    setSelectedLocation(location);
  };

  // Generate sales data from inventory sales analytics
  const salesData = useMemo(() => {
    return (
      inventorySalesData?.stockLogs
        ?.slice(0, 12)
        .map(
          (item: { stock_after?: { quantity: number }[] }, index: number) => ({
            name: `${index + 1}k`,
            value:
              item.stock_after?.reduce(
                (sum: number, stock: { quantity: number }) =>
                  sum + stock.quantity,
                0
              ) || 0,
          })
        ) || []
    );
  }, [inventorySalesData]);

  // Generate profit/revenue data from financial analytics
  const profitRevenueData = useMemo(() => {
    if (!financialData) return [];
    return [
      {
        month: new Date().toLocaleDateString("en-US", { month: "short" }),
        revenue: financialData.revenue.total,
        profit: financialData.revenue.total - financialData.expenses.total,
      },
    ];
  }, [financialData]);

  // Chart configs
  const salesChartConfig = {
    value: {
      label: "Sales",
      color: "#3b82f6",
    },
  };

  const profitRevenueChartConfig = {
    revenue: {
      label: "Revenue",
      color: "#f59e0b",
    },
    profit: {
      label: "Profit",
      color: "#3b82f6",
    },
  };

  // Format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      minimumFractionDigits: 0,
    }).format(amount);
  };

  // Handle export
  const handleExport = async () => {
    try {
      // Prepare export data from all analytics
      type ExportRow = {
        "Report Type": string;
        Metric: string;
        Value: number | string;
        Period: string;
        Branch: string;
      };

      const exportDataArray: ExportRow[] = [];

      // Dashboard analytics
      if (dashboardData) {
        exportDataArray.push(
          {
            "Report Type": "Dashboard",
            Metric: "Total Staff",
            Value: dashboardData.totalStaff || 0,
            Period: selectedPeriod,
            Branch: selectedLocation || "All Branches",
          },
          {
            "Report Type": "Dashboard",
            Metric: "Daily Sales Count",
            Value: dashboardData.dailySales?.count || 0,
            Period: selectedPeriod,
            Branch: selectedLocation || "All Branches",
          },
          {
            "Report Type": "Dashboard",
            Metric: "Daily Sales Revenue",
            Value: dashboardData.dailySales?.revenue || 0,
            Period: selectedPeriod,
            Branch: selectedLocation || "All Branches",
          }
        );
      }

      // Financial analytics
      if (financialData) {
        if (
          financialData.monthlyTrend &&
          Array.isArray(financialData.monthlyTrend)
        ) {
          financialData.monthlyTrend.forEach((trend) => {
            exportDataArray.push({
              "Report Type": "Financial",
              Metric: "Revenue",
              Value: trend.revenue || 0,
              Period: trend.month || "N/A",
              Branch: selectedLocation || "All Branches",
            });
            exportDataArray.push({
              "Report Type": "Financial",
              Metric: "Expenses",
              Value: trend.expenses || 0,
              Period: trend.month || "N/A",
              Branch: selectedLocation || "All Branches",
            });
          });
        }
        if (financialData.revenue?.total) {
          exportDataArray.push({
            "Report Type": "Financial",
            Metric: "Total Revenue",
            Value: financialData.revenue.total,
            Period: selectedPeriod,
            Branch: selectedLocation || "All Branches",
          });
        }
        if (financialData.expenses?.total) {
          exportDataArray.push({
            "Report Type": "Financial",
            Metric: "Total Expenses",
            Value: financialData.expenses.total,
            Period: selectedPeriod,
            Branch: selectedLocation || "All Branches",
          });
        }
      }

      // Inventory Sales Analytics
      if (inventorySalesData) {
        // Use available properties from InventorySalesAnalytics
        const totalStock = inventorySalesData.inventory?.totalStock || 0;
        const totalStockValue =
          inventorySalesData.inventory?.totalStockValue || 0;
        exportDataArray.push({
          "Report Type": "Inventory Sales",
          Metric: "Total Stock",
          Value: totalStock,
          Period: selectedPeriod,
          Branch: selectedLocation || "All Branches",
        });
        exportDataArray.push({
          "Report Type": "Inventory Sales",
          Metric: "Total Stock Value",
          Value: totalStockValue,
          Period: selectedPeriod,
          Branch: selectedLocation || "All Branches",
        });
      }

      // Product Sales Stats
      if (productSalesStats) {
        exportDataArray.push({
          "Report Type": "Product Sales",
          Metric: "Total Sales",
          Value: productSalesStats.totalSales || 0,
          Period: selectedPeriod,
          Branch: selectedLocation || "All Branches",
        });
        exportDataArray.push({
          "Report Type": "Product Sales",
          Metric: "Total Revenue",
          Value: productSalesStats.totalRevenue || 0,
          Period: selectedPeriod,
          Branch: selectedLocation || "All Branches",
        });
        exportDataArray.push({
          "Report Type": "Product Sales",
          Metric: "Average Order Value",
          Value: productSalesStats.averageOrderValue || 0,
          Period: selectedPeriod,
          Branch: selectedLocation || "All Branches",
        });
        exportDataArray.push({
          "Report Type": "Product Sales",
          Metric: "Total Customers",
          Value: productSalesStats.totalCustomers || 0,
          Period: selectedPeriod,
          Branch: selectedLocation || "All Branches",
        });
      }

      // Invoice Stats
      if (invoiceStats) {
        exportDataArray.push({
          "Report Type": "Invoice",
          Metric: "Total Invoices",
          Value: invoiceStats.total_invoices || 0,
          Period: selectedPeriod,
          Branch: selectedLocation || "All Branches",
        });
        exportDataArray.push({
          "Report Type": "Invoice",
          Metric: "Total Revenue",
          Value: invoiceStats.total_revenue || 0,
          Period: selectedPeriod,
          Branch: selectedLocation || "All Branches",
        });
        exportDataArray.push({
          "Report Type": "Invoice",
          Metric: "Unpaid Amount",
          Value: invoiceStats.unpaid_amount || 0,
          Period: selectedPeriod,
          Branch: selectedLocation || "All Branches",
        });
        exportDataArray.push({
          "Report Type": "Invoice",
          Metric: "Overdue Count",
          Value: invoiceStats.overdue_count || 0,
          Period: selectedPeriod,
          Branch: selectedLocation || "All Branches",
        });
      }

      if (exportDataArray.length === 0) {
        toast.error("No data available to export");
        return;
      }

      exportData(exportDataArray, {
        filename: `reports-${selectedPeriod}-${
          selectedLocation || "all-branches"
        }-${new Date().toISOString().split("T")[0]}`,
        format: "csv",
      });

      toast.success("Reports data exported successfully!");
    } catch (error) {
      console.error("Error exporting reports:", error);
      toast.error("Failed to export reports data");
    }
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
            Accounting Reports
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Monitor all financial activities, revenue, expenses, and invoices
          </p>
        </div>
      </div>

      {/* Search and Filters */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <Input
                type="text"
                placeholder="Search reports..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 text-foreground"
              />
            </div>
            <Select
              value={selectedLocation}
              onValueChange={handleLocationChange}
              disabled={branchesLoading}
            >
              <SelectTrigger className="w-full sm:w-[200px] text-foreground">
                <SelectValue placeholder="All Branches" />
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
            <Button variant="outline" className="gap-2" onClick={handleExport}>
              <Download className="h-4 w-4" />
              Export
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Error Messages */}
      {(dashboardError ||
        financialError ||
        inventorySalesError ||
        productSalesStatsError ||
        invoiceStatsError) && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error Loading Reports Data</AlertTitle>
          <AlertDescription>
            <div className="space-y-1 mt-2">
              {dashboardError && <p>• Dashboard Analytics: {dashboardError}</p>}
              {financialError && <p>• Financial Data: {financialError}</p>}
              {inventorySalesError && (
                <p>• Sales Analytics: {inventorySalesError}</p>
              )}
              {productSalesStatsError && (
                <p>• Product Stats: {productSalesStatsError}</p>
              )}
              {invoiceStatsError && <p>• Invoice Stats: {invoiceStatsError}</p>}
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="mt-2"
              onClick={() => {
                clearDashboardError();
                clearFinancialError();
                clearInventorySalesError();
                clearProductSalesStatsError();
                clearInvoiceStatsError();
              }}
            >
              <X className="h-4 w-4 mr-2" />
              Dismiss
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        {/* Total Gadgets */}
        <Card className="bg-gradient-to-br from-amber-500 to-orange-500 text-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-white/90 mb-1">Total Gadgets</p>
                {dashboardLoading ? (
                  <Skeleton className="h-8 w-24 bg-white/20" />
                ) : (
                  <p className="text-3xl font-bold">
                    {dashboardData?.totalStaff?.toLocaleString() || "0"}
                  </p>
                )}
              </div>
              <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
                <Package className="w-6 h-6 text-white" />
              </div>
            </div>
            <div className="flex items-center gap-1 text-sm mt-4">
              <TrendingUp className="w-4 h-4 text-white/90" />
              <span className="text-white/90 font-medium">
                {dashboardData?.dailySales?.count || "0"}%
              </span>
              <span className="text-white/70">past week</span>
            </div>
          </CardContent>
        </Card>

        {/* Total Sales */}
        <Card className="bg-gradient-to-br from-emerald-500 to-green-500 text-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-white/90 mb-1">Total Sales</p>
                {financialLoading ? (
                  <Skeleton className="h-8 w-32 bg-white/20" />
                ) : (
                  <p className="text-3xl font-bold">
                    {formatCurrency(financialData?.revenue?.total || 0)}
                  </p>
                )}
              </div>
              <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-white" />
              </div>
            </div>
            <div className="flex items-center gap-1 text-sm mt-4">
              <TrendingUp className="w-4 h-4 text-white/90" />
              <span className="text-white/90 font-medium">
                {financialData?.revenue?.salesCount || "0"}%
              </span>
              <span className="text-white/70">from yesterday</span>
            </div>
          </CardContent>
        </Card>

        {/* Vendor Orders */}
        <Card className="bg-gradient-to-br from-blue-500 to-cyan-500 text-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-white/90 mb-1">Vendor Orders</p>
                {dashboardLoading ? (
                  <Skeleton className="h-8 w-24 bg-white/20" />
                ) : (
                  <p className="text-3xl font-bold">
                    {dashboardData?.dailyTransfers?.count?.toLocaleString() ||
                      "0"}
                  </p>
                )}
              </div>
              <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
                <ShoppingCart className="w-6 h-6 text-white" />
              </div>
            </div>
            <div className="flex items-center gap-1 text-sm mt-4">
              <TrendingUp className="w-4 h-4 text-white/90" />
              <span className="text-white/90 font-medium">
                {dashboardData?.dailyTransfers?.quantity || "0"}%
              </span>
              <span className="text-white/70">than previous day</span>
            </div>
          </CardContent>
        </Card>

        {/* Stock Alert */}
        <Card className="bg-gradient-to-br from-rose-500 to-pink-500 text-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-white/90 mb-1">Stock Alert</p>
                {inventorySalesLoading ? (
                  <Skeleton className="h-8 w-24 bg-white/20" />
                ) : (
                  <p className="text-3xl font-bold">
                    {inventorySalesData?.inventory?.lowStockAlert?.count || "0"}
                  </p>
                )}
              </div>
              <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-white" />
              </div>
            </div>
            <div className="flex items-center gap-1 text-sm mt-4">
              <TrendingDown className="w-4 h-4 text-white/90" />
              <span className="text-white/90 font-medium">
                {inventorySalesData?.inventory?.lowStockAlert?.products
                  ?.length || "0"}
                %
              </span>
              <span className="text-white/70">than previous day</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Sales Details Chart */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <CardTitle className="text-lg font-semibold text-foreground mb-1">
                Sales Details
              </CardTitle>
              <CardDescription>
                Track sales performance over time
              </CardDescription>
            </div>
            <Select
              value={selectedPeriod}
              onValueChange={(value) =>
                setSelectedPeriod(value as "daily" | "weekly" | "monthly")
              }
            >
              <SelectTrigger className="w-[140px] text-foreground">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="daily">Daily</SelectItem>
                <SelectItem value="weekly">Weekly</SelectItem>
                <SelectItem value="monthly">Monthly</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="h-80">
            {inventorySalesLoading ? (
              <Skeleton className="h-full w-full" />
            ) : salesData.length > 0 ? (
              <ChartContainer
                config={salesChartConfig}
                className="h-full w-full"
              >
                <LineChart data={salesData}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    className="stroke-border"
                    vertical={false}
                  />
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
                    tickFormatter={(value: number) => `${value}`}
                  />
                  <ChartTooltip
                    content={<ChartTooltipContent />}
                    formatter={(value: unknown) => [`${value}`, "Sales"]}
                  />
                  <Line
                    type="monotone"
                    dataKey="value"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    dot={{ fill: "#3b82f6", strokeWidth: 2, r: 4 }}
                    activeDot={{ r: 6, fill: "#3b82f6" }}
                  />
                </LineChart>
              </ChartContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-muted-foreground">
                <div className="text-center">
                  <p className="text-lg font-medium mb-2">
                    No Sales Data Available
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

      {/* Bottom Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Overdue Invoices */}
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <CardTitle className="text-lg font-semibold text-foreground mb-1">
                  Overdue Invoices
                </CardTitle>
                <CardDescription>
                  Track unpaid and overdue invoices
                </CardDescription>
              </div>
              <Button asChild variant="outline" size="sm" className="gap-2">
                <Link href="/dashboard/accounting/transaction/new-invoice">
                  <Plus className="w-4 h-4" />
                  New Invoice
                </Link>
              </Button>
            </div>

            {invoiceStatsLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-8 w-32" />
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <p className="text-sm text-muted-foreground mb-2">
                    Total unpaid invoice
                  </p>
                  <div className="w-full bg-muted rounded-full h-2 mb-2">
                    <div
                      className="bg-red-500 h-2 rounded-full transition-all"
                      style={{
                        width: `${
                          ((invoiceStats?.overdue_count || 0) /
                            (invoiceStats?.total_invoices || 1)) *
                          100
                        }%`,
                      }}
                    ></div>
                  </div>
                </div>

                <div>
                  <p className="text-sm font-medium text-red-500">
                    Total overdue
                  </p>
                  <p className="text-xl font-semibold text-foreground">
                    {formatCurrency(invoiceStats?.totalUnpaidAmount || 0)}
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Best Selling Category */}
        <Card>
          <CardContent className="p-6">
            <div className="mb-6">
              <CardTitle className="text-lg font-semibold text-foreground mb-1">
                Best Selling Products
              </CardTitle>
              <CardDescription>
                Top performing products by revenue
              </CardDescription>
            </div>

            {productSalesStatsLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : productSalesStats?.topSellingProducts &&
              productSalesStats.topSellingProducts.length > 0 ? (
              <div className="space-y-4">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="px-6">Product</TableHead>
                      <TableHead className="px-6 text-right">Revenue</TableHead>
                      <TableHead className="px-6 text-right">
                        Quantity
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {productSalesStats.topSellingProducts
                      .slice(0, 3)
                      .map((product) => (
                        <TableRow key={product.product_id}>
                          <TableCell className="px-6 font-medium">
                            {product.product_name}
                          </TableCell>
                          <TableCell className="px-6 text-right">
                            {formatCurrency(product.revenue)}
                          </TableCell>
                          <TableCell className="px-6 text-right">
                            <span className="text-green-600 dark:text-green-400 font-medium">
                              {product.quantity_sold}
                            </span>
                          </TableCell>
                        </TableRow>
                      ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <p className="text-sm">No product data available</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Profit & Revenue Chart */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <CardTitle className="text-lg font-semibold text-foreground mb-1">
                Profit & Revenue
              </CardTitle>
              <CardDescription>Financial overview by branch</CardDescription>
            </div>
            <Select
              value={selectedLocation}
              onValueChange={handleLocationChange}
              disabled={branchesLoading}
            >
              <SelectTrigger className="w-[180px] text-foreground">
                <SelectValue placeholder="All Branches" />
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
          </div>

          <div className="h-64">
            {financialLoading ? (
              <Skeleton className="h-full w-full" />
            ) : profitRevenueData.length > 0 ? (
              <ChartContainer
                config={profitRevenueChartConfig}
                className="h-full w-full"
              >
                <LineChart data={profitRevenueData}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    className="stroke-border"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="month"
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
                      `₦${(value / 1000).toFixed(0)}k`
                    }
                  />
                  <ChartTooltip
                    content={<ChartTooltipContent />}
                    formatter={(value: unknown) => [
                      formatCurrency(value as number),
                      "",
                    ]}
                  />
                  <ChartLegend />
                  <Line
                    type="monotone"
                    dataKey="revenue"
                    stroke="#f59e0b"
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 5 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="profit"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 5 }}
                  />
                </LineChart>
              </ChartContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-muted-foreground">
                <div className="text-center">
                  <p className="text-sm font-medium mb-1">
                    No Financial Data Available
                  </p>
                  <p className="text-xs">Select a branch to view data</p>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Dashboard;
