"use client";

import { useState } from "react";
import { ChevronDown, Package } from "lucide-react";
import { useProductLogs } from "../../hooks/useProducts";
import { DateRangePicker } from "./date-range-picker";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface StockLogsProps {
  selectedBranch: string;
}

export function StockLogs({ selectedBranch }: StockLogsProps) {
  const [filter, setFilter] = useState("current");
  const [dateRange, setDateRange] = useState({ start: "", end: "" });

  const getDateRange = (filter: string) => {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);

    switch (filter) {
      case "previous":
        return {
          start_date: startOfLastMonth.toISOString().split("T")[0],
          end_date: endOfLastMonth.toISOString().split("T")[0],
        };
      case "current":
        return {
          start_date: startOfMonth.toISOString().split("T")[0],
          end_date: endOfMonth.toISOString().split("T")[0],
        };
      case "custom":
        return {
          start_date: dateRange.start,
          end_date: dateRange.end,
        };
      default:
        return {};
    }
  };

  const {
    logs: productLogs,
    loading: productLogsLoading,
    error: productLogsError,
    pagination: productLogsPagination,
  } = useProductLogs({
    page: 1,
    limit: 10,
    branch: selectedBranch !== "All Branches" ? selectedBranch : undefined,
    ...getDateRange(filter),
  });

  return (
    <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-900 font-inter">
              Stock Logs
            </h2>
            <div className="text-sm text-gray-600">
              {productLogsPagination.total_items} total logs
            </div>
          </div>
          <div className="flex items-center space-x-3">
            <button
              onClick={() => {
                console.log("Export stock logs");
              }}
              className="flex items-center space-x-2 text-sm text-gray-600 border border-gray-300 px-4 py-2 rounded-md hover:bg-gray-50 transition-colors focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent"
            >
              <span>Export</span>
              <ChevronDown className="w-4 h-4" />
            </button>
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="flex items-center space-x-1 text-sm text-gray-600 border border-gray-300 px-3 py-2 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent"
            >
              <option value="current">Current Month</option>
              <option value="previous">Previous Month</option>
              <option value="custom">Custom Range</option>
            </select>
          </div>
        </div>
        {filter === "custom" && (
          <div className="mb-4">
            <DateRangePicker
              startDate={dateRange.start}
              endDate={dateRange.end}
              onStartDateChange={(date) =>
                setDateRange((prev) => ({ ...prev, start: date }))
              }
              onEndDateChange={(date) =>
                setDateRange((prev) => ({ ...prev, end: date }))
              }
            />
          </div>
        )}
      </div>
      <Table>
        <TableHeader className="bg-gray-50 p-2 font-archivo">
          <TableRow>
            <TableHead className="text-left text-sm font-medium text-gray-600">
              Date
            </TableHead>
            <TableHead className="text-left text-sm font-medium text-gray-600">
              Products
            </TableHead>
            <TableHead className="text-left text-sm font-medium text-gray-600">
              Action
            </TableHead>
            <TableHead className="text-left text-sm font-medium text-gray-600">
              Quantity
            </TableHead>
            <TableHead className="text-left text-sm font-medium text-gray-600">
              From
            </TableHead>
            <TableHead className="text-left text-sm font-medium text-gray-600">
              Performed by
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {productLogsLoading ? (
            <TableRow>
              <TableCell colSpan={6} className="py-8 text-center">
                <div className="flex flex-col items-center justify-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mb-2"></div>
                  <p className="text-gray-600">Loading stock logs...</p>
                </div>
              </TableCell>
            </TableRow>
          ) : productLogsError ? (
            <TableRow>
              <TableCell colSpan={6} className="py-8 text-center text-red-600">
                Error: {productLogsError}
              </TableCell>
            </TableRow>
          ) : !productLogs || productLogs.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="py-8 text-center text-gray-500">
                <Package className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                No stock logs available
              </TableCell>
            </TableRow>
          ) : (
            productLogs.map((log) => (
              <TableRow key={log._id} className="!py-4">
                <TableCell className="py-3 text-sm text-gray-900">
                  {new Date(log.activity_date).toLocaleDateString()}
                </TableCell>
                <TableCell className="py-3 text-sm text-gray-600">
                  {log.product_id}
                </TableCell>
                <TableCell className="py-3 text-sm text-gray-600 capitalize">
                  {log.activity_type}
                </TableCell>
                <TableCell className="py-3 text-sm text-gray-600">
                  {log.stock_after[0]?.quantity -
                    log.stock_before[0]?.quantity || 0}
                </TableCell>
                <TableCell className="py-3 text-sm text-gray-600">
                  {log.stock_before[0]?.branch || "N/A"}
                </TableCell>
                <TableCell className="py-3 text-sm text-gray-600">
                  {log.created_by}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
