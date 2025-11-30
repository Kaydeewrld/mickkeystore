"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  Search,
  ChevronRight,
  Printer,
  Download,
  ChevronDown,
  Loader2,
  AlertCircle,
  ArrowLeft,
} from "lucide-react";
import { useState } from "react";
import { useTransaction } from "@/hooks/useTransaction";
import { useBranches } from "@/hooks/useBranches";
import { format } from "date-fns";

const TransactionDetailsPage = () => {
  const params = useParams();
  const router = useRouter();
  const transactionId = params?.id as string;

  const [locationOpen, setLocationOpen] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState("All Branches");

  // Fetch transaction details
  const { transaction, loading, error } = useTransaction(transactionId);

  // Fetch branches for location dropdown
  const { branches, loading: branchesLoading } = useBranches();

  // Helper function to format date
  const formatDate = (dateString?: string) => {
    if (!dateString) return "N/A";
    try {
      return format(new Date(dateString), "MMMM d, yyyy");
    } catch {
      return dateString;
    }
  };

  // Helper function to format currency
  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const LocationDropdown = () => (
    <div className="relative">
      <button
        onClick={() => setLocationOpen(!locationOpen)}
        className="flex items-center gap-2 bg-card border border-input rounded-lg px-3 py-2 hover:border-border transition-colors"
        disabled={branchesLoading}
      >
        <span className="text-sm text-muted-foreground">Location:</span>
        <span className="text-sm text-amber-500 dark:text-amber-400 font-medium">
          {selectedLocation}
        </span>
        <ChevronDown
          className={`w-3 h-3 text-muted-foreground transition-transform ${
            locationOpen ? "rotate-180" : ""
          }`}
        />
      </button>
      {locationOpen && (
        <div className="absolute top-full left-0 mt-1 bg-card border border-border rounded-lg shadow-lg z-10 min-w-full">
          <button
            onClick={() => {
              setSelectedLocation("All Branches");
              setLocationOpen(false);
            }}
            className="w-full text-left px-3 py-2 text-sm text-foreground hover:bg-muted first:rounded-t-lg"
          >
            All Branches
          </button>
          {branches.map((branch) => (
            <button
              key={branch._id}
              onClick={() => {
                setSelectedLocation(branch.name);
                setLocationOpen(false);
              }}
              className="w-full text-left px-3 py-2 text-sm text-foreground hover:bg-muted last:rounded-b-lg"
            >
              {branch.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );

  const getStatusColor = (status?: string): string => {
    const colors: { [key: string]: string } = {
      paid: "text-green-600 dark:text-green-400",
      unpaid: "text-yellow-600 dark:text-yellow-400",
      approved: "text-green-600 dark:text-green-400",
      unapproved: "text-destructive",
    };
    return colors[status?.toLowerCase() || ""] || "text-muted-foreground";
  };

  const getStatusBgColor = (status?: string): string => {
    const colors: { [key: string]: string } = {
      paid: "bg-green-100/20 dark:bg-green-900/20",
      unpaid: "bg-yellow-100/20 dark:bg-yellow-900/20",
      approved: "bg-green-100/20 dark:bg-green-900/20",
      unapproved: "bg-destructive/10",
    };
    return colors[status?.toLowerCase() || ""] || "bg-muted";
  };

  // Progress steps based on transaction status and dates
  const getProgressSteps = () => {
    if (!transaction) return [];

    const steps = [
      {
        label: "Created",
        date: formatDate(transaction.createdAt),
        status: "completed",
      },
    ];

    // Add approval step if transaction has approver
    if (transaction.approver) {
      steps.push({
        label:
          transaction.status === "approved" || transaction.status === "paid"
            ? "Approved"
            : "Awaiting Approval",
        date:
          transaction.status === "approved" || transaction.status === "paid"
            ? formatDate(transaction.updatedAt)
            : "Pending",
        status:
          transaction.status === "approved" || transaction.status === "paid"
            ? "completed"
            : "inactive",
      });
    }

    // Add paid step if transaction is paid
    if (transaction.status === "paid") {
      steps.push({
        label: "Paid",
        date: formatDate(transaction.updatedAt),
        status: "completed",
      });
    }

    return steps;
  };

  const progressSteps = getProgressSteps();

  // Loading state
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">
            Loading transaction details...
          </p>
        </div>
      </div>
    );
  }

  // Error state
  if (error || !transaction) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center max-w-md">
          <AlertCircle className="w-12 h-12 text-destructive mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-foreground mb-2">
            Error Loading Transaction
          </h2>
          <p className="text-muted-foreground mb-4">
            {error || "Transaction not found"}
          </p>
          <button
            onClick={() => router.back()}
            className="flex items-center gap-2 mx-auto px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-6">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
          <input
            type="text"
            placeholder="Search"
            className="w-full pl-10 text-foreground bg-background pr-16 py-2.5 border border-input rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
          />
          <span className="absolute right-3 top-1/2 transform -translate-y-1/2 bg-muted text-muted-foreground px-2 py-1 rounded text-xs font-medium">
            ⌘ K
          </span>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-3">
          {/* Location Dropdown */}
          <LocationDropdown />

          {/* Add Transaction Button */}
          <Link
            href="/dashboard/accounting/transaction/add-new"
            className="bg-primary text-primary-foreground px-4 py-2.5 rounded-lg font-medium text-sm flex items-center gap-2 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200"
          >
            <span className="text-sm">+</span>
            Add Transaction
          </Link>
        </div>
      </div>

      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-6">
        <Link
          href="/dashboard/accounting/transaction"
          className="hover:text-foreground"
        >
          Transactions
        </Link>
        <ChevronRight className="w-4 h-4" />
        <span className="capitalize">{transaction.category}</span>
        <ChevronRight className="w-4 h-4" />
        <span className="text-foreground font-medium">
          {transaction.transaction_id}
        </span>
      </div>

      {/* Transaction Header */}
      <div className="flex flex-col gap-4 mb-8">
        {/* Transaction ID and Action Buttons */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <h2 className="text-2xl font-semibold text-foreground">
            Transaction ID: {transaction.transaction_id}
          </h2>

          {/* Action Buttons */}
          <div className="flex items-center gap-3">
            {/* <button
              onClick={() => router.back()}
              className="flex items-center gap-2 px-4 py-2 border border-border rounded-lg text-muted-foreground hover:bg-muted transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button> */}
            <button className="flex items-center gap-2 px-4 py-2 border border-border rounded-lg text-muted-foreground hover:bg-muted transition-colors">
              <Printer className="w-4 h-4" />
              Print
            </button>
            <button className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200">
              <Download className="w-4 h-4" />
              Download
            </button>
          </div>
        </div>

        {/* Transaction Details */}
        <div className="flex flex-col lg:flex-row gap-6 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <span>
              Transaction Type:{" "}
              <span className="capitalize font-medium text-foreground">
                {transaction.category}
              </span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span>
              Date Created:{" "}
              <span className="text-foreground font-medium">
                {formatDate(transaction.createdAt)}
              </span>
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-muted-foreground">Status:</span>
            <span
              className={`font-medium px-3 py-1 rounded-full ${getStatusColor(
                transaction.status
              )} capitalize`}
            >
              {transaction.status}
            </span>
          </div>
        </div>
      </div>

      {/* Progress Tracker */}
      {progressSteps.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-100 p-8">
          <div className="relative">
            {/* Progress Line */}
            <div className="absolute top-3 left-0 right-0 h-0.5 bg-gray-200"></div>
            <div
              className="absolute top-3 left-0 h-0.5 bg-green-500 transition-all duration-300"
              style={{
                width: `${
                  progressSteps.length > 1
                    ? ((progressSteps.filter((s) => s.status === "completed")
                        .length -
                        1) /
                        (progressSteps.length - 1)) *
                      100
                    : 0
                }%`,
              }}
            ></div>

            {/* Progress Steps */}
            <div className="flex justify-between relative">
              {progressSteps.map((step, index) => (
                <div
                  key={index}
                  className="flex flex-col items-center relative"
                >
                  <div
                    className={`w-6 h-6 rounded-full border-2 flex items-center justify-center mb-4 bg-white ${
                      step.status === "completed"
                        ? "border-green-500"
                        : "border-gray-300"
                    }`}
                  >
                    {step.status === "completed" && (
                      <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                    )}
                  </div>
                  <div className="text-center">
                    <div
                      className={`text-sm font-medium mb-1 ${
                        step.status === "completed"
                          ? "text-green-600"
                          : "text-gray-400"
                      }`}
                    >
                      {step.label}
                    </div>
                    <div className="text-xs text-gray-500">{step.date}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      {/* Date and Branch */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 py-7 border-t border-b border-[#D0D5DD]">
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-3">Date</h3>
          <p className="text-gray-600">{formatDate(transaction.date)}</p>
        </div>
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-3">Branch</h3>
          <p className="text-gray-600">{transaction.branch.name}</p>
        </div>
      </div>

      {/* Transaction Details */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column */}
        <div className="lg:col-span-2 space-y-8">
          {/* Description and Category */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-3">
                Description
              </h3>
              <p className="text-gray-600">{transaction.description}</p>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-3">
                Category
              </h3>
              <p className="text-gray-600 capitalize">{transaction.category}</p>
            </div>
          </div>

          {/* Approval and Created By */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-3">
                Approver
              </h3>
              <p className="text-gray-600">
                {transaction.approver?.username || "N/A"}
              </p>
              {transaction.approver?.email && (
                <p className="text-sm text-gray-500 mt-1">
                  {transaction.approver.email}
                </p>
              )}
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-3">
                Created By
              </h3>
              <p className="text-gray-600">
                {transaction.createdBy?.username || "N/A"}
              </p>
            </div>
          </div>

          {/* Invoice Image */}
          {transaction.invoice_image && (
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-3">
                Invoice Image
              </h3>
              <img
                src={transaction.invoice_image}
                alt="Invoice"
                className="max-w-md rounded-lg border border-gray-200"
              />
            </div>
          )}
        </div>

        {/* Right Column - Summary */}
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-6">Summary</h3>
          <div className="space-y-4 bg-gray-50 p-6 rounded-lg">
            <div className="flex justify-between items-center pb-4 border-b border-gray-200">
              <span className="text-gray-600">Amount</span>
              <span className="text-xl font-semibold text-gray-900">
                {formatCurrency(transaction.amount)}
              </span>
            </div>
            {transaction.due_date && (
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Due Date</span>
                <span className="text-gray-900">
                  {formatDate(transaction.due_date)}
                </span>
              </div>
            )}
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Payment Method</span>
              <span className="text-gray-900">
                {transaction.payment_method}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Status</span>
              <span
                className={`font-medium capitalize ${getStatusColor(
                  transaction.status
                )}`}
              >
                {transaction.status}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TransactionDetailsPage;
