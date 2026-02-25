"use client";

import React from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Icon } from "@iconify/react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ModeToggle } from "@/components/ui/mode-toggle";
import { useAuth } from "@/hooks/useAuth";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import SalesSidebar from "./_components/sales-sidebar";
import ProtectedRoute from "@/components/ProtectedRoute";
import { Loader2 } from "lucide-react";

interface NavigationItem {
  name: string;
  href: string;
  icon: string;
  isDestructive?: boolean;
}

interface SalesLayoutProps {
  children: React.ReactNode;
}

export default function SalesLayout({ children }: SalesLayoutProps) {
  const pathname = usePathname();
  const { user } = useAuth();

  // Get user display name
  const userName = user?.name || user?.email?.split("@")[0] || "User";
  const userRole = user?.role
    ? user.role
        .split(" ")
        .map(
          (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
        )
        .join(" ")
    : "Sales Rep";

  return (
    <ProtectedRoute
      requiredRoles={["Sales", "Online sales", "Super Admin", "Admin", "IT"]}
    >
       <div className="absolute inset-0 bg-black/40 backdrop-blur-sm z-50 flex flex-col items-center justify-center">
              <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-white" />
              <p className="text-white text-2xl font-bold">Waiting for balance...</p>
        </div>
      <SidebarProvider className="bg-transparent font-nunito">
        <SalesSidebar />
        <SidebarInset className="flex min-w-0 flex-col overflow-hidden max-w-full">
          {/* Desktop Header */}
          <header className="hidden lg:flex min-w-0 items-center justify-between px-8 py-4 border-b border-border bg-card flex-shrink-0">
            <div className="flex min-w-0 items-center gap-4 flex-1 max-w-md">
              <SidebarTrigger className="lg:flex" />
              {/* <div className="relative flex-1">
              <Icon
                icon="mage:search"
                className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground"
              />
              <Input
                type="search"
                placeholder="Search"
                className="pl-10 w-full"
              />
            </div> */}
            </div>

            <div className="flex flex-shrink-0 items-center gap-4">
              {/* Notification */}
              <Button variant="ghost" size="icon" className="relative">
                <Icon icon="mage:bell" className="w-5 h-5" />
                <span className="absolute -top-1 -right-1 h-3 w-3 bg-destructive rounded-full"></span>
              </Button>

              {/* Mode Toggle */}
              <ModeToggle />

              {/* User Menu */}
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="ghost"
                    className="flex items-center gap-3 hover:bg-transparent px-0 py-0 h-auto"
                  >
                    <Avatar className="h-8 w-8">
                      <AvatarFallback>
                        {userName
                          .split(" ")
                          .map((n) => n[0])
                          .join("")
                          .toUpperCase()
                          .slice(0, 2)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col items-start">
                      <span className="text-sm font-medium text-foreground">
                        {userName}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {userRole}
                      </span>
                    </div>
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-56 p-2" align="end">
                  <div className="space-y-1">
                    <Button
                      variant="ghost"
                      className="w-full justify-start text-sm"
                      asChild
                    >
                      <Link href="/sales/settings">Settings</Link>
                    </Button>
                    <Button
                      variant="ghost"
                      className="w-full justify-start text-sm text-destructive hover:text-destructive hover:bg-destructive/10"
                      asChild
                    >
                      <Link href="/logout">Log Out</Link>
                    </Button>
                  </div>
                </PopoverContent>
              </Popover>
            </div>
          </header>

          {/* Mobile Header */}
          <header className="lg:hidden sticky top-0 z-50 flex items-center justify-between px-4 py-3 border-b border-border bg-card">
            <div className="flex items-center gap-3">
              <SidebarTrigger />
              <Image
                src="/logo.png"
                alt="MickkyStore Logo"
                width={140}
                height={32}
                className="h-8 object-contain dark:invert dark:brightness-0 dark:contrast-100"
              />
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon" className="relative">
                <Icon icon="mage:bell" className="w-5 h-5" />
                <span className="absolute -top-1 -right-1 h-3 w-3 bg-destructive rounded-full"></span>
              </Button>
              <Avatar className="h-8 w-8">
                <AvatarFallback>
                  {userName
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .toUpperCase()
                    .slice(0, 2)}
                </AvatarFallback>
              </Avatar>
            </div>
          </header>

          {/* Main Content */}
          <main className="flex-1 min-w-0 overflow-y-auto overflow-x-hidden p-2 lg:p-4 bg-background">
            {children}
          </main>
        </SidebarInset>
      </SidebarProvider>
    </ProtectedRoute>
  );
}
