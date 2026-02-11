"use client";

import React, { useState } from "react";
import { Icon } from "@iconify/react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
} from "recharts";
import {
  useDashboardAnalytics,
  useFinancialAnalytics,
  useBusinessAnalytics,
  formatCurrency,
  formatPercentage,
} from "../hooks/useAnalytics";

interface AnalyticsDashboardProps {
  selectedBranch?: string;
  selectedPeriod?: "week" | "month" | "quarter" | "year";
  selectedYear?: string;
  selectedMonth?: string;
}

interface PieLabelProps {
  name?: string;
  value?: number;
  [key: string]: unknown;
}

const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({
  selectedBranch = "All Branches",
  selectedPeriod = "month",
  selectedYear = new Date().getFullYear().toString(),
  selectedMonth = (new Date().getMonth() + 1).toString(),
}) => {
  const [activeTab, setActiveTab] = useState<
    "overview" | "financial" | "business"
  >("overview");

  // Fetch different analytics data
  const {
    data: dashboardData,
    loading: dashboardLoading,
    error: dashboardError,
  } = useDashboardAnalytics({
    branch: selectedBranch === "All Branches" ? undefined : selectedBranch,
    days: 7,
  });

  const {
    data: financialData,
    loading: financialLoading,
    error: financialError,
  } = useFinancialAnalytics({
    branch: selectedBranch === "All Branches" ? undefined : selectedBranch,
    period: selectedPeriod,
  });

  const {
    data: businessData,
    loading: businessLoading,
    error: businessError,
  } = useBusinessAnalytics({
    branch: selectedBranch === "All Branches" ? undefined : selectedBranch,
    month: selectedMonth,
    year: selectedYear,
  });

  const isLoading = dashboardLoading || financialLoading || businessLoading;
  const hasError = dashboardError || financialError || businessError;

  // Color scheme for charts
  const COLORS = [
    "#E866B7",
    "#FBB906",
    "#10B981",
    "#F59E0B",
    "#8B5CF6",
    "#EF4444",
  ];

  // Overview Tab Content
  const OverviewTab = () => (
    <div className="space-y-6">
      {/* Key Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard
          title="Total Staff"
          value={dashboardData?.totalStaff || 0}
          icon={<Icon icon="mage:users" className="w-6 h-6" />}
          bgColor="bg-blue-100 dark:bg-blue-900/50"
          iconColor="text-blue-600 dark:text-blue-400"
          change="+2 this month"
          changeType="positive"
        />
        <MetricCard
          title="Daily Sales"
          value={formatCurrency(dashboardData?.dailySales.revenue || 0)}
          icon={<Icon icon="mage:trending-up" className="w-6 h-6" />}
          bgColor="bg-green-100 dark:bg-green-900/50"
          iconColor="text-green-600 dark:text-green-400"
          change="+12.5% from yesterday"
          changeType="positive"
        />
        <MetricCard
          title="Transfers"
          value={dashboardData?.dailyTransfers.count || 0}
          icon={<Icon icon="mage:arrow-left-right" className="w-6 h-6" />}
          bgColor="bg-purple-100 dark:bg-purple-900/50"
          iconColor="text-purple-600 dark:text-purple-400"
          change="-4.3% from yesterday"
          changeType="negative"
        />
        <MetricCard
          title="Repairs Completed"
          value={dashboardData?.completedRepairs || 0}
          icon={<Icon icon="mage:check-circle" className="w-6 h-6" />}
          bgColor="bg-orange-100 dark:bg-orange-900/50"
          iconColor="text-orange-600 dark:text-orange-400"
          change="+8.3% this week"
          changeType="positive"
        />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* User Activity Chart */}
        <div className="bg-card rounded-lg p-6 shadow-sm border border-border">
          <h3 className="text-lg font-semibold text-foreground mb-4">
            User Activity Trends
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={dashboardData?.lineGraphData.dailyBreakdown || []}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  className="stroke-border"
                />
                <XAxis
                  dataKey="date"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                  tickFormatter={(value: string) =>
                    new Date(value).toLocaleDateString("en-US", {
                      weekday: "short",
                    })
                  }
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                />
                <Line
                  type="monotone"
                  dataKey="activeUsers"
                  stroke="#E866B7"
                  strokeWidth={3}
                  dot={{ fill: "#E866B7", strokeWidth: 2, r: 4 }}
                />
                <Line
                  type="monotone"
                  dataKey="completedTasks"
                  stroke="#FBB906"
                  strokeWidth={3}
                  dot={{ fill: "#FBB906", strokeWidth: 2, r: 4 }}
                />
                <Line
                  type="monotone"
                  dataKey="internalMessages"
                  stroke="#10B981"
                  strokeWidth={3}
                  dot={{ fill: "#10B981", strokeWidth: 2, r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-card rounded-lg p-6 shadow-sm border border-border">
          <h3 className="text-lg font-semibold text-foreground mb-4">
            Recent Activity
          </h3>
          <div className="space-y-3">
            {dashboardData?.recentActivityLogs
              .slice(0, 5)
              .map((activity, index) => (
                <div key={index} className="flex items-center space-x-3">
                  <div className="w-2 h-2 bg-primary rounded-full"></div>
                  <div className="flex-1">
                    <p className="text-sm text-foreground">
                      <span className="font-medium">
                        {activity.created_by.firstName}{" "}
                        {activity.created_by.lastName}
                      </span>
                      <span className="text-muted-foreground">
                        {" "}
                        {activity.activity_type}
                      </span>
                    </p>
                    <p className="text-xs uppercase text-muted-foreground">
                      {activity.product_id.itemName}
                    </p>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {new Date(activity.activity_date).toLocaleDateString()}
                  </span>
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
  );

  // Financial Tab Content
  const FinancialTab = () => (
    <div className="space-y-6">
      {/* Financial Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard
          title="Total Revenue"
          value={formatCurrency(financialData?.revenue.total || 0)}
          icon={<Icon icon="mage:dollar-sign" className="w-6 h-6" />}
          bgColor="bg-green-100 dark:bg-green-900/50"
          iconColor="text-green-600 dark:text-green-400"
          change={`${formatPercentage(
            financialData?.profitLoss.margin || 0
          )} margin`}
          changeType="positive"
        />
        <MetricCard
          title="Total Expenses"
          value={formatCurrency(financialData?.expenses.total || 0)}
          icon={<Icon icon="mage:trending-up" className="w-6 h-6" />}
          bgColor="bg-red-100 dark:bg-red-900/50"
          iconColor="text-red-600 dark:text-red-400"
          change="+5.2% from last period"
          changeType="negative"
        />
        <MetricCard
          title="Net Profit"
          value={formatCurrency(financialData?.profitLoss.amount || 0)}
          icon={<Icon icon="mage:chart-bar" className="w-6 h-6" />}
          bgColor="bg-blue-100 dark:bg-blue-900/50"
          iconColor="text-blue-600 dark:text-blue-400"
          change={`${formatPercentage(
            financialData?.profitLoss.margin || 0
          )} margin`}
          changeType="positive"
        />
        <MetricCard
          title="Unpaid Invoices"
          value={financialData?.invoices.unpaid || 0}
          icon={<Icon icon="mage:alert-triangle" className="w-6 h-6" />}
          bgColor="bg-orange-100 dark:bg-orange-900/50"
          iconColor="text-orange-600 dark:text-orange-400"
          change={formatCurrency(financialData?.invoices.unpaidAmount || 0)}
          changeType="negative"
        />
      </div>

      {/* Financial Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-card rounded-lg p-6 shadow-sm border border-border">
          <h3 className="text-lg font-semibold text-foreground mb-4">
            Monthly Trend
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={financialData?.monthlyTrend || []}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  className="stroke-border"
                />
                <XAxis
                  dataKey="month"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                />
                <Line
                  type="monotone"
                  dataKey="revenue"
                  stroke="#10B981"
                  strokeWidth={3}
                  dot={{ fill: "#10B981", strokeWidth: 2, r: 4 }}
                />
                <Line
                  type="monotone"
                  dataKey="expenses"
                  stroke="#EF4444"
                  strokeWidth={3}
                  dot={{ fill: "#EF4444", strokeWidth: 2, r: 4 }}
                />
                <Line
                  type="monotone"
                  dataKey="profit"
                  stroke="#8B5CF6"
                  strokeWidth={3}
                  dot={{ fill: "#8B5CF6", strokeWidth: 2, r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-card rounded-lg p-6 shadow-sm border border-border">
          <h3 className="text-lg font-semibold text-foreground mb-4">
            Expense Breakdown
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <RechartsPieChart>
                <Pie
                  data={(financialData?.transactionBreakdown || []).map(
                    (item) => ({
                      name: item._id,
                      value: item.total,
                      _id: item._id,
                      total: item.total,
                      count: item.count,
                    })
                  )}
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  dataKey="value"
                  label={({ name, value }: PieLabelProps) =>
                    `${name || "Unknown"}: ${formatCurrency(value || 0)}`
                  }
                >
                  {(financialData?.transactionBreakdown || []).map(
                    (entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={COLORS[index % COLORS.length]}
                      />
                    )
                  )}
                </Pie>
              </RechartsPieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );

  // Business Tab Content
  const BusinessTab = () => (
    <div className="space-y-6">
      {/* Business Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard
          title="Today's Sales"
          value={formatCurrency(
            businessData?.todaySales.totalSales.amount || 0
          )}
          icon={<Icon icon="mage:dollar-sign" className="w-6 h-6" />}
          bgColor="bg-green-100 dark:bg-green-900/50"
          iconColor="text-green-600 dark:text-green-400"
          change={`${formatPercentage(
            businessData?.todaySales.totalSales.percentageChange || 0
          )} from yesterday`}
          changeType="positive"
        />
        <MetricCard
          title="Total Orders"
          value={businessData?.todaySales.totalOrders.amount || 0}
          icon={<Icon icon="mage:box" className="w-6 h-6" />}
          bgColor="bg-blue-100 dark:bg-blue-900/50"
          iconColor="text-blue-600 dark:text-blue-400"
          change={`${formatPercentage(
            businessData?.todaySales.totalOrders.percentageChange || 0
          )} from yesterday`}
          changeType="positive"
        />
        <MetricCard
          title="Products Sold"
          value={businessData?.todaySales.productsSold.amount || 0}
          icon={<Icon icon="mage:activity" className="w-6 h-6" />}
          bgColor="bg-purple-100 dark:bg-purple-900/50"
          iconColor="text-purple-600 dark:text-purple-400"
          change={`${formatPercentage(
            businessData?.todaySales.productsSold.percentageChange || 0
          )} from yesterday`}
          changeType="positive"
        />
        <MetricCard
          title="New Customers"
          value={businessData?.todaySales.newCustomers.amount || 0}
          icon={<Icon icon="mage:users" className="w-6 h-6" />}
          bgColor="bg-orange-100 dark:bg-orange-900/50"
          iconColor="text-orange-600 dark:text-orange-400"
          change={`${formatPercentage(
            businessData?.todaySales.newCustomers.percentageChange || 0
          )} from yesterday`}
          changeType="positive"
        />
      </div>

      {/* Business Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-card rounded-lg p-6 shadow-sm border border-border">
          <h3 className="text-lg font-semibold text-foreground mb-4">
            Revenue vs Expenses
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={businessData?.lineGraphData || []}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  className="stroke-border"
                />
                <XAxis
                  dataKey="date"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                />
                <Line
                  type="monotone"
                  dataKey="income"
                  stroke="#10B981"
                  strokeWidth={3}
                  dot={{ fill: "#10B981", strokeWidth: 2, r: 4 }}
                />
                <Line
                  type="monotone"
                  dataKey="expenses"
                  stroke="#EF4444"
                  strokeWidth={3}
                  dot={{ fill: "#EF4444", strokeWidth: 2, r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-card rounded-lg p-6 shadow-sm border border-border">
          <h3 className="text-lg font-semibold text-foreground mb-4">
            Daily Revenue
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={businessData?.barGraphData || []}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  className="stroke-border"
                />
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
                />
                <Bar dataKey="revenue" fill="#E866B7" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Low Stock Alert */}
      {businessData?.lowQuantityStock &&
        businessData.lowQuantityStock.length > 0 && (
          <div className="bg-card rounded-lg p-6 shadow-sm border border-orange-200 dark:border-orange-800">
            <h3 className="text-lg font-semibold text-orange-800 dark:text-orange-200 mb-4 flex items-center">
              <Icon icon="mage:alert-triangle" className="w-5 h-5 mr-2" />
              Low Stock Alert
            </h3>
            <div className="space-y-2">
              {businessData.lowQuantityStock.slice(0, 5).map((item, index) => (
                <div
                  key={index}
                  className="flex justify-between items-center py-2 border-b border-border last:border-b-0"
                >
                  <div>
                    <p className="font-medium uppercase text-foreground">
                      {item.itemName}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {item.category.name} • {item.vendor.name}
                    </p>
                  </div>
                  <span className="text-red-600 dark:text-red-400 font-medium">
                    {item.quantity} left
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
    </div>
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading analytics...</p>
        </div>
      </div>
    );
  }

  if (hasError) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="text-center">
          <Icon
            icon="mage:alert-triangle"
            className="w-8 h-8 mx-auto mb-4 text-destructive"
          />
          <p className="text-destructive mb-2">Failed to load analytics</p>
          <p className="text-muted-foreground text-sm">
            Please try again later
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Tab Navigation */}
      <div className="border-b border-border">
        <nav className="-mb-px flex space-x-8">
          {[
            {
              id: "overview",
              name: "Overview",
              icon: <Icon icon="mage:chart-bar" className="w-4 h-4" />,
            },
            {
              id: "financial",
              name: "Financial",
              icon: <Icon icon="mage:dollar-sign" className="w-4 h-4" />,
            },
            {
              id: "business",
              name: "Business",
              icon: <Icon icon="mage:activity" className="w-4 h-4" />,
            },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() =>
                setActiveTab(tab.id as "overview" | "financial" | "business")
              }
              className={`flex items-center space-x-2 py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === tab.id
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground hover:border-border"
              }`}
            >
              {tab.icon}
              <span>{tab.name}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === "overview" && <OverviewTab />}
      {activeTab === "financial" && <FinancialTab />}
      {activeTab === "business" && <BusinessTab />}
    </div>
  );
};

// Metric Card Component
interface MetricCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  bgColor: string;
  iconColor: string;
  change?: string;
  changeType?: "positive" | "negative" | "neutral";
}

const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  icon,
  bgColor,
  iconColor,
  change,
  changeType = "neutral",
}) => {
  const changeColor = {
    positive: "text-green-500 dark:text-green-400",
    negative: "text-red-500 dark:text-red-400",
    neutral: "text-muted-foreground",
  }[changeType];

  return (
    <div className="bg-card rounded-lg p-6 shadow-sm border border-border">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-muted-foreground mb-1">{title}</p>
          <p className="text-2xl font-bold text-foreground">{value}</p>
        </div>
        <div
          className={`w-12 h-12 ${bgColor} rounded-lg flex items-center justify-center`}
        >
          <div className={iconColor}>{icon}</div>
        </div>
      </div>
      {change && (
        <div className="mt-4">
          <p className={`text-sm font-medium ${changeColor}`}>{change}</p>
        </div>
      )}
    </div>
  );
};

export default AnalyticsDashboard;
