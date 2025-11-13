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
    <Sidebar collapsible="icon" className="border-r border-gray-200">
      {/* Logo Header */}
      {!isCollapsed && (
        <SidebarHeader className="border-b border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <Image
              src="/logo.png"
              alt="MickkyStore Logo"
              width={180}
              height={40}
              className="h-8 object-contain"
            />
          </div>
        </SidebarHeader>
      )}

      {/* Main Navigation Content */}
      <SidebarContent className="py-4">
        {/* Home Section */}
        <SidebarGroup>
          {!isCollapsed && (
            <SidebarGroupLabel className="px-4 mb-1 text-gray-600 text-sm font-medium">
              Home
            </SidebarGroupLabel>
          )}
          <SidebarGroupContent>
            <SidebarMenu>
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
                          ? "bg-[#E866B7] text-white hover:bg-[#E866B7] hover:text-white data-[active=true]:bg-[#E866B7] data-[active=true]:text-white"
                          : "text-gray-700 hover:bg-gray-100 hover:text-gray-900"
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
            <SidebarGroupLabel className="px-4 mb-1 text-gray-600 text-sm font-medium">
              Others
            </SidebarGroupLabel>
          )}
          <SidebarGroupContent>
            <SidebarMenu>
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
                          : "text-gray-700 hover:bg-gray-100 hover:text-gray-900"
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
      <SidebarFooter className="border-t border-gray-200 py-4">
        <SidebarGroup>
          {!isCollapsed && (
            <SidebarGroupLabel className="px-4 mb-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Preferences
            </SidebarGroupLabel>
          )}
          <SidebarGroupContent>
            <SidebarMenu>
              {bottomItems.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <SidebarMenuItem key={item.name}>
                    <SidebarMenuButton
                      asChild
                      isActive={active}
                      tooltip={isCollapsed ? item.name : undefined}
                      className={
                        item.isLogout
                          ? "text-red-600 hover:bg-red-50 hover:text-red-700"
                          : active
                          ? "bg-[#E866B7] text-white hover:bg-[#E866B7] hover:text-white data-[active=true]:bg-[#E866B7] data-[active=true]:text-white"
                          : "text-gray-700 hover:bg-gray-100 hover:text-gray-900"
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
      </SidebarFooter>
    </Sidebar>
  );
}
