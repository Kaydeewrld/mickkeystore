"use client";

import React, { useMemo, useState, useEffect } from "react";
import Link from "next/link";
import {
  Users,
  TrendingUp,
  ArrowRightLeft,
  CheckCircle,
  AlertCircle,
  Activity,
  BarChart3,
  Clock,
  MessageSquare,
} from "lucide-react";
import {
  Card,
  CardDescription,
  CardTitle,
  CardContent,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
} from "@/components/ui/chart";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";
import {
  useDashboardAnalytics,
  formatCurrency,
  getTimeAgo,
} from "./hooks/useAnalytics";
import { useAuth } from "../../../hooks/useAuth";
import ProtectedRoute from "../../../components/ProtectedRoute";
import { useBranchStore } from "@/stores/branch-store";
import Image from "next/image";
import { DashboardSkeleton } from "./_components/dashboard-skeleton";
import { Skeleton } from "@/components/ui/skeleton";

interface StatCard {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  change: string;
  changeType: "positive" | "negative";
  bgColor: string;
  iconColor: string;
}

interface ChartData {
  name: string;
  activeUsers: number;
  tasksCompleted: number;
  internalMessages: number;
}

interface Activity {
  user: string;
  action: string;
  timestamp: string;
}

interface AppUsage {
  name: string;
  icon: string;
  route: string;
}

