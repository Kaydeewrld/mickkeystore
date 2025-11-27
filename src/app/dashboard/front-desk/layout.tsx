"use client";

import React from "react";
import Image from "next/image";
import { Menu } from "lucide-react";
import {
  SidebarProvider,
  SidebarInset,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { FrontDeskSidebar } from "./_components/front-desk-sidebar";
import { FrontDeskHeader } from "./_components/front-desk-header";

interface FrontDeskLayoutProps {
  children: React.ReactNode;
}

function FrontDeskLayout({ children }: FrontDeskLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = React.useState(true);

  return (
    <SidebarProvider open={sidebarOpen} onOpenChange={setSidebarOpen}>
      <div className="flex min-h-screen w-full bg-background text-foreground">
        {/* Sidebar */}
        <FrontDeskSidebar />

        {/* Main Content Area */}
        <SidebarInset className="flex flex-col bg-background">
          {/* Mobile Header */}
          <header className="sticky top-0 z-50 flex items-center gap-3 border-b border-border bg-background/95 px-4 py-3 backdrop-blur md:hidden">
            <SidebarTrigger className="p-2 rounded-md border border-border text-muted-foreground hover:bg-muted">
              <Menu className="h-5 w-5" />
            </SidebarTrigger>
            <Image
              src="/logo.png"
              alt="MickkyStore Logo"
              width={140}
              height={32}
              className="h-8 w-auto object-contain dark:invert dark:brightness-0 dark:contrast-100"
            />
          </header>

          {/* Desktop Sticky Header */}
          <FrontDeskHeader />

          {/* Main Content */}
          <main className="flex-1 overflow-y-auto bg-background p-4 lg:p-8">
            {children}
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}

export default function SalesLayout({ children }: FrontDeskLayoutProps) {
  return <FrontDeskLayout>{children}</FrontDeskLayout>;
}
