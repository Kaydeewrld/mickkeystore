"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Image from "next/image";
import {
  LayoutDashboard,
  Calculator,
  Package,
  Wrench,
  MessageSquare,
  Users as TeamIcon,
  FileText,
  Calendar,
  LogOut,
  User,
  ChevronLeft,
  ChevronRight,
  CircleHelpIcon,
  LogOutIcon,
} from "lucide-react";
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
} from "@/components/ui/sidebar";
import { SuperAdminHeader } from "@/app/dashboard/_components/super-admin-header";
import { Button } from "@/components/ui/button";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isManuallyCollapsed, setIsManuallyCollapsed] = useState(false);
  const pathname = usePathname();

  const navItems = [
    {
      icon: LayoutDashboard,
      label: "Dashboard",
      href: "/dashboard/super-admin",
    },
    {
      icon: Calculator,
      label: "Accounting",
      href: "/dashboard/super-admin/accounting",
    },
    {
      icon: Package,
      label: "Inventory",
      href: "/dashboard/super-admin/inventory",
    },
    {
      icon: Wrench,
      label: "Repair Tracking",
      href: "/dashboard/super-admin/repair-tracking",
    },
    {
      icon: MessageSquare,
      label: "Cross Messaging",
      href: "/dashboard/super-admin/cross-messaging",
    },
    {
      icon: TeamIcon,
      label: "Team Space",
      href: "/dashboard/super-admin/team-space",
    },
    {
      icon: FileText,
      label: "Audit Logs",
      href: "/dashboard/super-admin/audit-logs",
    },
    {
      icon: Calendar,
      label: "Calendar",
      href: "/dashboard/super-admin/calendar",
    },
    // { icon: Mail, label: 'Messages', href: '/dashboard/super-admin/messages' },
  ];

  const preferencesItems = [
    // { icon: Settings, label: 'Settings', href: '/dashboard/super-admin/settings' },
    {
      icon: User,
      label: "Contact Admin",
      href: "/dashboard/super-admin/contact-admin",
    },
    {
      icon: LogOut,
      label: "Log Out",
      href: "/logout",
      textColor: "text-red-500",
    },
  ];

  // Check if we're on the messages route
  const isOnMessagesRoute = pathname.startsWith(
    "/dashboard/super-admin/messages"
  );

  // Determine if sidebar should be collapsed
  const shouldCollapseToIcons = isOnMessagesRoute && !isManuallyCollapsed;

  const isActiveRoute = (href: string) => {
    // For exact match on superadmin home
    if (href === "/dashboard/super-admin") {
      return pathname === "/dashboard/super-admin";
    }
    // For all other routes, check if current path starts with the href
    return pathname.startsWith(href);
  };

  // Check if notification route is active
  const isNotificationActive = pathname.startsWith(
    "/dashboard/super-admin/notify"
  );

  // Toggle collapse manually
  const toggleSidebarCollapse = () => {
    if (isOnMessagesRoute) {
      setIsManuallyCollapsed(!isManuallyCollapsed);
    }
  };

  return (
    <SidebarProvider
      open={!shouldCollapseToIcons}
      onOpenChange={(open) => {
        if (isOnMessagesRoute) {
          setIsManuallyCollapsed(!open);
        }
      }}
      className="bg-gray-50 font-nunito"
    >
      <Sidebar
        side="left"
        collapsible="icon"
        className="bg-white border-r border-gray-200 lg:rounded-tr-xl"
      >
        <SidebarHeader className="border-b border-gray-200">
          <div className="flex items-center justify-between px-2">
            <div className="flex items-center overflow-hidden">
              {shouldCollapseToIcons ? (
                <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
                  <span className="text-white font-bold text-sm">M</span>
                </div>
              ) : (
                <Image
                  src="/logo.png"
                  alt="MickkyStore Logo"
                  width={180}
                  height={40}
                  className="h-8 object-contain"
                />
              )}
            </div>
            {isOnMessagesRoute && (
              <button
                className="hidden lg:block p-1 hover:bg-gray-100 rounded"
                onClick={toggleSidebarCollapse}
                aria-label={
                  shouldCollapseToIcons ? "Expand sidebar" : "Collapse sidebar"
                }
              >
                {shouldCollapseToIcons ? (
                  <ChevronRight className="w-4 h-4 text-gray-600" />
                ) : (
                  <ChevronLeft className="w-4 h-4 text-gray-600" />
                )}
              </button>
            )}
          </div>
        </SidebarHeader>

        <SidebarContent>
          <SidebarGroup>
            {!shouldCollapseToIcons && (
              <SidebarGroupLabel>Home</SidebarGroupLabel>
            )}
            <SidebarGroupContent>
              <SidebarMenu className="gap-4.5">
                {navItems.map((item, index) => {
                  const IconComponent = item.icon;
                  const isActive = isActiveRoute(item.href);

                  return (
                    <React.Fragment key={item.href}>
                      {index === 3 && !shouldCollapseToIcons && (
                        <SidebarGroupLabel className="mt-2">
                          Others
                        </SidebarGroupLabel>
                      )}
                      <SidebarMenuItem>
                        <SidebarMenuButton
                          asChild
                          isActive={isActive}
                          tooltip={
                            shouldCollapseToIcons ? item.label : undefined
                          }
                          className={
                            isActive
                              ? "gradient-primary text-white hover:bg-gradient-primary hover:text-white data-[active=true]:gradient-primary data-[active=true]:text-white"
                              : "text-gray-700 hover:bg-gray-100 hover:text-gray-900"
                          }
                        >
                          <Link href={item.href}>
                            <IconComponent />
                            <span>{item.label}</span>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    </React.Fragment>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>

        <SidebarFooter className="py-4">
          <SidebarGroup className="">
            {!shouldCollapseToIcons && (
              <SidebarGroupContent>
                <aside className="bg-[#FFFCF4] rounded-[8px] px-[15px] py-[11px] border border-gray-200">
                  <div className="flex items-center gap-2 mb-2">
                    <CircleHelpIcon className="text-blue-500" />
                    <p className="font-inter font-bold">Need Help</p>
                  </div>

                  <p className="font-inter font-normal text-sm text-black mb-5">
                    You can message the IT head for issues, or create a ticket.
                  </p>

                  <Button className="w-full gradient-primary text-white">
                    Contact Support
                  </Button>
                </aside>

                <aside className="flex items-center gap-2.5 text-sm mt-14 text-[#E33E40] bg-[#F5F6F8] py-3 px-4 rounded-[8px]">
                  <LogOutIcon />
                  <p className="font-inter font-medium">Log Out</p>
                </aside>
              </SidebarGroupContent>
            )}
          </SidebarGroup>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset className="relative overflow-auto max-h-svh">
        {/* Main Content Area */}
        <div
          className={`${isOnMessagesRoute ? "h-screen overflow-hidden" : ""}`}
        >
          <div
            className={`${
              isOnMessagesRoute ? "relative" : "sticky top-0 z-30"
            }`}
          >
            <SuperAdminHeader isNotificationActive={isNotificationActive} />
          </div>
          <main
            className={`overflow-x-hidden ${
              isOnMessagesRoute ? "p-0 h-full overflow-hidden" : "p-4 sm:p-6"
            }`}
          >
            {children}
          </main>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
