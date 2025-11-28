'use client'

import Link from "next/link";
import { Icon } from "@iconify/react";
import { useSalesRepDashboard } from "@/api/onlinesalesApi";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { cn } from "@/lib/utils";

const summaryCardConfig = [
  {
    key: "newMessages",
    title: "New Messages",
    icon: "mage:message",
    accent: "bg-pink-500/10 text-pink-500",
  },
  {
    key: "ordersInProgress",
    title: "Orders in Progress",
    icon: "mage:shopping-cart",
    accent: "bg-amber-500/10 text-amber-500",
  },
  {
    key: "dailySales",
    title: "Daily Sales",
    icon: "mage:dollar-sign",
    accent: "bg-green-500/10 text-green-500",
  },
];

const quickActions = [
  {
    label: "Place Order",
    description: "Create a new customer order",
    icon: "mage:cart",
    href: "/dashboard/sales-rep/place-order",
    tint: "bg-primary/10 text-primary",
  },
  {
    label: "WhatsApp Chats",
    description: "Respond to WhatsApp customers",
    icon: "logos:whatsapp-icon",
    href: "/dashboard/sales-rep/whatsapp",
    tint: "bg-emerald-500/10 text-emerald-500",
  },
  {
    label: "Instagram DMs",
    description: "Follow up on Instagram",
    icon: "skill-icons:instagram",
    href: "/dashboard/sales-rep/instagram",
    tint: "bg-pink-500/10 text-pink-500",
  },
  {
    label: "Internal Messages",
    description: "Chat with sales squad",
    icon: "mage:message-text",
    href: "/dashboard/sales-rep/messaging",
    tint: "bg-indigo-500/10 text-indigo-500",
  },
];

const getChangeTone = (changeType?: "increase" | "decrease" | "neutral") => {
  if (changeType === "increase") return "text-emerald-500";
  if (changeType === "decrease") return "text-red-500";
  return "text-muted-foreground";
};

const getInitials = (name: string) => {
  if (!name) return "??";
  const parts = name.trim().split(" ");
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0]?.charAt(0) ?? "") + (parts[parts.length - 1]?.charAt(0) ?? "");
};

const LoadingSummaryGrid = () => (
  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
    {Array.from({ length: 3 }).map((_, index) => (
      <Card key={`summary-skeleton-${index}`} className="border border-border bg-card">
        <CardContent className="p-4 space-y-3">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-8 w-16" />
          <Skeleton className="h-3 w-32" />
        </CardContent>
      </Card>
    ))}
  </div>
);

