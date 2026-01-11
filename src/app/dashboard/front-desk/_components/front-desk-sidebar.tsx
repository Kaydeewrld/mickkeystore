"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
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
  ClipboardList,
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
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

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
      href: "/dashboard/front-desk",
      icon: LayoutDashboard,
    },
    {
      name: "Sales",
      href: "/dashboard/front-desk/sales",
      icon: ChartNoAxesCombined,
    },
    {
      name: "Customers",
      href: "/dashboard/front-desk/customers",
      icon: Users,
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
      name: "Tasks",
      href: "/dashboard/front-desk/task-management",
      icon: ClipboardList,
    },
    {
      name: "Messages",
      href: "/dashboard/front-desk/messaging",
      icon: MessageCircle,
    },
  ];

  const bottomItems: NavigationItem[] = [
    {
      name: "Contact Admin",
      href: "mailto:mickkystoreventures@gmail.com",
      icon: Users,
    },
    {
      name: "Log Out",
      href: "#",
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
    <Sidebar
      collapsible="icon"
      className="border-r border-border bg-card text-foreground"
    >
      {/* Logo Header */}
      <Link href={"/dashboard/front-desk"}>
        {!isCollapsed ? (
          <SidebarHeader className=" p-4">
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
        ) : (
          <SidebarHeader className=" p-4">
            <div className="flex items-center justify-between">
              <Image
                src="/logo-short.png"
                alt="MickkyStore Logo"
                width={180}
                height={40}
                className="h-8 object-contain"
              />
            </div>
          </SidebarHeader>
        )}
      </Link>
      {/* Main Navigation Content */}
      <SidebarContent className="py-4">
        {/* Home Section */}
        <SidebarGroup>
          {!isCollapsed && (
            <SidebarGroupLabel className="px-4 mb-1 text-sm font-medium text-muted-foreground">
              Home
            </SidebarGroupLabel>
          )}
          <SidebarGroupContent>
            <SidebarMenu className="gap-[22px]">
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
        </SidebarGroup>

        {/* Others Section */}
        <SidebarGroup className="mt-4">
          {!isCollapsed && (
            <SidebarGroupLabel className="px-4 mb-1 text-sm font-medium text-muted-foreground">
              Others
            </SidebarGroupLabel>
          )}
          <SidebarGroupContent>
            <SidebarMenu className="gap-[22px]">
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
        </SidebarGroup>
      </SidebarContent>

      {/* Bottom Section */}
      <SidebarFooter className="py-4 border-t border-border">
        <SidebarGroup>
          {!isCollapsed && (
            <SidebarGroupLabel className="px-4 mb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Preferences
            </SidebarGroupLabel>
          )}
          <SidebarGroupContent>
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
        </SidebarGroup>
      </SidebarFooter>
    </Sidebar>
  );
}
