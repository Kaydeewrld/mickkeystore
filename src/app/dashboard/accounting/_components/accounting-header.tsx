"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { ModeToggle } from "@/components/ui/mode-toggle";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { UserProfileMenu } from "@/components/profile/user-profile-menu";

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

  // Extract segments after /dashboard/accounting/
  const segments = pathname.split("/").filter(Boolean);
  const accountingIndex = segments.indexOf("accounting");
  const relevantSegments = segments.slice(accountingIndex + 1);

  // Check if the last segment looks like an ID (MongoDB ObjectID or UUID pattern)
  const lastSegment = relevantSegments[relevantSegments.length - 1];
  const isId =
    /^[a-f0-9]{24}$|^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      lastSegment
    );

  // If last segment is an ID, use the second-to-last segment
  const routeSegment =
    isId && relevantSegments.length > 1
      ? relevantSegments[relevantSegments.length - 2]
      : lastSegment;

  // Map route segments to display info
  const routeMap: Record<string, { title: string; description: string }> = {
    transaction: {
      title: "Transactions",
      description: "View and manage all financial transactions.",
    },
    "transaction-details": {
      title: "Transaction",
      description:
        "Monitor all financial activities, revenue, expenses, and invoices.",
    },
    "add-new": {
      title: "Add Transaction",
      description: "Create a new financial transaction.",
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
    invoice: {
      title: "Invoice",
      description: "View and manage invoice details.",
    },
  };

  // Return mapped info or capitalize the segment as fallback
  return (
    routeMap[routeSegment] || {
      title: routeSegment
        .split("-")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" "),
      description: "Manage your accounting operations.",
    }
  );
};

export function AccountingHeader() {
  const pathname = usePathname();
  const pageInfo = React.useMemo(() => getPageInfo(pathname), [pathname]);

  return (
    <div className="hidden md:block sticky top-0 z-40 bg-background border-b border-border px-4 lg:px-8 py-4 font-nunito-sans min-w-0">
      <div className="flex flex-col gap-4">
        {/* Title and Last Update */}
        <div className="flex min-w-0 items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3 flex-1">
            <SidebarTrigger />
            <div className="min-w-0 flex-1">
              <h1 className="text-2xl font-semibold text-foreground truncate">
                {pageInfo.title}
              </h1>
              <p className="text-sm text-muted-foreground mt-1 truncate">
                {pageInfo.description}
              </p>
            </div>
          </div>
          <div className="flex-shrink-0 flex items-center gap-2">
            <ModeToggle />
            <UserProfileMenu
              profileRoute="/dashboard/accounting/profile"
              settingsRoute="/dashboard/accounting/settings"
              variant="default"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
