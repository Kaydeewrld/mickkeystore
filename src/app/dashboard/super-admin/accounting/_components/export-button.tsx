"use client";

import React, { useState } from "react";
import {
  Download,
  ChevronDown,
  FileText,
  FileSpreadsheet as ExcelIcon,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { exportData, ExportFormat } from "@/utils/exportData";
import { toast } from "sonner";

interface ExportButtonProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data: Record<string, any>[];
  filename?: string;
  headers?: string[];
  disabled?: boolean;
}

export function ExportButton({
  data,
  filename = "export",
  headers,
  disabled = false,
}: ExportButtonProps) {
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async (format: ExportFormat) => {
    if (!data || data.length === 0) {
      toast.error("No data to export");
      return;
    }

    try {
      setIsExporting(true);
      exportData(data, {
        filename,
        headers,
        format,
      });
      toast.success(`Data exported successfully as ${format.toUpperCase()}`);
    } catch (error) {
      console.error("Export error:", error);
      toast.error("Failed to export data");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="h-9 text-sm text-gray-600 border border-gray-300"
          disabled={disabled || isExporting || !data || data.length === 0}
        >
          <Download className="w-4 h-4 mr-1" />
          Export
          <ChevronDown className="w-4 h-4 ml-1" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem
          onClick={() => handleExport("csv")}
          disabled={isExporting}
        >
          <FileText className="w-4 h-4 mr-2" />
          Export as CSV
        </DropdownMenuItem>
        {/* <DropdownMenuItem
          onClick={() => handleExport("excel")}
          disabled={isExporting}
        >
          <ExcelIcon className="w-4 h-4 mr-2" />
          Export as Excel
        </DropdownMenuItem> */}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