export default function SalesDashboard() {
  const {
    data,
    isLoading,
    isError,
    refetch,
  } = useSalesRepDashboard();

  const summary = data?.summary;

  return (
    <div className="space-y-6">
      <header className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <div>
              <p className="text-sm text-muted-foreground">Sales Representative Dashboard</p>
              <h1 className="text-3xl font-semibold text-foreground">
                Hello, {data?.user?.name || "Sales rep"} 👋
              </h1>
            </div>
            {data?.user?.isOnline && (
              <Badge className="bg-emerald-500/15 text-emerald-500 border-emerald-500/20">
                Online
              </Badge>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <span>{data?.user?.jobTitle || "Online Sales Representative"}</span>
            <span>•</span>
            <span>{data?.user?.department || "Sales"}</span>
            {data?.user?.currentTime && (
              <>
                <span>•</span>
                <span>{data.user.currentTime}</span>
              </>
            )}
          </div>
        </div>
        <Card className="w-full max-w-xs border border-border bg-card">
          <CardContent className="p-4 text-center">
            <p className="text-xs uppercase tracking-wider text-muted-foreground">
              Customers chatted today
            </p>
            <p className="text-3xl font-semibold text-foreground">
              {data?.customersChattedToday?.toLocaleString() ?? "--"}
            </p>
          </CardContent>
        </Card>
      </header>

      {isError && (
        <Alert variant="destructive">
          <AlertDescription className="flex items-center justify-between">
            <span>Failed to load dashboard data.</span>
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {isLoading ? (
        <LoadingSummaryGrid />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {summaryCardConfig.map((card) => {
            const stat = summary?.[card.key as keyof typeof summary] ?? {};
            const value =
              card.key === "dailySales"
                ? stat.formatted ?? "₦0"
                : (stat.count ?? 0).toLocaleString();
            return (
              <Card key={card.key} className="border border-border bg-card shadow-sm">
                <CardContent className="p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">{card.title}</p>
                      <p className="text-2xl font-semibold text-foreground">{value}</p>
                    </div>
                    <span className={cn("h-12 w-12 rounded-full flex items-center justify-center", card.accent)}>
                      <Icon icon={card.icon} className="w-5 h-5" />
                    </span>
                  </div>
                  {typeof stat.change === "number" && (
                    <div className={cn("text-sm font-medium", getChangeTone(stat.changeType))}>
                      {stat.changeType === "decrease" ? "▼" : "▲"} {stat.change} today
                    </div>
                  )}
                  {typeof stat.pending === "number" && (
                    <p className="text-sm text-muted-foreground">
                      Pending: <span className="text-foreground font-medium">{stat.pending}</span>
                    </p>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Card className="border border-border bg-card">
        <CardHeader className="flex flex-col gap-2">
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Stay on top of your daily workflows.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {quickActions.map((action) => (
              <Link href={action.href} key={action.label}>
                <div className="rounded-xl border border-border bg-background/60 hover:bg-muted transition p-4 h-full">
                  <div className="flex items-center justify-between mb-3">
                    <span className={cn("h-10 w-10 rounded-xl flex items-center justify-center", action.tint)}>
                      <Icon icon={action.icon} className="w-5 h-5" />
                    </span>
                    <Icon icon="mage:chevron-right" className="w-4 h-4 text-muted-foreground" />
                  </div>
                  <p className="font-semibold text-foreground">{action.label}</p>
                  <p className="text-sm text-muted-foreground">{action.description}</p>
                </div>
              </Link>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <Card className="border border-border bg-card">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Messages</CardTitle>
              <CardDescription>Conversations across WhatsApp & Instagram.</CardDescription>
            </div>
            {summary?.newMessages?.count && summary.newMessages.count > 0 && (
              <Badge className="bg-destructive/15 text-destructive border-destructive/30">
                {summary.newMessages.count} new
              </Badge>
            )}
          </CardHeader>
          <CardContent className="space-y-4">
            {isLoading ? (
              Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={`message-skel-${index}`} className="h-16 w-full" />
              ))
            ) : data?.recentMessages?.length ? (
              data.recentMessages.map((message) => (
                <div
                  key={message.id}
                  className="flex items-start gap-3 p-3 rounded-lg bg-background border border-border"
                >
                  <Avatar className="h-11 w-11 border border-border">
                    <AvatarFallback>{getInitials(message.customerName)}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-foreground">{message.customerName}</p>
                        {message.isOnline && (
                          <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                        )}
                      </div>
                      <span className="text-xs text-muted-foreground">{message.timeAgo}</span>
                    </div>
                    <p className="text-sm text-muted-foreground line-clamp-2">{message.message}</p>
                    <div className="flex gap-2 text-xs">
                      <Badge variant="outline" className="text-muted-foreground">
                        {message.channel}
                      </Badge>
                      <Badge
                        variant="outline"
                        className={cn(
                          "capitalize",
                          message.status === "unread" && "border-primary text-primary"
                        )}
                      >
                        {message.status}
                      </Badge>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground text-center py-8">
                No recent messages found.
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="border border-border bg-card">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Latest workflow updates across channels.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {isLoading ? (
              Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={`activity-skel-${index}`} className="h-14 w-full" />
              ))
            ) : data?.recentActivity?.length ? (
              data.recentActivity.map((activity, idx) => (
                <div key={`${activity.type}-${idx}`} className="flex items-start gap-3">
                  <div
                    className="w-10 h-10 rounded-lg flex items-center justify-center border border-border"
                    style={{
                      backgroundColor: `${activity.color ?? ""}20`,
                      color: activity.color ?? "inherit",
                    }}
                  >
                    <Icon icon={activity.icon || "mage:activity"} className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground">{activity.description}</p>
                    <p className="text-xs text-muted-foreground">{activity.timeAgo}</p>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground text-center py-8">
                No activities recorded today.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}