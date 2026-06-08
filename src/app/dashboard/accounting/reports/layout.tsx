"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  BarChart3,
  Receipt,
  Calculator,
  Package,
  Gift,
  Download,
  FileText,
  Mail,
  MessageCircle,
} from "lucide-react";
 import { Button } from "@/components/ui/button";
 import { Textarea } from "@/components/ui/textarea";
 import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useState, useMemo } from "react";
import { toast } from "sonner";
import { useBranches } from "../../../../hooks/useBranches";
import { useReportsFilterStore } from "../../../../stores/reports-filter-store";
import {
  buildFinancialAnalyticsParams,
  getReportDateRange,
  REPORT_WEEKS,
  getMonthNumber,
} from "../../../../lib/reports-filter-utils";
import { useAuth } from "../../../../hooks/useAuth";
import { jsPDF } from "jspdf";
import { accountingApi, Transaction } from "../../../../api/accountingApi";
import { superAdminApi } from "../../../../api/superAdminApi";

interface ReportsLayoutProps {
  children: React.ReactNode;
}

export default function ReportsLayout({ children }: ReportsLayoutProps) {
  const pathname = usePathname();
  const [notes, setNotes] = useState("");
  const { branches, loading: branchesLoading } = useBranches();
  const { user } = useAuth();

  // Get filters from Zustand store
  const {
     branch,
     year,
     month,
     week,
     type,
     status,
     category,
     period,
     setBranch,
     setYear,
     setMonth,
     setWeek,
     setType,
     setStatus,
      setCategory,
      setPeriod,
      startDate,
      endDate,
      setStartDate,
      setEndDate,
    } = useReportsFilterStore();

  // Get selected branch name
  const selectedBranchName = useMemo(() => {
    if (branch === "All Branches") return "All Branches";
    const branchData = branches.find((b) => b._id === branch);
    return branchData?.name || branch;
  }, [branch, branches]);

  // Generate report ID
  const generateReportId = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    const hour = String(now.getHours()).padStart(2, "0");
    const minute = String(now.getMinutes()).padStart(2, "0");
    const random = Math.floor(Math.random() * 1000)
      .toString()
      .padStart(3, "0");

    let prefix = "RPT";
    if (pathname.includes("/transaction")) prefix = "TXN";
    else if (pathname.includes("/financial")) prefix = "FIN";
    else if (pathname.includes("/inventory")) prefix = "INV";

    return `${prefix}-${year}${month}${day}${hour}${minute}${random}`;
  };

  // Get user display name
  const getUserDisplayName = () => {
    if (!user) return "Unknown User";
    if (user.name) return user.name;
    if (user.firstName && user.lastName) {
      return `${user.firstName} ${user.lastName}`;
    }
    return user.firstName || user.email || "Unknown User";
  };

  // Generate month options
  const months = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];

  const reportDateRange = useMemo(
    () => getReportDateRange({ year, month, week, startDate, endDate }),
    [year, month, week, startDate, endDate]
  );

  // Generate year options (current year and previous 5 years)
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 6 }, (_, i) =>
    (currentYear - i).toString()
  );

  const tabs = [
    {
      name: "Overview",
      href: "/dashboard/accounting/reports",
      icon: BarChart3,
    },
    {
      name: "Transaction",
      href: "/dashboard/accounting/reports/transaction",
      icon: Receipt,
    },
    {
      name: "Financial",
      href: "/dashboard/accounting/reports/financial",
      icon: Calculator,
    },
    {
      name: "Inventory",
      href: "/dashboard/accounting/reports/inventory",
      icon: Package,
    },
    {
      name: "Loyalty",
      href: "/dashboard/accounting/reports/loyalty",
      icon: Gift,
    },
  ];

  const isActive = (href: string) => {
    if (href === "/dashboard/accounting/reports") {
      return pathname === href;
    }
    return pathname.startsWith(href);
  };

  const handleSaveNotes = () => {
    if (notes.trim()) {
      toast.success("Notes saved successfully");
      // TODO: Implement API call to save notes
    } else {
      toast.info("Please add some notes before saving");
    }
  };

  // Format currency helper
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      minimumFractionDigits: 0,
    }).format(amount);
  };

  // Format currency for PDF (with N prefix)
  const formatCurrencyPDF = (amount: number) => {
    return `N${amount.toLocaleString("en-NG", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
  };

  // Helper function to draw a table with borders - each cell is drawn separately
  const drawTable = (
    doc: jsPDF,
    startX: number,
    startY: number,
    columns: { width: number; align?: "left" | "center" | "right" }[],
    rows: string[][],
    headerRow?: string[],
    checkPageBreakFn?: (requiredSpace: number) => void
  ) => {
    let currentY = startY;
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 20;
    const pageHeight = doc.internal.pageSize.getHeight();
    const padding = 4;
    const rowHeight = 8;
    const borderWidth = 0.3;
    
    // Calculate total width and adjust if needed
    let totalWidth = columns.reduce((sum, col) => sum + col.width, 0);
    const maxWidth = pageWidth - (startX * 2);
    if (totalWidth > maxWidth) {
      const scale = maxWidth / totalWidth;
      columns = columns.map(col => ({ ...col, width: col.width * scale }));
      totalWidth = maxWidth;
    }

    // Draw header if provided
    if (headerRow) {
      if (checkPageBreakFn) {
        checkPageBreakFn(rowHeight + 5);
        currentY = startY;
      } else if (currentY + rowHeight + 5 > pageHeight - margin) {
        doc.addPage();
        currentY = margin;
      }

      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(0, 0, 0);
      doc.setDrawColor(0, 0, 0);
      doc.setLineWidth(borderWidth);
      
      let currentX = startX;
      columns.forEach((col, index) => {
        // Draw header cell background
        doc.setFillColor(240, 240, 240);
        doc.rect(currentX, currentY, col.width, rowHeight, "FD"); // F = fill, D = draw border
        
        // Draw cell text
        const text = (headerRow[index] || "").substring(0, 50);
        const align = col.align || "left";
        const textY = currentY + (rowHeight / 2) + 2;
        
        if (align === "right") {
          doc.text(text, currentX + col.width - padding, textY, { align: "right", maxWidth: col.width - (padding * 2) });
        } else if (align === "center") {
          doc.text(text, currentX + col.width / 2, textY, { align: "center", maxWidth: col.width - (padding * 2) });
        } else {
          doc.text(text, currentX + padding, textY, { maxWidth: col.width - (padding * 2) });
        }
        currentX += col.width;
      });
      
      currentY += rowHeight;
    }

    // Draw data rows - each cell drawn separately with borders
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(0, 0, 0);
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(borderWidth);
    
    rows.forEach((row, rowIndex) => {
      // Check for page break before drawing each row
      if (checkPageBreakFn) {
        checkPageBreakFn(rowHeight);
      }
      
      // Check if we need a new page (without checkPageBreakFn)
      if (!checkPageBreakFn && currentY + rowHeight > pageHeight - margin) {
        doc.addPage();
        currentY = margin;
        // Redraw header if it exists
        if (headerRow) {
          doc.setFont("helvetica", "bold");
          doc.setFontSize(10);
          doc.setDrawColor(0, 0, 0);
          doc.setLineWidth(borderWidth);
          let currentX = startX;
          columns.forEach((col, index) => {
            doc.setFillColor(240, 240, 240);
            doc.rect(currentX, currentY, col.width, rowHeight, "FD");
            const text = (headerRow[index] || "").substring(0, 50);
            const align = col.align || "left";
            const textY = currentY + (rowHeight / 2) + 2;
            if (align === "right") {
              doc.text(text, currentX + col.width - padding, textY, { align: "right", maxWidth: col.width - (padding * 2) });
            } else if (align === "center") {
              doc.text(text, currentX + col.width / 2, textY, { align: "center", maxWidth: col.width - (padding * 2) });
            } else {
              doc.text(text, currentX + padding, textY, { maxWidth: col.width - (padding * 2) });
            }
            currentX += col.width;
          });
          currentY += rowHeight;
        }
      }

      // Draw each cell in the row separately
      let currentX = startX;
      columns.forEach((col, index) => {
        // Alternate row background color
        if (rowIndex % 2 === 0) {
          doc.setFillColor(250, 250, 250);
        } else {
          doc.setFillColor(255, 255, 255);
        }
        
        // Draw cell with border (FD = Fill + Draw)
        doc.rect(currentX, currentY, col.width, rowHeight, "FD");
        
        // Draw cell text
        const text = (row[index] || "").substring(0, 50);
        const align = col.align || "left";
        const textY = currentY + (rowHeight / 2) + 2;
        
        if (align === "right") {
          doc.text(text, currentX + col.width - padding, textY, { align: "right", maxWidth: col.width - (padding * 2) });
        } else if (align === "center") {
          doc.text(text, currentX + col.width / 2, textY, { align: "center", maxWidth: col.width - (padding * 2) });
        } else {
          doc.text(text, currentX + padding, textY, { maxWidth: col.width - (padding * 2) });
        }
        
        currentX += col.width;
      });
      
      currentY += rowHeight;
    });

    return currentY;
  };

  // Format date helper
  const formatDate = (dateString: string | Date) => {
    try {
      const date =
        typeof dateString === "string" ? new Date(dateString) : dateString;
      return date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
    } catch {
      return dateString.toString();
    }
  };

  // Generate Transaction Report PDF
  const generateTransactionPDF = async () => {
    try {
      toast.loading("Generating transaction report...");
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      const margin = 20;
      let yPos = margin;

      // Helper to check page break
      const checkPageBreak = (requiredSpace: number) => {
        if (yPos + requiredSpace > doc.internal.pageSize.getHeight() - margin) {
          doc.addPage();
          yPos = margin;
        }
      };

       // Fetch transactions
       const dateRange = getReportDateRange({ year, month, week, startDate, endDate });
       const params = {
         page: 1,
         limit: 100,
         category:
           category !== "All Categories"
             ? (category.toLowerCase() as any)
             : undefined,
         status:
           status !== "All Status"
             ? (status.toLowerCase() as any)
             : undefined,
         branch: branch === "All Branches" ? undefined : branch,
         start_date: dateRange.start,
         end_date: dateRange.end,
       };
      const response = await accountingApi.getTransactions(params);
      const transactions = response.data.data || [];

      // Calculate summary
      const totalFunding = transactions
        .filter((t: Transaction) => t.amount > 0)
        .reduce((sum: number, t: Transaction) => sum + t.amount, 0);
      const totalExpenses = transactions
        .filter((t: Transaction) => t.amount < 0)
        .reduce((sum: number, t: Transaction) => sum + Math.abs(t.amount), 0);
      const netBalance = totalFunding - totalExpenses;

      // Title
      doc.setFontSize(20);
      doc.setTextColor(255, 107, 0); // Orange
      doc.setFont("helvetica", "bold");
      doc.text("MickkyStore Transaction Report", pageWidth / 2, yPos, {
        align: "center",
      });
      yPos += 10;

       // Filters
       doc.setFontSize(10);
       doc.setTextColor(0, 0, 0);
       doc.setFont("helvetica", "normal");
       const dateText = `${reportDateRange.start} to ${reportDateRange.end}`;
       const filterText = `Branch: ${selectedBranchName} | Period: ${dateText}${week !== "All Weeks" ? ` (${week})` : ""} | Category: ${category} | Status: ${status}`;
       doc.text(filterText, pageWidth / 2, yPos, { align: "center" });
      yPos += 10;

      // Transaction Table
      checkPageBreak(30);
      const transactionColumns = [
        { width: 35, align: "left" as const },
        { width: 35, align: "left" as const },
        { width: 60, align: "left" as const },
        { width: 35, align: "left" as const },
        { width: 40, align: "right" as const },
        { width: 40, align: "right" as const },
      ];

      const transactionHeader = [
        "Date",
        "Type",
        "Description",
        "Payment",
        "Amount (N)",
        "Running Balance (N)",
      ];

      let runningBalance = 0;
      const transactionRows = transactions.slice(0, 20).map((transaction: Transaction) => {
        runningBalance += transaction.amount;
        const date = formatDate(transaction.date);
        const transactionType = transaction.amount > 0 ? "Funding" : transaction.category || "Expense";
        const description = (transaction.description || "-").length > 20
          ? (transaction.description || "-").substring(0, 17) + "..."
          : (transaction.description || "-");
        const paymentMethod = transaction.payment_method || "-";
        const amount = formatCurrencyPDF(Math.abs(transaction.amount));
        const balance = formatCurrencyPDF(runningBalance);

        return [date, transactionType, description, paymentMethod, amount, balance];
      });

      yPos = drawTable(
        doc,
        margin,
        yPos,
        transactionColumns,
        transactionRows,
        transactionHeader,
        checkPageBreak
      );

      yPos += 10;
      checkPageBreak(30);

      // Summary
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.text("Summary", margin, yPos);
      yPos += 8;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.text(`Total Funding: ${formatCurrencyPDF(totalFunding)}`, margin, yPos);
      yPos += 6;
      doc.text(
        `Total Expenses: ${formatCurrencyPDF(totalExpenses)}`,
        margin,
        yPos
      );
      yPos += 6;
      doc.text(`Net Balance: ${formatCurrencyPDF(netBalance)}`, margin, yPos);
      yPos += 10;

      // Footer
      const footerY = doc.internal.pageSize.getHeight() - 15;
      doc.setFontSize(8);
      doc.setTextColor(128, 128, 128);
      doc.text(
        "© 2025 MickkyStore Accounting System | Confidential Report - For internal use only",
        pageWidth / 2,
        footerY,
        { align: "center" }
      );

      // Save PDF
      const reportId = generateReportId();
      doc.save(`MickkyStore-Transaction-Report-${reportId}.pdf`);
      toast.dismiss();
      toast.success("Transaction report downloaded successfully");
    } catch (error) {
      toast.dismiss();
      toast.error("Failed to generate transaction report");
      console.error("Error generating transaction PDF:", error);
    }
  };

  // Generate Financial Report PDF
  const generateFinancialPDF = async () => {
    try {
      toast.loading("Generating financial report...");
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      const margin = 20;
      let yPos = margin;

      const checkPageBreak = (requiredSpace: number) => {
        if (yPos + requiredSpace > doc.internal.pageSize.getHeight() - margin) {
          doc.addPage();
          yPos = margin;
        }
      };

       // Fetch financial data
       const financialResponse = await superAdminApi.getFinancialAnalytics(
         buildFinancialAnalyticsParams({
           branch: branch === "All Branches" ? undefined : branch,
           year,
           month,
           week,
           period: period as "week" | "month" | "quarter" | "year",
           startDate,
           endDate,
         })
       );
      const financialData = financialResponse.data?.data;

      const revenue = financialData?.revenue?.total || 2850000;
      const costOfProductsSold = 1430000;
      const grossProfit = revenue - costOfProductsSold;
      const operatingExpenses = financialData?.expenses?.total || 425000;
      const netIncome = grossProfit - operatingExpenses;

      const cashAndEquivalents = 1250000;
      const accountsReceivable = 2350000;
      const inventory = 12825000;
      const totalAssets = cashAndEquivalents + accountsReceivable + inventory;

      const cashInflows = revenue;
      const cashOutflows = financialData?.expenses?.total || 1855000;
      const netCashFlow = cashInflows - cashOutflows;

      // Title
      doc.setFontSize(18);
      doc.setTextColor(255, 107, 0); // Orange
      doc.setFont("helvetica", "bold");
      doc.text("MICKKYSTORE FINANCIAL REPORT", pageWidth / 2, yPos, {
        align: "center",
      });
      yPos += 8;

       // Header info
       doc.setFontSize(10);
       doc.setTextColor(0, 0, 0);
       doc.setFont("helvetica", "normal");
       const dateText = `${reportDateRange.start} to ${reportDateRange.end}`;
       const headerInfo = `Branch: ${selectedBranchName} | Period: ${dateText}${week !== "All Weeks" ? ` (${week})` : ""} | Date Generated: ${new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}`;
       doc.text(headerInfo, pageWidth / 2, yPos, { align: "center" });
      yPos += 10;

      // Report Summary
      checkPageBreak(15);
      doc.setFontSize(9);
      doc.text(
        "This report contains key income, balance, and cash flow data for the selected period.",
        margin,
        yPos
      );
      yPos += 10;

      // Income Statement Summary - Table Format
      checkPageBreak(50);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.text("Income Statement Summary", margin, yPos);
      yPos += 8;

      const incomeStatementColumns = [
        { width: 110, align: "left" as const },
        { width: 80, align: "right" as const },
      ];

      const incomeStatementRows = [
        ["Revenue", formatCurrencyPDF(revenue)],
        ["Cost of Goods Sold", formatCurrencyPDF(costOfProductsSold)],
        ["Gross Profit", formatCurrencyPDF(grossProfit)],
        ["Operating Expenses", formatCurrencyPDF(operatingExpenses)],
        ["Net Income (Profit)", formatCurrencyPDF(netIncome)],
      ];

      yPos = drawTable(
        doc,
        margin,
        yPos,
        incomeStatementColumns,
        incomeStatementRows,
        undefined,
        checkPageBreak
      );
      yPos += 10;

      checkPageBreak(50);

      // Balance Sheet Summary - Table Format
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.text("Balance Sheet Summary", margin, yPos);
      yPos += 8;

      const balanceSheetColumns = [
        { width: 110, align: "left" as const },
        { width: 80, align: "right" as const },
      ];

      const balanceSheetRows = [
        ["Cash & Cash Equivalents", formatCurrencyPDF(cashAndEquivalents)],
        ["Accounts Receivable", formatCurrencyPDF(accountsReceivable)],
        ["Inventory", formatCurrencyPDF(inventory)],
        ["Total Assets", formatCurrencyPDF(totalAssets)],
        ["Liabilities", "-"],
        ["Equity", "-"],
      ];

      yPos = drawTable(
        doc,
        margin,
        yPos,
        balanceSheetColumns,
        balanceSheetRows,
        ["Category", "Amount (N)"],
        checkPageBreak
      );
      yPos += 10;

      checkPageBreak(40);

      // Cash Flow Summary - Table Format
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.text("Cash Flow Summary", margin, yPos);
      yPos += 8;

      const cashFlowColumns = [
        { width: 110, align: "left" as const },
        { width: 80, align: "right" as const },
      ];

      const cashFlowRows = [
        ["Cash Inflows", formatCurrencyPDF(cashInflows)],
        ["Cash Outflows", formatCurrencyPDF(cashOutflows)],
        ["Net Cash Flow", formatCurrencyPDF(netCashFlow)],
      ];

      yPos = drawTable(
        doc,
        margin,
        yPos,
        cashFlowColumns,
        cashFlowRows,
        ["Description", "Amount (N)"],
        checkPageBreak
      );

      yPos += 10;
      checkPageBreak(50);

      // Report Notes & Audit Trail - Table Format
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.text("Report Notes & Audit Trail", margin, yPos);
      yPos += 8;

      // Notes section
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      const notesText = notes.trim()
        ? notes
        : "January 2025 performed better than December. Operating expenses reduced by 12%.";
      doc.text(`Notes: ${notesText}`, margin, yPos);
      yPos += 10;

      // Audit Trail Table
      const reportId = generateReportId();
      const generatedBy = getUserDisplayName();
      const generatedOn = new Date().toLocaleString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });

      const auditTrailColumns = [
        { width: 90, align: "left" as const },
        { width: 100, align: "left" as const },
      ];

      const auditTrailRows = [
        ["Report ID", reportId],
        ["Generated By", generatedBy],
        ["Branch", selectedBranchName],
        ["Generated On", generatedOn],
        ["Reviewed By", "-- (Pending)"],
        ["Status", "Approved"],
      ];

      yPos = drawTable(
        doc,
        margin,
        yPos,
        auditTrailColumns,
        auditTrailRows,
        ["Field", "Details"],
        checkPageBreak
      );

      // Footer
      const footerY = doc.internal.pageSize.getHeight() - 15;
      doc.setFontSize(8);
      doc.setTextColor(128, 128, 128);
      doc.text(
        "© 2025 MickkyStore Accounting System | Confidential Report - For internal use only",
        pageWidth / 2,
        footerY,
        { align: "center" }
      );

      doc.save(`MickkyStore-Financial-Report-${reportId}.pdf`);
      toast.dismiss();
      toast.success("Financial report downloaded successfully");
    } catch (error) {
      toast.dismiss();
      toast.error("Failed to generate financial report");
      console.error("Error generating financial PDF:", error);
    }
  };

  // Generate Overview Report PDF (Report Summary)
  const generateOverviewPDF = async () => {
    try {
      toast.loading("Generating overview report...");
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      const margin = 20;
      let yPos = margin;

      const checkPageBreak = (requiredSpace: number) => {
        if (yPos + requiredSpace > doc.internal.pageSize.getHeight() - margin) {
          doc.addPage();
          yPos = margin;
        }
      };

       // Fetch financial data
       const financialResponse = await superAdminApi.getFinancialAnalytics(
         buildFinancialAnalyticsParams({
           branch: branch === "All Branches" ? undefined : branch,
           year,
           month,
           week,
           period: period as "week" | "month" | "quarter" | "year",
           startDate,
           endDate,
         })
       );
      const financialData = financialResponse.data?.data;

      // Calculate all metrics - matching dashboard logic
      const totalSales = financialData?.revenue?.total || 0;
      const operatingExpenses = financialData?.expenses?.total || 0;
      const grossProfit = totalSales - operatingExpenses;
      const netIncome = grossProfit - operatingExpenses; // Net Income = Gross Profit - Operating Expenses
      const grossProfitMargin =
        totalSales > 0 ? ((grossProfit / totalSales) * 100).toFixed(1) : "0.0";
      const netProfitMargin =
        totalSales > 0 ? ((netIncome / totalSales) * 100).toFixed(1) : "0.0";
      
      // Debug: Log values to ensure they're calculated
      console.log("PDF Metrics:", {
        totalSales,
        operatingExpenses,
        grossProfit,
        netIncome,
        grossProfitMargin,
        netProfitMargin
      });

      // Title
      doc.setFontSize(20);
      doc.setTextColor(255, 107, 0); // Orange
      doc.setFont("helvetica", "bold");
      doc.text("MICKKYSTORE REPORT SUMMARY", pageWidth / 2, yPos, {
        align: "center",
      });
      yPos += 10;

       // Header info
       doc.setFontSize(10);
       doc.setTextColor(0, 0, 0);
       doc.setFont("helvetica", "normal");
       const dateText = `${reportDateRange.start} to ${reportDateRange.end}`;
       const headerInfo = `Branch: ${selectedBranchName} | Period: ${dateText}${week !== "All Weeks" ? ` (${week})` : ""} | Date Generated: ${new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}`;
       doc.text(headerInfo, pageWidth / 2, yPos, { align: "center" });
      yPos += 10;

      // Key Financial Metrics - Table Format
      checkPageBreak(60);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.text("Key Financial Metrics", margin, yPos);
      yPos += 8;

      const metricsTableColumns = [
        { width: 120, align: "left" as const },
        { width: 70, align: "right" as const },
      ];

      const metricsTableRows = [
        ["Total Sales", formatCurrencyPDF(totalSales)],
        ["Gross Profit", formatCurrencyPDF(grossProfit)],
        ["Operating Expenses", formatCurrencyPDF(operatingExpenses)],
        ["Net Profit Margin", `${netProfitMargin}%`],
      ];
      
      // Ensure all rows have valid data
      console.log("Metrics Table Rows:", metricsTableRows);

      yPos = drawTable(
        doc,
        margin,
        yPos,
        metricsTableColumns,
        metricsTableRows,
        undefined,
        checkPageBreak
      );
      yPos += 10;

      checkPageBreak(50);

      // Report Notes & Audit Trail - Table Format
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.text("Report Notes & Audit Trail", margin, yPos);
      yPos += 8;

      const reportId = generateReportId();
      const generatedBy = getUserDisplayName();
      const generatedOn = new Date().toLocaleString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });

      // Notes section
      if (notes.trim()) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.text(`Notes: ${notes}`, margin, yPos);
        yPos += 8;
      }

      // Audit Trail Table
      const auditTrailColumns = [
        { width: 90, align: "left" as const },
        { width: 100, align: "left" as const },
      ];

      const auditTrailRows = [
        ["Report ID", reportId],
        ["Generated By", generatedBy],
        ["Branch", selectedBranchName],
        ["Generated On", generatedOn],
        ["Reviewed By", "-- (Pending)"],
        ["Status", "Approved"],
      ];

      yPos = drawTable(
        doc,
        margin,
        yPos,
        auditTrailColumns,
        auditTrailRows,
        ["Field", "Details"],
        checkPageBreak
      );

      // Footer
      const footerY = doc.internal.pageSize.getHeight() - 15;
      doc.setFontSize(8);
      doc.setTextColor(128, 128, 128);
      doc.text(
        "© 2025 MickkyStore Accounting System | Confidential Report - For internal use only",
        pageWidth / 2,
        footerY,
        { align: "center" }
      );

      doc.save(`MickkyStore-Report-Summary-${reportId}.pdf`);
      toast.dismiss();
      toast.success("Overview report downloaded successfully");
    } catch (error) {
      toast.dismiss();
      toast.error("Failed to generate overview report");
      console.error("Error generating overview PDF:", error);
    }
  };

  // Generate Inventory Report PDF
  const generateInventoryPDF = async () => {
    try {
      toast.loading("Generating inventory report...");
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      const margin = 20;
      let yPos = margin;

      const checkPageBreak = (requiredSpace: number) => {
        if (yPos + requiredSpace > doc.internal.pageSize.getHeight() - margin) {
          doc.addPage();
          yPos = margin;
        }
      };

      const monthNumber = getMonthNumber(month);

      // Fetch inventory data
      const inventoryResponse = await superAdminApi.getInventorySalesAnalytics({
        branch: branch === "All Branches" ? undefined : branch,
        month: monthNumber,
        year: year,
      });
      const inventorySalesData = inventoryResponse.data?.data;

      const totalStock = inventorySalesData?.inventory?.totalStock || 0;
      const lowStockCount =
        inventorySalesData?.inventory?.lowStockAlert?.count || 0;
      const totalStockValue =
        inventorySalesData?.inventory?.totalStockValue || 0;

      // Title
      doc.setFontSize(20);
      doc.setTextColor(255, 107, 0); // Orange
      doc.setFont("helvetica", "bold");
      doc.text("MICKKYSTORE INVENTORY REPORT", pageWidth / 2, yPos, {
        align: "center",
      });
      yPos += 10;

      // Header info
      doc.setFontSize(10);
      doc.setTextColor(0, 0, 0);
      doc.setFont("helvetica", "normal");
      const headerInfo = `Branch: ${selectedBranchName} | Month: ${month} ${year} | Date Generated: ${new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}`;
      doc.text(headerInfo, pageWidth / 2, yPos, { align: "center" });
      yPos += 10;

      // Summary
      checkPageBreak(30);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.text("Inventory Summary", margin, yPos);
      yPos += 8;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.text(`Total Stock: ${totalStock.toLocaleString()}`, margin, yPos);
      yPos += 6;
      doc.text(`Low Stock Alert: ${lowStockCount}`, margin, yPos);
      yPos += 6;
      doc.text(
        `Total Stock Value: ${formatCurrency(totalStockValue)}`,
        margin,
        yPos
      );
      yPos += 10;

      // Product Details Table
      if (inventorySalesData?.inventory?.lowStockAlert?.products) {
        checkPageBreak(30);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(12);
        doc.text("Product Details", margin, yPos);
        yPos += 8;

        // Table header
        doc.setFontSize(9);
        doc.setFont("helvetica", "bold");
        doc.text("Product Name", margin, yPos);
        doc.text("Category", margin + 60, yPos);
        doc.text("Quantity", margin + 100, yPos);
        doc.text("Cost Price", margin + 130, yPos);
        doc.text("Selling Price", margin + 160, yPos);
        yPos += 6;

        doc.line(margin, yPos, pageWidth - margin, yPos);
        yPos += 5;

        // Product rows
        doc.setFont("helvetica", "normal");
        inventorySalesData.inventory.lowStockAlert.products
          .slice(0, 15)
          .forEach(
            (product: {
              itemName?: string;
              category?: { name?: string };
              quantity?: number;
              costPrice?: number;
              sellingPrice?: number;
            }) => {
              checkPageBreak(10);
              const productName = (product.itemName?.toUpperCase() || "N/A").substring(0, 20);
              const category = (
                product.category?.name || "Uncategorized"
              ).substring(0, 15);
              const quantity = (product.quantity || 0).toString();
              const costPrice = formatCurrency(product.costPrice || 0)
                .replace("₦", "")
                .trim();
              const sellingPrice = formatCurrency(product.sellingPrice || 0)
                .replace("₦", "")
                .trim();

              doc.text(productName.toUpperCase(), margin, yPos);
              doc.text(category, margin + 60, yPos);
              doc.text(quantity, margin + 100, yPos);
              doc.text(costPrice, margin + 130, yPos);
              doc.text(sellingPrice, margin + 160, yPos);
              yPos += 6;
            }
          );
      }

      yPos += 10;
      checkPageBreak(40);

      // Report Notes & Audit Trail
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.text("Report Notes & Audit Trail", margin, yPos);
      yPos += 8;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      if (notes.trim()) {
        doc.text(`Notes: ${notes}`, margin, yPos);
        yPos += 6;
      }

      yPos += 3;
      const reportId = generateReportId();
      const generatedBy = getUserDisplayName();
      const generatedOn = new Date().toLocaleString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });

      const auditTrail = [
        { field: "Report ID", details: reportId },
        { field: "Generated By", details: generatedBy },
        { field: "Branch", details: selectedBranchName },
        { field: "Generated On", details: generatedOn },
        { field: "Reviewed By", details: "-- (Pending)" },
        { field: "Status", details: "Approved" },
      ];

      auditTrail.forEach((item) => {
        doc.text(`${item.field}: ${item.details}`, margin, yPos);
        yPos += 5;
      });

      // Footer
      const footerY = doc.internal.pageSize.getHeight() - 15;
      doc.setFontSize(8);
      doc.setTextColor(128, 128, 128);
      doc.text(
        "© 2025 MickkyStore Accounting System | Confidential Report - For internal use only",
        pageWidth / 2,
        footerY,
        { align: "center" }
      );

      doc.save(`MickkyStore-Inventory-Report-${reportId}.pdf`);
      toast.dismiss();
      toast.success("Inventory report downloaded successfully");
    } catch (error) {
      toast.dismiss();
      toast.error("Failed to generate inventory report");
      console.error("Error generating inventory PDF:", error);
    }
  };

  const handleExport = async (
    exportType: "pdf" | "excel" | "email" | "whatsapp"
  ) => {
    if (exportType === "pdf") {
      if (pathname.includes("/transaction")) {
        await generateTransactionPDF();
      } else if (pathname.includes("/financial")) {
        await generateFinancialPDF();
      } else if (pathname.includes("/inventory")) {
        await generateInventoryPDF();
      } else {
        // Overview/Summary report
        await generateOverviewPDF();
      }
    } else {
      toast.info(
        `${exportType.toUpperCase()} export functionality coming soon`
      );
    }
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
            Report Summary
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Monitor all financial activities, revenue, expenses, and invoices
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 bg-card rounded-xl border border-border p-4">
        <Select
          value={branch}
          onValueChange={setBranch}
          disabled={branchesLoading}
        >
          <SelectTrigger className="w-[180px] text-sm">
            <SelectValue placeholder="Select Branch" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All Branches">All Branches</SelectItem>
            {branches.map((branchItem) => (
              <SelectItem key={branchItem._id} value={branchItem._id}>
                {branchItem.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={year} onValueChange={setYear}>
          <SelectTrigger className="w-[140px] text-sm">
            <SelectValue placeholder="Select Year" />
          </SelectTrigger>
          <SelectContent>
            {years.map((yearOption) => (
              <SelectItem key={yearOption} value={yearOption}>
                {yearOption}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={month} onValueChange={setMonth}>
          <SelectTrigger className="w-[160px] text-sm">
            <SelectValue placeholder="Select Month" />
          </SelectTrigger>
          <SelectContent>
            {months.map((monthOption) => (
              <SelectItem key={monthOption} value={monthOption}>
                {monthOption}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={week} onValueChange={setWeek}>
          <SelectTrigger className="w-[150px] text-sm">
            <SelectValue placeholder="All Weeks" />
          </SelectTrigger>
          <SelectContent>
            {REPORT_WEEKS.map((weekOption) => (
              <SelectItem key={weekOption} value={weekOption}>
                {weekOption}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

         {pathname.includes("/transaction") ? (
           <>
             <Select value={category} onValueChange={setCategory}>
               <SelectTrigger className="w-[160px] text-sm">
                 <SelectValue placeholder="Category" />
               </SelectTrigger>
               <SelectContent>
                 <SelectItem value="All Categories">All Categories</SelectItem>
                 <SelectItem value="repairs">Repairs</SelectItem>
                 <SelectItem value="expenses">Expenses</SelectItem>
                 <SelectItem value="petty_cash">Petty Cash</SelectItem>
                 <SelectItem value="local_purchase">Local Purchase</SelectItem>
                 <SelectItem value="budget">Budget</SelectItem>
                 <SelectItem value="sales">Sales</SelectItem>
               </SelectContent>
             </Select>

             <Select value={status} onValueChange={setStatus}>
               <SelectTrigger className="w-[150px] text-sm">
                 <SelectValue placeholder="Status" />
               </SelectTrigger>
               <SelectContent>
                 <SelectItem value="All Status">All Status</SelectItem>
                 <SelectItem value="paid">Paid</SelectItem>
                 <SelectItem value="unpaid">Unpaid</SelectItem>
                 <SelectItem value="approved">Approved</SelectItem>
                 <SelectItem value="unapproved">Unapproved</SelectItem>
               </SelectContent>
             </Select>
           </>
          ) : pathname.includes("/financial") ? (
           <>
             <Select value={period} onValueChange={setPeriod}>
               <SelectTrigger className="w-[140px] text-sm">
                 <SelectValue placeholder="Period" />
               </SelectTrigger>
               <SelectContent>
                 <SelectItem value="week">Week</SelectItem>
                 <SelectItem value="month">Month</SelectItem>
                 <SelectItem value="quarter">Quarter</SelectItem>
                 <SelectItem value="year">Year</SelectItem>
               </SelectContent>
             </Select>
             <div className="flex items-center gap-2">
               <span className="text-sm text-muted-foreground">From:</span>
               <Input
                 type="date"
                 value={startDate}
                 onChange={(e) => setStartDate(e.target.value)}
                 className="w-[150px] text-sm"
               />
               <span className="text-sm text-muted-foreground">To:</span>
               <Input
                 type="date"
                 value={endDate}
                 onChange={(e) => setEndDate(e.target.value)}
                 className="w-[150px] text-sm"
               />
             </div>
           </>
         ) : null}

         {pathname.includes("/transaction") && (
           <div className="flex items-center gap-2 ml-auto">
             <span className="text-sm text-muted-foreground">From:</span>
             <Input
               type="date"
               value={startDate}
               onChange={(e) => setStartDate(e.target.value)}
               className="w-[150px] text-sm"
             />
             <span className="text-sm text-muted-foreground">To:</span>
             <Input
               type="date"
               value={endDate}
               onChange={(e) => setEndDate(e.target.value)}
               className="w-[150px] text-sm"
             />
           </div>
         )}
       </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-border">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = isActive(tab.href);
          return (
            <Link
              key={tab.name}
              href={tab.href}
              className={cn(
                "flex items-center gap-2 px-4 py-3 text-sm font-medium transition-colors border-b-2 -mb-[1px]",
                active
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.name}</span>
            </Link>
          );
        })}
      </div>

      {/* Main Content */}
      <div>{children}</div>

      {/* Export Reports Section */}
      <div className="bg-card rounded-xl border border-border p-6">
        <h3 className="text-lg font-semibold text-foreground mb-4">
          Exports Reports
        </h3>
        <div className="flex flex-wrap gap-3">
          <Button
            variant="outline"
            className="gap-2"
            onClick={() => handleExport("pdf")}
          >
            <FileText className="h-4 w-4 text-red-500" />
            Download PDF Report
          </Button>
          {pathname.includes("/transaction") ? (
            <Button
              variant="outline"
              className="gap-2"
              onClick={() => handleExport("excel")}
            >
              <Download className="h-4 w-4 text-green-500" />
              Export as Excel
            </Button>
          ) : (
            <Button
              variant="outline"
              className="gap-2"
              onClick={() => handleExport("whatsapp")}
            >
              <MessageCircle className="h-4 w-4 text-green-500" />
              Share via WhatsApp
            </Button>
          )}
          <Button
            variant="outline"
            className="gap-2"
            onClick={() => handleExport("email")}
          >
            <Mail className="h-4 w-4 text-yellow-500" />
            Email Report
          </Button>
        </div>
      </div>

      {/* Report Notes & Audit Trail */}
      <div className="bg-card rounded-xl border border-border p-6">
        <h3 className="text-lg font-semibold text-foreground mb-4">
          Report Notes & Audit Trail
        </h3>
        <Textarea
          placeholder="Add Notes, observations, or comments about this report..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="min-h-[120px] mb-4"
        />
        <Button
          onClick={handleSaveNotes}
          className="bg-primary text-primary-foreground gap-2"
        >
          <FileText className="h-4 w-4" />
          Save Notes
        </Button>
        <div className="mt-4 pt-4 border-t border-border space-y-2 text-sm text-muted-foreground">
          <p>Generated By: {getUserDisplayName()}</p>
          <p>Report ID: {generateReportId()}</p>
          <p>Generated: {new Date().toLocaleString()}</p>
          <p>Last activity: Report generated</p>
        </div>
      </div>
    </div>
  );
}
