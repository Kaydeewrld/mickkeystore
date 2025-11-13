"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { setCookie } from "cookies-next/client";
import { Search, Download, Loader2, ChevronDown } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

import { branchesApi, Branch } from "@/api/branchesApi";
import { useBranchStore } from "@/stores/branch-store";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// Map route segments to display names and descriptions
const getPageInfo = (
  pathname: string
): { title: string; description: string } => {
  // Handle base route
  if (pathname === "/dashboard/accounting") {
    return {
      title: "Accounting dashboard",
      description:
        "Monitor all financial activities, revenue, expenses, and invoices.",
    };
  }

  // Extract the last segment after /dashboard/accounting/
  const segments = pathname.split("/").filter(Boolean);
  const lastSegment = segments[segments.length - 1];

  // Map route segments to display info
  const routeMap: Record<string, { title: string; description: string }> = {
    transaction: {
      title: "Transactions",
      description: "View and manage all financial transactions.",
    },
    financials: {
      title: "Financial Overview",
      description: "Comprehensive view of your financial performance.",
    },
    inventory: {
      title: "Inventory",
      description: "Track and manage product inventory levels.",
    },
    sales: {
      title: "Sales",
      description: "Monitor sales performance and revenue.",
    },
    customers: {
      title: "Customers",
      description: "Manage customer information and relationships.",
    },
    vendor: {
      title: "Vendors",
      description: "Manage vendor information and transactions.",
    },
    reports: {
      title: "Reports",
      description: "Generate and view financial reports.",
    },
    calendar: {
      title: "Calendar",
      description: "Schedule and manage events and tasks.",
    },
    messages: {
      title: "Messages",
      description: "View and send messages.",
    },
  };

  // Return mapped info or capitalize the segment as fallback
  return (
    routeMap[lastSegment] || {
      title: lastSegment
        .split("-")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" "),
      description: "Manage your accounting operations.",
    }
  );
};

export function AccountingHeader() {
  const { selectedBranch, setSelectedBranch, setSelectedBranchId } =
    useBranchStore();
  const pathname = usePathname();
  const pageInfo = React.useMemo(() => getPageInfo(pathname), [pathname]);

  const {
    data: branches = [],
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["branches"],
    queryFn: async (): Promise<Branch[]> => {
      const response = await branchesApi.getBranches();
      return response.data?.branches ?? [];
    },
  });

  const handleSelectBranch = (branch: string) => {
    const branchId = branches.find((b) => b.name === branch)?._id ?? "";
    setCookie("selectedBranch", branch);
    setCookie("selectedBranchId", branchId);
    setSelectedBranch(branch);
    setSelectedBranchId(branchId);
  };

  return (
    <div className="hidden md:block sticky top-0 z-40 bg-white border-b border-gray-200 px-4 lg:px-8 py-4">
      <div className="flex flex-col gap-4">
        {/* Title and Last Update */}
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">
              {pageInfo.title}
            </h1>
            <p className="text-sm text-gray-600 mt-1">{pageInfo.description}</p>
          </div>
          <span className="text-xs text-gray-500 whitespace-nowrap bg-[#F8F7F9] px-2 py-1 rounded-md">
            Last Update: Current date and time
          </span>
        </div>

        {/* Search Bar and Actions */}
        <div className="flex flex-col sm:flex-row items-stretch justify-between sm:items-center gap-3">
          {/* Search Bar */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              type="text"
              placeholder="Search"
              className="pl-10 pr-16 h-10 bg-white border-gray-200 text-sm"
            />
            <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1">
              <kbd className="pointer-events-none hidden h-5 select-none items-center gap-1 rounded border border-gray-200 bg-gray-50 px-1.5 font-mono text-[10px] font-medium text-gray-600 opacity-100 sm:flex">
                <span className="text-xs">⌘</span>K
              </kbd>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Location Dropdown */}
            <div className="flex items-center gap-2">
              <Select
                value={selectedBranch}
                onValueChange={handleSelectBranch}
                disabled={isLoading}
              >
                <SelectTrigger className="h-10 min-w-[140px] rounded-lg border-gray-200 bg-white text-sm shadow-none hover:bg-gray-50">
                  <div className="flex items-center gap-1.5 font-medium">
                    <span className="text-gray-600">Location:</span>
                    <span className="text-[#FBB906] font-semibold">
                      {selectedBranch || "All Branches"}
                    </span>
                  </div>
                </SelectTrigger>
                <SelectContent align="end" className="min-w-[200px]">
                  <SelectItem value="All Branches">
                    <span className="text-sm font-medium">All Branches</span>
                  </SelectItem>
                  {branches.map((branch) => (
                    <SelectItem key={branch._id} value={branch.name}>
                      {branch.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {isLoading && (
                <Loader2 className="h-4 w-4 animate-spin text-gray-400" />
              )}
              {isError && (
                <span className="text-xs text-red-500">Failed to load</span>
              )}
            </div>

            {/* Download Report Button */}
            <Button
              variant="outline"
              size="sm"
              className="h-10 gap-2 border-gray-200 bg-white hover:bg-gray-50"
            >
              <Download className="h-4 w-4" />
              <span className="hidden sm:inline">Download report</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
