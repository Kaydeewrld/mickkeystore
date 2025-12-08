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
import { useState } from "react";
import { toast } from "sonner";
import { useBranches } from "../../../../hooks/useBranches";
import { useReportsFilterStore } from "../../../../stores/reports-filter-store";

interface ReportsLayoutProps {
  children: React.ReactNode;
}

export default function ReportsLayout({ children }: ReportsLayoutProps) {
  const pathname = usePathname();
  const [notes, setNotes] = useState("");
  const { branches, loading: branchesLoading } = useBranches();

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

  const handleExport = (type: "pdf" | "excel" | "email" | "whatsapp") => {
    toast.info(`${type.toUpperCase()} export functionality coming soon`);
    // TODO: Implement export functionality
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
          <p>Generated By: Margaret A</p>
          <p>Report ID: RPT-2025-0115</p>
          <p>Generated: {new Date().toLocaleString()}</p>
          <p>Last activity: Report generated</p>
        </div>
      </div>
    </div>
  );
}
