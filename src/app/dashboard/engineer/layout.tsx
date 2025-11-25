import React from "react";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { EngineerSidebar } from "./_components/engineer-sidebar";
import { EngineerHeader } from "./_components/engineer-header";

interface EngineerLayoutProps {
  children: React.ReactNode;
}

export default function EngineerLayout({ children }: EngineerLayoutProps) {
  return (
    <SidebarProvider className="bg-background font-nunito">
      <EngineerSidebar />
      <SidebarInset className="relative overflow-auto max-h-svh">
        <EngineerHeader />
        <main className="overflow-x-hidden p-4 sm:p-6">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}
