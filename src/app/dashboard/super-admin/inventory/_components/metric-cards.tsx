"use client";

import { Package, AlertTriangle, DollarSign, CheckCircle } from "lucide-react";

interface MetricCardProps {
  title: string;
  value: string | number;
  description?: string;
  percentageChange?: number;
  timeframe?: string;
  icon: React.ReactNode;
  bgColor: string;
}

const MetricCard = ({
  title,
  value,
  description,
  percentageChange,
  timeframe,
  icon,
  bgColor,
}: MetricCardProps) => {
  const formatPercentageChange = (percentage?: number, timeframe?: string) => {
    if (percentage === undefined || timeframe === undefined) return null;

    const isNegative = percentage < 0;
    const arrow = isNegative ? "↘" : "↗";
    const color = isNegative ? "text-red-500" : "text-green-500";

    return (
      <p className={`text-xs ${color} mt-1 flex items-center gap-1`}>
        <span>{arrow}</span> {Math.abs(percentage)}% from {timeframe}
      </p>
    );
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-600 mb-1">{title}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
          {description && (
            <p className="text-xs text-gray-500 mt-1">{description}</p>
          )}
        </div>
        <div
          className={`w-12 h-12 ${bgColor} rounded-lg flex items-center justify-center`}
        >
          {icon}
        </div>
      </div>
      {formatPercentageChange(percentageChange, timeframe)}
    </div>
  );
};

interface MetricCardsProps {
  stats: {
    totalProducts: number;
    lowStockProducts: number;
    totalValue: number;
    outOfStockProducts: number;
  };
  loading?: boolean;
}

export function MetricCards({ stats, loading }: MetricCardsProps) {
  const formatCurrency = (amount: number, currency: string) => {
    if (currency === "₦") {
      return `₦${amount.toLocaleString()}`;
    }
    return `${currency}${amount.toLocaleString()}`;
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      <MetricCard
        title="Total Products"
        value={loading ? "..." : stats.totalProducts}
        description="Across all branches"
        bgColor="bg-purple-100"
        icon={<Package className="w-6 h-6 text-purple-600" />}
      />
      <MetricCard
        title="Low Stock Alerts"
        value={loading ? "..." : `${stats.lowStockProducts} Products`}
        bgColor="bg-yellow-100"
        icon={<AlertTriangle className="w-6 h-6 text-yellow-600" />}
      />
      <MetricCard
        title="Total Stock Value"
        value={loading ? "..." : formatCurrency(stats.totalValue, "₦")}
        bgColor="bg-teal-100"
        icon={<DollarSign className="w-6 h-6 text-teal-600" />}
      />
      <MetricCard
        title="Out of Stock"
        value={loading ? "..." : `${stats.outOfStockProducts} Products`}
        bgColor="bg-red-100"
        icon={<CheckCircle className="w-6 h-6 text-red-600" />}
      />
    </div>
  );
}
