"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Plus,
  Download,
  Target,
  Eye,
  MessageSquare,
  ShoppingCart,
  FileText,
  Receipt,
  Phone,
  DollarSign,
  Wrench,
  Package,
  TrendingUp,
} from "lucide-react";
import { frontdeskApi } from "../../../api/frontdeskApi";
import {
  productTransfersApi,
  ProductTransfer,
  UpdateTransferRequest,
} from "../../../api/productTransfersApi";
import { productSalesApi, UpdateProductSalesRequest } from "../../../api/productSalesApi";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Card,
  CardContent,
  CardDescription,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useRouter } from "next/navigation";
import { exportData } from "@/utils/exportData";
import { ProductSales } from "@/api/productSalesApi";
import { useDashboardWidgets } from "@/hooks/useDashboardWidgets";
import { useAuth } from "@/hooks/useAuth";

type Activity = {
  id: number | string;
  type: string;
  title: string;
  time: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  color: string;
};

type MessageItem = {
  id: number | string;
  sender: string;
  avatar: string;
  message: string;
  time: string;
  isNew: boolean;
};



// API payload shapes
interface ChatSummary {
  id?: number | string;
  _id?: string;
  participantName?: string;
  name?: string;
  title?: string;
  displayName?: string;
  participantAvatar?: string;
  lastMessage?: { content?: string } | string;
  lastMessageAt?: string;
  updatedAt?: string;
  createdAt?: string;
  unreadCount?: number;
  participants?: Array<{
    user?: {
      _id?: string;
      firstName?: string;
      lastName?: string;
      name?: string;
    };
  }>;
}

interface ActivityLogApi {
  id?: number | string;
  type?: string;
  description?: string;
  action?: string;
  module?: string;
  timestamp?: string;
  createdAt?: string;
  time?: string;
  title?: string;
  message?: string;
}

interface RepairTicket {
  id?: number | string;
  status?: string;
}

function normalizeArray<T>(payload: unknown): T[] {
  if (Array.isArray(payload)) return payload as T[];
  if (
    payload &&
    typeof payload === "object" &&
    Array.isArray((payload as { data?: unknown[] }).data)
  ) {
    return ((payload as { data?: unknown[] }).data || []) as T[];
  }
  return [] as T[];
}

