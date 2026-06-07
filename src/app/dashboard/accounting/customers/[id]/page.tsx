"use client";

import React, { useState, Suspense, useMemo } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  Search,
  Plus,
  Gift,
  ShoppingBag,
  RotateCcw,
  Clock,
  Receipt,
  Check,
  Loader2,
  AlertCircle,
  X,
} from "lucide-react";
import { AreaChart, Area, ResponsiveContainer, XAxis } from "recharts";
import { format } from "date-fns";
import { useCustomer, useCustomerAnalytics, useCustomerRecentActivities } from "@/hooks/useCustomer";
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
  const [selectedPeriod, setSelectedPeriod] = useState<"week" | "month">(
    "week"
  );
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedActivity, setSelectedActivity] = useState<any>(null);
  const [isActivityModalOpen, setIsActivityModalOpen] = useState(false);

  // Fetch customer data
  const {
    customer,
    loading: customerLoading,
    error: customerError,
  } = useCustomer(customerId);

  // Fetch customer analytics
  const {
    analytics,
    loading: analyticsLoading,
    error: analyticsError,
  } = useCustomerAnalytics(customerId, selectedPeriod);

  // Fetch customer recent activities
  const {
    recentActivities,
    loading: activitiesLoading,
    error: activitiesError,
  } = useCustomerRecentActivities(customerId);

  // Calculate points balance (assuming 1 point per purchase or based on total purchases)
  // This might need adjustment based on actual API response
  const pointsBalance = useMemo(() => {
    if (!analytics) return 0;
    // Assuming points are calculated from total purchases
    // You may need to adjust this based on actual business logic
    return Math.floor(analytics.totalPurchases / 100) || 0;
  }, [analytics]);

  // Calculate eligible discounts count
  const eligibleDiscountsCount = useMemo(() => {
    if (!analytics?.nextDiscount) return 0;
    // If pointsToNextDiscount is 0 or negative, customer is eligible
    return analytics.pointsToNextDiscount <= 0 ? 1 : 0;
  }, [analytics]);


  // Format chart data from lineGraph
  const chartData = useMemo(() => {
    if (!analytics?.lineGraph) return [];
    return analytics.lineGraph.map((item) => ({
      month: item.month,
      value: item.purchases,
    }));
  }, [analytics]);

  // Calculate progress percentage for discount eligibility
  const discountProgress = useMemo(() => {
    if (!analytics?.tierInfo || !analytics?.nextDiscount) return 0;
    const { min, next } = analytics.tierInfo;
    if (next == null || next <= min) return 100;
    const range = next - min;
    const current = analytics.totalPurchases - min;
    return Math.min(Math.max((current / range) * 100, 0), 100);
  }, [analytics]);

  // Format currency
  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  // Format date
  const formatDate = (dateString: string) => {
    try {
      return format(new Date(dateString), "MMM d, yyyy");
    } catch {
      return dateString;
    }
  };
  const totalPurchaseValue = analytics?.totalPurchaseValue ?? 0;

  // Loading state
  if (customerLoading || analyticsLoading) {
    return <CustomerProfileSkeleton />;
  }

  // Error state
  if (customerError || analyticsError || !customer || !analytics) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-destructive mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-foreground mb-2">
            {customerError || analyticsError || "Customer not found"}
          </h3>
          <p className="text-muted-foreground mb-4">
            {customerError ||
              analyticsError ||
              "The customer you are looking for does not exist."}
          </p>
          <Link
            href="/dashboard/accounting/customers"
            className="text-primary hover:text-primary/80 font-medium"
          >
            ← Back to Customers
          </Link>
        </div>
      </div>
    );
  }

  // Get loyalty ID from nextDiscount or calculate
  const loyaltyId = analytics.nextDiscount?.loyalty_id || "N/A";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="mb-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-4">
          <div>
            <h1 className="text-2xl font-semibold text-foreground mb-2">
              Customer Profile
            </h1>
            <p className="text-muted-foreground">
              View customer details, purchase history, and loyalty information.
            </p>
          </div>
          <div className="text-sm text-muted-foreground mt-4 lg:mt-0">
            Last Update: {formatDate(new Date().toISOString())}
          </div>
        </div>

        {/* Search and Actions */}
        <div className="flex flex-col sm:flex-row gap-4 items-center justify-end">
          <div className="flex gap-2">
            <Link
              href={`/dashboard/accounting/sales/new-receipt?customerId=${customer._id}`}
              className="bg-[#E866B7] hover:bg-pink-400 text-white px-4 py-2 rounded-lg flex items-center gap-2 text-sm transition-colors"
            >
              <Plus className="h-4 w-4" />
              Add Sale
            </Link>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Left Column - Customer Info */}
        <div className="xl:col-span-2 space-y-6">
          {/* Stats Cards Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Points Balance Card */}
            <div className="bg-card p-6 rounded-lg shadow-sm border border-border">
              <div className="flex items-center justify-between mb-2">
                <div className="text-2xl font-bold text-foreground mb-1">
                  {pointsBalance.toLocaleString()}
                </div>
                <div className="w-10 h-10 bg-red-100/20 dark:bg-red-900/20 rounded-full flex items-center justify-center">
                  <Gift className="h-5 w-5 text-red-500 dark:text-red-400" />
                </div>
              </div>
              <div className="text-sm text-muted-foreground">
                Points Balance
              </div>
            </div>

            {/* Eligible for Discount Card */}
            <div className="bg-yellow-100/20 dark:bg-yellow-900/20 p-6 rounded-lg shadow-sm relative border border-border">
              <div className="flex items-center justify-between mb-2">
                <div className="text-2xl font-bold text-foreground">
                  {eligibleDiscountsCount}
                </div>
                <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center">
                  <Check className="w-4 h-4 text-white border-2 border-white rounded-full" />
                </div>
              </div>
              <div className="text-sm text-foreground">
                {analytics.nextDiscount
                  ? `Eligible for ${analytics.nextDiscount.percentage_deduction}% discount`
                  : "No discount available"}
              </div>
            </div>

            {/* Unpaid Activities Card */}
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

          {/* Customer Details and Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Customer Profile */}
            <div className="bg-card p-6 rounded-lg shadow-sm border border-border">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-foreground">
                  {customer.name}
                </h3>
              </div>

              <div className="mb-4">
                <span className="inline-block bg-orange-100/20 dark:bg-orange-900/20 text-orange-800 dark:text-orange-400 text-xs px-2 py-1 rounded-full border border-orange-200/20 dark:border-orange-800/20">
                  Loyalty Tier {analytics.loyaltyTier}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="text-center">
                  <div className="w-10 h-10 bg-yellow-100/20 dark:bg-yellow-900/20 rounded-full flex items-center justify-center mx-auto mb-2">
                    <ShoppingBag className="h-5 w-5 text-yellow-600 dark:text-yellow-400" />
                  </div>
                  <div className="text-xl font-bold text-foreground">
                    {analytics.totalPurchases}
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

              <div className="border-t border-border pt-4">
                <h4 className="font-medium text-foreground mb-3">Details</h4>
                <div className="space-y-2 text-sm">
                  <div className="text-muted-foreground">
                    <span className="text-muted-foreground">Contact:</span>{" "}
                    {customer.phoneNumber}
                  </div>
                  <div className="text-muted-foreground">
                    <span className="text-muted-foreground">Email:</span>{" "}
                    {customer.email}
                  </div>
                  <div className="text-muted-foreground">
                    <span className="text-muted-foreground">Loyalty ID:</span>{" "}
                    <span className="text-yellow-600 dark:text-yellow-400">
                      {loyaltyId}
                    </span>{" "}
                    🔒
                  </div>
                  <div className="text-muted-foreground">
                    <span className="text-muted-foreground">Address:</span>{" "}
                    {customer.address || "N/A"}
                  </div>
                </div>
              </div>

              <div className="mt-6">
                <h4 className="font-medium text-foreground mb-3">Segments</h4>
                <div className="flex flex-wrap gap-2">
                  {pointsBalance > 1000 && (
                    <span className="bg-yellow-100/20 dark:bg-yellow-900/20 text-yellow-800 dark:text-yellow-400 text-xs px-2 py-1 rounded border border-yellow-200/20 dark:border-yellow-800/20">
                      Loyalty Points Above 1000
                    </span>
                  )}
                  <span className="bg-pink-100/20 dark:bg-pink-900/20 text-pink-800 dark:text-pink-400 text-xs px-2 py-1 rounded border border-pink-200/20 dark:border-pink-800/20">
                    {Math.floor(
                      (new Date().getTime() -
                        new Date(customer.createdAt).getTime()) /
                        (1000 * 60 * 60 * 24 * 365)
                    )}{" "}
                    years
                  </span>
                  {analytics.totalPurchases > 0 && (
                    <span className="bg-blue-100/20 dark:bg-blue-900/20 text-blue-800 dark:text-blue-400 text-xs px-2 py-1 rounded border border-blue-200/20 dark:border-blue-800/20">
                      Recent Buyer
                    </span>
                  )}
                  <span className="text-xs text-muted-foreground px-2 py-1 rounded">
                    {analytics.totalPurchases} purchases
                  </span>
                </div>
              </div>

              <div className="mt-6 flex gap-3">
                <button
                  onClick={() => setIsEditModalOpen(true)}
                  className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground px-4 py-2 rounded-lg text-sm transition-colors"
                >
                  Edit
                </button>
                {/* <button className="flex-1 border border-gray-300 hover:bg-gray-50 text-gray-700 px-4 py-2 rounded-lg text-sm transition-colors">
                  Suspend
                </button> */}
              </div>
            </div>

            <div className="mt-6">
              <LoyaltyProfileCard customerId={customerId} />
            </div>

            {/* Purchase Chart */}
            <div>
              <div className="bg-card p-6 rounded-lg shadow-sm border border-border">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <div className="text-2xl font-bold text-foreground">
                      {formatCurrency(totalPurchaseValue)}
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

                {/* Chart Area */}
                {chartData.length > 0 ? (
                  <div className="relative h-48 mb-4">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={chartData}>
                        <defs>
                          <linearGradient
                            id="colorGradient"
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
                          tick={{ fontSize: 12 }}
                        />
                        <Area
                          type="monotone"
                          dataKey="value"
                          stroke="#ec4899"
                          strokeWidth={3}
                          fill="url(#colorGradient)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                    {chartData.length > 0 && (
                      <div className="absolute top-4 right-4 bg-orange-400 text-white text-xs px-2 py-1 rounded">
                        {formatCurrency(
                          chartData[chartData.length - 1]?.value || 0
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="h-48 flex items-center justify-center text-muted-foreground">
                    No purchase data available
                  </div>
                )}

                {/* Month labels */}
                {chartData.length > 0 && (
                  <div className="flex justify-between text-xs text-muted-foreground mb-4">
                    {chartData.map((item, index) => (
                      <span key={index}>{item.month}</span>
                    ))}
                  </div>
                )}

                {chartData.length > 0 && (
                  <div className="text-sm text-muted-foreground text-center">
                    Customer purchase history over time
                  </div>
                )}
              </div>
              {/* Discount Eligibility */}
              {analytics.nextDiscount && (
                <div className="bg-yellow-100/20 dark:bg-yellow-900/20 p-6 rounded-lg shadow-sm mt-2 border border-border">
                  <h3 className="text-lg font-semibold text-foreground mb-4">
                    Discount Eligibility
                  </h3>
                  <p className="text-sm text-foreground mb-4">
                    Based on customer&apos;s{" "}
                    {formatCurrency(totalPurchaseValue)} total purchases and{" "}
                    {pointsBalance.toLocaleString()} points in the last 60 days.
                  </p>
                  {analytics.pointsToNextDiscount > 0 ? (
                    <p className="text-sm text-foreground italic mb-4">
                      Customer to Spend{" "}
                      {formatCurrency(analytics.pointsToNextDiscount)} more to
                      unlock {analytics.nextDiscount.percentage_deduction}%
                      Discount
                    </p>
                  ) : (
                    <p className="text-sm text-foreground italic mb-4">
                      Customer is eligible for{" "}
                      {analytics.nextDiscount.percentage_deduction}% Discount
                    </p>
                  )}
                  <div className="w-full bg-muted rounded-full h-2 mb-2">
                    <div
                      className="bg-yellow-500 dark:bg-yellow-400 h-2 rounded-full transition-all"
                      style={{ width: `${discountProgress}%` }}
                    ></div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column - Activity Timeline */}
        <div className="bg-card p-6 rounded-lg shadow-sm h-fit border border-border">
          <h3 className="text-lg font-semibold text-foreground mb-4">
            User Activity Timeline
          </h3>

          {activitiesLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : activitiesError ? (
            <div className="text-center py-8 text-muted-foreground">
              <p className="text-sm">Error loading activities: {activitiesError}</p>
            </div>
          ) : recentActivities?.activities && recentActivities.activities.length > 0 ? (
            <div className="space-y-4">
              {recentActivities.activities.slice(0, 4).map((activity) => (
                <div
                  key={activity._id}
                  className="flex gap-3 cursor-pointer hover:bg-muted/50 p-2 rounded-lg transition-colors"
                  onClick={() => {
                    setSelectedActivity(activity);
                    setIsActivityModalOpen(true);
                  }}
                >
                  <div className={`w-2 h-2 rounded-full mt-2 flex-shrink-0 ${
                    activity.status === 'paid' ? 'bg-green-500' :
                    activity.status === 'pending' ? 'bg-yellow-500' : 'bg-red-500'
                  }`}></div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium text-foreground">
                        {getActivityItemNames(activity)}
                      </span>
                      <span className="text-xs text-muted-foreground">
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
                        <Receipt className={`h-4 w-4 ${
                          activity.status === 'paid' ? 'text-green-500' :
                          activity.status === 'pending' ? 'text-yellow-500' : 'text-red-500'
                        }`} />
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
            <div className="text-center py-8 text-muted-foreground">
              <p className="text-sm">No activity to display</p>
            </div>
          )}
        </div>
      </div>

      {/* Edit Customer Modal */}
      <EditCustomerModal
        open={isEditModalOpen}
        onOpenChange={setIsEditModalOpen}
        customer={customer}
      />

      {/* Activity Details Modal */}
      <Dialog open={isActivityModalOpen} onOpenChange={setIsActivityModalOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              <span>Activity Details</span>
              <Badge
                variant={
                  selectedActivity?.status === "paid"
                    ? "default"
                    : selectedActivity?.status === "pending"
                    ? "secondary"
                    : "destructive"
                }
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
            <div className="space-y-6">
              {/* Activity Summary */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Sales Type</p>
                  <p className="font-medium text-foreground">
                    {selectedActivity.sales_type || "N/A"}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Payment Mode</p>
                  <p className="font-medium text-foreground">
                    {selectedActivity.payment_mode || "N/A"}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Amount</p>
                  <p className="font-medium text-foreground">
                    ₦{selectedActivity.total?.toLocaleString() || "0"}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Reference</p>
                  <p className="font-medium text-foreground text-xs">
                    {selectedActivity.reference || "N/A"}
                  </p>
                </div>
              </div>

              <Separator />

              {/* Seller Items */}
              <div>
                <h3 className="text-lg font-semibold text-foreground mb-4">
                  Seller Items ({selectedActivity.seller_item?.length || 0})
                </h3>
                <div className="space-y-4">
                  {selectedActivity.seller_item?.map((item: any, index: number) => (
                    <div
                      key={item._id || index}
                      className="border border-border rounded-lg p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h4 className="font-semibold text-foreground mb-2">
                            {item.product_id?.itemName || "Unknown Product"}
                          </h4>
                          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
                            <div>
                              <p className="text-muted-foreground">Quantity</p>
                              <p className="font-medium text-foreground">
                                {item.quantity || 0}
                              </p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">Cost Price</p>
                              <p className="font-medium text-foreground">
                                ₦{item.product_id?.costPrice?.toLocaleString() || "0"}
                              </p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">Selling Price</p>
                              <p className="font-medium text-foreground">
                                ₦{item.product_id?.sellingPrice?.toLocaleString() || "0"}
                              </p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">Tax</p>
                              <p className="font-medium text-foreground">
                                {item.product_id?.tax || 0}%
                              </p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">Profit</p>
                              <p className="font-medium text-foreground">
                                ₦{item.product_id?.profit?.toLocaleString() || "0"}
                              </p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">Category</p>
                              <p className="font-medium text-foreground">
                                {item.product_id?.category?.name || "N/A"}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* IMEIs */}
                      {item.imeis && item.imeis.length > 0 && (
                        <div>
                          <p className="text-sm text-muted-foreground mb-2">
                            IMEIs ({item.imeis.length})
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {item.imeis.map((imei: string, imeiIndex: number) => (
                              <Badge
                                key={imeiIndex}
                                variant="outline"
                                className="text-xs"
                              >
                                {imei}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Product Units */}
                      {item.product_id?.productUnits &&
                        item.product_id.productUnits.length > 0 && (
                          <div>
                            <p className="text-sm text-muted-foreground mb-2">
                              Product Units
                            </p>
                            <div className="space-y-2">
                              {item.product_id.productUnits.map(
                                (unit: any, unitIndex: number) => (
                                  <div
                                    key={unitIndex}
                                    className="bg-muted/50 p-2 rounded text-xs"
                                  >
                                    <div className="grid grid-cols-2 gap-2">
                                      <div>
                                        <span className="text-muted-foreground">
                                          IMEI:
                                        </span>{" "}
                                        <span className="font-medium">
                                          {unit.imei}
                                        </span>
                                      </div>
                                      <div>
                                        <span className="text-muted-foreground">
                                          Status:
                                        </span>{" "}
                                        <Badge
                                          variant="outline"
                                          className="ml-1 text-xs"
                                        >
                                          {unit.status}
                                        </Badge>
                                      </div>
                                      {unit.soldAt && (
                                        <div>
                                          <span className="text-muted-foreground">
                                            Sold At:
                                          </span>{" "}
                                          <span className="font-medium">
                                            {formatDate(unit.soldAt)}
                                          </span>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                )
                              )}
                            </div>
                          </div>
                        )}

                      {/* Additional Product Info */}
                      <div className="grid grid-cols-2 gap-3 text-xs">
                        {item.product_id?.purchaseSource && (
                          <div>
                            <p className="text-muted-foreground">
                              Purchase Source
                            </p>
                            <p className="font-medium text-foreground">
                              {item.product_id.purchaseSource}
                            </p>
                          </div>
                        )}
                        {item.product_id?.purchaseDescription && (
                          <div className="col-span-2">
                            <p className="text-muted-foreground">
                              Purchase Description
                            </p>
                            <p className="font-medium text-foreground">
                              {item.product_id.purchaseDescription}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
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
