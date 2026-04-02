"use client";

import React, { useState, useCallback, useEffect, useMemo } from "react";
import { Calendar, Loader2, FileText } from "lucide-react";
import { accountingApi, Transaction } from "../../../../../api/accountingApi";
import { branchesApi, Branch } from "../../../../../api/branchesApi";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useReportsFilterStore } from "../../../../../stores/reports-filter-store";

export default function TransactionReportPage() {
  const { branch, category, status, year, month, startDate, endDate } = useReportsFilterStore();
  
  const [transactions, setTransactions] = useState<Transaction[]>([]);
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
  const [currentPage, setCurrentPage] = useState(1);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchesLoading, setBranchesLoading] = useState(false);

  // Helper to get month number from name (e.g. "January" -> 1)
  const getMonthNumber = (monthName: string) => {
    const months: Record<string, string> = {
      January: "01",
      February: "02",
      March: "03",
      April: "04",
      May: "05",
      June: "06",
      July: "07",
      August: "08",
      September: "09",
      October: "10",
      November: "11",
      December: "12",
    };
    return months[monthName] || "01";
  };

  // Convert year/month to ISO date strings for the API fallback
  const calculatedDateRange = useMemo(() => {
    const monthNum = getMonthNumber(month);
    const start = `${year}-${monthNum}-01`;
    // Get last day of month
    const date = new Date(parseInt(year), parseInt(monthNum), 0);
    const end = `${year}-${monthNum}-${date.getDate()}`;
    return { start, end };
  }, [year, month]);

  // Determine final dates to send to API (Custom dates win over Month/Year selects)
  const finalDates = useMemo(() => {
    return {
      start_date: startDate || calculatedDateRange.start,
      end_date: endDate || calculatedDateRange.end,
    };
  }, [startDate, endDate, calculatedDateRange]);

  // Fetch branches
  const fetchBranches = async () => {
    setBranchesLoading(true);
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
        page: currentPage,
        limit: 10,
        category: category !== "All Categories" ? (category as any) : undefined,
        status: status !== "All Status" ? (status as any) : undefined,
        start_date: finalDates.start_date,
        end_date: finalDates.end_date,
        branch: branch === "All Branches" ? undefined : branch,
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
  }, [currentPage, category, status, finalDates, branch]);

  useEffect(() => {
    fetchBranches();
  }, []);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  // Calculate summary
  const summary = React.useMemo(() => {
    const totalFunding = transactions
      .filter((t: Transaction) => t.amount > 0)
      .reduce((sum: number, t: Transaction) => sum + t.amount, 0);
    const totalExpenses = transactions
      .filter((t: Transaction) => t.amount < 0)
      .reduce((sum: number, t: Transaction) => sum + Math.abs(t.amount), 0);
    const netBalance = totalFunding - totalExpenses;

    return {
      totalFunding,
      totalExpenses,
      netBalance,
    };
  }, [transactions]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      minimumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <div className="space-y-6">
      {/* Transaction Details Table */}
      <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
        <div className="p-6 border-b border-border">
          <h2 className="text-xl font-bold text-foreground">
            Transaction Details
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            View and manage all financial transactions
          </p>
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="px-6">Transaction ID</TableHead>
                <TableHead className="px-6">Date</TableHead>
                <TableHead className="px-6">Type</TableHead>
                <TableHead className="px-6">Description</TableHead>
                <TableHead className="px-6">Branch</TableHead>
                <TableHead className="px-6 text-right">Amount</TableHead>
                <TableHead className="px-6">Payment Method</TableHead>
                <TableHead className="px-6 text-right">Balance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {transactionsLoading ? (
                <TableRow>
                  <TableCell colSpan={9} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Loader2 className="w-6 h-6 animate-spin text-primary" />
                      <span className="text-sm text-muted-foreground">
                        Loading transactions...
                      </span>
                    </div>
                  </TableCell>
                </TableRow>
              ) : transactionsError ? (
                <TableRow>
                  <TableCell colSpan={9} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <span className="text-sm text-destructive font-medium">
                        Error loading transactions
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {transactionsError}
                      </span>
                    </div>
                  </TableCell>
                </TableRow>
              ) : transactions && transactions.length > 0 ? (
                transactions.map((transaction, index) => {
                  const runningBalance = transactions
                    .slice(0, index + 1)
                    .reduce((sum, t) => sum + t.amount, 0);
                  const isPositive = transaction.amount >= 0;

                  return (
                    <TableRow
                      key={transaction._id}
                      className="hover:bg-muted/50"
                    >
                      <TableCell className="px-6">
                        <span className="text-sm font-medium text-blue-600 dark:text-blue-400">
                          {transaction.transaction_id}
                        </span>
                      </TableCell>
                      <TableCell className="px-6">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-muted-foreground" />
                          <span className="text-sm text-foreground">
                            {new Date(transaction.date).toLocaleDateString()}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="px-6">
                        <span className="text-sm text-foreground capitalize">
                          {transaction.category}
                        </span>
                      </TableCell>
                      <TableCell className="px-6">
                        <span className="text-sm text-foreground">
                          {transaction.description || "—"}
                        </span>
                      </TableCell>
                      <TableCell className="px-6">
                        <span className="text-sm text-foreground">
                          {transaction.branch?.name || "—"}
                        </span>
                      </TableCell>
                      <TableCell className="px-6 text-right">
                        <span
                          className={`text-sm font-semibold ${
                            isPositive
                              ? "text-green-600 dark:text-green-400"
                              : "text-red-600 dark:text-red-400"
                          }`}
                        >
                          {isPositive ? "+" : ""}
                          {formatCurrency(transaction.amount)}
                        </span>
                      </TableCell>
                      <TableCell className="px-6">
                        <span className="text-sm text-foreground capitalize">
                          {transaction.payment_method || "—"}
                        </span>
                      </TableCell>
                      <TableCell className="px-6 text-right">
                        <span className="text-sm font-semibold text-foreground">
                          {formatCurrency(runningBalance)}
                        </span>
                      </TableCell>
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={9} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <FileText className="w-12 h-12 text-muted-foreground/30" />
                      <span className="text-sm text-muted-foreground font-medium">
                        No transactions found
                      </span>
                      <span className="text-xs text-muted-foreground/70">
                        Try adjusting your filters
                      </span>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        {transactionsPagination && transactionsPagination.pages > 1 && (
          <div className="bg-muted px-6 py-4 flex items-center justify-between border-t border-border">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((prev: number) => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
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
              onClick={() => setCurrentPage((prevValue: number) => prevValue + 1)}
              disabled={currentPage >= transactionsPagination.pages}
            >
              Next
            </Button>
          </div>
        )}
      </div>

      {/* Transaction Summary */}
      <div className="bg-card rounded-xl border border-border p-6">
        <h3 className="text-lg font-semibold text-foreground mb-4">
          Transaction Summary
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <p className="text-sm text-muted-foreground mb-1">Total Funding</p>
            <p className="text-xl font-bold text-green-600 dark:text-green-400">
              {formatCurrency(summary.totalFunding)}
            </p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground mb-1">Total Expenses</p>
            <p className="text-xl font-bold text-red-600 dark:text-red-400">
              {formatCurrency(summary.totalExpenses)}
            </p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground mb-1">Net Balance</p>
            <p className="text-xl font-bold text-foreground">
              {formatCurrency(summary.netBalance)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
