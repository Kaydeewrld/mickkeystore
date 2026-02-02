"use client";

import React, { useMemo } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import {
  User,
  LogOut,
  Settings,
  ChevronDown,
  Mail,
  Phone,
  Building2,
  Calendar,
} from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

export interface ProfileMenuItem {
  label: string;
  icon?: React.ReactNode;
  onClick?: () => void;
  href?: string;
  variant?: "default" | "destructive";
  separator?: boolean;
}

interface UserProfileMenuProps {
  /** Custom menu items to display in the profile dropdown */
  menuItems?: ProfileMenuItem[];
  /** Custom profile page route (e.g., "/dashboard/accounting/profile") */
  profileRoute?: string;
  /** Custom settings route */
  settingsRoute?: string;
  /** Show profile link in menu */
  showProfileLink?: boolean;
  /** Show settings link in menu */
  showSettingsLink?: boolean;
  /** Custom trigger button variant */
  variant?: "default" | "compact" | "minimal";
  /** Additional className for the trigger button */
  className?: string;
  /** Alignment of the popover */
  align?: "start" | "center" | "end";
}

export function UserProfileMenu({
  menuItems = [],
  profileRoute,
  settingsRoute,
  showProfileLink = true,
  showSettingsLink = true,
  variant = "default",
  className,
  align = "end",
}: UserProfileMenuProps) {
  const { user, isLoading, logout } = useAuth();
  const router = useRouter();

  // Get user display information
  const displayName = useMemo(() => {
    if (isLoading) return "Loading...";
    return user?.name || user?.email?.split("@")[0] || "User";
  }, [user, isLoading]);

  const userRole = useMemo(() => {
    if (!user?.role) return "User";
    return user.role
      .split(" ")
      .map(
        (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
      )
      .join(" ");
  }, [user?.role]);

  const userEmail = user?.email || "";
  const userPhone = user?.phoneNumber || "";
  const userBranch = user?.branchId?.name || "";

  // Generate avatar initials
  const initials = useMemo(() => {
    const pieces = displayName.trim().split(" ");
    if (pieces.length === 1) {
      return pieces[0]?.charAt(0)?.toUpperCase() ?? "U";
    }
    return `${pieces[0]?.charAt(0) ?? ""}${
      pieces[pieces.length - 1]?.charAt(0) ?? ""
    }`.toUpperCase();
  }, [displayName]);

  // Get avatar source if available
  const avatarSrc = useMemo(() => {
    if (user && typeof user === "object" && "profile_image" in user) {
      return (user as { profile_image?: string }).profile_image;
    }
    return undefined;
  }, [user]);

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

  const handleMenuItemClick = (item: ProfileMenuItem) => {
    if (item.href) {
      router.push(item.href);
    } else if (item.onClick) {
      item.onClick();
    }
  };

  // Build menu items
  const allMenuItems: ProfileMenuItem[] = [
    ...(showProfileLink && profileRoute
      ? [
          {
            label: "View Profile",
            icon: <User className="h-4 w-4" />,
            href: profileRoute,
          },
        ]
      : []),
    ...(showSettingsLink && settingsRoute
      ? [
          {
            label: "Settings",
            icon: <Settings className="h-4 w-4" />,
            href: settingsRoute,
          },
        ]
      : []),
    ...(menuItems.length > 0 && (showProfileLink || showSettingsLink)
      ? [{ separator: true } as ProfileMenuItem]
      : []),
    ...menuItems,
    ...(menuItems.length > 0 || showProfileLink || showSettingsLink
      ? [{ separator: true } as ProfileMenuItem]
      : []),
    {
      label: "Log Out",
      icon: <LogOut className="h-4 w-4" />,
      onClick: handleLogout,
      variant: "destructive",
    },
  ];

  // Render trigger button based on variant
  const renderTrigger = () => {
    if (variant === "minimal") {
      return (
        <Button
          variant="ghost"
          size="icon"
          className={cn("rounded-full", className)}
        >
          <Avatar className="h-8 w-8">
            <AvatarImage src={avatarSrc} alt={displayName} />
            <AvatarFallback className="bg-primary/10 text-primary text-xs">
              {initials}
            </AvatarFallback>
          </Avatar>
        </Button>
      );
    }

    if (variant === "compact") {
      return (
        <Button
          variant="ghost"
          className={cn(
            "flex items-center gap-2 px-2 py-1.5 hover:bg-transparent",
            className
          )}
        >
          <Avatar className="h-8 w-8">
            <AvatarImage src={avatarSrc} alt={displayName} />
            <AvatarFallback className="bg-primary/10 text-primary text-xs">
              {initials}
            </AvatarFallback>
          </Avatar>
          <ChevronDown className="h-4 w-4 text-muted-foreground" />
        </Button>
      );
    }

    // Default variant
    return (
      <Button
        variant="ghost"
        className={cn(
          "flex items-center gap-3 px-2.5 py-1.5 transition-colors hover:bg-transparent cursor-pointer",
          className
        )}
      >
        <Avatar className="h-9 w-9">
          <AvatarImage src={avatarSrc} alt={displayName} />
          <AvatarFallback className="bg-primary/10 text-primary">
            {initials}
          </AvatarFallback>
        </Avatar>
        <div className="hidden sm:block text-left">
          <p className="text-sm font-semibold text-foreground">
            {displayName}
          </p>
          <span className="text-xs text-muted-foreground">{userRole}</span>
        </div>
        <ChevronDown className="h-4 w-4 text-muted-foreground" />
      </Button>
    );
  };

  return (
    <Popover>
      <PopoverTrigger asChild>{renderTrigger()}</PopoverTrigger>
      <PopoverContent align={align} className="w-80 p-0">
        {/* Profile Header */}
        <div className="px-5 pb-4 pt-5">
          <div className="flex items-center gap-3">
            <Avatar className="h-12 w-12">
              <AvatarImage src={avatarSrc} alt={displayName} />
              <AvatarFallback className="bg-primary/10 text-primary">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <h4 className="text-base font-semibold text-foreground truncate">
                {displayName}
              </h4>
              <p className="text-sm text-muted-foreground truncate">
                {userRole}
              </p>
            </div>
          </div>

          {/* User Details */}
          <div className="mt-4 space-y-2">
            {userEmail && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Mail className="h-3.5 w-3.5" />
                <span className="truncate">{userEmail}</span>
              </div>
            )}
            {userPhone && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Phone className="h-3.5 w-3.5" />
                <span>{userPhone}</span>
              </div>
            )}
            {userBranch && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Building2 className="h-3.5 w-3.5" />
                <span className="truncate">{userBranch}</span>
              </div>
            )}
            {user?.resumptionDate && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Calendar className="h-3.5 w-3.5" />
                <span>
                  Since {format(new Date(user.resumptionDate), "MMM yyyy")}
                </span>
              </div>
            )}
          </div>
        </div>

        <Separator />

        {/* Menu Items */}
        <div className="p-2">
          <div className="space-y-1">
            {allMenuItems.map((item, index) => {
              if (item.separator) {
                return <Separator key={`separator-${index}`} className="my-1" />;
              }

              return (
                <Button
                  key={index}
                  variant="ghost"
                  className={cn(
                    "w-full justify-start text-sm",
                    item.variant === "destructive" &&
                      "text-destructive hover:bg-destructive/10 hover:text-destructive"
                  )}
                  onClick={() => handleMenuItemClick(item)}
                >
                  {item.icon && <span className="mr-2">{item.icon}</span>}
                  {item.label}
                </Button>
              );
            })}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

