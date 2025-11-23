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

export function FrontDeskHeader() {
  const { user, isLoading } = useAuth();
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

  return (
    <header className="sticky top-0 z-50 hidden md:block px-8 py-4 backdrop-blur-sm">
      <div className="flex items-center justify-between">
        {/* Left side - Greeting */}
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">
            Hello {isLoading ? "..." : userName}
          </h1>
          <p className="text-sm text-gray-600 mt-1">
            Monitor all sales, repairs and orders
          </p>
        </div>

        {/* Right side - Notifications and User */}
        <div className="flex items-center space-x-4">
          {/* Notification Bell */}
          <Button
            variant="ghost"
            size="icon"
            className="relative text-gray-900 hover:text-gray-900 hover:bg-gray-100"
          >
            <Bell className="h-6 w-6" />
            {/* <span className="absolute -top-0.5 -right-0.5 h-3 w-3 bg-red-500 rounded-full flex items-center justify-center">
              <span className="text-[10px] text-white font-medium">+</span>
            </span> */}
          </Button>

          {/* User Menu */}
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                className="flex items-center space-x-3 hover:bg-transparent px-0 py-0 h-auto"
              >
                <div className="h-8 w-8 rounded-full bg-gray-300 flex items-center justify-center flex-shrink-0 overflow-hidden">
                  <User className="h-5 w-5 text-gray-500" />
                </div>
                <div className="flex flex-col items-start">
                  <span className="text-sm font-medium text-gray-900">
                    {isLoading ? "Loading..." : "User"}
                  </span>
                  <span className="text-xs text-gray-500">{userRole}</span>
                </div>
                <div className="h-6 w-6 rounded-full flex items-center justify-center flex-shrink-0">
                  <ChevronDown className="h-3 w-3 text-gray-400" />
                </div>
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-56 p-2" align="end">
              <div className="space-y-1">
                <Button
                  variant="ghost"
                  className="w-full justify-start text-sm"
                  onClick={() => {
                    router.push("/dashboard/front-desk/settings");
                  }}
                >
                  Settings
                </Button>
                <Button
                  variant="ghost"
                  className="w-full justify-start text-sm text-red-600 hover:text-red-700 hover:bg-red-50"
                  onClick={() => {
                    router.push("/logout");
                  }}
                >
                  Log Out
                </Button>
              </div>
            </PopoverContent>
          </Popover>
          <ModeToggle />
        </div>
      </div>
    </header>
  );
}
