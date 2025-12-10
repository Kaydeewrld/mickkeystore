"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { setCookie } from "cookies-next/client";
import {
  Bell,
  CalendarDays,
  ClipboardList,
  Loader2,
  Settings,
  Star,
  UserCircle,
  ChevronDown,
  Menu,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";

import { branchesApi, Branch } from "@/api/branchesApi";
import { useBranchStore } from "@/stores/branch-store";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { SidebarTrigger } from "@/components/ui/sidebar";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useAuth } from "@/hooks/useAuth";
import { ModeToggle } from "@/components/ui/mode-toggle";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { systemFeaturesApi } from "@/api";
import { Notification } from "@/api/systemFeaturesApi";

type SuperAdminHeaderProps = {
  isNotificationActive: boolean;
};

const profileActions = [
  {
    label: "Event Update",
    description: "An event date update again",
    icon: CalendarDays,
    tint: "bg-[#FF9AD9]/15 text-[#FF5DC0]",
    link: "/dashboard/super-admin/calendar",
  },
  {
    label: "Contact Admin",
    description: "Contact Admin",
    icon: UserCircle,
    tint: "bg-[#D866C4]/15 text-[#C03BA4]",
    link: "mailto:mickkystoreventures@gmail.com",
  },
  {
    label: "Assign Task",
    description: "Assign Task",
    icon: ClipboardList,
    tint: "bg-[#FF8F8F]/15 text-[#F25555]",
    link: "/dashboard/super-admin/team-space/task-management",
  },
];

// Map route segments to display names
const getPageTitle = (pathname: string): string => {
  // Handle base route
  if (pathname === "/dashboard/super-admin") {
    return "Dashboard";
  }

  // Extract the last segment after /dashboard/super-admin/
  const segments = pathname.split("/").filter(Boolean);
  const lastSegment = segments[segments.length - 1];

  // Map route segments to display names
  const routeMap: Record<string, string> = {
    accounting: "Accounting",
    inventory: "Inventory",
    "repair-tracking": "Repair Tracking",
    "cross-messaging": "Cross Messaging",
    messaging: "Cross Messaging",
    "team-space": "Team Space",
    "audit-logs": "Audit Logs",
    calendar: "Calendar",
    notify: "Notifications",
  };

  // Return mapped name or capitalize the segment as fallback
  return (
    routeMap[lastSegment] ||
    lastSegment
      .split("-")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ")
  );
};

