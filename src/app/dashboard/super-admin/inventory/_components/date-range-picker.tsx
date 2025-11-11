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
    <div className="flex items-center space-x-3 bg-gray-50 p-3 rounded-lg border border-gray-200">
      <div className="flex flex-col">
        <label className="text-xs font-medium text-gray-600 mb-1">
          Start Date
        </label>
        <input
          type="date"
          value={startDate}
          onChange={(e) => onStartDateChange(e.target.value)}
          className="px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent bg-white"
          max={endDate || undefined}
        />
      </div>
      <div className="flex items-end pb-2">
        <span className="text-gray-400 text-sm">to</span>
      </div>
      <div className="flex flex-col">
        <label className="text-xs font-medium text-gray-600 mb-1">
          End Date
        </label>
        <input
          type="date"
          value={endDate}
          onChange={(e) => onEndDateChange(e.target.value)}
          className="px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent bg-white"
          min={startDate || undefined}
        />
      </div>
    </div>
  );
}
