"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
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
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import ProtectedRoute from "@/components/ProtectedRoute";
import { Loader2 } from "lucide-react";

interface SubRoute {
  label: string;
  href: string;
}

interface NavItem {
  icon: string;
  label: string;
  href: string;
  subRoutes?: SubRoute[];
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isManuallyCollapsed, setIsManuallyCollapsed] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [expandedMenus, setExpandedMenus] = useState<string[]>([]);
  const pathname = usePathname();
  const router = useRouter();
  const { logout } = useAuth();

  const handleLogout = () => {
    try {
      logout();
      toast.success("Logged out successfully");
      router.push("/login");
    } catch (error) {
      console.error("Error during logout:", error);
      toast.error("Failed to log out");
    }
  };

  const navItems: NavItem[] = [
    {
      icon: "mage:dashboard",
      label: "Dashboard",
      href: "/dashboard/super-admin",
    },
    {
      icon: "icon-park-outline:sales-report",
      label: "Sales",
      href: "/dashboard/super-admin/sales",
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
      subRoutes: [
        {
          label: "All Employee",
          href: "/dashboard/super-admin/team-space",
        },
        {
          label: "Tasks",
          href: "/dashboard/super-admin/team-space/task-management",
        },
        {
          label: "Attendance & Payroll",
          href: "/dashboard/super-admin/team-space/attendance-payroll",
        },
      ],
    },
    {
      icon: "tabler:messages",
      label: "Messaging",
      href: "/dashboard/super-admin/messaging",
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
    {
      icon: "mage:gift",
      label: "Loyalty Program",
      href: "/dashboard/super-admin/loyalty",
    },
  ];

  // Check if we're on the messages route
  const isOnMessagesRoute = pathname.startsWith(
    "/dashboard/super-admin/messaging"
  );

  // Determine if sidebar should be collapsed
  // For messages route, use the manual collapse state
  // For other routes, use the general sidebarOpen state
  const shouldCollapseToIcons = isOnMessagesRoute
    ? isManuallyCollapsed
    : !sidebarOpen;

  const isActiveRoute = (href: string) => {
    // For exact match on superadmin home
    if (href === "/dashboard/super-admin") {
      return pathname === "/dashboard/super-admin";
    }
    // For all other routes, check if current path starts with the href
    return pathname.startsWith(href);
  };

  const isActiveSubRoute = (href: string) => {
    // For exact match on team-space main page
    if (href === "/dashboard/super-admin/team-space") {
      return (
        pathname === "/dashboard/super-admin/team-space" ||
        pathname.startsWith("/dashboard/super-admin/team-space/add-employee") ||
        pathname.startsWith("/dashboard/super-admin/team-space/profile-detail")
      );
    }
    // For other sub-routes, check if current path starts with the href
    return pathname.startsWith(href);
  };

  // Check if any sub-route is active
  const hasActiveSubRoute = (item: NavItem) => {
    if (!item.subRoutes) return false;
    return item.subRoutes.some((sub) => isActiveSubRoute(sub.href));
  };

  // Check if menu is expanded (only based on user interaction, not auto-expand)
  const isMenuExpanded = (href: string) => {
    return expandedMenus.includes(href);
  };

  // Toggle menu expansion - this is purely user-controlled
  const toggleMenu = (href: string) => {
    setExpandedMenus((prev) =>
      prev.includes(href) ? prev.filter((h) => h !== href) : [...prev, href]
    );
  };

  // Auto-expand menu ONLY on initial load if a sub-route is active
  // This runs once when the component mounts
  const [hasInitialized, setHasInitialized] = React.useState(false);

  React.useEffect(() => {
    if (!hasInitialized) {
      navItems.forEach((item) => {
        if (
          item.subRoutes &&
          hasActiveSubRoute(item) &&
          !expandedMenus.includes(item.href)
        ) {
          setExpandedMenus((prev) => [...prev, item.href]);
        }
      });
      setHasInitialized(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasInitialized]);

  // Check if notification route is active
  const isNotificationActive = pathname.startsWith(
    "/dashboard/super-admin/notify"
  );

  // Toggle collapse manually
  const toggleSidebarCollapse = () => {
    if (isOnMessagesRoute) {
      setIsManuallyCollapsed(!isManuallyCollapsed);
    } else {
      setSidebarOpen(!sidebarOpen);
    }
  };

  return (
    <ProtectedRoute requiredRoles={["Super Admin", "IT", "Admin"]}>
       <div className="absolute inset-0 bg-black/40 backdrop-blur-sm z-50 flex flex-col items-center justify-center">
              <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-white" />
              <p className="text-white text-2xl font-bold">Waiting for balance...</p>
            </div>
      <SidebarProvider
        open={!shouldCollapseToIcons}
        onOpenChange={(open) => {
          if (isOnMessagesRoute) {
            setIsManuallyCollapsed(!open);
          } else {
            setSidebarOpen(open);
          }
        }}
        className="bg-transparent font-nunito"
      >
        <Sidebar
          side="left"
          collapsible="icon"
          className="border-r border-sidebar-border "
        >
          <Link href={"/dashboard/super-admin"}>
            <SidebarHeader className="">
              <div className="flex items-center justify-between px-2 ">
                <div className="flex items-center overflow-hidden">
                  {shouldCollapseToIcons ? (
                    <Image
                      src="/logo-short.png"
                      alt="MickkyStore Logo"
                      width={180}
                      height={40}
                      className="h-8 object-contain"
                    />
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
                    className="hidden lg:block p-1 hover:bg-muted rounded transition-colors"
                    onClick={toggleSidebarCollapse}
                    aria-label={
                      shouldCollapseToIcons
                        ? "Expand sidebar"
                        : "Collapse sidebar"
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
          </Link>

          <SidebarContent>
            <SidebarGroup>
              {!shouldCollapseToIcons && (
                <SidebarGroupLabel>Home</SidebarGroupLabel>
              )}
              <SidebarGroupContent>
                <SidebarMenu className="gap-[22px]">
                  {navItems.map((item, index) => {
                    const isActive = isActiveRoute(item.href);
                    const hasSubRoutes =
                      item.subRoutes && item.subRoutes.length > 0;
                    // Only use the expandedMenus state - user controls expansion/collapse
                    const isExpanded = isMenuExpanded(item.href);

                    return (
                      <React.Fragment key={item.href}>
                        {index === 4 && !shouldCollapseToIcons && (
                          <SidebarGroupLabel className="mt-2">
                            Others
                          </SidebarGroupLabel>
                        )}
                        <SidebarMenuItem>
                          {hasSubRoutes ? (
                            // Parent menu with sub-routes
                            <div className="w-full ">
                              <SidebarMenuButton
                                onClick={() => toggleMenu(item.href)}
                                isActive={isActive && !isExpanded}
                                tooltip={
                                  shouldCollapseToIcons ? item.label : undefined
                                }
                                className={
                                  isActive
                                    ? "gradient-primary text-white hover:bg-gradient-primary hover:text-white data-[active=true]:gradient-primary data-[active=true]:text-white"
                                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                                }
                              >
                                <Icon icon={item.icon} className="w-5 h-5" />
                                <span className="flex-1">{item.label}</span>
                                {!shouldCollapseToIcons && (
                                  <Icon
                                    icon={
                                      isExpanded
                                        ? "mage:chevron-up"
                                        : "mage:chevron-down"
                                    }
                                    className="w-4 h-4 ml-auto transition-transform"
                                  />
                                )}
                              </SidebarMenuButton>

                              {/* Sub-routes with tree connector design */}
                              {isExpanded && !shouldCollapseToIcons && (
                                <div className="ml-3 mt-1 space-y-2">
                                  {item.subRoutes?.map((subRoute, subIndex) => {
                                    const isSubActive = isActiveSubRoute(
                                      subRoute.href
                                    );
                                    const isLast =
                                      subIndex ===
                                      (item.subRoutes?.length || 0) - 1;

                                    return (
                                      <div
                                        key={subRoute.href}
                                        className="relative flex items-stretch"
                                      >
                                        {/* Vertical line connector */}
                                        <div className="relative flex flex-col items-center w-5">
                                          {/* Vertical line - extends from top, stops at horizontal for last item */}
                                          <div
                                            className={`absolute left-1/2 -translate-x-1/2 w-[2px] bg-primary/40 ${
                                              isLast
                                                ? "top-0 h-[14px]"
                                                : "top-0 bottom-0"
                                            }`}
                                          />
                                          {/* Horizontal line connector */}
                                          <div className="absolute left-1/2 top-[14px] w-[10px] h-[2px] bg-primary/40" />
                                        </div>

                                        {/* Sub-route link */}
                                        <Link
                                          href={subRoute.href}
                                          className={`flex-1 py-2 px-3 text-sm rounded-md transition-colors ${
                                            isSubActive
                                              ? "bg-primary/10 text-primary font-medium"
                                              : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                                          }`}
                                        >
                                          {subRoute.label}
                                        </Link>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          ) : (
                            // Regular menu item without sub-routes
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
                          )}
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
                      You can message the IT head for issues, or create a
                      ticket.
                    </p>

                    <Link href="mailto:mickkystoreventures@gmail.com">
                      <Button className="w-full gradient-primary text-white">
                        Contact Support
                      </Button>
                    </Link>
                  </aside>

                  <button
                    onClick={handleLogout}
                    className="flex items-center gap-2.5 text-sm mt-14 text-destructive bg-muted/50 dark:bg-muted py-3 px-4 rounded-[8px] border border-border cursor-pointer hover:bg-muted transition-colors w-full"
                  >
                    <Icon icon="solar:logout-broken" className="w-5 h-5" />
                    <p className="font-inter font-medium">Log Out</p>
                  </button>
                </SidebarGroupContent>
              )}
            </SidebarGroup>
          </SidebarFooter>
        </Sidebar>
        <SidebarInset className="relative min-w-0 overflow-auto max-h-svh max-w-full">
          {/* Main Content Area */}
          <div
            className={`min-w-0 max-w-full ${
              isOnMessagesRoute ? "h-screen overflow-hidden" : ""
            }`}
          >
            <div
              className={`min-w-0 ${
                isOnMessagesRoute ? "relative" : "sticky top-0 z-30"
              }`}
            >
              <SuperAdminHeader isNotificationActive={isNotificationActive} />
            </div>
            <main
              className={`min-w-0 overflow-x-hidden ${
                isOnMessagesRoute ? "p-0 h-full overflow-hidden" : "p-4 sm:p-6"
              }`}
            >
              {children}
            </main>
          </div>
        </SidebarInset>
      </SidebarProvider>
    </ProtectedRoute>
  );
}
