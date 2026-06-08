"use client";

import React, { useState, Suspense, useMemo } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  Plus,
  Gift,
  ShoppingBag,
  RotateCcw,
  Clock,
  Receipt,
  Check,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { AreaChart, Area, ResponsiveContainer, XAxis } from "recharts";
import { format } from "date-fns";
import {
  useCustomer,
  useCustomerAnalytics,
  useCustomerRecentActivities,
} from "@/hooks/useCustomer";
import { CustomerProfileSkeleton } from "./_components/customer-profile-skeleton";
import { EditCustomerModal } from "./_components/edit-customer-modal";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { LoyaltyProfileCard } from "@/components/loyalty/LoyaltyProfileCard";
import {
  getActivityItemNames,
  formatActivityStatus,
  formatActivityAmount,
} from "@/utils/customerActivityDisplay";

const CustomerProfileContent = () => {
  const params = useParams();
  const customerId = params?.id as string;
  const [selectedPeriod, setSelectedPeriod] = useState<"week" | "month">("week");
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedActivity, setSelectedActivity] = useState<any>(null);
  const [isActivityModalOpen, setIsActivityModalOpen] = useState(false);

  const {
    customer,
    loading: customerLoading,
    error: customerError,
  } = useCustomer(customerId);

  const {
    analytics,
    loading: analyticsLoading,
    error: analyticsError,
  } = useCustomerAnalytics(customerId, selectedPeriod);

  const {
    recentActivities,
    loading: activitiesLoading,
    error: activitiesError,
  } = useCustomerRecentActivities(customerId);

  const pointsBalance = useMemo(() => {
    if (customer?.pointBalance != null) return customer.pointBalance;
    return analytics?.customer?.pointBalance ?? 0;
  }, [customer, analytics]);

  const eligibleDiscountsCount = useMemo(() => {
    if (!analytics?.nextDiscount) return 0;
    return analytics.pointsToNextDiscount <= 0 ? 1 : 0;
  }, [analytics]);

  const chartData = useMemo(() => {
    if (!analytics?.lineGraph) return [];
    return analytics.lineGraph.map((item) => ({
      month: item.month,
      value: item.purchases,
    }));
  }, [analytics]);

  const discountProgress = useMemo(() => {
    if (!analytics?.tierInfo || !analytics?.nextDiscount) return 0;
    const { min, next } = analytics.tierInfo;
    if (next == null || next <= min) return 100;
    const range = next - min;
    const current = analytics.totalPurchases - min;
    return Math.min(Math.max((current / range) * 100, 0), 100);
  }, [analytics]);

  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    try {
      return format(new Date(dateString), "MMM d, yyyy");
    } catch {
      return dateString;
    }
  };

  const totalPurchaseValue = analytics?.totalPurchaseValue ?? 0;
  const loyaltyTier = analytics?.loyaltyTier ?? "—";
  const loyaltyId = analytics?.nextDiscount?.loyalty_id || "N/A";

  if (customerLoading) {
    return <CustomerProfileSkeleton />;
  }

  if (customerError || !customer) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-destructive mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-foreground mb-2">
            {customerError || "Customer not found"}
          </h3>
          <p className="text-muted-foreground mb-4">
            {customerError ||
              "The customer you are looking for does not exist."}
          </p>
          <Link
            href="/dashboard/front-desk/customers"
            className="text-primary hover:text-primary/80 font-medium"
          >
            ← Back to Customers
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <Link
            href="/dashboard/front-desk/customers"
            className="text-sm text-muted-foreground hover:text-foreground mb-2 inline-block"
          >
            ← Back to Customers
          </Link>
          <h1 className="text-2xl font-semibold text-foreground">
            {customer.name}
          </h1>
          <p className="text-muted-foreground">
            Customer profile, purchase history, and loyalty information.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href={`/dashboard/front-desk/sales/new-receipt?customerId=${customer._id}`}
            className="bg-[#E866B7] hover:bg-pink-400 text-white px-4 py-2 rounded-lg flex items-center gap-2 text-sm transition-colors"
          >
            <Plus className="h-4 w-4" />
            Add Sale
          </Link>
          <button
            onClick={() => setIsEditModalOpen(true)}
            className="border border-border bg-background hover:bg-muted text-foreground px-4 py-2 rounded-lg text-sm transition-colors"
          >
            Edit Customer
          </button>
        </div>
      </div>

      {analyticsError && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-300">
          Could not load analytics: {analyticsError}. Basic customer details are
          still shown below.
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-card p-6 rounded-lg shadow-sm border border-border">
              <div className="flex items-center justify-between mb-2">
                <div className="text-2xl font-bold text-foreground">
                  {pointsBalance.toLocaleString()}
                </div>
                <div className="w-10 h-10 bg-red-100/20 dark:bg-red-900/20 rounded-full flex items-center justify-center">
                  <Gift className="h-5 w-5 text-red-500 dark:text-red-400" />
                </div>
              </div>
              <div className="text-sm text-muted-foreground">Points Balance</div>
            </div>

            <div className="bg-yellow-100/20 dark:bg-yellow-900/20 p-6 rounded-lg shadow-sm border border-border">
              <div className="flex items-center justify-between mb-2">
                <div className="text-2xl font-bold text-foreground">
                  {eligibleDiscountsCount}
                </div>
                <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center">
                  <Check className="w-4 h-4 text-white" />
                </div>
              </div>
              <div className="text-sm text-foreground">
                {analytics?.nextDiscount
                  ? `Eligible for ${analytics.nextDiscount.percentage_deduction}% discount`
                  : "No discount available"}
              </div>
            </div>

            <div className="bg-card p-6 rounded-lg shadow-sm border border-border">
              <div className="flex items-center justify-between mb-2">
                <div className="text-2xl font-bold text-foreground">
                  {recentActivities?.summary?.unpaidSales || 0}
                </div>
                <div className="w-10 h-10 bg-yellow-100/20 dark:bg-yellow-900/20 rounded-full flex items-center justify-center">
                  <Clock className="h-5 w-5 text-yellow-500 dark:text-yellow-400" />
                </div>
              </div>
              <div className="text-sm text-muted-foreground">Unpaid Sales</div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-card p-6 rounded-lg shadow-sm border border-border">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-foreground">
                  Customer Details
                </h3>
                <span className="inline-block bg-orange-100/20 dark:bg-orange-900/20 text-orange-800 dark:text-orange-400 text-xs px-2 py-1 rounded-full border border-orange-200/20 dark:border-orange-800/20">
                  {analyticsLoading ? "Loading..." : `Tier ${loyaltyTier}`}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="text-center">
                  <div className="w-10 h-10 bg-yellow-100/20 dark:bg-yellow-900/20 rounded-full flex items-center justify-center mx-auto mb-2">
                    <ShoppingBag className="h-5 w-5 text-yellow-600 dark:text-yellow-400" />
                  </div>
                  <div className="text-xl font-bold text-foreground">
                    {analytics?.totalPurchases ?? "—"}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Total Purchases
                  </div>
                </div>
                <div className="text-center">
                  <div className="w-10 h-10 bg-pink-100/20 dark:bg-pink-900/20 rounded-full flex items-center justify-center mx-auto mb-2">
                    <RotateCcw className="h-5 w-5 text-pink-600 dark:text-pink-400" />
                  </div>
                  <div className="text-xl font-bold text-foreground">0</div>
                  <div className="text-xs text-muted-foreground">
                    Total Returns
                  </div>
                </div>
              </div>

              <div className="border-t border-border pt-4 space-y-2 text-sm">
                <div>
                  <span className="text-muted-foreground">Contact:</span>{" "}
                  <span className="text-foreground">{customer.phoneNumber}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Email:</span>{" "}
                  <span className="text-foreground">
                    {customer.email || "Not provided"}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">Type:</span>{" "}
                  <span className="text-foreground capitalize">
                    {customer.type}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">Loyalty ID:</span>{" "}
                  <span className="text-yellow-600 dark:text-yellow-400">
                    {loyaltyId}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">Address:</span>{" "}
                  <span className="text-foreground">
                    {customer.address || "N/A"}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">Branch:</span>{" "}
                  <span className="text-foreground">
                    {customer.branchId?.name || "N/A"}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">Member since:</span>{" "}
                  <span className="text-foreground">
                    {formatDate(customer.createdAt)}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="bg-card p-6 rounded-lg shadow-sm border border-border">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <div className="text-2xl font-bold text-foreground">
                      {analyticsLoading
                        ? "..."
                        : formatCurrency(totalPurchaseValue)}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      Total Purchase Value
                    </div>
                  </div>
                  <select
                    value={selectedPeriod}
                    onChange={(e) =>
                      setSelectedPeriod(e.target.value as "week" | "month")
                    }
                    className="border border-input bg-background text-foreground rounded-lg px-3 py-1 text-sm"
                  >
                    <option value="week">Week</option>
                    <option value="month">Month</option>
                  </select>
                </div>

                {analyticsLoading ? (
                  <div className="h-48 flex items-center justify-center">
                    <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                  </div>
                ) : chartData.length > 0 ? (
                  <div className="relative h-48">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={chartData}>
                        <defs>
                          <linearGradient
                            id="fdColorGradient"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop
                              offset="5%"
                              stopColor="#ec4899"
                              stopOpacity={0.3}
                            />
                            <stop
                              offset="95%"
                              stopColor="#ec4899"
                              stopOpacity={0.1}
                            />
                          </linearGradient>
                        </defs>
                        <XAxis
                          dataKey="month"
                          axisLine={false}
                          tickLine={false}
                          tick={{ fontSize: 11 }}
                        />
                        <Area
                          type="monotone"
                          dataKey="value"
                          stroke="#ec4899"
                          strokeWidth={2}
                          fill="url(#fdColorGradient)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">
                    No purchase data for this period
                  </div>
                )}
              </div>

              {analytics?.nextDiscount && (
                <div className="bg-yellow-100/20 dark:bg-yellow-900/20 p-6 rounded-lg shadow-sm border border-border">
                  <h3 className="text-lg font-semibold text-foreground mb-3">
                    Discount Eligibility
                  </h3>
                  {analytics.pointsToNextDiscount > 0 ? (
                    <p className="text-sm text-foreground mb-4">
                      Spend {formatCurrency(analytics.pointsToNextDiscount)} more
                      to unlock {analytics.nextDiscount.percentage_deduction}%
                      discount.
                    </p>
                  ) : (
                    <p className="text-sm text-foreground mb-4">
                      Eligible for {analytics.nextDiscount.percentage_deduction}%
                      discount.
                    </p>
                  )}
                  <div className="w-full bg-muted rounded-full h-2">
                    <div
                      className="bg-yellow-500 dark:bg-yellow-400 h-2 rounded-full transition-all"
                      style={{ width: `${discountProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          <LoyaltyProfileCard customerId={customerId} />
        </div>

        <div className="bg-card p-6 rounded-lg shadow-sm border border-border h-fit">
          <h3 className="text-lg font-semibold text-foreground mb-4">
            Recent Activity
          </h3>

          {activitiesLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : activitiesError ? (
            <div className="text-center py-8 text-muted-foreground text-sm">
              Error loading activities: {activitiesError}
            </div>
          ) : recentActivities?.activities &&
            recentActivities.activities.length > 0 ? (
            <div className="space-y-4">
              {recentActivities.activities.slice(0, 6).map((activity) => (
                <div
                  key={activity._id}
                  className="flex gap-3 cursor-pointer hover:bg-muted/50 p-2 rounded-lg transition-colors"
                  onClick={() => {
                    setSelectedActivity(activity);
                    setIsActivityModalOpen(true);
                  }}
                >
                  <div
                    className={`w-2 h-2 rounded-full mt-2 flex-shrink-0 ${
                      activity.status === "paid"
                        ? "bg-green-500"
                        : activity.status === "pending"
                          ? "bg-yellow-500"
                          : "bg-red-500"
                    }`}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-medium text-foreground truncate">
                        {getActivityItemNames(activity)}
                      </span>
                      <span className="text-xs text-muted-foreground shrink-0">
                        {activity.date_of_receipt
                          ? formatDate(activity.date_of_receipt)
                          : "—"}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground mb-2">
                      {activity.sales_type} • {activity.payment_mode}
                    </p>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Receipt
                          className={`h-4 w-4 ${
                            activity.status === "paid"
                              ? "text-green-500"
                              : activity.status === "pending"
                                ? "text-yellow-500"
                                : "text-red-500"
                          }`}
                        />
                        <span className="text-sm text-muted-foreground">
                          {formatActivityStatus(activity.status)}
                        </span>
                      </div>
                      <span className="text-sm font-medium text-foreground">
                        {formatActivityAmount(activity.total)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground text-sm">
              No activity to display
            </div>
          )}
        </div>
      </div>

      <EditCustomerModal
        open={isEditModalOpen}
        onOpenChange={setIsEditModalOpen}
        customer={customer}
      />

      <Dialog open={isActivityModalOpen} onOpenChange={setIsActivityModalOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between gap-4">
              <span>Activity Details</span>
              <Badge
                className={
                  selectedActivity?.status === "paid"
                    ? "bg-green-500"
                    : selectedActivity?.status === "pending"
                      ? "bg-yellow-500"
                      : "bg-red-500"
                }
              >
                {selectedActivity?.status
                  ? selectedActivity.status.charAt(0).toUpperCase() +
                    selectedActivity.status.slice(1)
                  : ""}
              </Badge>
            </DialogTitle>
            <DialogDescription>
              {selectedActivity?.date_of_receipt &&
                formatDate(selectedActivity.date_of_receipt)}
            </DialogDescription>
          </DialogHeader>

          {selectedActivity && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Sales Type</p>
                  <p className="font-medium">{selectedActivity.sales_type || "N/A"}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Payment Mode</p>
                  <p className="font-medium">
                    {selectedActivity.payment_mode || "N/A"}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total</p>
                  <p className="font-medium">
                    ₦{selectedActivity.total?.toLocaleString() || "0"}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Reference</p>
                  <p className="font-medium text-xs break-all">
                    {selectedActivity.reference || "N/A"}
                  </p>
                </div>
              </div>

              {selectedActivity.seller_item?.length > 0 && (
                <>
                  <Separator />
                  <div className="space-y-3">
                    <h3 className="font-semibold">Items</h3>
                    {selectedActivity.seller_item.map((item: any, index: number) => (
                      <div
                        key={item._id || index}
                        className="border border-border rounded-lg p-4"
                      >
                        <p className="font-medium mb-2">
                          {item.product_id?.itemName || "Unknown Product"}
                        </p>
                        <div className="grid grid-cols-2 gap-2 text-sm">
                          <div>Qty: {item.quantity || 0}</div>
                          <div>
                            Price: ₦
                            {item.product_id?.sellingPrice?.toLocaleString() || "0"}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

const CustomerProfilePage = () => {
  return (
    <Suspense fallback={<CustomerProfileSkeleton />}>
      <CustomerProfileContent />
    </Suspense>
  );
};

export default CustomerProfilePage;
