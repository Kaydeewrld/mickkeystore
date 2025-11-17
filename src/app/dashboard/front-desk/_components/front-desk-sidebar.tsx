"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Image from "next/image";
import {
  LayoutDashboard,
  ChartNoAxesCombined,
  Calculator,
  Link as Chain,
  Wrench,
  Calendar,
  MessageCircle,
  Settings,
  Users,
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

export function FrontDeskSidebar() {
  const pathname = usePathname();
  const { state } = useSidebar();
  const isCollapsed = state === "collapsed";

  const mainNavigationItems: NavigationItem[] = [
    {
      name: "Dashboard",
      href: "/dashboard/front-desk",
      icon: LayoutDashboard,
    },
    {
      name: "Sales",
      href: "/dashboard/front-desk/sales",
      icon: ChartNoAxesCombined,
    },
    {
      name: "Inventory",
      href: "/dashboard/front-desk/inventory",
      icon: Calculator,
    },
  ];

  const otherItems: NavigationItem[] = [
    {
      name: "Stock Transfer",
      href: "/dashboard/front-desk/stock-transfer",
      icon: Chain,
    },
    {
      name: "Repair",
      href: "/dashboard/front-desk/repairs",
      icon: Wrench,
    },
    {
      name: "Calendar",
      href: "/dashboard/front-desk/calendar",
      icon: Calendar,
    },
    {
      name: "Messages",
      href: "/dashboard/front-desk/messaging",
      icon: MessageCircle,
    },
  ];

  const bottomItems: NavigationItem[] = [
    {
      name: "Settings",
      href: "/dashboard/front-desk/settings",
      icon: Settings,
    },
    {
      name: "Contact Admin",
      href: "/dashboard/front-desk/contact-admin",
      icon: Users,
    },
    {
      name: "Log Out",
      href: "/dashboard/front-desk/logout",
      icon: LogOut,
      isLogout: true,
    },
  ];

  const isActive = (href: string) => {
    if (
      href === "/dashboard/front-desk" &&
      pathname === "/dashboard/front-desk"
    )
      return true;
    if (href !== "/dashboard/front-desk" && pathname.startsWith(href))
      return true;
    return false;
  };

  return (
    <Sidebar collapsible="icon" className="border-r border-gray-200 bg-white">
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
            <SidebarMenu className="gap-4.5">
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
                          ? "gradient-primary text-white hover:bg-gradient-primary hover:text-white data-[active=true]:gradient-primary data-[active=true]:text-white"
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
                          ? "gradient-primary text-white hover:bg-gradient-primary hover:text-white data-[active=true]:gradient-primary data-[active=true]:text-white"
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
      <SidebarFooter className="py-4">
        <SidebarGroup>
          {!isCollapsed && (
            <SidebarGroupLabel className="px-4 mb-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Preferences
            </SidebarGroupLabel>
          )}
          <SidebarGroupContent>
            <SidebarMenu className="gap-1">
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
