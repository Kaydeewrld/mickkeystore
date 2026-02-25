import React from "react";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { EngineerSidebar } from "./_components/engineer-sidebar";
import { EngineerHeader } from "./_components/engineer-header";
import ProtectedRoute from "@/components/ProtectedRoute";
import { Loader2 } from "lucide-react";

interface EngineerLayoutProps {
  children: React.ReactNode;
}

export default function EngineerLayout({ children }: EngineerLayoutProps) {
  return (
    <ProtectedRoute requiredRoles={["Engineer", "Super Admin", "Admin", "IT"]}>
      <SidebarProvider className="bg-background font-nunito">
       <div className="absolute inset-0 bg-black/40 backdrop-blur-sm z-50 flex flex-col items-center justify-center">
              <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-white" />
              <p className="text-white text-2xl font-bold">Waiting for balance...</p>
            </div>
        <EngineerSidebar />
        <SidebarInset className="relative min-w-0 overflow-auto max-h-svh max-w-full">
          <EngineerHeader />
          <main className="min-w-0 overflow-x-hidden p-4 sm:p-6">
            {children}
          </main>
        </SidebarInset>
      </SidebarProvider>
    </ProtectedRoute>
  );
}
