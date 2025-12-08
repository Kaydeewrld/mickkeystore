"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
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
  useSidebar,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";

interface NavigationItem {
  name: string;
  href: string;
  icon: LucideIcon;
  isLogout?: boolean;
}

export function AccountingSidebar() {
  const pathname = usePathname();
  const { state } = useSidebar();

  // Check if we're on the messages page to show icon-only sidebar
  const isMessagesPage = pathname === "/dashboard/accounting/messages";
  const isCollapsed = state === "collapsed" || isMessagesPage;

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
    {
      name: "Customers",
      href: "/dashboard/accounting/customers",
      icon: Users,
    },
    { name: "Vendor", href: "/dashboard/accounting/vendor", icon: UserCheck },
    { name: "Reports", href: "/dashboard/accounting/reports", icon: BarChart3 },
    {
      name: "Calendar",
      href: "/dashboard/accounting/calendar",
      icon: Calendar,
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
      href: "/dashboard/accounting/contact-admin",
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
    if (href !== "/dashboard/accounting" && pathname.startsWith(href))
      return true;
    return false;
  };

  return (
    <Sidebar
      collapsible="icon"
      className="border-r border-border bg-background"
    >
      {/* Logo Header */}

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
                return (
                  <SidebarMenuItem key={item.name}>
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

              <aside className="flex items-center gap-2.5 text-sm mt-14 text-destructive bg-muted py-3 px-4 rounded-[8px] cursor-pointer hover:bg-muted/80 transition-colors">
                <LogOutIcon />
                <p className="font-inter font-medium">Log Out</p>
              </aside>
            </SidebarGroupContent>
          )}
        </SidebarGroup>
      </SidebarFooter>
    </Sidebar>
  );
}
