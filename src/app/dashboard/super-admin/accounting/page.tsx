"use client";

import React, { useState } from "react";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { LineChart, Line, XAxis, YAxis, CartesianGrid } from "recharts";
import {
  ChevronDown,
  TrendingUp,
  TrendingDown,
  CreditCard,
  BarChart3,
  FileText,
} from "lucide-react";
import { useFinancialAnalytics } from "../hooks/useAnalytics";
import { useVendors } from "../hooks/useVendors";
import { useUnpaidInvoices } from "../hooks/useInvoices";
import { useTransferRequests } from "../hooks/useProductTransfers";
import { branchesApi } from "../../../../api/branchesApi";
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
  percentage: string;
  trend: "up" | "down";
  icon: React.ReactNode;
  bgColor: string;
}

const MetricCard = ({
  title,
  amount,
  percentage,
  trend,
  icon,
  bgColor,
}: MetricCardProps) => (
  <div className="bg-white p-6 rounded-lg card-shadow border border-gray-200">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm text-gray-600 mb-1">{title}</p>
        <p className="text-2xl font-bold text-gray-900">{amount}</p>
      </div>
      <div
        className={`w-12 h-12 ${bgColor} rounded-lg flex items-center justify-center`}
      >
        {icon}
      </div>
    </div>
    <div className="mt-4 flex items-center">
      {trend === "up" ? (
        <TrendingUp className="w-4 h-4 mr-1 text-green-500" />
      ) : (
        <TrendingDown className="w-4 h-4 mr-1 text-red-500" />
      )}
      <span
        className={`text-sm font-medium ${
          trend === "up" ? "text-green-500" : "text-red-500"
        }`}
      >
        {percentage}
      </span>
    </div>
  </div>
);

interface StatusBadgeProps {
  status: string;
}

