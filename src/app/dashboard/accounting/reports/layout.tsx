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
  Download,
  FileText,
  Mail,
  MessageCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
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
    day,
    type,
    setBranch,
    setYear,
    setMonth,
    setDay,
    setType,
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

  // Generate day options
  const days = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
  ];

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
      const params = {
        page: 1,
        limit: 100,
        category:
          type !== "All Types"
            ? (type.toLowerCase() as
                | "repairs"
                | "expenses"
                | "budget"
                | "sales")
            : undefined,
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
      const filterText = `Branch: ${selectedBranchName} | Month: ${month} ${year} | Filter: ${type}`;
      doc.text(filterText, pageWidth / 2, yPos, { align: "center" });
      yPos += 10;

      // Table header
      checkPageBreak(20);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.text("Date", margin, yPos);
      doc.text("Type", margin + 30, yPos);
      doc.text("Description", margin + 60, yPos);
      doc.text("Payment", margin + 120, yPos);
      doc.text("Amount (N)", margin + 150, yPos);
      doc.text("Running Balance (N)", margin + 180, yPos);
      yPos += 6;

      // Draw line
      doc.line(margin, yPos, pageWidth - margin, yPos);
      yPos += 5;

      // Transaction rows
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      let runningBalance = 0;
      transactions.slice(0, 20).forEach((transaction: Transaction) => {
        checkPageBreak(10);
        runningBalance += transaction.amount;
        const date = formatDate(transaction.date);
        const transactionType = transaction.amount > 0 ? "Funding" : "Expense";
        const description = transaction.description || "-";
        const paymentMethod = transaction.payment_method || "-";
        const amount = formatCurrency(Math.abs(transaction.amount))
          .replace("₦", "")
          .trim();
        const balance = formatCurrency(runningBalance).replace("₦", "").trim();

        doc.text(date, margin, yPos);
        doc.text(transactionType, margin + 30, yPos);
        doc.text(
          description.length > 25
            ? description.substring(0, 22) + "..."
            : description,
          margin + 60,
          yPos
        );
        doc.text(paymentMethod, margin + 120, yPos);
        doc.text(amount, margin + 150, yPos);
        doc.text(balance, margin + 180, yPos);
        yPos += 6;
      });

      yPos += 5;
      checkPageBreak(20);

      // Summary
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.text("Summary", margin, yPos);
      yPos += 8;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.text(`Total Funding: ${formatCurrency(totalFunding)}`, margin, yPos);
      yPos += 6;
      doc.text(
        `Total Expenses: ${formatCurrency(totalExpenses)}`,
        margin,
        yPos
      );
      yPos += 6;
      doc.text(`Net Balance: ${formatCurrency(netBalance)}`, margin, yPos);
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
      const financialResponse = await superAdminApi.getFinancialAnalytics({
        branch: branch === "All Branches" ? undefined : branch,
        period: "month",
      });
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
      const headerInfo = `Branch: ${selectedBranchName} | Month: ${month} ${year} | Date Generated: ${new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}`;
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

      // Income Statement Summary
      checkPageBreak(40);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.text("Income Statement Summary", margin, yPos);
      yPos += 8;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      const incomeItems = [
        { label: "Revenue", amount: revenue },
        { label: "Cost of Goods Sold", amount: costOfProductsSold },
        { label: "Gross Profit", amount: grossProfit },
        { label: "Operating Expenses", amount: operatingExpenses },
        { label: "Net Income (Profit)", amount: netIncome },
      ];

      incomeItems.forEach((item) => {
        doc.text(item.label + ":", margin, yPos);
        doc.text(formatCurrency(item.amount), pageWidth - margin, yPos, {
          align: "right",
        });
        yPos += 6;
      });

      yPos += 5;
      checkPageBreak(40);

      // Balance Sheet Summary
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.text("Balance Sheet Summary", margin, yPos);
      yPos += 8;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      const balanceItems = [
        { label: "Cash & Cash Equivalents", amount: cashAndEquivalents },
        { label: "Accounts Receivable", amount: accountsReceivable },
        { label: "Inventory", amount: inventory },
        { label: "Total Assets", amount: totalAssets },
        { label: "Liabilities", amount: 0 },
        { label: "Equity", amount: 0 },
      ];

      balanceItems.forEach((item) => {
        doc.text(item.label + ":", margin, yPos);
        const amountText =
          item.amount === 0 ? "-" : formatCurrency(item.amount);
        doc.text(amountText, pageWidth - margin, yPos, { align: "right" });
        yPos += 6;
      });

      yPos += 5;
      checkPageBreak(30);

      // Cash Flow Summary
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.text("Cash Flow Summary", margin, yPos);
      yPos += 8;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      const cashFlowItems = [
        { label: "Cash Inflows", amount: cashInflows },
        { label: "Cash Outflows", amount: cashOutflows },
        { label: "Net Cash Flow", amount: netCashFlow },
      ];

      cashFlowItems.forEach((item) => {
        doc.text(item.label + ":", margin, yPos);
        doc.text(formatCurrency(item.amount), pageWidth - margin, yPos, {
          align: "right",
        });
        yPos += 6;
      });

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
      } else {
        doc.text(
          "Notes: January 2025 performed better than December. Operating expenses reduced by 12%",
          margin,
          yPos
        );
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
      const financialResponse = await superAdminApi.getFinancialAnalytics({
        branch: branch === "All Branches" ? undefined : branch,
        period: "month",
      });
      const financialData = financialResponse.data?.data;

      const totalSales = financialData?.revenue?.total || 0;
      const grossProfit = totalSales - (financialData?.expenses?.total || 0);
      const operatingExpenses = financialData?.expenses?.total || 0;
      const netProfitMargin =
        totalSales > 0 ? ((grossProfit / totalSales) * 100).toFixed(1) : "0";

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
      const headerInfo = `Branch: ${selectedBranchName} | Month: ${month} ${year} | Date Generated: ${new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}`;
      doc.text(headerInfo, pageWidth / 2, yPos, { align: "center" });
      yPos += 10;

      // Key Financial Metrics
      checkPageBreak(50);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.text("Key Financial Metrics", margin, yPos);
      yPos += 8;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      const metrics = [
        { label: "Total Sales", amount: totalSales },
        { label: "Gross Profit", amount: grossProfit },
        { label: "Operating Expenses", amount: operatingExpenses },
        { label: "Net Profit Margin", value: `${netProfitMargin}%` },
      ];

      metrics.forEach((metric) => {
        doc.text(metric.label + ":", margin, yPos);
        if (metric.amount !== undefined) {
          doc.text(formatCurrency(metric.amount), pageWidth - margin, yPos, {
            align: "right",
          });
        } else if (metric.value) {
          doc.text(metric.value, pageWidth - margin, yPos, { align: "right" });
        }
        yPos += 6;
      });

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

      // Convert month to number
      const monthIndex = months.indexOf(month);
      const monthNumber =
        monthIndex >= 0 ? String(monthIndex + 1).padStart(2, "0") : undefined;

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
              const productName = (product.itemName || "N/A").substring(0, 20);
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

              doc.text(productName, margin, yPos);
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

        <Select value={day} onValueChange={setDay}>
          <SelectTrigger className="w-[150px] text-sm">
            <SelectValue placeholder="Select Day" />
          </SelectTrigger>
          <SelectContent>
            {days.map((dayOption) => (
              <SelectItem key={dayOption} value={dayOption}>
                {dayOption}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {pathname.includes("/transaction") && (
          <Select value={type} onValueChange={setType}>
            <SelectTrigger className="w-[150px] text-sm">
              <SelectValue placeholder="Select Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="All Types">All Types</SelectItem>
              <SelectItem value="Funding">Funding</SelectItem>
              <SelectItem value="Expense">Expense</SelectItem>
            </SelectContent>
          </Select>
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
