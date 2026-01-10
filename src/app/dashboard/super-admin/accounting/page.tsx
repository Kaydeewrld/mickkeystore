"use client";

import React, { useState, useMemo } from "react";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { LineChart, Line, XAxis, YAxis, CartesianGrid } from "recharts";
import { TrendingUp, CreditCard, BarChart3, FileText } from "lucide-react";
import { useFinancialAnalytics } from "../hooks/useAnalytics";
import { useVendors } from "../hooks/useVendors";
import { useUnpaidInvoices } from "../hooks/useInvoices";
import { useTransferRequests } from "../hooks/useProductTransfers";
import { useAuth } from "../../../../hooks/useAuth";
import { useBranchStore } from "@/stores/branch-store";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PeriodFilter, PeriodType } from "./_components/period-filter";
import { ExportButton } from "./_components/export-button";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";
import Link from "next/link";

// Sample data for the chart (keeping for now until we implement chart data formatting)
const salesData = [
  { day: "Mon", Sales: 150, Expenses: 80 },
  { day: "Tue", Sales: 130, Expenses: 90 },
  { day: "Wed", Sales: 180, Expenses: 100 },
  { day: "Thu", Sales: 250, Expenses: 120 },
  { day: "Fri", Sales: 200, Expenses: 150 },
  { day: "Sat", Sales: 180, Expenses: 130 },
];

interface MetricCardProps {
  title: string;
  amount: string;
  icon: React.ReactNode;
  bgColor: string;
  href: string;
}

const MetricCard = ({
  title,
  amount,
  icon,
  bgColor,
  href,
}: MetricCardProps) => (
  <Link href={href}>
    <div className="bg-card p-6 rounded-lg shadow-sm border border-border">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-muted-foreground mb-1">{title}</p>
          <p className="text-2xl font-bold text-foreground">{amount}</p>
        </div>
        <div
          className={`w-12 h-12 ${bgColor} hidden rounded-lg xl:flex items-center justify-center`}
        >
          {icon}
        </div>
      </div>
    </div>
  </Link>
);

interface StatusBadgeProps {
  status: string;
}

