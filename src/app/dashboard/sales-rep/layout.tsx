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

  const mainNavigationItems: NavigationItem[] = [
    { name: "Dashboard", href: "/dashboard/sales-rep", icon: "mage:dashboard" },
    {
      name: "WhatsApp",
      href: "/dashboard/sales-rep/whatsapp",
      icon: "logos:whatsapp-icon",
    },
    {
      name: "Instagram",
      href: "/dashboard/sales-rep/instagram",
      icon: "skill-icons:instagram",
    },
    {
      name: "Facebook",
      href: "/dashboard/sales-rep/facebook",
      icon: "logos:facebook",
    },
  ];

  const otherItems: NavigationItem[] = [
    {
      name: "Tiktok",
      href: "/dashboard/sales-rep/tiktok",
      icon: "logos:tiktok-icon",
    },
    {
      name: "Twitter",
      href: "/dashboard/sales-rep/twitter",
      icon: "logos:twitter",
    },
    {
      name: "Calendar",
      href: "/dashboard/sales-rep/calendar",
      icon: "mage:calendar",
    },
    {
      name: "In-House Messages",
      href: "/dashboard/sales-rep/messaging",
      icon: "mage:message",
    },
    {
      name: "Place Order",
      href: "/dashboard/sales-rep/place-order",
      icon: "mage:shopping-cart",
    },
  ];

  const bottomItems: NavigationItem[] = [
    { name: "Settings", href: "/sales/settings", icon: "mage:settings" },
    { name: "Contact Admin", href: "/sales/contact-admin", icon: "mage:users" },
    {
      name: "Log Out",
      href: "/logout",
      icon: "mage:log-out",
      isDestructive: true,
    },
  ];

  const isActive = (href: string) => {
    if (href === "/dashboard/sales-rep" && pathname === "/dashboard/sales-rep")
      return true;
    if (href !== "/dashboard/sales-rep" && pathname.startsWith(href))
      return true;
    return false;
  };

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
    <SidebarProvider className="bg-transparent font-nunito">
      <Sidebar
        side="left"
        collapsible="icon"
        className="border-r border-sidebar-border"
      >
        <SidebarHeader>
          <div className="flex items-center justify-between px-2">
            <div className="flex items-center overflow-hidden">
              <Image
                src="/logo.png"
                alt="MickkyStore Logo"
                width={180}
                height={40}
                className="h-8 object-contain dark:invert dark:brightness-0 dark:contrast-100"
              />
            </div>
          </div>
        </SidebarHeader>

        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Home</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="gap-[22px]">
                {mainNavigationItems.map((item) => {
                  const active = isActive(item.href);
                  return (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton
                        asChild
                        isActive={active}
                        tooltip={undefined}
                        className={
                          active
                            ? "gradient-primary text-white hover:bg-gradient-primary hover:text-white data-[active=true]:gradient-primary data-[active=true]:text-white"
                            : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                        }
                      >
                        <Link href={item.href}>
                          <Icon icon={item.icon} className="w-5 h-5" />
                          <span>{item.name}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>

          <SidebarGroup className="mt-4">
            <SidebarGroupLabel>Others</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="gap-[22px]">
                {otherItems.map((item) => {
                  const active = isActive(item.href);
                  return (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton
                        asChild
                        isActive={active}
                        tooltip={undefined}
                        className={
                          active
                            ? "gradient-primary text-white hover:bg-gradient-primary hover:text-white data-[active=true]:gradient-primary data-[active=true]:text-white"
                            : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                        }
                      >
                        <Link href={item.href}>
                          <Icon icon={item.icon} className="w-5 h-5" />
                          <span>{item.name}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>

        <SidebarFooter className="py-4">
          <SidebarGroup>
            <SidebarGroupLabel>Preferences</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="gap-[22px]">
                {bottomItems.map((item) => {
                  const active = isActive(item.href);
                  return (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton
                        asChild
                        isActive={active}
                        tooltip={undefined}
                        className={
                          item.isDestructive
                            ? "text-destructive hover:bg-destructive/10 hover:text-destructive"
                            : active
                            ? "gradient-primary text-white hover:bg-gradient-primary hover:text-white data-[active=true]:gradient-primary data-[active=true]:text-white"
                            : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                        }
                      >
                        <Link href={item.href}>
                          <Icon icon={item.icon} className="w-5 h-5" />
                          <span>{item.name}</span>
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

      <SidebarInset className="flex flex-col overflow-hidden">
        {/* Desktop Header */}
        <header className="hidden lg:flex items-center justify-between px-8 py-4 border-b border-border bg-card flex-shrink-0">
          <div className="flex items-center gap-4 flex-1 max-w-md">
            <SidebarTrigger className="lg:flex" />
            <div className="relative flex-1">
              <Icon
                icon="mage:search"
                className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground"
              />
              <Input
                type="search"
                placeholder="Search"
                className="pl-10 w-full"
              />
            </div>
          </div>

          <div className="flex items-center gap-4">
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
        <main className="flex-1 overflow-y-auto p-2 lg:p-4 bg-background">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
