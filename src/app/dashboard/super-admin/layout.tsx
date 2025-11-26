"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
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
      icon: "mage:dashboard",
      label: "Dashboard",
      href: "/dashboard/super-admin",
    },
    {
      icon: "ri:exchange-funds-fill",
      label: "Accounting",
      href: "/dashboard/super-admin/accounting",
    },
    {
      icon: "icon-park-outline:sales-report",
      label: "Inventory",
      href: "/dashboard/super-admin/inventory",
    },
    {
      icon: "mage:wrench",
      label: "Repair Tracking",
      href: "/dashboard/super-admin/repair-tracking",
    },
    {
      icon: "tabler:messages",
      label: "Cross Messaging",
      href: "/dashboard/super-admin/cross-messaging",
    },
    {
      icon: "mage:users",
      label: "Team Space",
      href: "/dashboard/super-admin/team-space",
    },
    {
      icon: "icon-park-outline:audit",
      label: "Audit Logs",
      href: "/dashboard/super-admin/audit-logs",
    },
    {
      icon: "mage:calendar",
      label: "Calendar",
      href: "/dashboard/super-admin/calendar",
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
      className="bg-transparent font-nunito"
    >
      <Sidebar
        side="left"
        collapsible="icon"
        className="border-r border-sidebar-border "
      >
        <SidebarHeader className="">
          <div className="flex items-center justify-between px-2 ">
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
                  className="h-8 object-contain dark:invert dark:brightness-0 dark:contrast-100"
                />
              )}
            </div>
            {isOnMessagesRoute && (
              <button
                className="hidden lg:block p-1 hover:bg-muted rounded transition-colors"
                onClick={toggleSidebarCollapse}
                aria-label={
                  shouldCollapseToIcons ? "Expand sidebar" : "Collapse sidebar"
                }
              >
                {shouldCollapseToIcons ? (
                  <Icon
                    icon="mage:chevron-right"
                    className="w-4 h-4 text-sidebar-foreground"
                  />
                ) : (
                  <Icon
                    icon="mage:chevron-left"
                    className="w-4 h-4 text-sidebar-foreground"
                  />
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
                              : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                          }
                        >
                          <Link href={item.href}>
                            <Icon icon={item.icon} className="w-5 h-5" />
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

        <SidebarFooter className="py-4 !rounded-br-3xl">
          <SidebarGroup className="">
            {!shouldCollapseToIcons && (
              <SidebarGroupContent>
                <aside className="bg-muted/50 dark:bg-muted rounded-[8px] px-[15px] py-[11px] border border-border">
                  <div className="flex items-center gap-2 mb-2">
                    <Icon
                      icon="mage:help-circle"
                      className="w-5 h-5 text-primary"
                    />
                    <p className="font-inter font-bold text-foreground">
                      Need Help
                    </p>
                  </div>

                  <p className="font-inter font-normal text-sm text-muted-foreground mb-5">
                    You can message the IT head for issues, or create a ticket.
                  </p>

                  <Button className="w-full gradient-primary text-white">
                    Contact Support
                  </Button>
                </aside>

                <aside className="flex items-center gap-2.5 text-sm mt-14 text-destructive bg-muted/50 dark:bg-muted py-3 px-4 rounded-[8px] border border-border cursor-pointer hover:bg-muted transition-colors">
                  <Icon icon="mage:log-out" className="w-5 h-5" />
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