export function SuperAdminHeader({
  isNotificationActive,
}: SuperAdminHeaderProps) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [openDropdown, setOpenDropdown] = useState(false);
  const { user, logout } = useAuth();
  const { selectedBranch, setSelectedBranch, setSelectedBranchId } =
    useBranchStore();
  const pathname = usePathname();
  const router = useRouter();
  const pageTitle = React.useMemo(() => getPageTitle(pathname), [pathname]);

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
  // Fetch notifications
  const fetchNotifications = async () => {
    try {
      const response = await systemFeaturesApi.getNotifications();

      if (response.data && response.data.notifications) {
        setNotifications(response.data.notifications.slice(0, 5));
      } else {
        // setError('Failed to load notifications');
      }
    } catch (err) {
      // setError('Error loading notifications');
      console.error("Error fetching notifications:", err);
    } finally {
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);
  // Mark all as read (client-side only since API doesn't support it)
  const handleMarkAllAsRead = async () => {
    try {
      // Mark all unread notifications as read individually
      const unreadNotifications = notifications.filter(
        (notification) => !notification.read
      );
      const promises = unreadNotifications.map((notification) =>
        systemFeaturesApi.markNotificationAsRead(notification._id)
      );

      await Promise.all(promises);
    } catch (err) {
      console.error("Error marking all notifications as read:", err);
    }
  };

  const {
    data: branches = [],
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["branches"],
    queryFn: async (): Promise<Branch[]> => {
      const response = await branchesApi.getBranches();
      return response.data?.branches ?? [];
    },
  });

  const handleSelectBranch = (branch: string) => {
    const branchId = branches.find((b) => b.name === branch)?._id ?? "";
    setCookie("selectedBranch", branch);
    setCookie("selectedBranchId", branchId);
    setSelectedBranch(branch);
    setSelectedBranchId(branchId);
  };

  const displayName = user?.name ?? "Michael Oyelola";
  const avatarSrc =
    user && typeof user === "object" && "avatarUrl" in user
      ? (user as { avatarUrl?: string }).avatarUrl
      : undefined;
  const initials = React.useMemo(() => {
    const pieces = displayName.trim().split(" ");
    if (pieces.length === 1) {
      return pieces[0]?.charAt(0)?.toUpperCase() ?? "U";
    }
    return `${pieces[0]?.charAt(0) ?? ""}${
      pieces[pieces.length - 1]?.charAt(0) ?? ""
    }`.toUpperCase();
  }, [displayName]);

  return (
    <header className="bg-background/80 dark:bg-background/95 backdrop-blur-2xl border-b border-border px-4 sm:px-6 py-3 flex min-w-0 items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-2 text-muted-foreground">
        <SidebarTrigger className="mr-1" />

        <span className="text-sm font-medium text-foreground">{pageTitle}</span>
      </div>

      {/* Desktop Actions - Hidden on mobile */}
      <div className="hidden md:flex items-center gap-2 sm:gap-3">
        <Select
          value={selectedBranch}
          onValueChange={handleSelectBranch}
          disabled={isLoading}
        >
          <SelectTrigger className="h-10 min-w-[150px] rounded-[8px] border border-border px-4 text-sm font-medium text-[#FBB906] dark:text-[#FBB906] shadow-none transition-colors hover:bg-muted/60 focus-visible:ring-ring/40 bg-background">
            <div className="flex items-center gap-2 font-archivo text-sm font-semibold">
              <span className="text-muted-foreground">Location:</span>
              <SelectValue
                placeholder="All Branches"
                className="!text-secondary"
              />
            </div>
          </SelectTrigger>
          <SelectContent align="end" className="min-w-[200px]">
            <SelectItem value="All Branches">
              <span className="text-sm font-medium">All Branches</span>
            </SelectItem>
            {branches.map((branch) => (
              <SelectItem key={branch._id} value={branch.name}>
                {branch.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {isLoading && (
          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
        )}
        {isError && (
          <span className="text-xs text-destructive">
            Failed to load branches
          </span>
        )}

        <ModeToggle />

        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className={`relative h-10 w-10 rounded-full border border-border/70 bg-background transition-colors hover:bg-muted/80 ${
                isNotificationActive ? "text-primary" : "text-muted-foreground"
              }`}
            >
              <Bell className="h-4 w-4" />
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
                {notifications.map((item, index) => (
                  <div
                    key={index}
                    className="rounded-xl border border-border/60 px-3 py-2.5"
                  >
                    <p className="text-sm font-medium text-foreground">
                      {item.message}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {item.category}
                    </p>
                    <span className="mt-1 block text-[11px] uppercase tracking-wide text-muted-foreground/70">
                      {item.createdAt}
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-2 border-t border-border/80 bg-muted/40 px-4 py-3">
              <Button
                className="flex-1 rounded-full bg-primary/10 text-primary hover:bg-primary/20"
                size="sm"
                variant="ghost"
                onClick={handleMarkAllAsRead}
              >
                Mark as read
              </Button>
              <Button
                className="flex-1 rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90"
                size="sm"
                onClick={handleLogout}
              >
                Log Out
              </Button>
            </div>
          </PopoverContent>
        </Popover>

        <Popover open={openDropdown} onOpenChange={setOpenDropdown}>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              className="flex items-center gap-3  px-2.5 py-1.5 transition-colors hover:bg-transparent cursor-pointer"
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
                {/* <span className="text-xs text-muted-foreground">
                  Super Admin
                </span> */}
              </div>
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-72 p-0">
            <div className="px-5 pb-4 pt-5">
              <h4 className="text-base font-semibold text-foreground mb-1">
                Settings
              </h4>
              <p className="text-sm text-muted-foreground">
                Manage your dashboard experience
              </p>
            </div>
            <div className="space-y-1 px-3 pb-3">
              {profileActions.map(
                ({ label, description, icon: Icon, tint, link }) => (
                  <Link href={link} key={label}>
                    <button
                      key={label}
                      onClick={() => setOpenDropdown(false)}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-3 transition-colors hover:bg-muted/70"
                    >
                      <span
                        className={`flex h-10 w-10 items-center justify-center rounded-full ${tint}`}
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="text-left">
                        <span className="block text-sm font-semibold text-foreground">
                          {label}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {description}
                        </span>
                      </span>
                    </button>
                  </Link>
                )
              )}
            </div>
            <div className="border-t border-border/60 px-5 py-3 text-center">
              <Link
                href="/dashboard/super-admin/notify"
                className="text-sm font-medium text-primary hover:underline"
              >
                See all notifications
              </Link>
            </div>
          </PopoverContent>
        </Popover>
      </div>

      {/* Mobile Actions - Sheet from right */}
      <Sheet>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" className="md:hidden h-10 w-10">
            <Menu className="h-5 w-5" />
          </Button>
        </SheetTrigger>
        <SheetContent side="right" className="w-[85vw] sm:w-[400px] px-6">
          <SheetHeader>
            <SheetTitle>Actions</SheetTitle>
          </SheetHeader>
          <div className="mt-6 space-y-6">
            {/* Location Select */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">
                Location
              </label>
              <Select
                value={selectedBranch}
                onValueChange={handleSelectBranch}
                disabled={isLoading}
              >
                <SelectTrigger className="w-full h-10 rounded-[8px] border border-border px-4 text-sm font-medium text-[#FBB906] dark:text-[#FBB906] shadow-none bg-background">
                  <SelectValue placeholder="All Branches" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="All Branches">
                    <span className="text-sm font-medium">All Branches</span>
                  </SelectItem>
                  {branches.map((branch) => (
                    <SelectItem key={branch._id} value={branch.name}>
                      {branch.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {isLoading && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Loading branches...</span>
                </div>
              )}
              {isError && (
                <span className="text-xs text-destructive">
                  Failed to load branches
                </span>
              )}
            </div>

            {/* Notifications */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">
                Notifications
              </label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={`w-full justify-start relative ${
                      isNotificationActive
                        ? "text-primary"
                        : "text-muted-foreground"
                    }`}
                  >
                    <Bell className="h-4 w-4 mr-2" />
                    <span>View Notifications</span>
                    <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-destructive" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="end" className="w-80 p-0">
                  <div className="p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <h4 className="text-sm font-semibold text-foreground">
                        Notifications
                      </h4>
                      <span className="text-xs text-muted-foreground">
                        Today
                      </span>
                    </div>
                    <div className="space-y-3">
                      {notifications.map((item, index) => (
                        <div
                          key={index}
                          className="rounded-xl border border-border/60 px-3 py-2.5"
                        >
                          <p className="text-sm font-medium text-foreground">
                            {item.message}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {item.category}
                          </p>
                          <span className="mt-1 block text-[11px] uppercase tracking-wide text-muted-foreground/70">
                            {item.createdAt}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 border-t border-border/80 bg-muted/40 px-4 py-3">
                    <Button
                      className="flex-1 rounded-full bg-primary/10 text-primary hover:bg-primary/20"
                      size="sm"
                      variant="ghost"
                    >
                      Mark as read
                    </Button>
                    <Button
                      className="flex-1 rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      size="sm"
                      onClick={handleLogout}
                    >
                      Log Out
                    </Button>
                  </div>
                </PopoverContent>
              </Popover>
            </div>

            {/* Profile Settings */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">
                Profile
              </label>
              <div className="flex items-center gap-3 p-3 rounded-lg border border-border/60">
                <Avatar className="h-10 w-10">
                  <AvatarImage src={avatarSrc ?? ""} alt={displayName} />
                  <AvatarFallback className="bg-primary/10 text-primary">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-foreground">
                    {displayName}
                  </p>
                </div>
              </div>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-start">
                    <Settings className="h-4 w-4 mr-2" />
                    Settings
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="end" className="w-72 p-0">
                  <div className="px-5 pb-4 pt-5">
                    <h4 className="text-base font-semibold text-foreground mb-1">
                      Settings
                    </h4>
                    <p className="text-sm text-muted-foreground">
                      Manage your dashboard experience
                    </p>
                  </div>
                  <div className="space-y-1 px-3 pb-3">
                    {profileActions.map(
                      ({ label, description, icon: Icon, tint }) => (
                        <button
                          key={label}
                          className="flex w-full items-center gap-3 rounded-xl px-3 py-3 transition-colors hover:bg-muted/70"
                        >
                          <span
                            className={`flex h-10 w-10 items-center justify-center rounded-full ${tint}`}
                          >
                            <Icon className="h-5 w-5" />
                          </span>
                          <span className="text-left">
                            <span className="block text-sm font-semibold text-foreground">
                              {label}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {description}
                            </span>
                          </span>
                        </button>
                      )
                    )}
                  </div>
                  <div className="border-t border-border/60 px-5 py-3 text-center">
                    <Link
                      href="/dashboard/super-admin/notify"
                      className="text-sm font-medium text-primary hover:underline"
                    >
                      See all notifications
                    </Link>
                  </div>
                </PopoverContent>
              </Popover>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </header>
  );
}
