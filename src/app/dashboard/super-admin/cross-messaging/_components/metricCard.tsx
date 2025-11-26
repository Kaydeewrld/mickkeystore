import React from "react";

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
        <span>{arrow}</span> {Math.abs(percentage)}% {timeframe}
      </p>
    );
  };

  return (
    <div className="bg-card rounded-lg shadow-sm border border-border p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-muted-foreground mb-1">{title}</p>
          <p className="text-2xl font-bold text-foreground">{value}</p>
          {description && (
            <p className="text-xs text-muted-foreground mt-1">{description}</p>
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

export default MetricCard;