const DashboardPage = () => {
  const { user } = useAuth();
  const selectedBranch = useBranchStore((state) => state.selectedBranch);
  const [period, setPeriod] = useState<"daily" | "monthly">("daily");
  const [days, setDays] = useState<number>(7);
  const [debouncedDays, setDebouncedDays] = useState<number>(7);
  const [selectedMonth, setSelectedMonth] = useState<number | null>(null);
  const [selectedYear, setSelectedYear] = useState<string>(
    String(new Date().getFullYear())
  );

  // Debounce days input by 500ms
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedDays(days);
    }, 500);

    return () => clearTimeout(timer);
  }, [days]);

  // Generate month options (1-12)
  const monthOptions = [
    { value: "1", label: "January" },
    { value: "2", label: "February" },
    { value: "3", label: "March" },
    { value: "4", label: "April" },
    { value: "5", label: "May" },
    { value: "6", label: "June" },
    { value: "7", label: "July" },
    { value: "8", label: "August" },
    { value: "9", label: "September" },
    { value: "10", label: "October" },
    { value: "11", label: "November" },
    { value: "12", label: "December" },
  ];

  // Generate year options (current year and 5 years back)
  const currentYear = new Date().getFullYear();
  const yearOptions = Array.from({ length: 6 }, (_, i) => {
    const year = currentYear - i;
    return { value: String(year), label: String(year) };
  });

  // Fetch analytics data
  const {
    data: analyticsData,
    loading,
    error,
  } = useDashboardAnalytics({
    branch: selectedBranch === "All Branches" ? undefined : selectedBranch,
    ...(period === "daily"
      ? { days: debouncedDays }
      : selectedMonth
      ? { month: String(selectedMonth), year: selectedYear }
      : {}),
  });

  // Transform API data to component format with enhanced colors
  const statsData: StatCard[] = analyticsData
    ? [
        {
          title: "Total Staffs",
          value: analyticsData.totalStaff,
          icon: <Users className="w-6 h-6" />,
          change: "2 Staffs resigned",
          changeType: "negative",
          bgColor: "bg-gradient-to-br from-pink-500 to-rose-600",
          iconColor: "text-white",
        },
        {
          title: "Total Sales",
          value: formatCurrency(analyticsData.dailySales.revenue),
          icon: <TrendingUp className="w-6 h-6" />,
          change: "↗ 1.8% than previous day",
          changeType: "positive",
          bgColor: "bg-gradient-to-br from-emerald-500 to-green-600",
          iconColor: "text-white",
        },
        {
          title: "Transferred Items",
          value: analyticsData.dailyTransfers.count,
          icon: <ArrowRightLeft className="w-6 h-6" />,
          change: "↘ 4.3% from yesterday",
          changeType: "negative",
          bgColor: "bg-gradient-to-br from-amber-500 to-orange-600",
          iconColor: "text-white",
        },
        {
          title: "Completed repairs",
          value: analyticsData.completedRepairs,
          icon: <CheckCircle className="w-6 h-6" />,
          change: "↘ 8.3% from last week",
          changeType: "negative",
          bgColor: "bg-gradient-to-br from-blue-500 to-cyan-600",
          iconColor: "text-white",
        },
      ]
    : [];

  // Transform chart data from API
  const chartData: ChartData[] = useMemo(() => {
    if (!analyticsData) return [];
    return analyticsData.lineGraphData.dailyBreakdown.map((item) => ({
      name:
        period === "daily"
          ? new Date(item.date).toLocaleDateString("en-US", {
              weekday: "short",
            })
          : new Date(item.date).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
            }),
      activeUsers: item.activeUsers,
      tasksCompleted: item.completedTasks,
      internalMessages: item.internalMessages,
    }));
  }, [analyticsData, period]);

  // Sales breakdown data for bar chart
  const salesChartData = useMemo(() => {
    if (!analyticsData || chartData.length === 0) return [];
    return chartData.map((item) => ({
      name: item.name,
      sales: analyticsData.dailySales.revenue / chartData.length,
      transfers: analyticsData.dailyTransfers.count / chartData.length,
    }));
  }, [analyticsData, chartData]);

  // Chart configuration for shadcn
  const lineChartConfig = {
    activeUsers: {
      label: "Active Users",
      color: "#f59e0b",
    },
    tasksCompleted: {
      label: "Tasks completed",
      color: "#ec4899",
    },
    internalMessages: {
      label: "Internal Messages",
      color: "#f9a8d4",
    },
  };

  const barChartConfig = {
    sales: {
      label: "Sales",
      color: "#10b981",
    },
    transfers: {
      label: "Transfers",
      color: "#f59e0b",
    },
  };

  // Transform recent activities from API
  const recentActivities: Activity[] =
    analyticsData?.recentActivityLogs.map((log) => ({
      user: `${log.created_by.firstName} ${log.created_by.lastName}`,
      action: `${log.activity_type} - ${log.product_id.itemName}`,
      timestamp: getTimeAgo(log.activity_date),
    })) || [];

  const mostUsedApps: AppUsage[] = useMemo(() => {
    return [
      {
        name: "Accounting",
        icon: "/calculator.svg",
        route: "/dashboard/super-admin/accounting",
      },
      {
        name: "Inventory",
        icon: "/box.svg",
        route: "/dashboard/super-admin/inventory",
      },
      {
        name: "Cross Messaging",
        icon: "/message.svg",
        route: "/dashboard/super-admin/messaging",
      },
      {
        name: "Repair tracking",
        icon: "/check.svg",
        route: "/dashboard/super-admin/repair-tracking",
      },
    ];
  }, []);

  // Error state
  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <AlertCircle className="w-8 h-8 mx-auto mb-4 text-red-500" />
          <p className="text-red-600 mb-4">Failed to load analytics data</p>
          <p className="text-gray-600 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <ProtectedRoute requiredRoles={["admin", "Super Admin"]}>
      {loading && !analyticsData ? (
        <DashboardSkeleton />
      ) : (
        <div className="space-y-6 pb-8">
          {/* Welcome Header */}
          <Card className="relative overflow-hidden rounded-2xl border-0 bg-gradient-to-br from-[#E866B7] via-[#D840A3] to-[#C72D8F] px-6 py-8 text-white shadow-lg sm:px-8 sm:py-10">
            <div className="pointer-events-none absolute inset-0 select-none opacity-20">
              <div className="absolute -top-12 right-20 h-28 w-20 rotate-[18deg] bg-white/30 rounded-lg" />
              <div className="absolute -top-6 right-52 h-24 w-16 rotate-[12deg] bg-white/25 rounded-lg" />
              <div className="absolute -bottom-20 right-32 h-32 w-20 rotate-[22deg] bg-white/20 rounded-lg" />
            </div>
            <div className="relative z-10">
              <CardTitle className="text-2xl font-bold tracking-tight sm:text-3xl mb-2">
                Welcome back, {user?.name || "User"}
              </CardTitle>
              <CardDescription className="text-base text-white/90">
                Hope you&apos;re doing great? Here is an overview of your
                administrative system.
              </CardDescription>
            </div>
          </Card>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {statsData.map((stat, index) => (
              <Card
                key={index}
                className={`rounded-xl border-0 shadow-lg hover:shadow-xl transition-all duration-200 overflow-hidden ${stat.bgColor}`}
              >
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-white/80 mb-1">
                        {stat.title}
                      </p>
                      <p className="text-2xl font-bold text-white mb-2">
                        {stat.value}
                      </p>
                      <div className="flex items-center gap-1">
                        <span
                          className={`text-xs font-medium ${
                            stat.changeType === "positive"
                              ? "text-white/90"
                              : "text-white/80"
                          }`}
                        >
                          {stat.change}
                        </span>
                      </div>
                    </div>
                    <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-white/20 backdrop-blur-sm flex-shrink-0">
                      <span className={stat.iconColor}>{stat.icon}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Charts Section */}
          <div className="flex flex-col gap-6">
            {/* Main Activity Chart */}
            <Card className="w-full rounded-xl border border-gray-200 shadow-sm">
              <CardContent className="p-6">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-4">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-1">
                      User Activities
                    </h3>
                    <p className="text-sm text-gray-500">
                      Track user engagement over time
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    {/* Period Toggle */}
                    <div className="flex items-center gap-1 border border-gray-200 rounded-lg p-1 bg-gray-50">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setPeriod("daily")}
                        className={`h-8 px-3 text-xs ${
                          period === "daily"
                            ? "bg-[#E866B7] text-white hover:bg-[#E866B7] hover:text-white"
                            : "text-gray-600 hover:text-gray-900"
                        }`}
                      >
                        Daily
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setPeriod("monthly")}
                        className={`h-8 px-3 text-xs ${
                          period === "monthly"
                            ? "bg-[#E866B7] text-white hover:bg-[#E866B7] hover:text-white"
                            : "text-gray-600 hover:text-gray-900"
                        }`}
                      >
                        Monthly
                      </Button>
                    </div>

                    {/* Daily Controls */}
                    {period === "daily" && (
                      <div className="flex items-center gap-2">
                        <label className="text-xs text-gray-600 whitespace-nowrap">
                          Days:
                        </label>
                        <Input
                          type="number"
                          min="1"
                          max="365"
                          value={days || ""}
                          onChange={(e) => {
                            const value = e.target.value;
                            if (value === "") {
                              setDays(7);
                            } else {
                              const numValue = parseInt(value);
                              if (
                                !isNaN(numValue) &&
                                numValue > 0 &&
                                numValue <= 365
                              ) {
                                setDays(numValue);
                              }
                            }
                          }}
                          onBlur={(e) => {
                            if (
                              e.target.value === "" ||
                              parseInt(e.target.value) < 1
                            ) {
                              setDays(7);
                            }
                          }}
                          className="w-20 h-8 text-sm"
                          placeholder="7"
                        />
                      </div>
                    )}

                    {/* Monthly Controls */}
                    {period === "monthly" && (
                      <div className="flex items-center gap-2">
                        <Select
                          value={selectedMonth ? String(selectedMonth) : ""}
                          onValueChange={(value) => {
                            setSelectedMonth(value ? parseInt(value) : null);
                          }}
                        >
                          <SelectTrigger className="w-32 h-8 text-xs">
                            <SelectValue placeholder="Month" />
                          </SelectTrigger>
                          <SelectContent>
                            {monthOptions.map((month) => (
                              <SelectItem key={month.value} value={month.value}>
                                {month.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>

                        <Select
                          value={selectedYear}
                          onValueChange={setSelectedYear}
                        >
                          <SelectTrigger className="w-20 h-8 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {yearOptions.map((year) => (
                              <SelectItem key={year.value} value={year.value}>
                                {year.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>

                        {selectedMonth && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => setSelectedMonth(null)}
                            title="Clear month"
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="h-80">
                  {loading ? (
                    <Skeleton className="h-full w-full" />
                  ) : (
                    <ChartContainer
                      config={lineChartConfig}
                      className="h-full w-full"
                    >
                      <LineChart data={chartData}>
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="#f0f0f0"
                          vertical={false}
                        />
                        <XAxis
                          dataKey="name"
                          axisLine={false}
                          tickLine={false}
                          tick={{ fontSize: 12, fill: "#9ca3af" }}
                        />
                        <YAxis
                          axisLine={false}
                          tickLine={false}
                          tick={{ fontSize: 12, fill: "#9ca3af" }}
                        />
                        <ChartTooltip
                          content={<ChartTooltipContent />}
                          cursor={{ stroke: "#e5e7eb", strokeWidth: 1 }}
                        />
                        <ChartLegend />
                        <Line
                          type="monotone"
                          dataKey="activeUsers"
                          stroke="var(--color-activeUsers)"
                          strokeWidth={2.5}
                          dot={false}
                          activeDot={{ r: 5 }}
                        />
                        <Line
                          type="monotone"
                          dataKey="tasksCompleted"
                          stroke="var(--color-tasksCompleted)"
                          strokeWidth={2.5}
                          dot={false}
                          activeDot={{ r: 5 }}
                        />
                        <Line
                          type="monotone"
                          dataKey="internalMessages"
                          stroke="var(--color-internalMessages)"
                          strokeWidth={2.5}
                          dot={false}
                          activeDot={{ r: 5 }}
                        />
                      </LineChart>
                    </ChartContainer>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Sales & Transfers Bar Chart */}
            <Card className="w-full rounded-xl border border-gray-200 shadow-sm">
              <CardContent className="p-6">
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-1">
                    Sales & Transfers
                  </h3>
                  <p className="text-sm text-gray-500">
                    Daily breakdown overview
                  </p>
                </div>
                <div className="h-80">
                  {loading ? (
                    <Skeleton className="h-full w-full" />
                  ) : (
                    <ChartContainer
                      config={barChartConfig}
                      className="h-full w-full"
                    >
                      <BarChart data={salesChartData}>
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="#f0f0f0"
                          vertical={false}
                        />
                        <XAxis
                          dataKey="name"
                          axisLine={false}
                          tickLine={false}
                          tick={{ fontSize: 11, fill: "#9ca3af" }}
                        />
                        <YAxis
                          axisLine={false}
                          tickLine={false}
                          tick={{ fontSize: 11, fill: "#9ca3af" }}
                        />
                        <ChartTooltip
                          content={<ChartTooltipContent />}
                          cursor={{ fill: "#f3f4f6", opacity: 0.5 }}
                        />
                        <ChartLegend />
                        <Bar
                          dataKey="sales"
                          fill="var(--color-sales)"
                          radius={[4, 4, 0, 0]}
                        />
                        <Bar
                          dataKey="transfers"
                          fill="var(--color-transfers)"
                          radius={[4, 4, 0, 0]}
                        />
                      </BarChart>
                    </ChartContainer>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Recent Activity & Quick Stats */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Recent Activities */}
            <Card className="lg:col-span-2 rounded-xl border border-gray-200 shadow-sm">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-1">
                      Recent Activity
                    </h3>
                    <p className="text-sm text-gray-500">
                      Latest system activities
                    </p>
                  </div>
                  <Activity className="w-5 h-5 text-gray-400" />
                </div>
                <div className="space-y-4">
                  {recentActivities.length > 0 ? (
                    recentActivities.slice(0, 5).map((activity, index) => (
                      <div
                        key={index}
                        className="flex items-start gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors border-l-4 border-[#E866B7]"
                      >
                        <div className="flex-1">
                          <p className="text-sm text-gray-900">
                            <span className="font-semibold text-gray-900">
                              {activity.user}
                            </span>{" "}
                            <span className="text-gray-600">
                              {activity.action}
                            </span>
                          </p>
                          <div className="flex items-center gap-1 mt-1">
                            <Clock className="w-3 h-3 text-gray-400" />
                            <span className="text-xs text-gray-500">
                              {activity.timestamp}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      <p className="text-sm">No recent activities</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Quick Stats */}
            <Card className="rounded-xl border border-gray-200 shadow-sm">
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-6">
                  Quick Stats
                </h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 rounded-lg bg-gradient-to-r from-blue-50 to-cyan-50">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-blue-100 rounded-lg">
                        <MessageSquare className="w-4 h-4 text-blue-600" />
                      </div>
                      <div>
                        <p className="text-xs text-gray-600">Messages</p>
                        <p className="text-lg font-semibold text-gray-900">
                          {chartData.reduce(
                            (sum, item) => sum + item.internalMessages,
                            0
                          )}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-gradient-to-r from-emerald-50 to-green-50">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-emerald-100 rounded-lg">
                        <CheckCircle className="w-4 h-4 text-emerald-600" />
                      </div>
                      <div>
                        <p className="text-xs text-gray-600">Tasks</p>
                        <p className="text-lg font-semibold text-gray-900">
                          {chartData.reduce(
                            (sum, item) => sum + item.tasksCompleted,
                            0
                          )}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-gradient-to-r from-amber-50 to-orange-50">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-amber-100 rounded-lg">
                        <Users className="w-4 h-4 text-amber-600" />
                      </div>
                      <div>
                        <p className="text-xs text-gray-600">Active Users</p>
                        <p className="text-lg font-semibold text-gray-900">
                          {Math.max(
                            ...chartData.map((item) => item.activeUsers),
                            0
                          )}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Most Used Apps */}
          <Card className="rounded-xl border border-gray-200 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-1">
                    Quick Access
                  </h3>
                  <p className="text-sm text-gray-500">
                    Navigate to frequently used sections
                  </p>
                </div>
                <BarChart3 className="w-5 h-5 text-gray-400" />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {mostUsedApps.map((app, index) => (
                  <Link
                    href={app.route}
                    key={index}
                    className="group flex flex-col items-center p-4 rounded-xl border border-gray-200 hover:border-[#E866B7] hover:shadow-md transition-all duration-200"
                  >
                    <div className="p-4 mb-3 rounded-full bg-gradient-to-br from-gray-50 to-gray-100 group-hover:from-pink-50 group-hover:to-rose-50 transition-all duration-200">
                      <Image
                        src={app.icon}
                        alt={app.name}
                        width={32}
                        height={32}
                        className="transition-transform duration-200 group-hover:scale-110"
                      />
                    </div>
                    <p className="text-sm font-medium text-gray-900 group-hover:text-[#E866B7] transition-colors">
                      {app.name}
                    </p>
                  </Link>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </ProtectedRoute>
  );
};

export default DashboardPage;
