"use client";

import React from "react";
import Link from "next/link";
import { Icon } from "@iconify/react";
import { useAuth } from "@/hooks/useAuth";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ModeToggle } from "@/components/ui/mode-toggle";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";

export function EngineerHeader() {
  const { user } = useAuth();

  // Get user display information
  const displayName = user?.name || user?.email?.split("@")[0] || "Engineer";
  const userRole = user?.role
    ? user.role
        .split(" ")
        .map(
          (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
        )
        .join(" ")
    : "Engineer";

  const avatarSrc =
    user && typeof user === "object" && "avatarUrl" in user
      ? (user as { avatarUrl?: string }).avatarUrl
      : undefined;

  const initials = React.useMemo(() => {
    const pieces = displayName.trim().split(" ");
    if (pieces.length === 1) {
      return pieces[0]?.charAt(0)?.toUpperCase() ?? "E";
    }
    return `${pieces[0]?.charAt(0) ?? ""}${
      pieces[pieces.length - 1]?.charAt(0) ?? ""
    }`.toUpperCase();
  }, [displayName]);

  return (
    <header className="sticky top-0 z-30 bg-background/80 dark:bg-background/95 backdrop-blur-2xl border-b border-border px-4 sm:px-6 lg:px-8 py-3 flex min-w-0 items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-2 text-muted-foreground flex-1">
        <SidebarTrigger className="mr-1" />
        <Separator orientation="vertical" className="h-5 w-px bg-gray-400" />

        <span className="text-sm font-medium text-foreground truncate">
          Engineer Dashboard
        </span>
      </div>

      {/* Desktop Actions */}
      <div className="hidden md:flex flex-shrink-0 items-center gap-2 sm:gap-3">
        {/* Search */}
        <div className="relative max-w-md">
          <Icon
            icon="mage:search"
            className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground"
          />
          <Input placeholder="Search..." className="pl-10 w-64 bg-background" />
        </div>

        {/* Notifications */}
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="relative h-10 w-10 rounded-full border border-border/70 bg-background transition-colors hover:bg-muted/80 text-muted-foreground"
            >
              <Icon icon="mage:bell" className="h-4 w-4" />
              <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-destructive" />
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-80 p-0">
            <div className="p-4">
              <div className="mb-3 flex items-center justify-between">
                <h4 className="text-sm font-semibold text-foreground">
                  Notifications
                </h4>
                <span className="text-xs text-muted-foreground">Today</span>
              </div>
              <div className="space-y-3">
                <div className="rounded-xl border border-border/60 px-3 py-2.5">
                  <p className="text-sm font-medium text-foreground">
                    No new notifications
                  </p>
                </div>
              </div>
            </div>
          </PopoverContent>
        </Popover>

        {/* Mode Toggle */}
        <ModeToggle />

        {/* User Profile */}
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              className="flex items-center gap-3 px-2.5 py-1.5 transition-colors hover:bg-transparent cursor-pointer"
            >
              <Avatar className="h-9 w-9">
                <AvatarImage src={avatarSrc ?? ""} alt={displayName} />
                <AvatarFallback className="bg-primary/10 text-primary">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div className="hidden sm:block text-left">
                <p className="text-sm font-semibold text-foreground">
                  {displayName}
                </p>
                <span className="text-xs text-muted-foreground">
                  {userRole}
                </span>
              </div>
              <Icon
                icon="mage:chevron-down"
                className="h-4 w-4 text-muted-foreground"
              />
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-72 p-0">
            <div className="px-5 pb-4 pt-5">
              <h4 className="text-base font-semibold text-foreground mb-1">
                Profile
              </h4>
              <p className="text-sm text-muted-foreground">{userRole}</p>
            </div>
            <div className="border-t border-border/60 px-5 py-3">
              <Link
                href="/dashboard/engineer/contact-admin"
                className="text-sm font-medium text-primary hover:underline"
              >
                Contact Admin
              </Link>
            </div>
          </PopoverContent>
        </Popover>
      </div>

      {/* Mobile Actions */}
      <div className="flex md:hidden items-center gap-2">
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="relative h-10 w-10 rounded-full border border-border/70 bg-background transition-colors hover:bg-muted/80 text-muted-foreground"
            >
              <Icon icon="mage:bell" className="h-4 w-4" />
              <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-destructive" />
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-80 p-0">
            <div className="p-4">
              <div className="mb-3 flex items-center justify-between">
                <h4 className="text-sm font-semibold text-foreground">
                  Notifications
                </h4>
                <span className="text-xs text-muted-foreground">Today</span>
              </div>
              <div className="space-y-3">
                <div className="rounded-xl border border-border/60 px-3 py-2.5">
                  <p className="text-sm font-medium text-foreground">
                    No new notifications
                  </p>
                </div>
              </div>
            </div>
          </PopoverContent>
        </Popover>

        <Avatar className="h-9 w-9">
          <AvatarImage src={avatarSrc ?? ""} alt={displayName} />
          <AvatarFallback className="bg-primary/10 text-primary">
            {initials}
          </AvatarFallback>
        </Avatar>
      </div>
    </header>
  );
}
