"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Image from "next/image";
import {
  LayoutDashboard,
  Receipt,
  Calculator,
  Package,
  ShoppingCart,
  Users,
  UserCheck,
  BarChart3,
  Calendar,
  Shield,
  LogOut,
  LucideIcon,
  HelpCircle,
  CircleHelpIcon,
  LogOutIcon,
  MessageCircle,
  ClipboardList,
  Rotate3d,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubItem,
  SidebarMenuSubButton,
  useSidebar,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { ChevronDown, ChevronRight } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

interface NavigationItem {
  name: string;
  href: string;
  icon: LucideIcon;
  isLogout?: boolean;
  subItems?: { name: string; href: string }[];
}

export function AccountingSidebar() {
  const pathname = usePathname();
  const { state } = useSidebar();
  const [expandedMenus, setExpandedMenus] = useState<string[]>([]);

  // Check if we're on the messages page to show icon-only sidebar
  const isMessagesPage = pathname === "/dashboard/accounting/messages";
  const isCollapsed = state === "collapsed" || isMessagesPage;

  const toggleMenu = (href: string) => {
    setExpandedMenus((prev) =>
      prev.includes(href)
        ? prev.filter((item) => item !== href)
        : [...prev, href]
    );
  };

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

  const mainNavigationItems: NavigationItem[] = [
    {
      name: "Dashboard",
      href: "/dashboard/accounting",
      icon: LayoutDashboard,
    },
    {
      name: "Transaction",
      href: "/dashboard/accounting/transaction",
      icon: Receipt,
    },
    {
      name: "Financial Overview",
      href: "/dashboard/accounting/financials",
      icon: Calculator,
    },
  ];

  const otherItems: NavigationItem[] = [
    {
      name: "Inventory",
      href: "/dashboard/accounting/inventory",
      icon: Package,
    },
    { name: "Sales", href: "/dashboard/accounting/sales", icon: ShoppingCart },
    { name: "Swap", href: "/dashboard/accounting/swap", icon: Rotate3d },
    {
      name: "Customers",
      href: "/dashboard/accounting/customers",
      icon: Users,
    },
    { name: "Vendor", href: "/dashboard/accounting/vendor", icon: UserCheck },
    {
      name: "Reports",
      href: "/dashboard/accounting/reports",
      icon: BarChart3,
      subItems: [
        { name: "Overview", href: "/dashboard/accounting/reports" },
        {
          name: "Transaction",
          href: "/dashboard/accounting/reports/transaction",
        },
        {
          name: "Financial",
          href: "/dashboard/accounting/reports/financial",
        },
        {
          name: "Inventory",
          href: "/dashboard/accounting/reports/inventory",
        },
      ],
    },
    {
      name: "Calendar",
      href: "/dashboard/accounting/calendar",
      icon: Calendar,
    },
    {
      name: "Tasks",
      href: "/dashboard/accounting/task-management",
      icon: ClipboardList,
    },
    {
      name: "Messaging",
      href: "/dashboard/accounting/messaging",
      icon: MessageCircle,
    },
  ];

  const bottomItems: NavigationItem[] = [
    {
      name: "Contact Admin",
      href: "mailto:mickkystoreventures@gmail.com",
      icon: Shield,
    },
    { name: "Log Out", href: "/logout", icon: LogOut, isLogout: true },
  ];

  const isActive = (href: string) => {
    if (
      href === "/dashboard/accounting" &&
      pathname === "/dashboard/accounting"
    )
      return true;
    if (href === "/dashboard/accounting/reports") {
      // Base reports path should be active for overview
      return (
        pathname === "/dashboard/accounting/reports" ||
        pathname === "/dashboard/accounting/reports/overview"
      );
    }
    if (href !== "/dashboard/accounting" && pathname.startsWith(href))
      return true;
    return false;
  };

  // Auto-expand reports menu if on reports page
  useEffect(() => {
    if (
      pathname.startsWith("/dashboard/accounting/reports") &&
      !expandedMenus.includes("/dashboard/accounting/reports")
    ) {
      setExpandedMenus((prev) => [...prev, "/dashboard/accounting/reports"]);
    }
  }, [pathname, expandedMenus]);

  return (
    <Sidebar
      collapsible="icon"
      className="border-r border-border bg-background"
    >
      {/* Logo Header */}

      <Link href={"/dashboard/accounting"}>
        <SidebarHeader className=" p-4">
          <div className="flex items-center justify-between">
            {isCollapsed ? (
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
        </SidebarHeader>
      </Link>

      {/* Main Navigation Content */}
      <SidebarContent className="py-4">
        {/* Home Section */}
        <SidebarGroup>
          {!isCollapsed && (
            <SidebarGroupLabel className="px-4 mb-1 text-muted-foreground text-sm font-medium">
              Home
            </SidebarGroupLabel>
          )}
          <SidebarGroupContent>
            <SidebarMenu className="gap-3.5">
              {mainNavigationItems.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <SidebarMenuItem key={item.name}>
                    <SidebarMenuButton
                      asChild
                      isActive={active}
                      tooltip={isCollapsed ? item.name : undefined}
                      className={
                        active
                          ? "gradient-primary text-white hover:bg-[#E866B7] hover:text-white data-[active=true]:gradient-primary data-[active=true]:text-white"
                          : "text-foreground hover:bg-muted hover:text-foreground"
                      }
                    >
                      <Link href={item.href}>
                        <Icon className="w-5 h-5" />
                        <span className="font-medium">{item.name}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Others Section */}
        <SidebarGroup className="mt-4">
          {!isCollapsed && (
            <SidebarGroupLabel className="px-4 mb-1 text-muted-foreground text-sm font-medium">
              Others
            </SidebarGroupLabel>
          )}
          <SidebarGroupContent>
            <SidebarMenu className="gap-4.5">
              {otherItems.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                const hasSubItems = item.subItems && item.subItems.length > 0;
                const isExpanded = expandedMenus.includes(item.href);
                const isSubItemActive =
                  hasSubItems &&
                  item.subItems?.some((subItem) => isActive(subItem.href));

                return (
                  <SidebarMenuItem key={item.name}>
                    {hasSubItems && !isCollapsed ? (
                      <>
                        <SidebarMenuButton
                          onClick={() => toggleMenu(item.href)}
                          isActive={active || isSubItemActive}
                          className={
                            active || isSubItemActive
                              ? "bg-[#E866B7] text-white hover:bg-[#E866B7] hover:text-white data-[active=true]:bg-[#E866B7] data-[active=true]:text-white"
                              : "text-foreground hover:bg-muted hover:text-foreground"
                          }
                        >
                          <Icon className="w-5 h-5" />
                          <span className="font-medium flex-1 text-left">
                            {item.name}
                          </span>
                          {isExpanded ? (
                            <ChevronDown className="w-4 h-4" />
                          ) : (
                            <ChevronRight className="w-4 h-4" />
                          )}
                        </SidebarMenuButton>
                        {isExpanded && (
                          <SidebarMenuSub>
                            {item.subItems?.map((subItem) => {
                              const subActive = isActive(subItem.href);
                              return (
                                <SidebarMenuSubItem key={subItem.name}>
                                  <SidebarMenuSubButton
                                    asChild
                                    isActive={subActive}
                                  >
                                    <Link href={subItem.href}>
                                      <span>{subItem.name}</span>
                                    </Link>
                                  </SidebarMenuSubButton>
                                </SidebarMenuSubItem>
                              );
                            })}
                          </SidebarMenuSub>
                        )}
                      </>
                    ) : (
                      <SidebarMenuButton
                        asChild
                        isActive={active}
                        tooltip={isCollapsed ? item.name : undefined}
                        className={
                          active
                            ? "bg-[#E866B7] text-white hover:bg-[#E866B7] hover:text-white data-[active=true]:bg-[#E866B7] data-[active=true]:text-white"
                            : "text-foreground hover:bg-muted hover:text-foreground"
                        }
                      >
                        <Link href={item.href}>
                          <Icon className="w-5 h-5" />
                          <span className="font-medium">{item.name}</span>
                        </Link>
                      </SidebarMenuButton>
                    )}
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      {/* Bottom Section */}
      <SidebarFooter className="py-4">
        <SidebarGroup className="">
          {!isCollapsed && (
            <SidebarGroupContent>
              <aside className="bg-amber-50 dark:bg-amber-950/30 rounded-[8px] px-[15px] py-[11px] border border-border">
                <div className="flex items-center gap-2 mb-2">
                  <CircleHelpIcon className="text-blue-500" />
                  <p className="font-inter font-bold text-foreground">
                    Need Help
                  </p>
                </div>

                <p className="font-inter font-normal text-sm text-muted-foreground mb-5">
                  You can message the IT head for issues, or create a ticket.
                </p>

                <Link href="mailto:mickkystoreventures@gmail.com">
                  <Button className="w-full gradient-primary text-white">
                    Contact Support
                  </Button>
                </Link>
              </aside>

              <SidebarMenu className="gap-1">
                {bottomItems.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.href);
                  if (item.isLogout) {
                    return (
                      <SidebarMenuItem key={item.name}>
                        <SidebarMenuButton
                          onClick={handleLogout}
                          tooltip={isCollapsed ? item.name : undefined}
                          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                        >
                          <Icon className="w-5 h-5" />
                          <span className="font-medium">{item.name}</span>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  }
                  return (
                    <SidebarMenuItem key={item.name}>
                      <SidebarMenuButton
                        asChild
                        isActive={active}
                        tooltip={isCollapsed ? item.name : undefined}
                        className={
                          active
                            ? "gradient-primary text-primary-foreground hover:bg-gradient-primary hover:text-primary-foreground data-[active=true]:gradient-primary data-[active=true]:text-primary-foreground"
                            : "text-muted-foreground hover:bg-muted hover:text-foreground"
                        }
                      >
                        <Link href={item.href}>
                          <Icon className="w-5 h-5" />
                          <span className="font-medium">{item.name}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          )}
        </SidebarGroup>
      </SidebarFooter>
    </Sidebar>
  );
}
