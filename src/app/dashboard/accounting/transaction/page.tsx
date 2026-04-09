"use client";

import Link from "next/link";
import {
  Search,
  ChevronDown,
  Plus,
  Download,
  TrendingUp,
  TrendingDown,
  FileText,
  Receipt,
  DollarSign,
  Calendar,
  ArrowUpRight,
  Loader2,
  ShoppingCart,
  ArrowLeftRight,
  Activity,
  BarChart3,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { useState, useCallback, useMemo } from "react";
import {
  useInvoices,
  useInvoiceOperations,
} from "../../../../hooks/useInvoices";
import { accountingApi, UpdateTransactionRequest } from "../../../../api/accountingApi";
import { branchesApi, Branch } from "../../../../api/branchesApi";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { exportData } from "@/utils/exportData";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Invoice } from "../../../../api/invoicesApi";

interface DropdownProps {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  options: string[];
  selected: string;
  onSelect: (option: string) => void;
  placeholder: string;
}

interface BranchOption {
  value: string;
  label: string;
}

const TransactionsPage = () => {
  const [locationOpen, setLocationOpen] = useState(false);
  const [dateFilterOpen, setDateFilterOpen] = useState(false);
  const [categoryFilterOpen, setCategoryFilterOpen] = useState(false);
  const [statusFilterOpen, setStatusFilterOpen] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState("All Branches");
  const [selectedLocationId, setSelectedLocationId] = useState<string>("");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All Categories");
  const [selectedStatus, setSelectedStatus] = useState("All Status");
  const [currentPage, setCurrentPage] = useState(1);
  const [transactionsPage, setTransactionsPage] = useState(1);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [isInvoiceDialogOpen, setIsInvoiceDialogOpen] = useState(false);

  // Invoice operations hook
  const { updateStatus, loading: updateStatusLoading } = useInvoiceOperations();
  const [transactionStatusLoading, setTransactionStatusLoading] = useState<string | null>(null);

  // Transactions API state
  const [transactions, setTransactions] = useState<
    {
      _id: string;
      transaction_id: string;
      date: string;
      description: string;
      category: string;
      amount: number;
      status: string;
      branch: { _id: string; name: string };
    }[]
  >([]);
  const [transactionsLoading, setTransactionsLoading] = useState(false);
  const [transactionsError, setTransactionsError] = useState<string | null>(
    null
  );
  const [transactionsPagination, setTransactionsPagination] = useState<{
    page: number;
    limit: number;
    total: number;
    pages: number;
  } | null>(null);

  // Branches API state
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchesLoading, setBranchesLoading] = useState(false);
  const [, setBranchesError] = useState<string | null>(null);

  // Invoices API integration
  const {
    data: invoices,
    loading: invoicesLoading,
    error: invoicesError,
    pagination: invoicesPagination,
  } = useInvoices({
    page: currentPage,
    limit: 10,
    search: searchTerm || undefined,
    branch: selectedLocationId || undefined,
    status:
      selectedStatus !== "All Status"
        ? (selectedStatus.toLowerCase().replace(" ", "_") as
            | "paid"
            | "unpaid"
            | "overdue"
            | "cancelled")
        : undefined,
  });

  // Dynamic branch options from API
  const branchOptions: BranchOption[] = [
    { value: "All Branches", label: "All Branches" },
    ...branches.map((branch) => ({
      value: branch._id,
      label: branch.name,
    })),
  ];

  const dateRanges: string[] = [
    "Today",
    "This Week",
    "This Month",
    "Last Month",
    "Custom",
  ];
  const categories: string[] = [
    "All Categories",
    "Repairs",
    "Expenses",
    "Budget",
    "Sales",
  ];
  const statuses: string[] = [
    "All Status",
    "Approved",
    "Unpaid",
    "Paid",
    "Pending",
  ];

  // Calculate metrics
  const metrics = useMemo(() => {
    const totalTransactions = transactionsPagination?.total || 0;
    const totalInvoices = invoicesPagination?.total_items || 0;
    const totalTransactionAmount = transactions.reduce(
      (sum, t) => sum + (t.amount || 0),
      0
    );
    const totalInvoiceAmount = invoices.reduce(
      (sum, i) => sum + (i.sub_total || 0) + (i.delivery_fee || 0),
      0
    );
    const paidTransactions = transactions.filter(
      (t) => t.status === "paid" || t.status === "approved"
    ).length;
    const unpaidInvoices = invoices.filter(
      (i) => i.status === "unpaid" || i.status === "overdue"
    ).length;
    const totalProfit = totalInvoiceAmount - totalTransactionAmount;
    const profitPercentage =
      totalTransactionAmount > 0
        ? ((totalProfit / totalTransactionAmount) * 100).toFixed(1)
        : "0";

    return {
      totalTransactions,
      totalInvoices,
      totalTransactionAmount,
      totalInvoiceAmount,
      paidTransactions,
      unpaidInvoices,
      totalProfit,
      profitPercentage,
    };
  }, [transactions, invoices, transactionsPagination, invoicesPagination]);

  // Prepare chart data from transactions
  const chartData = useMemo(() => {
    // Group transactions by date
    const groupedByDate = transactions.reduce((acc, transaction) => {
      const date = new Date(transaction.date)?.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
      if (!acc[date]) {
        acc[date] = { date, amount: 0, count: 0 };
      }
      acc[date].amount += transaction.amount || 0;
      acc[date].count += 1;
      return acc;
    }, {} as Record<string, { date: string; amount: number; count: number }>);

    // Convert to array and sort by date
    const data = Object.values(groupedByDate)
      .sort((a, b) => {
        const dateA = new Date(a.date);
        const dateB = new Date(b.date);
        return dateA.getTime() - dateB.getTime();
      })
      .slice(-7); // Last 7 days

    return data.length > 0
      ? data
      : [
          { date: "Mon", amount: 0, count: 0 },
          { date: "Tue", amount: 0, count: 0 },
          { date: "Wed", amount: 0, count: 0 },
          { date: "Thu", amount: 0, count: 0 },
          { date: "Fri", amount: 0, count: 0 },
        ];
  }, [transactions]);

  // Fetch branches
  const fetchBranches = async () => {
    setBranchesLoading(true);
    setBranchesError(null);
    try {
      const response = await branchesApi.getBranches({
        status: "Active",
        limit: 100,
      });
      if (response.data?.branches) {
        setBranches(response.data.branches);
      }
    } catch (err: unknown) {
      console.error("Error loading branches:", err);
      setBranchesError("Failed to load branches");
    } finally {
      setBranchesLoading(false);
    }
  };

  // Fetch transactions
  const fetchTransactions = useCallback(async () => {
    setTransactionsLoading(true);
    setTransactionsError(null);
    try {
      const params = {
        page: transactionsPage,
        limit: 10,
        search: searchTerm || undefined,
        category:
          selectedCategory !== "All Categories"
            ? (selectedCategory.toLowerCase() as
                | "repairs"
                | "expenses"
                | "budget"
                | "sales")
            : undefined,
        status:
          selectedStatus !== "All Status"
            ? (selectedStatus.toLowerCase() as
                | "paid"
                | "unpaid"
                | "approved"
                | "unapproved")
            : undefined,
      };

      const response = await accountingApi.getTransactions(params);
      setTransactions(response.data.data);
      if (response.data.pagination) {
        setTransactionsPagination({
          page: response.data.pagination.current_page || 1,
          limit: response.data.pagination.items_per_page || 10,
          total: response.data.pagination.total_items || 0,
          pages: response.data.pagination.total_pages || 1,
        });
      }
    } catch (err: unknown) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to fetch transactions";
      setTransactionsError(errorMessage);
    } finally {
      setTransactionsLoading(false);
    }
  }, [transactionsPage, searchTerm, selectedCategory, selectedStatus]);

  // Fetch branches on mount
  useEffect(() => {
    fetchBranches();
  }, []);

  // Fetch transactions on mount and when filters change
  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  // Handle search input changes
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1);
    setTransactionsPage(1);
  };

  const Dropdown: React.FC<DropdownProps> = ({
    isOpen,
    setIsOpen,
    options,
    selected,
    onSelect,
    placeholder,
  }) => (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="bg-card border border-border rounded-lg px-3 py-2 text-sm text-muted-foreground hover:border-primary hover:bg-muted transition-all duration-200 flex items-center gap-2 min-w-[140px] justify-between shadow-sm"
      >
        <span className="truncate">{selected || placeholder}</span>
        <ChevronDown
          className={`w-4 h-4 text-muted-foreground transition-transform flex-shrink-0 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>
      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute top-full left-0 mt-2 bg-card border border-border rounded-lg shadow-xl z-20 min-w-full max-h-60 overflow-y-auto">
            {options.map((option) => (
              <button
                key={option}
                onClick={() => {
                  onSelect(option);
                  setIsOpen(false);
                }}
                className={`w-full text-left px-4 py-2.5 text-sm transition-colors first:rounded-t-lg last:rounded-b-lg ${
                  selected === option
                    ? "bg-primary/10 text-primary font-medium"
                    : "text-muted-foreground hover:bg-muted"
                }`}
              >
                {option}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );

  const LocationDropdown = () => (
    <div className="relative">
      <button
        onClick={() => setLocationOpen(!locationOpen)}
        className="flex items-center gap-2 bg-card border border-border rounded-lg px-3 py-2 hover:border-primary hover:bg-muted transition-all duration-200 shadow-sm"
      >
        <span className="text-sm text-muted-foreground">Location:</span>
        <span className="text-sm text-primary font-semibold">
          {branchesLoading ? "Loading..." : selectedLocation}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-muted-foreground transition-transform ${
            locationOpen ? "rotate-180" : ""
          }`}
        />
      </button>
      {locationOpen && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => setLocationOpen(false)}
          />
          <div className="absolute top-full left-0 mt-2 bg-card border border-border rounded-lg shadow-xl z-20 min-w-full max-h-60 overflow-y-auto">
            {branchOptions.map((option) => (
              <button
                key={option.value}
                onClick={() => {
                  setSelectedLocation(option.label);
                  setSelectedLocationId(
                    option.value === "All Branches" ? "" : option.value
                  );
                  setLocationOpen(false);
                }}
                className={`w-full text-left px-4 py-2.5 text-sm transition-colors first:rounded-t-lg last:rounded-b-lg ${
                  selectedLocation === option.label
                    ? "bg-primary/10 text-primary font-medium"
                    : "text-muted-foreground hover:bg-muted"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );

  const getStatusStyles = (status: string): string => {
    const styles: { [key: string]: string } = {
      approved:
        "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950 dark:text-emerald-400 dark:border-emerald-800",
      unpaid:
        "bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950 dark:text-amber-400 dark:border-amber-800",
      paid: "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950 dark:text-emerald-400 dark:border-emerald-800",
      overdue:
        "bg-red-50 text-red-700 border border-red-200 dark:bg-red-950 dark:text-red-400 dark:border-red-800",
      "partially-paid":
        "bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-950 dark:text-blue-400 dark:border-blue-800",
      pending: "bg-muted text-muted-foreground border border-border",
      cancelled: "bg-muted text-muted-foreground border border-border",
    };
    return (
      styles[status.toLowerCase()] ||
      "bg-muted text-muted-foreground border border-border"
    );
  };

  // Handle invoice status update
  const handleStatusUpdate = async (
    invoiceId: string,
    newStatus: "paid" | "unpaid" | "overdue" | "cancelled"
  ) => {
    try {
      await updateStatus({ id: invoiceId, status: newStatus });
      toast.success("Invoice status updated successfully");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to update invoice status"
      );
    }
  };

  // Handle transaction status update
  const handleTransactionStatusUpdate = async (
    transactionId: string,
    newStatus: UpdateTransactionRequest["status"]
  ) => {
    setTransactionStatusLoading(transactionId);
    // Optimistic update
    setTransactions((prev) =>
      prev.map((t) =>
        t._id === transactionId ? { ...t, status: newStatus as string } : t
      )
    );
    try {
      await accountingApi.updateTransaction(transactionId, { status: newStatus });
      toast.success("Transaction status updated");
    } catch (error) {
      // Revert on failure
      setTransactions((prev) =>
        prev.map((t) =>
          t._id === transactionId ? { ...t, status: t.status } : t
        )
      );
      toast.error(
        error instanceof Error ? error.message : "Failed to update status"
      );
    } finally {
      setTransactionStatusLoading(null);
    }
  };

  // Handle invoice row click
  const handleInvoiceClick = (invoice: Invoice) => {
    setSelectedInvoice(invoice);
    console.log({ invoice });
    setIsInvoiceDialogOpen(true);
  };

  const handleExport = () => {
    try {
      const dataToExport: Array<Record<string, string | number>> = [];

      // Export Transactions
      if (transactions && transactions.length > 0) {
        transactions.forEach((transaction) => {
          dataToExport.push({
            Type: "Transaction",
            "Transaction ID": transaction.transaction_id,
            Date: new Date(transaction.date)?.toLocaleDateString(),
            Description: transaction.description || "N/A",
            Category: transaction.category,
            Branch: transaction.branch?.name || "N/A",
            Amount: `₦${transaction.amount.toLocaleString()}`,
            Status: transaction.status,
          });
        });
      }

      // Export Invoices
      if (invoices && invoices.length > 0) {
        invoices.forEach((invoice) => {
          dataToExport.push({
            Type: "Invoice",
            "Invoice #": invoice.invoice_receipt,
            "Invoice Date": new Date(
              invoice.date_of_invoice
            )?.toLocaleDateString(),
            "Due Date": new Date(invoice.due_date || "")?.toLocaleDateString(),
            Customer: invoice.customer_name || "N/A",
            "Order ID": "System generated",
            Status: invoice.status,
            "Sub Total": `₦${invoice.sub_total.toLocaleString()}`,
            "Delivery Fee": `₦${(invoice.delivery_fee || 0).toLocaleString()}`,
            Balance: `₦${(
              invoice.sub_total + (invoice.delivery_fee || 0)
            ).toLocaleString()}`,
            Branch: invoice.branch?.name || "N/A",
          });
        });
      }

      if (dataToExport.length === 0) {
        toast.info("No data available to export.");
        return;
      }

      exportData(dataToExport, {
        filename: `transactions-invoices-${
          new Date().toISOString().split("T")[0]
        }`,
        format: "csv",
      });

      toast.success("Transactions and invoices exported successfully!");
    } catch (error) {
      console.error("Error exporting data:", error);
      toast.error("Failed to export data.");
    }
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
            Transactions & Invoices
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage and track all financial transactions and invoices
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/accounting/transaction/new-invoice"
            className="bg-primary text-primary-foreground px-4 py-2.5 rounded-lg font-medium text-sm flex items-center gap-2 hover:bg-primary/90 hover:shadow-lg transition-all duration-200"
          >
            <Plus className="w-4 h-4" />
            New Invoice
          </Link>
          <Link
            href="/dashboard/accounting/transaction/add-new"
            className="bg-card border border-border text-muted-foreground px-4 py-2.5 rounded-lg font-medium text-sm flex items-center gap-2 hover:bg-muted hover:border-primary transition-all duration-200 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Add Transaction
          </Link>
        </div>
      </div>

      {/* Top Metrics Cards - Colorful */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Transactions - Orange */}
        <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-white/20 rounded-lg backdrop-blur-sm">
              <Receipt className="w-6 h-6 text-white" />
            </div>
            {/* <div className="flex items-center gap-1 bg-white/20 px-2 py-1 rounded-full">
              <TrendingUp className="w-3 h-3 text-white" />
              <span className="text-xs font-semibold text-white">+22%</span>
            </div> */}
          </div>
          <Link href="/dashboard/accounting/reports/transaction">
            <div className="space-y-2">
              <p className="text-3xl font-bold text-white">
                {metrics.totalTransactions.toLocaleString()}
              </p>
              <p className="text-sm font-medium text-white/90">
                Total Transactions
              </p>
              <div className="flex items-center gap-2 text-xs text-white/80">
                <span>{metrics.paidTransactions} paid</span>
              </div>
            </div>
          </Link>
        </div>

        {/* Total Invoices - Blue */}
        <div className="bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-white/20 rounded-lg backdrop-blur-sm">
              <FileText className="w-6 h-6 text-white" />
            </div>
          </div>
          <Link href="/dashboard/accounting/reports/financial">
            <div className="space-y-2">
              <p className="text-3xl font-bold text-white">
                {metrics.totalInvoices.toLocaleString()}
              </p>
              <p className="text-sm font-medium text-white/90">
                Total Invoices
              </p>
              <div className="flex items-center gap-2 text-xs text-white/80">
                <span>{metrics.unpaidInvoices} unpaid</span>
              </div>
            </div>
          </Link>
        </div>

        {/* Transaction Revenue - Green */}
        <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-white/20 rounded-lg backdrop-blur-sm">
              <DollarSign className="w-6 h-6 text-white" />
            </div>
          </div>
          <Link href="/dashboard/accounting/reports/financial">
            <div className="space-y-2">
              <p className="text-3xl font-bold text-white">
                ₦{metrics.totalTransactionAmount.toLocaleString()}
              </p>
              <p className="text-sm font-medium text-white/90">
                Transaction Revenue
              </p>
              <div className="flex items-center gap-2 text-xs text-white/80">
                <span>All time</span>
              </div>
            </div>
          </Link>
        </div>

        {/* Invoice Revenue - Purple */}
        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-white/20 rounded-lg backdrop-blur-sm">
              <ShoppingCart className="w-6 h-6 text-white" />
            </div>
          </div>
          <Link href="/dashboard/accounting/reports/financial">
            <div className="space-y-2">
              <p className="text-3xl font-bold text-white">
                ₦{metrics.totalInvoiceAmount.toLocaleString()}
              </p>
              <p className="text-sm font-medium text-white/90">
                Invoice Revenue
              </p>
              <div className="flex items-center gap-2 text-xs text-white/80">
                <span>All time</span>
              </div>
            </div>
          </Link>
        </div>
      </div>

      {/* Search and Filters Section */}
      <div className="bg-card rounded-xl border border-border p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row gap-4">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-5 h-5" />
            <input
              type="text"
              placeholder="Search transactions, invoices, IDs..."
              value={searchTerm}
              onChange={handleSearchChange}
              className="w-full pl-10 pr-4 py-2.5 text-foreground bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all duration-200"
            />
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-3">
            <LocationDropdown />
            <Dropdown
              isOpen={dateFilterOpen}
              setIsOpen={setDateFilterOpen}
              options={dateRanges}
              selected="Date"
              onSelect={(option: string) => console.log("Date filter:", option)}
              placeholder="Date"
            />
            <Dropdown
              isOpen={categoryFilterOpen}
              setIsOpen={setCategoryFilterOpen}
              options={categories}
              selected={selectedCategory}
              onSelect={(option: string) => {
                setSelectedCategory(option);
                setTransactionsPage(1);
              }}
              placeholder="Category"
            />
            <Dropdown
              isOpen={statusFilterOpen}
              setIsOpen={setStatusFilterOpen}
              options={statuses}
              selected={selectedStatus}
              onSelect={(option: string) => {
                setSelectedStatus(option);
                setCurrentPage(1);
                setTransactionsPage(1);
              }}
              placeholder="Status"
            />
            <Button
              variant="outline"
              size="sm"
              onClick={handleExport}
              disabled={transactionsLoading || invoicesLoading}
            >
              <Download className="w-4 h-4 mr-2" />
              Export
            </Button>
          </div>
        </div>
      </div>

      {/* Transactions Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-foreground">
              Recent Transactions
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              View and manage all financial transactions
            </p>
          </div>
        </div>

        <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted border-b border-border">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Transaction ID
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden md:table-cell">
                    Description
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Category
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden lg:table-cell">
                    Branch
                  </th>
                  <th className="px-6 py-4 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Amount
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {transactionsLoading ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <Loader2 className="w-6 h-6 animate-spin text-primary" />
                        <span className="text-sm text-muted-foreground">
                          Loading transactions...
                        </span>
                      </div>
                    </td>
                  </tr>
                ) : transactionsError ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <span className="text-sm text-destructive font-medium">
                          Error loading transactions
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {transactionsError}
                        </span>
                      </div>
                    </td>
                  </tr>
                ) : transactions && transactions.length > 0 ? (
                  transactions.map((transaction) => (
                    <Link
                      key={transaction._id}
                      href={`/dashboard/accounting/transaction/transaction-details/${transaction._id}`}
                      className="table-row hover:bg-muted/50 transition-colors duration-150 cursor-pointer group"
                    >
                      <td className="px-6 py-4">
                        <span className="text-sm font-medium text-blue-600 dark:text-blue-400 group-hover:text-blue-700 dark:group-hover:text-blue-300">
                          {transaction.transaction_id}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-muted-foreground" />
                          <span className="text-sm text-foreground">
                            {new Date(transaction.date)?.toLocaleDateString()}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-foreground hidden md:table-cell">
                        <span className="line-clamp-1">
                          {transaction.description || "—"}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-muted text-muted-foreground capitalize">
                          {transaction.category}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-foreground hidden lg:table-cell">
                        {transaction.branch?.name || "—"}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="text-sm font-semibold text-foreground">
                          ₦{transaction.amount.toLocaleString()}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div
                          onClick={(e: React.MouseEvent) => {
                            e.preventDefault();
                            e.stopPropagation();
                          }}
                          className="inline-block"
                        >
                          <Select
                            value={transaction.status}
                            onValueChange={(value: "paid" | "unpaid" | "approved" | "unapproved") =>
                              handleTransactionStatusUpdate(transaction._id, value)
                            }
                            disabled={transactionStatusLoading === transaction._id}
                          >
                            <SelectTrigger
                              className={`h-auto py-1 px-2.5 rounded-full text-xs font-medium capitalize border-0 shadow-none focus:ring-0 focus:ring-offset-0 ${getStatusStyles(
                                transaction.status
                              )}`}
                            >
                              <SelectValue>
                                {transaction.status.replace("-", " ")}
                              </SelectValue>
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="paid">Paid</SelectItem>
                              <SelectItem value="unpaid">Unpaid</SelectItem>
                              <SelectItem value="approved">Approved</SelectItem>
                              <SelectItem value="unapproved">Unapproved</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </td>
                    </Link>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <Receipt className="w-12 h-12 text-muted-foreground/30" />
                        <span className="text-sm text-muted-foreground font-medium">
                          No transactions found
                        </span>
                        <span className="text-xs text-muted-foreground/70">
                          Try adjusting your filters or search terms
                        </span>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Transactions Pagination */}
          {transactionsPagination && transactionsPagination.pages > 1 && (
            <div className="bg-muted px-6 py-4 flex items-center justify-between border-t border-border">
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  setTransactionsPage((prev) => Math.max(1, prev - 1))
                }
                disabled={transactionsPage === 1}
              >
                Previous
              </Button>
              <span className="text-sm text-muted-foreground">
                Page {transactionsPagination.page} of{" "}
                {transactionsPagination.pages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setTransactionsPage((prev) => prev + 1)}
                disabled={
                  transactionsPage >= (transactionsPagination.pages || 1)
                }
              >
                Next
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Invoices Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-foreground">
              Recent Invoices
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              Manage customer invoices and payments
            </p>
          </div>
        </div>

        <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted border-b border-border">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Invoice Date
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Invoice #
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden md:table-cell">
                    Order ID
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden lg:table-cell">
                    Customer
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden xl:table-cell">
                    Due Date
                  </th>
                  <th className="px-6 py-4 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Balance
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden lg:table-cell">
                    Branch
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {invoicesLoading ? (
                  <tr>
                    <td colSpan={9} className="px-6 py-12 text-center">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <Loader2 className="w-6 h-6 animate-spin text-primary" />
                        <span className="text-sm text-muted-foreground">
                          Loading invoices...
                        </span>
                      </div>
                    </td>
                  </tr>
                ) : invoicesError ? (
                  <tr>
                    <td colSpan={9} className="px-6 py-12 text-center">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <span className="text-sm text-destructive font-medium">
                          Error loading invoices
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {invoicesError}
                        </span>
                      </div>
                    </td>
                  </tr>
                ) : invoices && invoices.length > 0 ? (
                  invoices.map((invoice) => (
                    <tr
                      key={invoice._id}
                      className="hover:bg-muted/50 transition-colors duration-150 group cursor-pointer"
                      onClick={() => handleInvoiceClick(invoice)}
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-muted-foreground" />
                          <span className="text-sm text-foreground">
                            {new Date(
                              invoice.date_of_invoice
                            )?.toLocaleDateString()}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm font-medium text-blue-600 dark:text-blue-400 group-hover:text-blue-700 dark:group-hover:text-blue-300">
                          {invoice.invoice_receipt}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-muted-foreground hidden md:table-cell">
                        System generated
                      </td>
                      <td className="px-6 py-4">
                        <div
                          onClick={(e: React.MouseEvent) => e.stopPropagation()}
                          className="inline-block"
                        >
                          <Select
                            value={invoice.status}
                            onValueChange={(
                              value: "paid" | "unpaid" | "overdue" | "cancelled"
                            ) => handleStatusUpdate(invoice._id, value)}
                            disabled={updateStatusLoading}
                          >
                            <SelectTrigger
                              className={`h-auto py-1 px-2.5 rounded-full text-xs font-medium capitalize border-0 shadow-none focus:ring-0 focus:ring-offset-0 ${getStatusStyles(
                                invoice.status
                              )}`}
                            >
                              <SelectValue>
                                {invoice.status.replace("-", " ")}
                              </SelectValue>
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="paid">Paid</SelectItem>
                              <SelectItem value="unpaid">Unpaid</SelectItem>
                              <SelectItem value="overdue">Overdue</SelectItem>
                              <SelectItem value="cancelled">
                                Cancelled
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-foreground hidden lg:table-cell">
                        <span className="line-clamp-1">
                          {invoice.customer_name || "—"}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-muted-foreground hidden xl:table-cell">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-muted-foreground" />
                          {new Date(
                            invoice.due_date || ""
                          )?.toLocaleDateString()}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="text-sm font-semibold text-foreground">
                          ₦
                          {(
                            invoice.sub_total + (invoice.delivery_fee || 0)
                          )?.toLocaleString()}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-foreground hidden lg:table-cell">
                        {invoice.branch?.name || "—"}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={9} className="px-6 py-12 text-center">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <FileText className="w-12 h-12 text-muted-foreground/30" />
                        <span className="text-sm text-muted-foreground font-medium">
                          No invoices found
                        </span>
                        <span className="text-xs text-muted-foreground/70">
                          Try adjusting your filters or search terms
                        </span>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Invoice Pagination */}
          {invoicesPagination && invoicesPagination.total_pages > 1 && (
            <div className="bg-muted px-6 py-4 flex items-center justify-between border-t border-border">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
              >
                Previous
              </Button>
              <span className="text-sm text-muted-foreground">
                Page {invoicesPagination.current_page} of{" "}
                {invoicesPagination.total_pages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((prev) => prev + 1)}
                disabled={currentPage >= (invoicesPagination.total_pages || 1)}
              >
                Next
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Invoice Details Dialog */}
      <Dialog open={isInvoiceDialogOpen} onOpenChange={setIsInvoiceDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Invoice Details</DialogTitle>
            <DialogDescription>
              View complete invoice information
            </DialogDescription>
          </DialogHeader>
          {selectedInvoice && (
            <div className="space-y-6 py-4">
              {/* Header Section */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase">
                    Invoice Information
                  </h3>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">
                        Invoice Number:
                      </span>
                      <span className="text-sm font-medium text-foreground">
                        {selectedInvoice.invoice_receipt}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">
                        Invoice Date:
                      </span>
                      <span className="text-sm font-medium text-foreground">
                        {new Date(
                          selectedInvoice.date_of_invoice
                        )?.toLocaleDateString() || "—"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">
                        Due Date:
                      </span>
                      <span className="text-sm font-medium text-foreground">
                        {new Date(
                          selectedInvoice.due_date
                        )?.toLocaleDateString()}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">
                        Status:
                      </span>
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium capitalize ${getStatusStyles(
                          selectedInvoice.status
                        )}`}
                      >
                        {selectedInvoice.status.replace("-", " ")}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">
                        Invoice Type:
                      </span>
                      <span className="text-sm font-medium text-foreground capitalize">
                        {selectedInvoice.invoice_type}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase">
                    Customer Information
                  </h3>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">
                        Customer Name:
                      </span>
                      <span className="text-sm font-medium text-foreground">
                        {selectedInvoice.customer_name || "—"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">
                        Customer Number:
                      </span>
                      <span className="text-sm font-medium text-foreground">
                        {selectedInvoice.customer_number || "—"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">
                        Branch:
                      </span>
                      <span className="text-sm font-medium text-foreground">
                        {selectedInvoice.branch?.name || "—"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">
                        Sales Person:
                      </span>
                      <span className="text-sm font-medium text-foreground">
                        {selectedInvoice.sales_person?.username ||
                          selectedInvoice.sales_person?.email ||
                          "—"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Items Section */}
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-muted-foreground uppercase">
                  Invoice Items
                </h3>
                <div className="border border-border rounded-lg overflow-hidden">
                  <table className="w-full">
                    <thead className="bg-muted">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase">
                          Product
                        </th>
                        <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground uppercase">
                          Quantity
                        </th>
                        <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground uppercase">
                          Unit Price
                        </th>
                        <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground uppercase">
                          Total
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {selectedInvoice.invoice_items &&
                      selectedInvoice.invoice_items.length > 0 ? (
                        selectedInvoice.invoice_items.map((item, index) => (
                          <tr key={index}>
                            <td className="px-4 py-3 text-sm text-foreground">
                              {typeof item.product_id === "object"
                                ? item.product_id.name
                                : "Product"}
                            </td>
                            <td className="px-4 py-3 text-sm text-foreground text-right">
                              {item.quantity}
                            </td>
                            <td className="px-4 py-3 text-sm text-foreground text-right">
                              ₦
                              {typeof item.product_id === "object"
                                ? item.product_id.sellingPrice?.toLocaleString()
                                : "0"}
                            </td>
                            <td className="px-4 py-3 text-sm font-medium text-foreground text-right">
                              ₦
                              {typeof item.product_id === "object"
                                ? (
                                    item.quantity *
                                    (item.product_id?.sellingPrice || 0)
                                  )?.toLocaleString()
                                : "0"}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td
                            colSpan={4}
                            className="px-4 py-8 text-center text-sm text-muted-foreground"
                          >
                            No items found
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Payment Information */}
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-muted-foreground uppercase">
                  Payment Information
                </h3>
                <div className="bg-muted/50 rounded-lg p-4 space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">
                      Sub Total:
                    </span>
                    <span className="text-sm font-medium text-foreground">
                      ₦{selectedInvoice.sub_total?.toLocaleString()}
                    </span>
                  </div>
                  {selectedInvoice.delivery_fee > 0 && (
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">
                        Delivery Fee:
                      </span>
                      <span className="text-sm font-medium text-foreground">
                        ₦{selectedInvoice.delivery_fee?.toLocaleString()}
                      </span>
                    </div>
                  )}
                  <div className="border-t border-border pt-3 flex justify-between items-center">
                    <span className="text-base font-semibold text-foreground">
                      Total:
                    </span>
                    <span className="text-base font-bold text-foreground">
                      ₦
                      {(
                        selectedInvoice.sub_total +
                        (selectedInvoice.delivery_fee || 0)
                      )?.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between items-center pt-2 border-t border-border">
                    <span className="text-sm text-muted-foreground">
                      Payment Type:
                    </span>
                    <span className="text-sm font-medium text-foreground capitalize">
                      {selectedInvoice.payment_type || "—"}
                    </span>
                  </div>
                  {selectedInvoice.bank && (
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">
                        Bank:
                      </span>
                      <span className="text-sm font-medium text-foreground">
                        {selectedInvoice.bank}
                      </span>
                    </div>
                  )}
                  {selectedInvoice.reference && (
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">
                        Reference:
                      </span>
                      <span className="text-sm font-medium text-foreground">
                        {selectedInvoice.reference}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Customer Note */}
              {selectedInvoice.customer_note && (
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase">
                    Customer Note
                  </h3>
                  <div className="bg-muted/50 rounded-lg p-4">
                    <p className="text-sm text-foreground">
                      {selectedInvoice.customer_note}
                    </p>
                  </div>
                </div>
              )}

              {/* Timestamps */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-border">
                <div className="flex justify-between">
                  <span className="text-xs text-muted-foreground">
                    Created At:
                  </span>
                  <span className="text-xs text-foreground">
                    {new Date(selectedInvoice.createdAt)?.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-xs text-muted-foreground">
                    Last Updated:
                  </span>
                  <span className="text-xs text-foreground">
                    {new Date(selectedInvoice.updatedAt)?.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TransactionsPage;
