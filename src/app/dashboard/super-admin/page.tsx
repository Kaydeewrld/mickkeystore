"use client";

import React, { useMemo, useState, useEffect } from "react";
import Link from "next/link";
import {
  Users,
  TrendingUp,
  ArrowRightLeft,
  CheckCircle,
  AlertCircle,
} from "lucide-react";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { LineChart, Line, XAxis, YAxis } from "recharts";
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
import { CartesianGrid } from "recharts";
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

  // Transform API data to component format
  const statsData: StatCard[] = analyticsData
    ? [
        {
          title: "Total Staffs",
          value: analyticsData.totalStaff,
          icon: <Users className="w-6 h-6" />,
          change: "2 Staffs resigned", // This would need to be calculated from historical data
          changeType: "negative",
          bgColor: "bg-[#FCE5F3]",
          iconColor: "text-[#ED4A85]",
        },
        {
          title: "Total Sales",
          value: formatCurrency(analyticsData.dailySales.revenue),
          icon: <TrendingUp className="w-6 h-6" />,
          change: "↗ 1.8% than previous day", // This would need to be calculated from historical data
          changeType: "positive",
          bgColor: "bg-[#E5F8EF]",
          iconColor: "text-[#2EAE7D]",
        },
        {
          title: "Transferred Items",
          value: analyticsData.dailyTransfers.count,
          icon: <ArrowRightLeft className="w-6 h-6" />,
          change: "↘ 4.3% from yesterday", // This would need to be calculated from historical data
          changeType: "negative",
          bgColor: "bg-[#FDEBEC]",
          iconColor: "text-[#F27474]",
        },
        {
          title: "Completed repairs",
          value: analyticsData.completedRepairs,
          icon: <CheckCircle className="w-6 h-6" />,
          change: "↘ 8.3% from last week", // This would need to be calculated from historical data
          changeType: "negative",
          bgColor: "bg-[#FDEBEC]",
          iconColor: "text-[#F27474]",
        },
      ]
    : [];

  // Transform chart data from API
  const chartData: ChartData[] =
    analyticsData?.lineGraphData.dailyBreakdown.map((item) => ({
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
    })) || [];

  // Chart configuration for shadcn - matching image colors
  const chartConfig = {
    activeUsers: {
      label: "Active Users",
      color: "#f59e0b", // Yellow
    },
    tasksCompleted: {
      label: "Tasks completed",
      color: "#ec4899", // Purple/Pink
    },
    internalMessages: {
      label: "Internal Messages",
      color: "#f9a8d4", // Pink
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

  // Loading state - show skeleton instead of blocking loader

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
        <div className="space-y-8 font-nunito-sans">
          <Card className="relative overflow-hidden rounded-[32px] border-0 bg-[linear-gradient(135deg,#E866B7_0%,#D840A3_100%)] px-8 py-10 text-white  sm:px-12 sm:py-12 gap-0">
            <div className="pointer-events-none absolute inset-0 select-none opacity-80">
              <div
                className="absolute -top-12 right-20 h-28 w-20 rotate-[18deg] bg-white/25"
                style={{ clipPath: "polygon(50% 0%, 100% 100%, 0% 100%)" }}
              />
              <div
                className="absolute -top-6 right-52 h-24 w-16 rotate-[12deg] bg-white/18"
                style={{ clipPath: "polygon(50% 0%, 100% 100%, 0% 100%)" }}
              />
              <div
                className="absolute -bottom-20 right-32 h-32 w-20 rotate-[22deg] bg-white/15"
                style={{ clipPath: "polygon(50% 0%, 100% 100%, 0% 100%)" }}
              />
            </div>
            <div className="relative z-10 flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
              <div className="space-y-3 font-open-sans">
                <CardTitle className="text-3xl font-inter font-semibold tracking-tight sm:text-[34px]">
                  Welcome back, {user?.name || "User"}
                </CardTitle>
                <CardDescription className="text-base text-white/85">
                  Hope you&apos;re doing great?
                  <p className="font-semibold">
                    {" "}
                    Here is an overview of your administrative system.
                  </p>
                </CardDescription>
              </div>
            </div>
          </Card>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
            {statsData.map((stat, index) => (
              <Card
                key={index}
                className="rounded-2xl border-0 px-6 py-6 shadow-[0_6px_6px_rgba(0,0,0,0.10)] font-semibold font-nunito-sans"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-500">
                      {stat.title}
                    </p>
                    <p className="mt-3 text-[32px] font-semibold leading-tight text-slate-900">
                      {stat.value}
                    </p>
                  </div>
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-2xl ${stat.bgColor}`}
                  >
                    <span className={`text-[26px] ${stat.iconColor}`}>
                      {stat.icon}
                    </span>
                  </div>
                </div>
                {/* <CardContent className="mt-6 h-auto p-0">
                <p
                  className={`text-sm font-medium ${
                    stat.changeType === "positive"
                      ? "text-emerald-500"
                      : "text-rose-500"
                  }`}
                >
                  {stat.change}
                </p>
              </CardContent> */}
              </Card>
            ))}
          </div>

          {/* Chart and Recent Activity Section */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Chart */}
            <div className="lg:col-span-2 bg-white rounded-lg p-6 shadow-sm border border-gray-200">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-semibold text-gray-900">
                  User Activities
                </h2>
                <div className="flex items-center space-x-3">
                  {/* Period Toggle */}
                  <div className="flex items-center space-x-2 border border-gray-200 rounded-md p-1">
                    <button
                      onClick={() => setPeriod("daily")}
                      className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
                        period === "daily"
                          ? "bg-[#E866B7] text-white"
                          : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                      }`}
                    >
                      Daily
                    </button>
                    <button
                      onClick={() => setPeriod("monthly")}
                      className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
                        period === "monthly"
                          ? "bg-[#E866B7] text-white"
                          : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                      }`}
                    >
                      Monthly
                    </button>
                  </div>

                  {/* Daily Controls */}
                  {period === "daily" && (
                    <div className="flex items-center space-x-2">
                      <label className="text-sm text-gray-600 whitespace-nowrap">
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
                            setDays(7); // Default to 7 if empty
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
                            setDays(7); // Default to 7 if invalid
                          }
                        }}
                        className="w-20 h-9 text-sm"
                        placeholder="7"
                      />
                    </div>
                  )}

                  {/* Monthly Controls */}
                  {period === "monthly" && (
                    <div className="flex items-center space-x-2">
                      <Select
                        value={selectedMonth ? String(selectedMonth) : ""}
                        onValueChange={(value) => {
                          setSelectedMonth(value ? parseInt(value) : null);
                        }}
                      >
                        <SelectTrigger className="w-40 h-9 text-sm">
                          <SelectValue placeholder="Select month" />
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
                        <SelectTrigger className="w-24 h-9 text-sm">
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
                          className="h-9 w-9"
                          onClick={() => setSelectedMonth(null)}
                          title="Clear month"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              </div>
              <div className="h-64 mb-4">
                {loading ? (
                  <Skeleton className="h-full w-full" />
                ) : (
                  <ChartContainer
                    config={chartConfig}
                    className="h-full w-full"
                  >
                    <LineChart
                      data={chartData}
                      margin={{ top: 5, right: 10, left: 0, bottom: 0 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#e5e7eb"
                        vertical={false}
                        horizontal={true}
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
                      <Line
                        type="monotone"
                        dataKey="activeUsers"
                        stroke="var(--color-activeUsers)"
                        strokeWidth={3}
                        dot={{
                          fill: "var(--color-activeUsers)",
                          strokeWidth: 2,
                          r: 4,
                        }}
                        activeDot={{ r: 6, fill: "var(--color-activeUsers)" }}
                      />
                      <Line
                        type="monotone"
                        dataKey="tasksCompleted"
                        stroke="var(--color-tasksCompleted)"
                        strokeWidth={3}
                        dot={{
                          fill: "var(--color-tasksCompleted)",
                          strokeWidth: 2,
                          r: 4,
                        }}
                        activeDot={{
                          r: 6,
                          fill: "var(--color-tasksCompleted)",
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="internalMessages"
                        stroke="var(--color-internalMessages)"
                        strokeWidth={3}
                        dot={{
                          fill: "var(--color-internalMessages)",
                          strokeWidth: 2,
                          r: 4,
                        }}
                        activeDot={{
                          r: 6,
                          fill: "var(--color-internalMessages)",
                        }}
                      />
                    </LineChart>
                  </ChartContainer>
                )}
              </div>
              {!loading && (
                <div className="flex items-center justify-center space-x-6 text-sm">
                  <div className="flex items-center">
                    <div
                      className="w-3 h-3 rounded-full mr-2"
                      style={{ backgroundColor: chartConfig.activeUsers.color }}
                    ></div>
                    <span className="text-gray-600">Active Users</span>
                  </div>
                  <div className="flex items-center">
                    <div
                      className="w-3 h-3 rounded-full mr-2"
                      style={{
                        backgroundColor: chartConfig.tasksCompleted.color,
                      }}
                    ></div>
                    <span className="text-gray-600">Tasks completed</span>
                  </div>
                  <div className="flex items-center">
                    <div
                      className="w-3 h-3 rounded-full mr-2"
                      style={{
                        backgroundColor: chartConfig.internalMessages.color,
                      }}
                    ></div>
                    <span className="text-gray-600">Internal Messages</span>
                  </div>
                </div>
              )}
            </div>

            {/* Recent Activities */}
            <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900 mb-6">
                Recent Activity
              </h2>
              <div className="space-y-4">
                {recentActivities.map((activity, index) => (
                  <div key={index} className="flex flex-col">
                    <p className="text-sm text-gray-900">
                      <span className="font-medium">{activity.user}</span>{" "}
                      {activity.action}
                    </p>
                    <span className="text-xs text-gray-500">
                      {activity.timestamp}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Most Used Apps (with links) */}
          <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900 mb-6">
              Most Used Apps
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              {mostUsedApps.map((app, index) => (
                <Link
                  href={app.route}
                  key={index}
                  className="text-center hover:opacity-90 transition-all"
                >
                  <div className="p-5 h-[84px] w-[82px] border border-[#848484] shadow-[0_4px_4px_rgba(0,0,0,0.30)] rounded-full flex items-center justify-center mx-auto mb-3">
                    <Image
                      src={app.icon}
                      alt={app.name}
                      width={48}
                      height={48}
                    />
                  </div>
                  <p className="text-sm font-medium text-gray-900">
                    {app.name}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </ProtectedRoute>
  );
};

export default DashboardPage;
