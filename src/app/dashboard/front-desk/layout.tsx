"use client";

import React from "react";
import { Loader2, Menu } from "lucide-react";
import {
  SidebarProvider,
  SidebarInset,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { FrontDeskSidebar } from "./_components/front-desk-sidebar";
import { FrontDeskHeader } from "./_components/front-desk-header";
import ProtectedRoute from "@/components/ProtectedRoute";

interface FrontDeskLayoutProps {
  children: React.ReactNode;
}

function FrontDeskLayout({ children }: FrontDeskLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = React.useState(true);

  return (
    <SidebarProvider open={sidebarOpen} onOpenChange={setSidebarOpen}>
       <div className="absolute inset-0 bg-black/40 backdrop-blur-sm z-50 flex flex-col items-center justify-center">
              <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-white" />
              <p className="text-white text-2xl font-bold">Waiting for balance...</p>
        </div>
      <div className="flex min-h-screen w-full max-w-full overflow-x-hidden bg-background text-foreground">
        {/* Sidebar */}
        <FrontDeskSidebar />

        {/* Main Content Area */}
        <SidebarInset className="flex min-w-0 flex-col bg-background">
          {/* Mobile Header */}
          <header className="sticky top-0 z-30 flex items-center gap-3 bg-background/95 px-4 py-3 backdrop-blur md:hidden">
            <SidebarTrigger className="p-2 rounded-md border border-border text-muted-foreground hover:bg-muted">
              <Menu className="h-5 w-5" />
            </SidebarTrigger>
          </header>

          {/* Desktop Sticky Header */}
          <FrontDeskHeader />

          {/* Main Content */}
          <main className="flex-1 min-w-0 overflow-y-auto overflow-x-hidden bg-background">
            {children}
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}

export default function SalesLayout({ children }: FrontDeskLayoutProps) {
  return (
    <ProtectedRoute
      requiredRoles={[
        "Front desk officer",
        "Super Admin",
        "Office assistant",
        "IT",
        "Admin",
      ]}
    >
      <FrontDeskLayout>{children}</FrontDeskLayout>
    </ProtectedRoute>
  );
}
