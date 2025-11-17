/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Utility function to export data to CSV or Excel format
 * Works with any array of objects
 */

export type ExportFormat = "csv" | "excel";

export interface ExportOptions {
  filename?: string;
  headers?: string[];
  format?: ExportFormat;
}

/**
 * Converts an array of objects to CSV format
 */
function convertToCSV(data: Record<string, any>[], headers?: string[]): string {
  if (!data || data.length === 0) {
    return "";
  }

  // Get headers from first object if not provided
  const csvHeaders = headers || Object.keys(data[0]);

  // Create CSV rows
  const csvRows = [
    csvHeaders.join(","), // Header row
    ...data.map((row) =>
      csvHeaders
        .map((header) => {
          const value = row[header];
          // Handle values that might contain commas, quotes, or newlines
          if (value === null || value === undefined) {
            return "";
          }
          const stringValue = String(value);
          // Escape quotes and wrap in quotes if contains comma, quote, or newline
          if (
            stringValue.includes(",") ||
            stringValue.includes('"') ||
            stringValue.includes("\n")
          ) {
            return `"${stringValue.replace(/"/g, '""')}"`;
          }
          return stringValue;
        })
        .join(",")
    ),
  ];

  return csvRows.join("\n");
}

/**
 * Downloads data as a file
 */
function downloadFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

/**
 * Exports data to CSV or Excel format
 * @param data - Array of objects to export
 * @param options - Export options (filename, headers, format)
 */
export function exportData(
  data: Record<string, any>[],
  options: ExportOptions = {}
): void {
  const {
    filename = "export",
    headers,
    format = "csv",
  } = options;

  if (!data || data.length === 0) {
    throw new Error("No data to export");
  }

  if (format === "csv") {
    const csvContent = convertToCSV(data, headers);
    const csvFilename = filename.endsWith(".csv") ? filename : `${filename}.csv`;
    downloadFile(csvContent, csvFilename, "text/csv;charset=utf-8;");
  } else if (format === "excel") {
    // For Excel, we'll create a CSV with Excel-compatible formatting
    // For true Excel support, you'd need a library like xlsx
    const csvContent = convertToCSV(data, headers);
    const excelFilename = filename.endsWith(".xlsx")
      ? filename
      : `${filename}.xlsx`;
    // Excel can open CSV files, but we'll mark it as CSV
    downloadFile(csvContent, excelFilename.replace(".xlsx", ".csv"), "text/csv;charset=utf-8;");
  }
}

/**
 * Exports financial analytics data specifically formatted
 */
export function exportFinancialData(
  data: {
    month?: string;
    revenue?: number;
    expenses?: number;
    profit?: number;
  }[],
  options: Omit<ExportOptions, "headers"> = {}
): void {
  const headers = ["Month", "Revenue", "Expenses", "Profit"];
  exportData(data, {
    ...options,
    headers,
    filename: options.filename || "financial-analytics",
  });
}

/**
 * Exports table data (for transfers, vendors, etc.)
 */
export function exportTableData<T extends Record<string, any>>(
  data: T[],
  columnMapping: Record<string, string>,
  options: Omit<ExportOptions, "headers"> = {}
): void {
  const headers = Object.values(columnMapping);
  const mappedData = data.map((row) => {
    const mappedRow: Record<string, any> = {};
    Object.keys(columnMapping).forEach((key) => {
      mappedRow[columnMapping[key]] = row[key];
    });
    return mappedRow;
  });

  exportData(mappedData, {
    ...options,
    headers,
  });
}

