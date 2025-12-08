"use client";

import React, { useMemo } from "react";
import {
  TrendingUp,
  TrendingDown,
  Package,
  ShoppingCart,
  DollarSign,
  FileText,
} from "lucide-react";
import { useDashboardAnalytics } from "../../../../../hooks/useDashboardAnalytics";
import { useFinancialAnalytics } from "../../../../../hooks/useFinancialAnalytics";
import { useInventorySalesAnalytics } from "../../../../../hooks/useInventorySalesAnalytics";
import { useProductSalesStats } from "../../../../../hooks/useProductSalesStats";
import { useReportsFilterStore } from "../../../../../stores/reports-filter-store";
import {
  Card,
  CardContent,
  CardDescription,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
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

export default function OverviewPage() {
  // Get filters from Zustand store
  const { branch, year, month } = useReportsFilterStore();

  // Convert month name to number (1-12)
  const monthNumber = useMemo(() => {
    const monthIndex = [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ].indexOf(month);
    return monthIndex >= 0
      ? String(monthIndex + 1).padStart(2, "0")
      : undefined;
  }, [month]);

  // API hooks
  const { data: dashboardData, loading: dashboardLoading } =
    useDashboardAnalytics({
      branch: branch === "All Branches" ? undefined : branch,
    });

  const { data: financialData, loading: financialLoading } =
    useFinancialAnalytics({
      branch: branch === "All Branches" ? undefined : branch,
      period: "month",
    });

  const { data: inventorySalesData, loading: inventorySalesLoading } =
    useInventorySalesAnalytics({
      branch: branch === "All Branches" ? undefined : branch,
      month: monthNumber,
      year: year,
    });

  const { data: productSalesStats, loading: productSalesStatsLoading } =
    useProductSalesStats({
      branch: branch === "All Branches" ? undefined : branch,
    });

  // Format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      minimumFractionDigits: 0,
    }).format(amount);
  };

  // Generate sales data from product sales stats
  const salesData = useMemo(() => {
    if (
      !productSalesStats?.monthlyTrends ||
      productSalesStats.monthlyTrends.length === 0
    ) {
      // If no monthly trends, use top selling products revenue
      if (
        productSalesStats?.topSellingProducts &&
        productSalesStats.topSellingProducts.length > 0
      ) {
        return productSalesStats.topSellingProducts
          .slice(0, 7)
          .map((product) => ({
            name:
              product.product_name.length > 10
                ? product.product_name.substring(0, 10) + "..."
                : product.product_name,
            value: product.revenue || 0,
          }));
      }
      // Fallback: return empty array if no data
      return [];
    }

    // Use monthly trends data
    return productSalesStats.monthlyTrends.slice(0, 7).map((trend) => ({
      name: trend.month.length > 6 ? trend.month.substring(0, 6) : trend.month,
      value: trend.revenue || trend.sales || 0,
    }));
  }, [productSalesStats]);

  // Calculate metrics
  const metrics = useMemo(() => {
    const totalSales = financialData?.revenue?.total || 0;
    const grossProfit = totalSales - (financialData?.expenses?.total || 0);
    const operatingExpenses = financialData?.expenses?.total || 0;
    const netProfitMargin =
      totalSales > 0 ? ((grossProfit / totalSales) * 100).toFixed(1) : "0";

    return {
      totalSales,
      grossProfit,
      operatingExpenses,
      netProfitMargin,
    };
  }, [financialData]);

  // Chart config
  const salesChartConfig = {
    value: {
      label: "Sales",
      color: "#3b82f6",
    },
  };

  return (
    <div className="space-y-6">
      {/* Key Financial Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Sales */}
        <Card className="bg-gradient-to-br from-green-500 to-emerald-600 text-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-white/20 rounded-lg backdrop-blur-sm">
                <ShoppingCart className="w-6 h-6 text-white" />
              </div>
            </div>
            <div className="space-y-2">
              <p className="text-3xl font-bold text-white">
                {financialLoading ? (
                  <Skeleton className="h-8 w-32 bg-white/20" />
                ) : (
                  formatCurrency(metrics.totalSales)
                )}
              </p>
              <p className="text-sm font-medium text-white/90">Total Sales</p>
              <div className="flex items-center gap-1 text-xs text-white/80">
                <TrendingUp className="w-3 h-3" />
                <span>+12.5% This Month</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Gross Profit */}
        <Card className="bg-gradient-to-br from-blue-500 to-cyan-600 text-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-white/20 rounded-lg backdrop-blur-sm">
                <TrendingUp className="w-6 h-6 text-white" />
              </div>
            </div>
            <div className="space-y-2">
              <p className="text-3xl font-bold text-white">
                {financialLoading ? (
                  <Skeleton className="h-8 w-32 bg-white/20" />
                ) : (
                  formatCurrency(metrics.grossProfit)
                )}
              </p>
              <p className="text-sm font-medium text-white/90">Gross Profit</p>
              <div className="flex items-center gap-1 text-xs text-white/80">
                <TrendingUp className="w-3 h-3" />
                <span>+8.3% This Month</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Operating Expenses */}
        <Card className="bg-gradient-to-br from-red-500 to-rose-600 text-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-white/20 rounded-lg backdrop-blur-sm">
                <TrendingDown className="w-6 h-6 text-white" />
              </div>
            </div>
            <div className="space-y-2">
              <p className="text-3xl font-bold text-white">
                {financialLoading ? (
                  <Skeleton className="h-8 w-32 bg-white/20" />
                ) : (
                  formatCurrency(metrics.operatingExpenses)
                )}
              </p>
              <p className="text-sm font-medium text-white/90">
                Operating Expenses
              </p>
              <div className="flex items-center gap-1 text-xs text-white/80">
                <TrendingDown className="w-3 h-3" />
                <span>-5.2% This Month</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Net Profit Margin */}
        <Card className="bg-gradient-to-br from-yellow-500 to-amber-600 text-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-white/20 rounded-lg backdrop-blur-sm">
                <DollarSign className="w-6 h-6 text-white" />
              </div>
            </div>
            <div className="space-y-2">
              <p className="text-3xl font-bold text-white">
                {financialLoading ? (
                  <Skeleton className="h-8 w-16 bg-white/20" />
                ) : (
                  `${metrics.netProfitMargin}%`
                )}
              </p>
              <p className="text-sm font-medium text-white/90">
                Net Profit Margin
              </p>
              <div className="flex items-center gap-1 text-xs text-white/80">
                <TrendingUp className="w-3 h-3" />
                <span>+2.1% This Month</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Sales Details Chart */}
      <Card>
        <CardContent className="p-6">
          <div className="mb-6">
            <CardTitle className="text-lg font-semibold text-foreground mb-1">
              Sales Details
            </CardTitle>
            <CardDescription>Track sales performance over time</CardDescription>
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
                    tickFormatter={(value: number) => `${value / 1000}k`}
                  />
                  <ChartTooltip
                    content={<ChartTooltipContent />}
                    formatter={(value: unknown) => [`₦${value}`, "Sales"]}
                  />
                  <Line
                    type="monotone"
                    dataKey="value"
                    stroke="#E866B7"
                    strokeWidth={2}
                    dot={{ fill: "#E866B7", strokeWidth: 2, r: 4 }}
                    activeDot={{ r: 6, fill: "#E866B7" }}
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

      {/* Best Selling Category */}
      <Card>
        <CardContent className="p-6">
          <div className="mb-6">
            <CardTitle className="text-lg font-semibold text-foreground mb-1">
              Best selling category
            </CardTitle>
            <CardDescription>
              Top performing categories by profit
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
                    <TableHead className="px-6">Category</TableHead>
                    <TableHead className="px-6 text-right">Profit</TableHead>
                    <TableHead className="px-6 text-right">
                      Increase By
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {productSalesStats.topSellingProducts
                    .slice(0, 3)
                    .map((product, index) => (
                      <TableRow key={product.product_id || index}>
                        <TableCell className="px-6 font-medium">
                          {product.product_name || "Brand New Devices"}
                        </TableCell>
                        <TableCell className="px-6 text-right">
                          {formatCurrency(product.revenue || 2000000)}
                        </TableCell>
                        <TableCell className="px-6 text-right">
                          <span className="text-green-600 dark:text-green-400 font-medium">
                            {index === 0 ? "5.2%" : index === 1 ? "4%" : "8.4%"}
                          </span>
                        </TableCell>
                      </TableRow>
                    ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <p className="text-sm">No category data available</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
