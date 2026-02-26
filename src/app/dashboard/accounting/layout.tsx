"use client";

import React from "react";
import { usePathname } from "next/navigation";
import Image from "next/image";
import ProtectedRoute from "../../../components/ProtectedRoute";
import { Loader2, Menu } from "lucide-react";
import {
  SidebarProvider,
  SidebarInset,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { AccountingSidebar } from "./_components/accounting-sidebar";
import { AccountingHeader } from "./_components/accounting-header";

interface SidebarLayoutProps {
  children: React.ReactNode;
}

function SidebarLayout({ children }: SidebarLayoutProps) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = React.useState(true);

  // Check if we're on the messages page to show icon-only sidebar
  const isMessagesPage = pathname === "/dashboard/accounting/messages";

  // Force sidebar to collapse on messages page
  React.useEffect(() => {
    if (isMessagesPage) {
      setSidebarOpen(false);
    } else {
      setSidebarOpen(true);
    }
  }, [isMessagesPage]);

  return (
    <SidebarProvider open={sidebarOpen} onOpenChange={setSidebarOpen}>
       <div className="absolute inset-0 bg-black/40 backdrop-blur-sm z-50 flex flex-col items-center justify-center">
              <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-white" />
              <p className="text-white text-2xl font-bold">Waiting for balance...</p>
            </div>
      <div className="flex min-h-screen w-full max-w-full overflow-x-hidden bg-muted/40">
        {/* Sidebar */}
        <AccountingSidebar />

        {/* Main Content Area */}
        <SidebarInset className="flex min-w-0 flex-col">
          {/* Mobile Header */}
          <header className="sticky top-0 z-50 flex min-w-0 items-center gap-3 border-b border-border bg-background px-4 py-3 md:hidden">
            <SidebarTrigger className="p-2 hover:bg-muted rounded-md">
              <Menu className="w-5 h-5 text-muted-foreground" />
            </SidebarTrigger>
            <Image
              src="/logo.png"
              alt="MickkyStore Logo"
              width={140}
              height={32}
              className="h-8 object-contain dark:invert"
            />
          </header>

          {/* Desktop Sticky Header */}
          <AccountingHeader />

          {/* Main Content */}
          <main className="flex-1 min-w-0 overflow-y-auto overflow-x-hidden p-4 lg:p-8 bg-background">
            {children}
          </main>

          {/* Footer */}
          {/* <footer className="border-t border-gray-200 bg-white px-4 py-4 lg:px-8">
            <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-between">
              <div className="text-sm text-gray-500">
                © 2025 MickkyStore. All rights reserved.
              </div>
              <div className="flex items-center gap-6 text-sm text-gray-500">
                <span>Version 1.0.0</span>
                <span>•</span>
                <span>Last updated: {new Date().toLocaleDateString()}</span>
              </div>
            </div>
          </footer> */}
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}

export default function AccountingLayout({ children }: SidebarLayoutProps) {
  return (
    <ProtectedRoute
      requiredRoles={["Accountant", "Super Admin", "Admin", "IT"]}
    >
      <SidebarLayout>{children}</SidebarLayout>
    </ProtectedRoute>
  );
}