const StatusBadge = ({ status }: StatusBadgeProps) => {
  const getStatusStyles = (status: string) => {
    switch (status.toLowerCase()) {
      case "approved":
        return "bg-green-100 text-green-800";
      case "denied":
        return "bg-red-100 text-red-800";
      case "pending":
        return "bg-yellow-100 text-yellow-800";
      case "paid":
        return "bg-green-100 text-green-800";
      case "owing":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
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
  const selectedBranch = useBranchStore((state) => state.selectedBranch);

  // User authentication
  const { user, isLoading: userLoading } = useAuth();

  // API hooks
  const {
    data: financialData,
    loading: financialLoading,
    error: financialError,
  } = useFinancialAnalytics({
    branch: selectedBranch !== "All Branches" ? selectedBranch : undefined,
    period: "month",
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

  // Branches state management
  const [branches, setBranches] = useState<
    { _id: string; name: string; address: string; state: string }[]
  >([]);
  const [branchesLoading, setBranchesLoading] = useState(true);
  const [, setBranchesError] = useState<string | null>(null);

  // Fetch branches - using useCallback to prevent unnecessary re-renders
  const fetchBranches = React.useCallback(async () => {
    try {
      setBranchesLoading(true);
      setBranchesError(null);
      const response = await branchesApi.getBranches();
      if (response.data.branches) {
        setBranches(response.data.branches);
      } else {
        setBranchesError("Failed to fetch branches");
      }
    } catch (err: unknown) {
      setBranchesError(
        (err as { message?: string }).message || "Failed to fetch branches"
      );
    } finally {
      setBranchesLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchBranches();
  }, [fetchBranches]);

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
  const chartData =
    financialData?.monthlyTrend?.map(
      (trend: { month: string; revenue: number; expenses: number }) => ({
        day: new Date(trend.month).toLocaleDateString("en-US", {
          weekday: "short",
        }),
        Sales: Math.round(trend.revenue / 1000), // Convert to thousands
        Expenses: Math.round(trend.expenses / 1000), // Convert to thousands
      })
    ) || salesData; // Fallback to sample data if no real data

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
          <h1 className="text-2xl font-bold text-gray-900 font-nunito-sans">
            {userLoading ? (
              <div className="animate-pulse bg-gray-200 h-8 w-48 rounded"></div>
            ) : (
              `Hello ${user?.name || "User"}`
            )}
          </h1>
          <p className="text-gray-600 font-semibold">
            Here is an overview of Mickkystore&apos;s accounting data
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard
          title="Total Sales"
          amount={
            financialLoading
              ? "Loading..."
              : formatCurrency(financialData?.revenue?.total || 0)
          }
          percentage="1.8%"
          trend="up"
          bgColor="bg-green-100"
          icon={<TrendingUp className="w-6 h-6 text-green-600" />}
        />
        <MetricCard
          title="Expenses"
          amount={
            financialLoading
              ? "Loading..."
              : formatCurrency(financialData?.expenses?.total || 0)
          }
          percentage="4.3%"
          trend="down"
          bgColor="bg-red-100"
          icon={<CreditCard className="w-6 h-6 text-red-600" />}
        />
        <MetricCard
          title="Profit/Loss"
          amount={
            financialLoading
              ? "Loading..."
              : formatCurrency(financialData?.profitLoss?.amount || 0)
          }
          percentage="4.3%"
          trend={financialData?.profitLoss?.isProfit ? "up" : "down"}
          bgColor="bg-blue-100"
          icon={<BarChart3 className="w-6 h-6 text-blue-600" />}
        />
        <MetricCard
          title="Unpaid invoice"
          amount={unpaidLoading ? "Loading..." : formatCurrency(unpaidAmount)}
          percentage="8.3%"
          trend="down"
          bgColor="bg-yellow-100"
          icon={<FileText className="w-6 h-6 text-yellow-600" />}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sales & Expenses Chart */}
        <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-gray-900 font-inter">
              Sales & Expenses
            </h2>
            <div className="flex items-center space-x-4">
              <button className="flex items-center space-x-1 text-sm text-gray-600 border border-gray-300 px-3 py-1 rounded">
                <span>Export</span>
                <ChevronDown className="w-4 h-4" />
              </button>
              <button className="flex items-center space-x-1 text-sm text-gray-600 border border-gray-300 px-3 py-1 rounded">
                <span>Monthly</span>
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="h-auto">
            {financialLoading ? (
              <div className="flex items-center justify-center h-full">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-pink-500 mx-auto mb-4"></div>
                  <p className="text-gray-600">Loading chart data...</p>
                </div>
              </div>
            ) : financialError ? (
              <div className="flex items-center justify-center h-full">
                <div className="text-center text-red-500">
                  <p>Error loading chart data: {financialError}</p>
                </div>
              </div>
            ) : (
              <ChartContainer config={chartConfig} className="h-full w-full">
                <LineChart data={chartData}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#f3f4f6"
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
                    tick={{ fontSize: 12, fill: "#6B7280" }}
                    tickFormatter={(value: number) => `${value}k`}
                  />
                  <ChartTooltip
                    content={<ChartTooltipContent />}
                    cursor={{ stroke: "#e5e7eb", strokeWidth: 1 }}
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
                <span className="text-sm text-gray-600">
                  {chartConfig.Sales.label}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div
                  className="h-3 w-11 shrink-0 rounded-full"
                  style={{ backgroundColor: chartConfig.Expenses.color }}
                />
                <span className="text-sm text-gray-600">
                  {chartConfig.Expenses.label}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Stock Transfer */}
        <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-gray-900 font-inter">
              Stock Transfer
            </h2>
            <div className="flex items-center space-x-4">
              <button className="flex items-center space-x-1 text-sm text-gray-600 border border-gray-300 px-3 py-1 rounded">
                <span>Export</span>
                <ChevronDown className="w-4 h-4" />
              </button>
              <button className="flex items-center space-x-1 text-sm text-gray-600 border border-gray-300 px-3 py-1 rounded">
                <span>Monthly</span>
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>
          </div>
          <Table>
            <TableHeader className="bg-gray-50 p-2 font-archivo">
              <TableRow>
                <TableHead className="text-left text-sm font-medium text-gray-600">
                  Name
                </TableHead>
                <TableHead className="text-left text-sm font-medium text-gray-600">
                  Date
                </TableHead>
                <TableHead className="text-left text-sm font-medium text-gray-600">
                  From
                </TableHead>
                <TableHead className="text-left text-sm font-medium text-gray-600">
                  To
                </TableHead>
                <TableHead className="text-left text-sm font-medium text-gray-600">
                  Status
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {transfersLoading ? (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="py-8 text-center text-gray-500"
                  >
                    <div className="flex flex-col items-center justify-center">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-pink-500 mb-2"></div>
                      <span>Loading transfers...</span>
                    </div>
                  </TableCell>
                </TableRow>
              ) : transfersError ? (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="py-8 text-center text-red-500"
                  >
                    Error loading transfers: {transfersError}
                  </TableCell>
                </TableRow>
              ) : transfers.length > 0 ? (
                transfers.map((transfer) => (
                  <TableRow key={transfer._id} className="!py-4">
                    <TableCell className="text-sm text-gray-900 !py-4">
                      {transfer.created_by?.name || "Unknown"}
                    </TableCell>
                    <TableCell className="text-sm text-gray-600 !py-4">
                      {transfer.created_at
                        ? formatDate(transfer.created_at)
                        : "N/A"}
                    </TableCell>
                    <TableCell className="text-sm text-gray-600 !py-4">
                      {transfer.transfer_from?.name || "Unknown"}
                    </TableCell>
                    <TableCell className="text-sm text-gray-600 !py-4">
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
                    className="py-8 text-center text-gray-500"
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
      <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-gray-900 font-inter">
            Vendor & supplier
          </h2>
          <div className="flex items-center space-x-4">
            <button className="flex items-center space-x-1 text-sm text-gray-600 border border-gray-300 px-3 py-1 rounded">
              <span>Export</span>
              <ChevronDown className="w-4 h-4" />
            </button>
            <button className="flex items-center space-x-1 text-sm text-gray-600 border border-gray-300 px-3 py-1 rounded">
              <span>Monthly</span>
              <ChevronDown className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <Table className="">
            <TableHeader className="bg-gray-50 p-2 font-archivo">
              <TableRow>
                <TableHead className="text-left text-sm font-medium text-gray-600 ">
                  Name
                </TableHead>
                <TableHead className="text-left text-sm font-medium text-gray-600 ">
                  Date
                </TableHead>
                <TableHead className="text-left text-sm font-medium text-gray-600 ">
                  Item
                </TableHead>
                <TableHead className="text-left text-sm font-medium text-gray-600 ">
                  Price
                </TableHead>
                <TableHead className="text-left text-sm font-medium text-gray-600 ">
                  Imel/Sku
                </TableHead>
                <TableHead className="text-left text-sm font-medium text-gray-600 ">
                  Status
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {vendorsLoading ? (
                <TableRow>
                  <td colSpan={6} className="py-8 text-center text-gray-500">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-pink-500 mx-auto mb-2"></div>
                    Loading vendors...
                  </td>
                </TableRow>
              ) : vendorsError ? (
                <TableRow>
                  <td colSpan={6} className="py-8 text-center text-red-500">
                    Error loading vendors: {vendorsError}
                  </td>
                </TableRow>
              ) : vendors.length > 0 ? (
                vendors.map((vendor) => (
                  <TableRow
                    key={vendor._id}
                    className="border-b border-gray-100"
                  >
                    <TableCell className="py-3 text-sm text-gray-900">
                      {vendor.name}
                    </TableCell>
                    <TableCell className="py-3 text-sm text-gray-600">
                      {formatDate(vendor.createdAt)}
                    </TableCell>
                    <TableCell className="py-3 text-sm text-gray-600">
                      {vendor.products.join(", ")}
                    </TableCell>
                    <TableCell className="py-3 text-sm text-gray-600">
                      {formatCurrency(vendor.buying_price)}
                    </TableCell>
                    <TableCell className="py-3 text-sm text-gray-600">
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
                  <td colSpan={6} className="py-8 text-center text-gray-500">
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
