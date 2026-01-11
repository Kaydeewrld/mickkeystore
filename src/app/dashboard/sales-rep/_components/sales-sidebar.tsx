"use client";

import React from "react";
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
  useSidebar,
} from "@/components/ui/sidebar";
import Image from "next/image";
import Link from "next/link";
import { Icon } from "@iconify/react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

const SalesSidebar = () => {
  const pathname = usePathname();
  const { state } = useSidebar();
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

  const mainNavigationItems = [
    { name: "Dashboard", href: "/dashboard/sales-rep", icon: "mage:dashboard" },
    {
      name: "Inventory",
      href: "/dashboard/sales-rep/inventory",
      icon: "mage:box",
    },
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
    // {
    //   name: "Facebook",
    //   href: "/dashboard/sales-rep/facebook",
    //   icon: "logos:facebook",
    // },
  ];

  const otherItems = [
    // {
    //   name: "Tiktok",
    //   href: "/dashboard/sales-rep/tiktok",
    //   icon: "logos:tiktok-icon",
    // },
    // {
    //   name: "Twitter",
    //   href: "/dashboard/sales-rep/twitter",
    //   icon: "logos:twitter",
    // },
    {
      name: "Calendar",
      href: "/dashboard/sales-rep/calendar",
      icon: "mage:calendar",
    },
    {
      name: "Tasks",
      href: "/dashboard/sales-rep/task-management",
      icon: "mage:clipboard",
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

  const bottomItems = [
    {
      name: "Contact Admin",
      href: "mailto:mickkystoreventures@gmail.com",
      icon: "mage:users",
    },
    {
      name: "Log Out",
      href: "#",
      icon: "solar:logout-broken",
      isDestructive: true,
      isLogout: true,
    },
  ];

  const isActive = (href: string) => {
    if (href === "/dashboard/sales-rep" && pathname === "/dashboard/sales-rep")
      return true;
    if (href !== "/dashboard/sales-rep" && pathname.startsWith(href))
      return true;
    return false;
  };
  return (
    <Sidebar
      side="left"
      collapsible="icon"
      className="border-r border-sidebar-border"
    >
      <Link href={"/dashboard/sales-rep"}>
        <SidebarHeader>
          <div className="flex items-center justify-between px-2">
            <div className="flex items-center overflow-hidden">
              {state === "collapsed" ? (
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
          </div>
        </SidebarHeader>
      </Link>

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
                if (item.isLogout) {
                  return (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton
                        onClick={handleLogout}
                        tooltip={undefined}
                        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Icon icon={item.icon} className="w-5 h-5" />
                        <span>{item.name}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                }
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
  );
};

export default SalesSidebar;
