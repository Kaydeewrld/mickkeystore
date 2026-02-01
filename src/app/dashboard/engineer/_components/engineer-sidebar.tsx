"use client";

import React from "react";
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
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

const navItems = [
  {
    icon: "mage:dashboard",
    label: "Dashboard",
    href: "/dashboard/engineer",
  },
  {
    icon: "mage:wrench",
    label: "My Repairs",
    href: "/dashboard/engineer/repairs",
  },
  {
    icon: "mage:box",
    label: "Parts",
    href: "/dashboard/engineer/parts",
  },
  {
    icon: "mage:calendar",
    label: "Calendar",
    href: "/dashboard/engineer/calendar",
  },
  {
    icon: "tabler:messages",
    label: "Messaging",
    href: "/dashboard/engineer/messaging",
  },
];

const preferenceItems = [
  {
    icon: "mage:users",
    label: "Contact Admin",
    href: "/dashboard/engineer/contact-admin",
  },
  {
    icon: "solar:logout-broken",
    label: "Log Out",
    href: "#",
    isDestructive: true,
    isLogout: true,
  },
];

export function EngineerSidebar() {
  const pathname = usePathname();
  const { state } = useSidebar();
  const router = useRouter();
  const { logout } = useAuth();

  const isActiveRoute = (href: string) => {
    if (href === "/dashboard/engineer") {
      return pathname === "/dashboard/engineer";
    }
    return pathname.startsWith(href);
  };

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

  return (
    <Sidebar
      side="left"
      collapsible="icon"
      className="bg-sidebar border-r border-sidebar-border lg:rounded-tr-xl"
    >
      <Link href={"/dashboard/engineer"}>
        <SidebarHeader>
          <div className="flex items-center justify-between px-2">
            <div className="flex items-center overflow-hidden">
              {state === "collapsed" ? (
                <Image
                  src="/logo-short.png"
                  alt="MickkyStore Logo"
                  width={180}
                  height={40}
                  className="h-8 object-contain dark:invert dark:brightness-0 dark:contrast-100"
                />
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
          </div>
        </SidebarHeader>
      </Link>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Home</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-4.5">
              {navItems.slice(0, 2).map((item) => {
                const isActive = isActiveRoute(item.href);

                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      asChild
                      isActive={isActive}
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
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Others</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-4.5">
              {navItems.slice(2).map((item) => {
                const isActive = isActiveRoute(item.href);

                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      asChild
                      isActive={isActive}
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
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="py-4">
        <SidebarGroup>
          {state === "expanded" && (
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

            <nav className="space-y-1 mt-4">
              {preferenceItems.map((item) => {
                const isActive = isActiveRoute(item.href);

                if (item.isLogout) {
                  return (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton
                        onClick={handleLogout}
                        className={cn(
                          "text-destructive hover:bg-destructive/10 hover:text-destructive"
                        )}
                      >
                        <Icon icon={item.icon} className="w-5 h-5" />
                        <span>{item.label}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                }

                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      asChild
                      isActive={isActive}
                      className={cn(
                        "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                      )}
                    >
                      <Link href={item.href}>
                        <Icon icon={item.icon} className="w-5 h-5" />
                        <span>{item.label}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </nav>
          </SidebarGroupContent>
          )}
        </SidebarGroup>
      </SidebarFooter>
    </Sidebar>
  );
}
