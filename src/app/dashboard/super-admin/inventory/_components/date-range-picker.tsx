"use client";

interface DateRangePickerProps {
  startDate: string;
  endDate: string;
  onStartDateChange: (date: string) => void;
  onEndDateChange: (date: string) => void;
}

export function DateRangePicker({
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
}: DateRangePickerProps) {
  return (
    <div className="flex items-center space-x-3 bg-muted p-3 rounded-lg border border-border">
      <div className="flex flex-col">
        <label className="text-xs font-medium text-muted-foreground mb-1">
          Start Date
        </label>
        <input
          type="date"
          value={startDate}
          onChange={(e) => onStartDateChange(e.target.value)}
          className="px-3 py-2 text-sm border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent bg-background text-foreground"
          max={endDate || undefined}
        />
      </div>
      <div className="flex items-end pb-2">
        <span className="text-muted-foreground text-sm">to</span>
      </div>
      <div className="flex flex-col">
        <label className="text-xs font-medium text-muted-foreground mb-1">
          End Date
        </label>
        <input
          type="date"
          value={endDate}
          onChange={(e) => onEndDateChange(e.target.value)}
          className="px-3 py-2 text-sm border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent bg-background text-foreground"
          min={startDate || undefined}
        />
      </div>
    </div>
  );
}