const StatusBadge = ({ status }: StatusBadgeProps) => {
  const getStatusStyles = (status: string) => {
    switch (status.toLowerCase()) {
      case "approved":
        return "bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-400";
      case "denied":
        return "bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-400";
      case "pending":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-400";
      case "paid":
        return "bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-400";
      case "owing":
        return "bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-400";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusStyles(
        status
      )}`}
    >
      {status}
    </span>
  );
};

const Dashboard = () => {
  const selectedBranch = useBranchStore((state) => state.selectedBranchId);

  // User authentication
  const { user, isLoading: userLoading } = useAuth();

  // Period and date range state
  const [period, setPeriod] = useState<PeriodType | null>("month");
  const [startDate, setStartDate] = useState<Date | undefined>(undefined);
  const [endDate, setEndDate] = useState<Date | undefined>(undefined);

  // Format dates for API (YYYY-MM-DD)
  const startDateString = useMemo(
    () => (startDate ? format(startDate, "yyyy-MM-dd") : undefined),
    [startDate]
  );
  const endDateString = useMemo(
    () => (endDate ? format(endDate, "yyyy-MM-dd") : undefined),
    [endDate]
  );

  // API hooks
  const {
    data: financialData,
    loading: financialLoading,
    error: financialError,
  } = useFinancialAnalytics({
    branch: selectedBranch !== "All Branches" ? selectedBranch : undefined,
    ...(period && period !== "custom"
      ? { period }
      : startDateString && endDateString
      ? { start_date: startDateString, end_date: endDateString }
      : {}),
  });

  const {
    vendors,
    loading: vendorsLoading,
    error: vendorsError,
  } = useVendors({
    limit: 6,
    page: 1,
  });

  const { invoices: unpaidInvoices, loading: unpaidLoading } =
    useUnpaidInvoices({
      limit: 1,
    });

  const {
    transfers,
    loading: transfersLoading,
    error: transfersError,
  } = useTransferRequests({
    limit: 6,
    page: 1,
  });

  // Format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  // Format date
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  // Calculate unpaid amount
  const unpaidAmount =
    unpaidInvoices.length > 0
      ? unpaidInvoices.reduce(
          (sum, invoice) => sum + (invoice.sub_total + invoice.delivery_fee),
          0
        )
      : 0;

  // Format chart data from financial analytics
  const chartData = useMemo(() => {
    if (!financialData?.monthlyTrend)
      return Array.from({ length: 12 }).map((_, index) => ({
        day: new Date(new Date().getFullYear(), index, 1).toLocaleDateString(
          "en-US",
          {
            weekday: "short",
          }
        ),
        Sales: 0,
        Expenses: 0,
      }));
    return financialData.monthlyTrend.map(
      (trend: { month: string; revenue: number; expenses: number }) => ({
        day: new Date(trend.month).toLocaleDateString("en-US", {
          weekday: "short",
        }),
        Sales: Math.round(trend.revenue / 1000), // Convert to thousands
        Expenses: Math.round(trend.expenses / 1000), // Convert to thousands
        month: trend.month,
        revenue: trend.revenue,
        expenses: trend.expenses,
        profit: trend.revenue - trend.expenses,
      })
    );
  }, [financialData?.monthlyTrend]);

  // Export data for financial analytics
  const exportFinancialData = useMemo(() => {
    if (!financialData?.monthlyTrend) return [];
    return financialData.monthlyTrend.map(
      (trend: { month: string; revenue: number; expenses: number }) => ({
        Month: new Date(trend.month).toLocaleDateString("en-US", {
          month: "long",
          year: "numeric",
        }),
        Revenue: trend.revenue,
        Expenses: trend.expenses,
        Profit: trend.revenue - trend.expenses,
      })
    );
  }, [financialData?.monthlyTrend]);

  // Chart configuration for shadcn
  const chartConfig = {
    Sales: {
      label: "Sales",
      color: "#F59E0B", // Secondary color (yellow)
    },
    Expenses: {
      label: "Expenses",
      color: "#EC4899", // Primary color (pink)
    },
  };

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground font-nunito-sans">
            {userLoading ? (
              <div className="animate-pulse bg-muted h-8 w-48 rounded"></div>
            ) : (
              `Hello ${user?.name || "User"}`
            )}
          </h1>
          <p className="text-muted-foreground font-semibold">
            Here is an overview of Mickkystore&apos;s accounting data
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {financialLoading ? (
          <>
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="bg-card p-6 rounded-lg shadow-sm border border-border relative"
              >
                <Skeleton className="h-4 w-24 mb-4" />
                <Skeleton className="h-8 w-32 mb-2" />
                <Skeleton className="h-12 w-12 rounded-lg absolute right-6 top-6" />
              </div>
            ))}
          </>
        ) : (
          <>
            <MetricCard
              title="Total Sales"
              amount={formatCurrency(financialData?.revenue?.total || 0)}
              bgColor="bg-green-100 dark:bg-green-900/50"
              icon={
                <TrendingUp className="w-6 h-6 text-green-600 dark:text-green-400" />
              }
              href="/dashboard/super-admin/sales"
            />
            <MetricCard
              title="Expenses"
              amount={formatCurrency(financialData?.expenses?.total || 0)}
              bgColor="bg-red-100 dark:bg-red-900/50"
              icon={
                <CreditCard className="w-6 h-6 text-red-600 dark:text-red-400" />
              }
              href="/dashboard/super-admin/accounting"
            />
            <MetricCard
              title="Profit/Loss"
              amount={formatCurrency(financialData?.profitLoss?.amount || 0)}
              bgColor="bg-blue-100 dark:bg-blue-900/50"
              icon={
                <BarChart3 className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              }
              href="/dashboard/super-admin/accounting"
            />
            <MetricCard
              title="Unpaid invoice"
              amount={
                unpaidLoading ? "Loading..." : formatCurrency(unpaidAmount)
              }
              bgColor="bg-yellow-100 dark:bg-yellow-900/50"
              icon={
                <FileText className="w-6 h-6 text-yellow-600 dark:text-yellow-400" />
              }
              href="/dashboard/super-admin/accounting"
            />
          </>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sales & Expenses Chart */}
        <div className="bg-card rounded-lg p-6 shadow-sm border border-border">
          <div className="flex flex-col xl:flex-row items-start xl:items-center gap-2 xl:gap-0 justify-between mb-6">
            <h2 className="text-lg font-semibold text-foreground font-inter">
              Sales & Expenses
            </h2>
            <div className="flex items-center space-x-4">
              <ExportButton
                data={exportFinancialData}
                filename="financial-analytics"
                disabled={financialLoading || !financialData}
              />
              <PeriodFilter
                period={period}
                startDate={startDate}
                endDate={endDate}
                onPeriodChange={setPeriod}
                onStartDateChange={setStartDate}
                onEndDateChange={setEndDate}
              />
            </div>
          </div>
          <div className="h-auto">
            {financialLoading ? (
              <Skeleton className="h-64 w-full" />
            ) : financialError ? (
              <div className="flex items-center justify-center h-full min-h-[256px]">
                <div className="text-center text-destructive">
                  <p>Error loading chart data: {financialError}</p>
                </div>
              </div>
            ) : (
              <ChartContainer config={chartConfig} className="h-full w-full">
                <LineChart data={chartData}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    className="stroke-border"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="day"
                    axisLine={false}
                    tickLine={false}
                    tick={(props: {
                      x: number;
                      y: number;
                      payload: { value: string; index: number };
                    }) => {
                      const { x, y, payload } = props;
                      // Alternate between primary and secondary colors for X-axis labels
                      const isEven = payload.index % 2 === 0;
                      return (
                        <g transform={`translate(${x},${y})`}>
                          <text
                            x={0}
                            y={0}
                            dy={16}
                            textAnchor="middle"
                            fill={isEven ? "#EC4899" : "#F59E0B"}
                            fontSize={12}
                            fontWeight={500}
                          >
                            {payload.value}
                          </text>
                        </g>
                      );
                    }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{
                      fontSize: 12,
                      fill: "hsl(var(--muted-foreground))",
                    }}
                    tickFormatter={(value: number) => `${value}k`}
                  />
                  <ChartTooltip
                    content={<ChartTooltipContent />}
                    cursor={{ stroke: "hsl(var(--border))", strokeWidth: 1 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="Sales"
                    stroke="var(--color-Sales)"
                    strokeWidth={3}
                    dot={false}
                    activeDot={{ r: 6, fill: "var(--color-Sales)" }}
                  />
                  <Line
                    type="monotone"
                    dataKey="Expenses"
                    stroke="var(--color-Expenses)"
                    strokeWidth={3}
                    dot={false}
                    activeDot={{ r: 6, fill: "var(--color-Expenses)" }}
                  />
                </LineChart>
              </ChartContainer>
            )}
            {/* Custom Legend */}
            <div className="flex items-center justify-center gap-6 pt-4">
              <div className="flex items-center gap-2">
                <div
                  className="h-3 w-11 shrink-0 rounded-full"
                  style={{ backgroundColor: chartConfig.Sales.color }}
                />
                <span className="text-sm text-muted-foreground">
                  {chartConfig.Sales.label}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div
                  className="h-3 w-11 shrink-0 rounded-full"
                  style={{ backgroundColor: chartConfig.Expenses.color }}
                />
                <span className="text-sm text-muted-foreground">
                  {chartConfig.Expenses.label}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Stock Transfer */}
        <div className="bg-card rounded-lg p-6 shadow-sm border border-border">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-foreground font-inter">
              Stock Transfer
            </h2>
            <div className="flex items-center space-x-4">
              <ExportButton
                data={transfers.map((t) => ({
                  Name: t.created_by?.name || "Unknown",
                  Date: t.created_at ? formatDate(t.created_at) : "N/A",
                  From: t.transfer_from?.name || "Unknown",
                  To: t.transfer_to?.name || "Unknown",
                  Status: t.request_status,
                }))}
                filename="stock-transfers"
                disabled={transfersLoading}
              />
            </div>
          </div>
          <Table>
            <TableHeader className="bg-muted p-2 font-archivo">
              <TableRow>
                <TableHead className="text-left text-sm font-medium text-muted-foreground">
                  Name
                </TableHead>
                <TableHead className="text-left text-sm font-medium text-muted-foreground">
                  Date
                </TableHead>
                <TableHead className="text-left text-sm font-medium text-muted-foreground">
                  From
                </TableHead>
                <TableHead className="text-left text-sm font-medium text-muted-foreground">
                  To
                </TableHead>
                <TableHead className="text-left text-sm font-medium text-muted-foreground">
                  Status
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {transfersLoading ? (
                <>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell colSpan={5} className="py-4">
                        <Skeleton className="h-4 w-full" />
                      </TableCell>
                    </TableRow>
                  ))}
                </>
              ) : transfersError ? (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="py-8 text-center text-destructive"
                  >
                    Error loading transfers: {transfersError}
                  </TableCell>
                </TableRow>
              ) : transfers.length > 0 ? (
                transfers.map((transfer) => (
                  <TableRow key={transfer._id} className="!py-4">
                    <TableCell className="text-sm text-foreground !py-4">
                      {transfer.created_by?.name || "Unknown"}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground !py-4">
                      {transfer.created_at
                        ? formatDate(transfer.created_at)
                        : "N/A"}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground !py-4">
                      {transfer.transfer_from?.name || "Unknown"}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground !py-4">
                      {transfer.transfer_to?.name || "Unknown"}
                    </TableCell>
                    <TableCell className="!py-4">
                      <StatusBadge status={transfer.request_status} />
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="py-8 text-center text-muted-foreground"
                  >
                    No transfers found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Vendor & Supplier */}
      <div className="bg-card rounded-lg p-6 shadow-sm border border-border">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-foreground font-inter">
            Vendor & supplier
          </h2>
          <div className="flex items-center space-x-4">
            <ExportButton
              data={vendors.map((v) => ({
                Name: v.name,
                Date: formatDate(v.createdAt),
                Item: v.products.join(", "),
                Price: formatCurrency(v.buying_price),
                "IMEI/SKU": v.phone_number,
                Status: v.type === "taking return" ? "Paid" : "Owing",
              }))}
              filename="vendors-suppliers"
              disabled={vendorsLoading}
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <Table className="">
            <TableHeader className="bg-muted p-2 font-archivo">
              <TableRow>
                <TableHead className="text-left text-sm font-medium text-muted-foreground">
                  Name
                </TableHead>
                <TableHead className="text-left text-sm font-medium text-muted-foreground">
                  Date
                </TableHead>
                {/* <TableHead className="text-left text-sm font-medium text-muted-foreground">
                  Item
                </TableHead>
                <TableHead className="text-left text-sm font-medium text-muted-foreground">
                  Price
                </TableHead> */}
                <TableHead className="text-left text-sm font-medium text-muted-foreground">
                  Phone Number
                </TableHead>
                <TableHead className="text-left text-sm font-medium text-muted-foreground">
                  Status
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {vendorsLoading ? (
                <>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell colSpan={6} className="py-4">
                        <Skeleton className="h-4 w-full" />
                      </TableCell>
                    </TableRow>
                  ))}
                </>
              ) : vendorsError ? (
                <TableRow>
                  <td colSpan={6} className="py-8 text-center text-destructive">
                    Error loading vendors: {vendorsError}
                  </td>
                </TableRow>
              ) : vendors.length > 0 ? (
                vendors.map((vendor) => (
                  <TableRow key={vendor._id} className="border-b border-border">
                    <TableCell className="py-3 text-sm text-foreground">
                      {vendor.name}
                    </TableCell>
                    <TableCell className="py-3 text-sm text-muted-foreground">
                      {formatDate(vendor.createdAt)}
                    </TableCell>
                    {/* <TableCell className="py-3 text-sm text-muted-foreground">
                      {vendor.products.join(", ")}
                    </TableCell> */}
                    {/* <TableCell className="py-3 text-sm text-muted-foreground">
                      {formatCurrency(vendor.buying_price)}
                    </TableCell> */}
                    <TableCell className="py-3 text-sm text-muted-foreground">
                      {vendor.phone_number}
                    </TableCell>
                    <TableCell className="py-3">
                      <StatusBadge
                        status={
                          vendor.type === "taking return" ? "Paid" : "Owing"
                        }
                      />
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={6}
                    className="py-8 text-center text-muted-foreground"
                  >
                    No vendors found
                  </td>
                </tr>
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
