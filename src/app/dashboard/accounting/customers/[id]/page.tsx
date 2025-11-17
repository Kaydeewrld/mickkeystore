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
} from "lucide-react";
import { AreaChart, Area, ResponsiveContainer, XAxis } from "recharts";
import { format } from "date-fns";
import { useCustomer, useCustomerAnalytics } from "@/hooks/useCustomer";
import { useQuery } from "@tanstack/react-query";
import { customersApi } from "@/api/customersApi";
import { CustomerProfileSkeleton } from "./_components/customer-profile-skeleton";
import { EditCustomerModal } from "./_components/edit-customer-modal";

const CustomerProfileContent = () => {
  const params = useParams();
  const customerId = params?.id as string;
  const [selectedPeriod, setSelectedPeriod] = useState<"week" | "month">(
    "week"
  );
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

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
  } = useCustomerAnalytics(customerId);

  // Fetch customer loyalty discounts used
  const { data: discountsUsedData, isLoading: discountsLoading } = useQuery({
    queryKey: ["customer-loyalty-discounts", customerId] as const,
    queryFn: async () => {
      const response = await customersApi.getCustomerLoyaltyDiscounts(
        customerId
      );
      return response.data;
    },
    enabled: !!customerId,
    cacheTime: 5 * 60 * 1000,
    staleTime: 2 * 60 * 1000,
  });

  const discountsUsed = useMemo(
    () => discountsUsedData?.discountsUsed || [],
    [discountsUsedData]
  );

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

  // Calculate expired discounts count
  const expiredDiscountsCount = useMemo(() => {
    // Count discounts that were used more than a certain period ago
    const now = new Date();
    return discountsUsed.filter((discount) => {
      const usedDate = new Date(discount.usedAt);
      const daysDiff = Math.floor(
        (now.getTime() - usedDate.getTime()) / (1000 * 60 * 60 * 24)
      );
      return daysDiff > 30; // Expired if used more than 30 days ago
    }).length;
  }, [discountsUsed]);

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
  // Calculate total purchase value from lineGraph
  const totalPurchaseValue = useMemo(() => {
    if (!analytics?.lineGraph) return 0;
    return analytics?.lineGraph.reduce((sum, item) => sum + item.purchases, 0);
  }, [analytics]);

  // Loading state
  if (customerLoading || analyticsLoading) {
    return <CustomerProfileSkeleton />;
  }

  // Error state
  if (customerError || analyticsError || !customer || !analytics) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            {customerError || analyticsError || "Customer not found"}
          </h3>
          <p className="text-gray-600 mb-4">
            {customerError ||
              analyticsError ||
              "The customer you are looking for does not exist."}
          </p>
          <Link
            href="/dashboard/accounting/customers"
            className="text-[#E866B7] hover:text-pink-600 font-medium"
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
            <h1 className="text-2xl font-semibold text-gray-900 mb-2">
              Customer Profile
            </h1>
            <p className="text-gray-600">
              View customer details, purchase history, and loyalty information.
            </p>
          </div>
          <div className="text-sm text-gray-500 mt-4 lg:mt-0">
            Last Update: {formatDate(new Date().toISOString())}
          </div>
        </div>

        {/* Search and Actions */}
        <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <input
              type="text"
              placeholder="Search"
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500"
            />
            <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-sm">
              ⌘ K
            </div>
          </div>

          <div className="flex gap-2">
            <button className="border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 px-4 py-2 rounded-lg text-sm transition-colors">
              Append, take off bonus
            </button>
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
            <div className="bg-white p-6 rounded-lg shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <div className="text-2xl font-bold text-gray-900 mb-1">
                  {pointsBalance.toLocaleString()}
                </div>
                <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
                  <Gift className="h-5 w-5 text-red-500" />
                </div>
              </div>
              <div className="text-sm text-gray-600">Points Balance</div>
            </div>

            {/* Eligible for Discount Card */}
            <div className="bg-yellow-100 p-6 rounded-lg shadow-sm relative">
              <div className="flex items-center justify-between mb-2">
                <div className="text-2xl font-bold text-gray-900">
                  {eligibleDiscountsCount}
                </div>
                <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center">
                  <Check className="w-4 h-4 text-white border-2 border-white rounded-full" />
                </div>
              </div>
              <div className="text-sm text-gray-700">
                {analytics.nextDiscount
                  ? `Eligible for ${analytics.nextDiscount.percentage_deduction}% discount`
                  : "No discount available"}
              </div>
            </div>

            {/* Expired Card */}
            <div className="bg-white p-6 rounded-lg shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <div className="text-2xl font-bold text-gray-900">
                  {expiredDiscountsCount}
                </div>
                <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                  <Clock className="h-5 w-5 text-blue-500" />
                </div>
              </div>
              <div className="text-sm text-gray-600">Expired</div>
            </div>
          </div>

          {/* Customer Details and Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Customer Profile */}
            <div className="bg-white p-6 rounded-lg shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">
                  {customer.name}
                </h3>
              </div>

              <div className="mb-4">
                <span className="inline-block bg-orange-100 text-orange-800 text-xs px-2 py-1 rounded-full">
                  Loyalty Tier {analytics.loyaltyTier}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="text-center">
                  <div className="w-10 h-10 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-2">
                    <ShoppingBag className="h-5 w-5 text-yellow-600" />
                  </div>
                  <div className="text-xl font-bold text-gray-900">
                    {analytics.totalPurchases}
                  </div>
                  <div className="text-xs text-gray-600">Total Purchases</div>
                </div>
                <div className="text-center">
                  <div className="w-10 h-10 bg-pink-100 rounded-full flex items-center justify-center mx-auto mb-2">
                    <RotateCcw className="h-5 w-5 text-pink-600" />
                  </div>
                  <div className="text-xl font-bold text-gray-900">0</div>
                  <div className="text-xs text-gray-600">Total Returns</div>
                </div>
              </div>

              <div className="border-t pt-4">
                <h4 className="font-medium text-gray-900 mb-3">Details</h4>
                <div className="space-y-2 text-sm">
                  <div className="text-gray-600">
                    <span className="text-gray-600">Contact:</span>{" "}
                    {customer.phoneNumber}
                  </div>
                  <div className="text-gray-600">
                    <span className="text-gray-600">Email:</span>{" "}
                    {customer.email}
                  </div>
                  <div className="text-gray-600">
                    <span className="text-gray-600">Loyalty ID:</span>{" "}
                    <span className="text-yellow-600">{loyaltyId}</span> 🔒
                  </div>
                  <div className="text-gray-600">
                    <span className="text-gray-600">Address:</span>{" "}
                    {customer.address || "N/A"}
                  </div>
                </div>
              </div>

              <div className="mt-6">
                <h4 className="font-medium text-gray-900 mb-3">Segments</h4>
                <div className="flex flex-wrap gap-2">
                  {pointsBalance > 1000 && (
                    <span className="bg-yellow-100 text-yellow-800 text-xs px-2 py-1 rounded border border-yellow-300">
                      Loyalty Points Above 1000
                    </span>
                  )}
                  <span className="bg-pink-100 text-pink-800 text-xs px-2 py-1 rounded border border-pink-300">
                    {Math.floor(
                      (new Date().getTime() -
                        new Date(customer.createdAt).getTime()) /
                        (1000 * 60 * 60 * 24 * 365)
                    )}{" "}
                    years
                  </span>
                  {analytics.totalPurchases > 0 && (
                    <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded border border-blue-300">
                      Recent Buyer
                    </span>
                  )}
                  <span className="text-xs text-gray-700 px-2 py-1 rounded">
                    {analytics.totalPurchases} purchases
                  </span>
                </div>
              </div>

              <div className="mt-6 flex gap-3">
                <button
                  onClick={() => setIsEditModalOpen(true)}
                  className="flex-1 bg-[#E866B7] hover:bg-pink-400 text-white px-4 py-2 rounded-lg text-sm transition-colors"
                >
                  Edit
                </button>
                {/* <button className="flex-1 border border-gray-300 hover:bg-gray-50 text-gray-700 px-4 py-2 rounded-lg text-sm transition-colors">
                  Suspend
                </button> */}
              </div>
            </div>

            {/* Purchase Chart */}
            <div>
              <div className="bg-white p-6 rounded-lg shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <div className="text-2xl font-bold text-gray-900">
                      {formatCurrency(totalPurchaseValue)}
                    </div>
                    <div className="text-sm text-gray-600">
                      Total Purchase Value
                    </div>
                  </div>
                  <select
                    value={selectedPeriod}
                    onChange={(e) =>
                      setSelectedPeriod(e.target.value as "week" | "month")
                    }
                    className="border border-gray-200 text-gray-700 rounded-lg px-3 py-1 text-sm"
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
                  <div className="h-48 flex items-center justify-center text-gray-500">
                    No purchase data available
                  </div>
                )}

                {/* Month labels */}
                {chartData.length > 0 && (
                  <div className="flex justify-between text-xs text-gray-500 mb-4">
                    {chartData.map((item, index) => (
                      <span key={index}>{item.month}</span>
                    ))}
                  </div>
                )}

                {chartData.length > 0 && (
                  <div className="text-sm text-gray-600 text-center">
                    Customer purchase history over time
                  </div>
                )}
              </div>
              {/* Discount Eligibility */}
              {analytics.nextDiscount && (
                <div className="bg-yellow-100 p-6 rounded-lg shadow-sm mt-2">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">
                    Discount Eligibility
                  </h3>
                  <p className="text-sm text-gray-700 mb-4">
                    Based on customer&apos;s{" "}
                    {formatCurrency(totalPurchaseValue)} total purchases and{" "}
                    {pointsBalance.toLocaleString()} points in the last 60 days.
                  </p>
                  {analytics.pointsToNextDiscount > 0 ? (
                    <p className="text-sm text-gray-900 italic mb-4">
                      Customer to Spend{" "}
                      {formatCurrency(analytics.pointsToNextDiscount)} more to
                      unlock {analytics.nextDiscount.percentage_deduction}%
                      Discount
                    </p>
                  ) : (
                    <p className="text-sm text-gray-900 italic mb-4">
                      Customer is eligible for{" "}
                      {analytics.nextDiscount.percentage_deduction}% Discount
                    </p>
                  )}
                  <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
                    <div
                      className="bg-yellow-400 h-2 rounded-full transition-all"
                      style={{ width: `${discountProgress}%` }}
                    ></div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column - Activity Timeline */}
        <div className="bg-white p-6 rounded-lg shadow-sm h-fit">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            User Activity Timeline
          </h3>

          {discountsLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
            </div>
          ) : discountsUsed.length > 0 ? (
            <div className="space-y-4">
              {discountsUsed.slice(0, 4).map((discountUsed) => (
                <div key={discountUsed.discount._id} className="flex gap-3">
                  <div className="w-2 h-2 bg-red-500 rounded-full mt-2 flex-shrink-0"></div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium text-gray-900">
                        Used {discountUsed.discount.percentage_deduction}%
                        discount
                      </span>
                      <span className="text-xs text-gray-500">
                        {formatDate(discountUsed.usedAt)}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 mb-2">
                      Loyalty ID: {discountUsed.discount.loyalty_id}
                    </p>
                    <div className="flex items-center gap-2">
                      <Receipt className="h-4 w-4 text-orange-500" />
                      <span className="text-sm text-gray-600">
                        Discount Applied
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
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