export default function DashboardMain(): React.ReactElement {
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [recentActivities, setRecentActivities] = useState<Activity[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [repairs, setRepairs] = useState<RepairTicket[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const router = useRouter();
  const { user } = useAuth();

  // Get branch ID - handle both string and object types
  const branchId =
    typeof user?.branchId === "string"
      ? user.branchId
      : typeof user?.branchId === "object" && user?.branchId !== null
      ? (user.branchId as { _id?: string })._id
      : undefined;

  // Fetch dashboard widgets data
  const { data: widgetsData, loading: widgetsLoading } = useDashboardWidgets({
    branch: branchId,
  });

  useEffect(() => {
    let isMounted = true;

    const fetchAll = async () => {
      try {
        setLoading(true);
        const [chatsRes, unreadRes, activityRes, repairsRes] =
          await Promise.all([
            frontdeskApi.getChats({ limit: 10 }),
            frontdeskApi.getUnreadMessageCount(),
            frontdeskApi.getActivityLogs({ limit: 10 }),
            frontdeskApi.getRepairs({ status: "in-progress", limit: 50 }),
          ]);

        if (!isMounted) return;

        // Extract chats from the nested data structure
        // API response structure: { success, data: { chats: [], pagination: {} } }
        const chatsResponse = chatsRes.data as {
          data?: { chats?: ChatSummary[] };
          chats?: ChatSummary[];
        };
        const chats = normalizeArray<ChatSummary>(
          chatsResponse?.data?.chats || chatsResponse?.chats || []
        );
        const mappedMessages: MessageItem[] = chats.map(
          (c: ChatSummary, idx: number) => {
            // Get sender name from chat name or first participant
            const senderName =
              c.name ||
              c.participantName ||
              c.title ||
              (c.participants &&
              Array.isArray(c.participants) &&
              c.participants.length > 0
                ? c.participants[0]?.user?.name ||
                  `${c.participants[0]?.user?.firstName || ""} ${
                    c.participants[0]?.user?.lastName || ""
                  }`.trim() ||
                  "Chat"
                : "Chat");

            // Get avatar initials from sender name
            const getInitials = (name: string) => {
              const parts = name.trim().split(" ");
              if (parts.length >= 2) {
                return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
              }
              return name.substring(0, 2).toUpperCase();
            };

            return {
              id: c.id || c._id || idx,
              sender: senderName,
              avatar: c.participantAvatar || getInitials(senderName),
              message:
                typeof c.lastMessage === "string"
                  ? c.lastMessage
                  : c.lastMessage?.content || "No messages yet",
              time: formatRelativeTime(
                c.lastMessageAt || c.updatedAt || c.createdAt
              ),
              isNew: !!c.unreadCount,
            };
          }
        );

        const unread = unreadRes.data as { count?: number } | number;
        const unreadNumber =
          typeof unread === "number" ? unread : unread?.count ?? 0;

        // Extract logs from the nested data structure
        // API response structure: { success, message, data: { logs: [], summary: {} }, pagination: {} }
        const activityResponse = activityRes.data as {
          data?: { logs?: ActivityLogApi[] };
          logs?: ActivityLogApi[];
        };
        const logs = normalizeArray<ActivityLogApi>(
          activityResponse?.data?.logs || activityResponse?.logs || []
        );
        const mappedActivities: Activity[] = logs.map(
          (log: ActivityLogApi, idx: number) => ({
            id: log.id ?? idx,
            type: log.type || log.module || "activity",
            title:
              log.description ||
              log.title ||
              log.message ||
              log.action ||
              "Activity",
            time: formatRelativeTime(
              log.timestamp || log.createdAt || log.time
            ),
            icon: resolveIcon(log.type || log.module || "activity"),
            color: resolveColor(log.type || log.module || "activity"),
          })
        );

        const repairsList = normalizeArray<RepairTicket>(repairsRes.data);

        setMessages(mappedMessages);
        setUnreadCount(Number(unreadNumber) || 0);
        setRecentActivities(mappedActivities);
        setRepairs(repairsList);
      } catch {
        // non-fatal; keep placeholders
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchAll();

    return () => {
      isMounted = false;
    };
  }, []);

  const ongoingRepairsCount = useMemo(() => {
    if (!Array.isArray(repairs)) return 0;
    const inProgress = repairs.filter((r: RepairTicket) =>
      typeof r?.status === "string"
        ? r.status.toLowerCase().includes("progress")
        : false
    );
    return inProgress.length || repairs.length || 0;
  }, [repairs]);

  const pendingApprovalCount = useMemo(() => {
    if (!Array.isArray(repairs)) return 0;
    const pending = repairs.filter((r: RepairTicket) =>
      typeof r?.status === "string"
        ? r.status.toLowerCase().includes("pending")
        : false
    );
    return pending.length || 0;
  }, [repairs]);

  const queryClient = useQueryClient();

  // Fetch product transfers for Recent Orders
  const { data: transfersData, isLoading: transfersLoading } = useQuery({
    queryKey: ["product-sales", { limit: 10 }],
    queryFn: async () => {
      const response = await productSalesApi.getProductSales({
        limit: 10,
        page: 1,
      });
      return response.data.data || [];
    },
  });

  // Handle status update
  const handleStatusUpdate = async (transferId: string, newStatus: string) => {
    try {
      // Map UI status to API status
      const statusMap: Record<
        string,
        "Pending" | "Approved" | "Rejected" | "Completed"
      > = {
        pending: "Pending",
        approved: "Approved",
        ready: "Approved", // Ready maps to Approved
        delivered: "Completed",
        cancelled: "Rejected",
      };

      const apiStatus = statusMap[newStatus] || "Pending";

      const updateData: UpdateProductSalesRequest = {
        delivery_status: apiStatus as
          | "Pending"
          | "In Transit"
          | "Delivered"
          | "Cancelled",
      };

      await productSalesApi.updateProductSales(transferId, updateData);

      // Invalidate and refetch the query
      await queryClient.invalidateQueries({
        queryKey: ["product-sales"],
      });

      toast.success(`Sale updated to ${apiStatus}`);
    } catch (error: unknown) {
      console.error("Error updating sale status:", error);
      const errorMessage =
        (error as { response?: { data?: { error?: string } } })?.response?.data
          ?.error || "Failed to update sale status";
      toast.error(errorMessage);
    }
  };

  // Handle payment status update
  const handlePaymentStatusUpdate = async (transferId: string, newStatus: 'paid' | 'unpaid') => {
    try {
    

      const updateData: UpdateProductSalesRequest = {
        status: newStatus || "unpaid",
      };

      await productSalesApi.updateProductSalesReceipt(transferId, updateData);

      // Invalidate and refetch the query
      await queryClient.invalidateQueries({
        queryKey: ["product-sales"],
      });

      toast.success(`Payment status updated`);
    } catch (error: unknown) {
      console.error("Error updating payment status:", error);
      const errorMessage =
        (error as { response?: { data?: { error?: string } } })?.response?.data
          ?.error || "Failed to update payment status";
      toast.error(errorMessage);
    }
  };

  // Map product transfers to Order format
  const orders = useMemo(() => {
    const transfers: ProductSales[] = transfersData || [];
    if (!transfers || transfers.length === 0) return [];

    return transfers.map((transfer) => {
      // Map transfer status to order status
      const statusMap: Record<
        string,
        "pending" | "approved" | "delivered" | "ready" | "cancelled"
      > = {
        Pending: "pending",
        Approved: "approved",
        Completed: "delivered",
        Rejected: "cancelled",
      };

      const orderStatus =
        statusMap[transfer.delivery_status || "pending"] || "pending";

      // Get product name
      const productName =
        transfer.seller_item
          ?.map((item) => item.product_id.itemName)
          .join(", ") || "Unknown Product";

      // Get customer name (from createdBy or use transfer reason as source)
      const customerName = transfer.customer_name || "N/A";

      // Generate order ID from transfer ID
      const orderId = `ORD-${transfer._id?.slice(-6).toUpperCase() || ""}`;

      // Calculate amount from product price and quantity
      const amount = transfer.total
        ? `₦${transfer.total.toLocaleString()}`
        : "₦0";

      // Get stock from product quantity
      const stock =
        transfer.seller_item?.reduce((acc, item) => acc + item.quantity, 0) ||
        0;

      // Map payment status to Paid/Unpaid
      const paymentStatus = transfer.status === "Paid" ? "Paid" : "Unpaid";

      return {
        id: transfer._id || "",
        product: productName,
        orderId,
        customer: customerName,
        customer_id: transfer.customer_id || "",
        source: transfer.customer_name || "Transfer",
        amount: amount.replace("₦", "") || "0",
        stock,
        status: paymentStatus, // Payment status (Paid/Unpaid)
        delivery_status: transfer.delivery_status, // Keep delivery status separate
        action: "create-receipt",
        badges: [transfer.delivery_status || "pending"], // Show delivery status in badges
        transferId: transfer._id, // Store transfer ID for status updates
      };
    });
  }, [transfersData]);

  const getStatusBadgeColor = (badge: string): string => {
    switch (badge.toLowerCase()) {
      case "approved":
        return "bg-green-500 hover:bg-green-600";
      case "ready":
        return "bg-yellow-500 hover:bg-yellow-600";
      case "pending":
        return "bg-orange-500 hover:bg-orange-600";
      case "delivered":
        return "bg-blue-500 hover:bg-blue-600";
      case "cancelled":
        return "bg-red-500 hover:bg-red-600";
      default:
        return "bg-muted hover:bg-muted/80 text-foreground";
    }
  };

  const handleExport = () => {
    try {
      const dataToExport: Array<Record<string, string | number>> = [];

      // Export Recent Orders
      if (orders && orders.length > 0) {
        orders.forEach((order) => {
          dataToExport.push({
            Type: "Order",
            "Order ID": order.orderId,
            Product: order.product,
            Customer: order.customer,
            Source: order.source,
            Amount: order.amount,
            Status: order.status || "N/A",
            "Delivery Status": order.delivery_status || "N/A",
            Stock: order.stock || "N/A",
          });
        });
      }

      // Export Messages
      if (messages && messages.length > 0) {
        messages.forEach((message) => {
          dataToExport.push({
            Type: "Message",
            Sender: message.sender,
            Message: message.message,
            Time: message.time,
            "Is New": message.isNew ? "Yes" : "No",
          });
        });
      }

      // Export Recent Activities
      if (recentActivities && recentActivities.length > 0) {
        recentActivities.forEach((activity) => {
          dataToExport.push({
            Type: "Activity",
            "Activity Type": activity.type,
            Title: activity.title,
            Time: activity.time,
          });
        });
      }

      // Export Repairs
      if (repairs && repairs.length > 0) {
        repairs.forEach((repair) => {
          dataToExport.push({
            Type: "Repair",
            "Repair ID": repair.id || "N/A",
            Status: repair.status || "N/A",
          });
        });
      }

      if (dataToExport.length === 0) {
        toast.info("No data available to export.");
        return;
      }

      exportData(dataToExport, {
        filename: `front-desk-dashboard-${
          new Date().toISOString().split("T")[0]
        }`,
        format: "csv",
      });

      toast.success("Dashboard data exported successfully!");
    } catch (error) {
      console.error("Error exporting dashboard data:", error);
      toast.error("Failed to export dashboard data.");
    }
  };

  return (
    <div className="space-y-6 pb-8 p-4 lg:p-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
            Front Desk Dashboard
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage sales, repairs, and customer interactions
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            asChild
            className="bg-[#E866B7] hover:bg-[#D840A3] text-white"
          >
            <Link href="/dashboard/front-desk/sales">
              <Plus className="w-4 h-4 mr-2" />
              New Receipt
            </Link>
          </Button>
          <Button
            variant="outline"
            className="gap-2"
            onClick={handleExport}
            disabled={loading && transfersLoading}
          >
            <Download className="h-4 w-4" />
            Export
          </Button>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        {/* Today's Sales */}
        <Card className="bg-gradient-to-br from-emerald-500 to-green-500 text-white">
          <Link href="/dashboard/front-desk/sales/new-invoice">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-white/90 mb-1">
                    Today&apos;s Sales
                  </p>
                  {widgetsLoading ? (
                    <Skeleton className="h-8 w-24 bg-card/20" />
                  ) : (
                    <p className="text-3xl font-bold wrap-break-word max-w-[150px]">
                      {widgetsData?.todaySales?.formatted || "₦0"}
                    </p>
                  )}
                </div>
                <div className="w-12 h-12 bg-card/20 flex-shrink-0 rounded-full flex items-center justify-center">
                  <DollarSign className="w-6 h-6 text-white" />
                </div>
              </div>
              <Button
                className="w-full mt-4 bg-card/20 hover:bg-card/30 text-white border-white/30"
                size="sm"
              >
                <Plus className="w-4 h-4 mr-2" />
                New Sale
              </Button>
            </CardContent>
          </Link>
        </Card>

        {/* Ongoing Repairs */}
        <Card className="bg-gradient-to-br from-blue-500 to-cyan-500 text-white">
          <Link href="/dashboard/front-desk/repairs">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-white/90 mb-1">Ongoing Repairs</p>
                  {widgetsLoading || loading ? (
                    <Skeleton className="h-8 w-16 bg-card/20" />
                  ) : (
                    <p className="text-3xl font-bold wrap-break-word">
                      {widgetsData?.ongoingRepairs?.count ??
                        ongoingRepairsCount}
                    </p>
                  )}
                </div>
                <div className="w-12 h-12 flex-shrink-0 bg-card/20 rounded-full flex items-center justify-center">
                  <Wrench className="w-6 h-6 text-white" />
                </div>
              </div>
              <Button
                className="w-full mt-4 bg-card/20 hover:bg-card/30 text-white border-white/30"
                size="sm"
              >
                <Target className="w-4 h-4 mr-2" />
                Track Repair
              </Button>
            </CardContent>
          </Link>
        </Card>

        {/* Pending Approval */}
        <Card className="bg-gradient-to-br from-rose-500 to-pink-500 text-white">
          <Link href="/dashboard/front-desk/sales">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-white/90 mb-1">Pending Approval</p>
                  {widgetsLoading || loading ? (
                    <Skeleton className="h-8 w-16 bg-card/20" />
                  ) : (
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-card rounded-full"></div>
                      <p className="text-3xl font-bold">
                        {widgetsData?.pendingApproval?.count ??
                          pendingApprovalCount}
                      </p>
                    </div>
                  )}
                </div>
                <div className="w-12 h-12 bg-card/20 rounded-full flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-white" />
                </div>
              </div>
              <Button
                className="w-full mt-4 bg-card/20 hover:bg-card/30 text-white border-white/30"
                size="sm"
              >
                <Eye className="w-4 h-4 mr-2" />
                View Details
              </Button>
            </CardContent>
          </Link>
        </Card>

        {/* Inventory Status */}
        <Card className="bg-gradient-to-br from-amber-500 to-orange-500 text-white">
          <Link href="/dashboard/front-desk/inventory">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-white/90 mb-1">
                    Stock Transferred
                  </p>
                  {widgetsLoading ? (
                    <Skeleton className="h-8 w-16 bg-card/20 mb-2" />
                  ) : (
                    <>
                      <p className="text-3xl font-bold">
                        {widgetsData?.stockTransferred?.total ?? 0}
                      </p>
                      <p className="text-xs text-white/70 mt-1">
                        {widgetsData?.stockTransferred?.pendingApproval ?? 0}{" "}
                        pending approval
                      </p>
                    </>
                  )}
                </div>
                <div className="w-12 h-12 bg-card/20 rounded-full flex items-center justify-center">
                  <Package className="w-6 h-6 text-white" />
                </div>
              </div>
              <Button
                className="w-full mt-4 bg-card/20 hover:bg-card/30 text-white border-white/30"
                size="sm"
              >
                <Eye className="w-4 h-4 mr-2" />
                View Inventory
              </Button>
            </CardContent>
          </Link>
        </Card>
      </div>

      {/* Messages and Activity Section */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* In House Messages */}
        <Card>
          <CardContent className="p-0">
            <div className="p-6 border-b border-border">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-semibold text-foreground">
                  In House Messages
                </CardTitle>
                {unreadCount > 0 && (
                  <Badge variant="destructive" className="gap-1">
                    {unreadCount} new
                  </Badge>
                )}
              </div>
            </div>
            <div className="divide-y divide-border">
              {loading ? (
                [0, 1, 2].map((i) => (
                  <div key={i} className="p-6">
                    <div className="flex gap-4">
                      <Skeleton className="w-10 h-10 rounded-full" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-32" />
                        <Skeleton className="h-3 w-full" />
                      </div>
                    </div>
                  </div>
                ))
              ) : messages.length > 0 ? (
                messages.map((message) => (
                  <div
                    key={message.id}
                    className="p-6 hover:bg-background transition-colors cursor-pointer"
                  >
                    <div className="flex gap-4">
                      <div className="flex-shrink-0">
                        {message.avatar?.includes("/") ? (
                          <Image
                            src={message.avatar}
                            alt={message.sender}
                            width={40}
                            height={40}
                            className="w-10 h-10 rounded-full object-cover"
                          />
                        ) : (
                          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-full flex items-center justify-center text-sm font-medium text-white">
                            {message.avatar || "SM"}
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between mb-1">
                          <p className="text-sm font-semibold text-foreground">
                            {message.sender}
                          </p>
                          <span className="text-xs text-muted-foreground">
                            {message.time}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground leading-relaxed line-clamp-2">
                          {message.message}
                        </p>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-6 text-center text-muted-foreground">
                  <MessageSquare className="w-12 h-12 mx-auto mb-2 text-muted-foreground/60" />
                  <p className="text-sm">No messages yet</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card>
          <CardContent className="p-0">
            <div className="p-6 border-b border-border">
              <CardTitle className="text-lg font-semibold text-foreground">
                Recent Activity
              </CardTitle>
            </div>
            <div className="divide-y divide-border">
              {loading ? (
                [0, 1, 2, 3].map((i) => (
                  <div key={i} className="p-6">
                    <div className="flex gap-4">
                      <Skeleton className="w-10 h-10 rounded-full" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-48" />
                        <Skeleton className="h-3 w-24" />
                      </div>
                    </div>
                  </div>
                ))
              ) : recentActivities.length > 0 ? (
                recentActivities.map((activity) => {
                  const IconComponent = activity.icon;
                  const bgClass =
                    activity.color === "text-green-500"
                      ? "bg-green-100"
                      : activity.color === "text-pink-500"
                      ? "bg-pink-100"
                      : activity.color === "text-red-500"
                      ? "bg-red-100"
                      : "bg-blue-100";
                  return (
                    <div
                      key={activity.id}
                      className="p-6 hover:bg-background transition-colors"
                    >
                      <div className="flex gap-4">
                        <div className="flex-shrink-0">
                          <div
                            className={`w-10 h-10 rounded-full flex items-center justify-center ${bgClass}`}
                          >
                            <IconComponent
                              size={18}
                              className={activity.color}
                            />
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-foreground mb-1">
                            {activity.title}
                          </p>
                          <span className="text-xs text-muted-foreground">
                            {activity.time}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="p-6 text-center text-muted-foreground">
                  <FileText className="w-12 h-12 mx-auto mb-2 text-muted-foreground/60" />
                  <p className="text-sm">No recent activity</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Orders/Receipts Table */}
      <Card>
        <CardContent className="p-0">
          <div className="p-6 border-b border-border">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg font-semibold text-foreground">
                  Recent Orders
                </CardTitle>
                <CardDescription>
                  Manage and track customer orders and receipts
                </CardDescription>
              </div>
            </div>
          </div>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="px-6">Product</TableHead>
                  <TableHead className="px-6">Customer</TableHead>
                  <TableHead className="px-6">Amount</TableHead>
                  <TableHead className="px-6">Delivery Status</TableHead>
                  <TableHead className="px-6">Payment Status</TableHead>
                  <TableHead className="px-6">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transfersLoading ? (
                  Array.from({ length: 3 }).map((_, index) => (
                    <TableRow key={`skeleton-${index}`}>
                      <TableCell className="px-6">
                        <Skeleton className="h-16 w-full" />
                      </TableCell>
                      <TableCell className="px-6">
                        <Skeleton className="h-16 w-full" />
                      </TableCell>
                      <TableCell className="px-6">
                        <Skeleton className="h-16 w-full" />
                      </TableCell>
                      <TableCell className="px-6">
                        <Skeleton className="h-16 w-full" />
                      </TableCell>
                      <TableCell className="px-6">
                        <Skeleton className="h-16 w-full" />
                      </TableCell>
                      <TableCell className="px-6">
                        <Skeleton className="h-16 w-full" />
                      </TableCell>
                      <TableCell className="px-6">
                        <Skeleton className="h-16 w-full" />
                      </TableCell>
                    </TableRow>
                  ))
                ) : orders.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={5}
                      className="px-6 py-12 text-center text-muted-foreground"
                    >
                      No recent orders found
                    </TableCell>
                  </TableRow>
                ) : (
                  orders.map((order) => (
                    <TableRow
                      key={order.id}
                      className="hover:bg-background transition-colors"
                    >
                      <TableCell className="px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center">
                            <ShoppingCart className="w-5 h-5 text-white" />
                          </div>
                          <div>
                            <p className="font-medium text-sm text-foreground">
                              {order.product}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {order.orderId}
                            </p>
                            <div className="flex gap-2 mt-1">
                              {order.badges.map((badge, index) => (
                                <Badge
                                  key={index}
                                  className={`${getStatusBadgeColor(
                                    badge
                                  )} text-white border-0`}
                                >
                                  {badge}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="px-6">
                        <div>
                          <p className="text-sm font-medium text-foreground">
                            {order.customer}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Source: {order.source}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell className="px-6">
                        <div>
                          <p className="text-sm font-medium text-foreground">
                            {order.amount}
                          </p>
                          {order.stock && (
                            <p className="text-xs text-green-600">
                              Stock: {order.stock}
                            </p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="px-6">
                        <Select
                          defaultValue={order.delivery_status?.toLowerCase() || "pending"}
                          onValueChange={(value) => {
                            if (order.transferId) {
                              handleStatusUpdate(order.transferId, value);
                            }
                          }}
                        >
                          <SelectTrigger className="w-[140px]">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="approved">Approved</SelectItem>
                            <SelectItem value="ready">Ready</SelectItem>
                            <SelectItem value="delivered">Delivered</SelectItem>
                            <SelectItem value="cancelled">Cancelled</SelectItem>
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell className="px-6">
                        <Select
                          defaultValue={order.status?.toLowerCase() || "unpaid"}
                          onValueChange={(value) => {
                            if (order.transferId) {
                              handlePaymentStatusUpdate(order.transferId, value as 'paid' | 'unpaid');
                            }
                          }}
                        >
                          <SelectTrigger className="w-[140px]">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="paid">Paid</SelectItem>
                            <SelectItem value="unpaid">Unpaid</SelectItem>
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell className="px-6">
                        <Button
                          onClick={() =>
                            router.push(
                              `/dashboard/front-desk/sales/new-receipt?customerId=${order.customer_id}`
                            )
                          }
                          variant="outline"
                          size="sm"
                          className="gap-2"
                        >
                          <Receipt className="w-4 h-4" />
                          Create Receipt
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function resolveIcon(type?: string) {
  const t = (type || "").toLowerCase();
  if (t.includes("message") || t.includes("chat")) return MessageSquare;
  if (t.includes("order") || t.includes("sale")) return ShoppingCart;
  if (t.includes("invoice") || t.includes("receipt")) return FileText;
  if (t.includes("call") || t.includes("phone")) return Phone;
  return MessageSquare;
}

function resolveColor(type?: string) {
  const t = (type || "").toLowerCase();
  if (t.includes("message") || t.includes("chat")) return "text-green-500";
  if (t.includes("invoice") || t.includes("receipt")) return "text-red-500";
  if (t.includes("order") || t.includes("sale")) return "text-blue-500";
  return "text-pink-500";
}

function formatRelativeTime(dateLike?: string) {
  if (!dateLike) return "";
  const date = new Date(dateLike);
  if (Number.isNaN(date.getTime())) return "";
  const diffMs = Date.now() - date.getTime();
  const sec = Math.floor(diffMs / 1000);
  if (sec < 60) return "just now";
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min} min ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} hour${hr === 1 ? "" : "s"} ago`;
  const day = Math.floor(hr / 24);
  return `${day} day${day === 1 ? "" : "s"} ago`;
}
