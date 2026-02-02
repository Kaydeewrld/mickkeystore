"use client";

import React from "react";
import { Search, Bell, User, ChevronDown } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { ModeToggle } from "@/components/ui/mode-toggle";
import { toast } from "sonner";
import { UserProfileMenu } from "@/components/profile/user-profile-menu";

export function FrontDeskHeader() {
  const { user, isLoading, logout } = useAuth();
  const router = useRouter();

  // Get user display name - check multiple possible fields
  const userName = user?.name || user?.email?.split("@")[0] || "User";

  // Get user role - format it nicely
  const userRole = user?.role
    ? user.role
        .split(" ")
        .map(
          (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
        )
        .join(" ")
    : "Front desk officer";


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
    <header className="sticky top-0 z-40 hidden min-w-0 border-b border-border bg-background/95 px-8 py-4 backdrop-blur md:block">
      <div className="flex min-w-0 items-center justify-between gap-4">
        {/* Left side - Greeting */}
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold text-foreground truncate">
            Hello {isLoading ? "..." : userName}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground truncate">
            Monitor all sales, repairs and orders
          </p>
        </div>

        {/* Right side - Notifications and User */}
        <div className="flex flex-shrink-0 items-center space-x-4">
          {/* Notification Bell */}
          <Button
            variant="ghost"
            size="icon"
            className="relative rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <Bell className="h-5 w-5" />
          </Button>

          {/* User Menu */}
     
             <UserProfileMenu
                   profileRoute="/dashboard/front-desk/profile"
                 settingsRoute="/dashboard/front-desk/settings"
                 variant="default"
                 showSettingsLink={false}
                />
            
          <ModeToggle />
        </div>
      </div>
    </header>
  );
}
