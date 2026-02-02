"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import React, { useState, Suspense } from "react";
import { SaleDetailsModal } from "./_components/SaleDetailsModal";
import {
  Edit,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Package,
  Building2,
  Calendar,
  DollarSign,
  TrendingUp,
  ShoppingCart,
  User,
  CreditCard,
  Receipt,
} from "lucide-react";
import { format } from "date-fns";
import { useProduct } from "@/hooks/useProduct";
import { ProductDetailsSkeleton } from "@/app/dashboard/accounting/inventory/inventory-details/_components/product-details-skeleton";
import { useProductSalesHistory } from "@/app/dashboard/super-admin/hooks";
import { useBranches } from "@/hooks/useBranches";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { LineChart, Line, XAxis, YAxis, CartesianGrid } from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const ProductDetailsContent = () => {
  const searchParams = useSearchParams();
  const productId = searchParams?.get("id");
  const [activeTab, setActiveTab] = useState("Overview");
  const [selectedSaleId, setSelectedSaleId] = useState<string | null>(null);
  const [isSaleModalOpen, setIsSaleModalOpen] = useState(false);

  const tabs = ["Overview", "History"];

  // Fetch product data
  const { product, loading, error } = useProduct(productId);
  const {
    history,
    loading: historyLoading,
    error: historyError,
  } = useProductSalesHistory(productId ?? "", {
    page: 1,
    limit: 100,
  });

  // Fetch branches for branch name lookup
  const { branches } = useBranches({
    status: "Active",
    limit: 100,
  });

  // Get branch name by ID
  const getBranchName = (branchId: string) => {
    const branch = branches.find((b) => b._id === branchId);
    return branch?.name || branchId;
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return "N/A";
    try {
      return format(new Date(dateString), "MMM dd, yyyy");
    } catch {
      return dateString;
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      minimumFractionDigits: 0,
    }).format(amount);
  };

  // Calculate stock totals
  const totalOpeningStock =
    product?.stockLocation?.reduce(
      (sum, loc) => sum + (loc.openingQuantity || 0),
      0
    ) || 0;

  const totalClosingStock =
    product?.stockLocation?.reduce(
      (sum, loc) => sum + (loc.closingQuantity || 0),
      0
    ) || 0;

  const pendingStock = totalOpeningStock - totalClosingStock;

  // Loading state
  if (loading) {
    return (
      <div className="bg-card rounded-lg shadow-sm border border-border">
        <ProductDetailsSkeleton />
      </div>
    );
  }

  // Error state
  if (error || !product) {
    return (
      <div className="bg-card rounded-lg shadow-sm border border-border p-8">
        <div className="flex flex-col items-center justify-center text-center">
          <AlertCircle className="w-12 h-12 text-red-500 mb-4" />
          <h3 className="text-lg font-semibold text-foreground mb-2">
            {error || "Product not found"}
          </h3>
          <p className="text-muted-foreground mb-4">
            {error || "The product you are looking for does not exist."}
          </p>
          <Link
            href="/dashboard/accounting/inventory"
            className="text-[#E866B7] hover:text-pink-600 font-medium"
          >
            ← Back to Inventory
          </Link>
        </div>
      </div>
    );
  }

  // Split IMEI/SKU by comma for display
  const imeiSkuList =
    product.productUnits.length > 0 ? product.productUnits?.map((productUnit) => productUnit.imei) : [];
  const getMonthName = (month: number) => {
    const months = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];
    return months[month - 1] || "";
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case "Overview":
        return (
          <div className="space-y-6">
            {/* Primary Details */}
            <div>
              <h3 className="text-base lg:text-lg font-semibold text-foreground mb-3 lg:mb-4">
                Primary Details
              </h3>
              <div className="space-y-3 lg:space-y-4">
                <div className="grid grid-cols-2 gap-3 lg:gap-4">
                  <div>
                    <span className="text-muted-foreground text-sm block">
                      Product name
                    </span>
                  </div>
                  <div className="text-foreground capitalize font-medium">
                    {product.itemName}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 lg:gap-4">
                  <span className="text-muted-foreground text-sm block mb-1">
                    IMEI/SKU
                  </span>
                  <div className="text-blue-500 text-sm break-all">
                    {imeiSkuList?.length > 0 ? (
                      <>
                        {imeiSkuList?.slice(0, 4).join(", ")}
                        {imeiSkuList?.length > 4 && (
                          <>
                            <br className="hidden sm:block" />
                            <span className="block sm:inline">
                              {" "}
                              {imeiSkuList?.slice(4).join(", ")}
                            </span>
                          </>
                        )}
                      </>
                    ) : (
                      "N/A"
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 lg:gap-4">
                  <span className="text-muted-foreground text-sm block">
                    Product category
                  </span>
                  <div className="text-foreground font-medium">
                    {product.category?.name || "N/A"}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 lg:gap-4">
                  <span className="text-muted-foreground text-sm block">
                    Input Date
                  </span>
                  <div className="text-foreground font-medium">
                    {formatDate(product.createdAt)}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 lg:gap-4">
                  <span className="text-muted-foreground text-sm block">
                    Quantity
                  </span>
                  <div className="text-foreground font-medium">
                    {totalClosingStock}
                  </div>
                </div>
              </div>
            </div>

            {/* Supplier Details */}
            <div>
              <h3 className="text-base lg:text-lg font-semibold text-foreground mb-3 lg:mb-4">
                Supplier Details
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-2 gap-3 lg:gap-4 mb-2">
                <span className="text-muted-foreground text-sm block">
                  Supplier name
                </span>
                <div className="text-muted-foreground font-medium">
                  {product.vendor?.name || product.purchaseSource || "N/A"}
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-2 gap-3 lg:gap-4">
                <span className="text-muted-foreground text-sm block">
                  Contact Number
                </span>
                <div className="text-muted-foreground font-medium">
                  {product.vendor?.phone_number || "N/A"}
                </div>
              </div>
            </div>

            {/* Stock Locations */}
            <div>
              <h3 className="text-base lg:text-lg font-semibold text-foreground mb-3 lg:mb-4">
                Stock Locations
              </h3>
              <div className="rounded-lg p-3 lg:p-4">
                <div className="grid grid-cols-2 gap-4 mb-3 lg:mb-4 bg-background p-3 pl-0">
                  <span className="text-muted-foreground text-sm font-medium">
                    Store Name
                  </span>
                  <span className="text-muted-foreground text-sm font-medium">
                    Stock in hand
                  </span>
                </div>

                <div className="space-y-2 lg:space-y-3">
                  {product.stockLocation && product.stockLocation.length > 0 ? (
                    product.stockLocation.map((location, index) => (
                      <div key={index} className="grid grid-cols-2 gap-4">
                        <span className="text-muted-foreground text-xs lg:text-base">
                          {location.branch?.name || "Unknown Branch"}
                        </span>
                        <span className="text-orange-500 font-medium text-xs lg:text-base">
                          {location.closingQuantity || 0}
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="text-muted-foreground text-sm py-2">
                      No stock locations available
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        );

      case "Purchases":
        return (
          <div className="w-full">
            <div className="text-center py-8 lg:py-12">
              <p className="text-muted-foreground text-sm lg:text-base">
                Purchase history will be displayed here
              </p>
              <p className="text-muted-foreground text-xs mt-2">
                This feature is coming soon
              </p>
            </div>
          </div>
        );

      case "History":
        // Prepare monthly trends data for chart
        const monthlyTrendsData =
          history?.monthlyTrends?.map((trend) => ({
            month: `${getMonthName(trend._id.month)} ${trend._id.year}`,
            revenue: trend.revenue,
            quantity: trend.quantity,
            salesCount: trend.salesCount,
          })) || [];

        // Chart configuration
        const chartConfig = {
          revenue: {
            label: "Revenue",
            color: "hsl(var(--chart-1))",
          },
          quantity: {
            label: "Quantity",
            color: "hsl(var(--chart-2))",
          },
        };

        return (
          <div className="space-y-6">
            {/* Summary Cards - Using summary data from API */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card className="bg-gradient-to-br from-blue-500 to-cyan-500 border-0">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-white/90 mb-1">
                        Total Sales
                      </p>
                      {historyLoading ? (
                        <Skeleton className="h-6 w-16 bg-white/20" />
                      ) : (
                        <p className="text-2xl font-bold text-white">
                          {history?.summary?.totalSales || 0}
                        </p>
                      )}
                      <p className="text-xs text-white/70 mt-1">Transactions</p>
                    </div>
                    <ShoppingCart className="w-8 h-8 text-white/80" />
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-green-500 to-emerald-500 border-0">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-white/90 mb-1">
                        Total Revenue
                      </p>
                      {historyLoading ? (
                        <Skeleton className="h-6 w-24 bg-white/20" />
                      ) : (
                        <p className="text-2xl font-bold text-white">
                          {history?.summary?.totalRevenue
                            ? formatCurrency(history.summary.totalRevenue)
                            : formatCurrency(0)}
                        </p>
                      )}
                      <p className="text-xs text-white/70 mt-1">Total income</p>
                    </div>
                    <DollarSign className="w-8 h-8 text-white/80" />
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-purple-500 to-pink-500 border-0">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-white/90 mb-1">
                        Total Quantity
                      </p>
                      {historyLoading ? (
                        <Skeleton className="h-6 w-16 bg-white/20" />
                      ) : (
                        <p className="text-2xl font-bold text-white">
                          {history?.summary?.totalQuantity || 0}
                        </p>
                      )}
                      <p className="text-xs text-white/70 mt-1">Units sold</p>
                    </div>
                    <Package className="w-8 h-8 text-white/80" />
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-amber-500 to-orange-500 border-0">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-white/90 mb-1">
                        Average Price
                      </p>
                      {historyLoading ? (
                        <Skeleton className="h-6 w-24 bg-white/20" />
                      ) : (
                        <p className="text-2xl font-bold text-white">
                          {history?.summary?.averagePrice
                            ? formatCurrency(history.summary.averagePrice)
                            : formatCurrency(0)}
                        </p>
                      )}
                      <p className="text-xs text-white/70 mt-1">Per unit</p>
                    </div>
                    <TrendingUp className="w-8 h-8 text-white/80" />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Monthly Trends Chart */}
            {monthlyTrendsData.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg font-semibold text-foreground">
                    Monthly Sales Trends
                  </CardTitle>
                  <CardDescription>
                    Revenue and quantity sold over time
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-80">
                    {historyLoading ? (
                      <Skeleton className="h-full w-full" />
                    ) : (
                      <ChartContainer
                        config={chartConfig}
                        className="h-full w-full"
                      >
                        <LineChart data={monthlyTrendsData}>
                          <CartesianGrid
                            strokeDasharray="3 3"
                            className="stroke-border"
                            vertical={false}
                          />
                          <XAxis
                            dataKey="month"
                            axisLine={false}
                            tickLine={false}
                            tick={{
                              fontSize: 12,
                              fill: "hsl(var(--muted-foreground))",
                            }}
                          />
                          <YAxis
                            yAxisId="left"
                            axisLine={false}
                            tickLine={false}
                            tick={{
                              fontSize: 12,
                              fill: "hsl(var(--muted-foreground))",
                            }}
                            tickFormatter={(value: number) =>
                              `₦${(value / 1000).toFixed(0)}K`
                            }
                          />
                          <YAxis
                            yAxisId="right"
                            orientation="right"
                            axisLine={false}
                            tickLine={false}
                            tick={{
                              fontSize: 12,
                              fill: "hsl(var(--muted-foreground))",
                            }}
                          />
                          <ChartTooltip
                            content={<ChartTooltipContent />}
                            formatter={(value: unknown, name: string) => {
                              if (name === "revenue") {
                                return [
                                  formatCurrency(Number(value)),
                                  "Revenue",
                                ];
                              }
                              return [
                                String(value),
                                name === "quantity" ? "Quantity" : "Sales",
                              ];
                            }}
                          />
                          <Line
                            yAxisId="left"
                            type="monotone"
                            dataKey="revenue"
                            stroke="var(--color-revenue)"
                            strokeWidth={2.5}
                            dot={false}
                            activeDot={{ r: 5 }}
                          />
                          <Line
                            yAxisId="right"
                            type="monotone"
                            dataKey="quantity"
                            stroke="var(--color-quantity)"
                            strokeWidth={2.5}
                            dot={false}
                            activeDot={{ r: 5 }}
                          />
                        </LineChart>
                      </ChartContainer>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Sales History Table */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg font-semibold text-foreground">
                  Sales History
                </CardTitle>
                <CardDescription>
                  Detailed transaction history for this product
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                {historyLoading ? (
                  <div className="p-6 space-y-3">
                    {[1, 2, 3].map((i) => (
                      <Skeleton key={i} className="h-20 w-full" />
                    ))}
                  </div>
                ) : historyError ? (
                  <div className="p-6">
                    <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4">
                      <div className="flex items-center gap-2 text-destructive">
                        <AlertCircle className="w-4 h-4" />
                        <p className="text-sm">
                          {historyError || "Failed to load sales history"}
                        </p>
                      </div>
                    </div>
                  </div>
                ) : !history?.sales || history.sales.length === 0 ? (
                  <div className="p-12 text-center">
                    <Package className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
                    <p className="text-muted-foreground text-sm">
                      No sales history available
                    </p>
                    <p className="text-muted-foreground text-xs mt-1">
                      This product hasn&apos;t been sold yet
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/50">
                          <TableHead className="font-semibold">
                            Receipt
                          </TableHead>
                          <TableHead className="font-semibold">Date</TableHead>
                          <TableHead className="font-semibold">
                            Customer
                          </TableHead>
                          <TableHead className="font-semibold">
                            Branch
                          </TableHead>
                          <TableHead className="font-semibold">
                            Sales Person
                          </TableHead>
                          <TableHead className="font-semibold">
                            Quantity
                          </TableHead>
                          <TableHead className="font-semibold">
                            Subtotal
                          </TableHead>
                          <TableHead className="font-semibold">
                            Delivery
                          </TableHead>
                          <TableHead className="font-semibold">Total</TableHead>
                          <TableHead className="font-semibold">
                            Payment
                          </TableHead>
                          <TableHead className="font-semibold">
                            Status
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {history.sales.map((sale) => (
                          <TableRow
                            key={sale._id}
                            className="hover:bg-muted/30 transition-colors"
                          >
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <Receipt className="w-4 h-4 text-muted-foreground" />
                                <button
                                  onClick={() => {
                                    setSelectedSaleId(sale._id);
                                    setIsSaleModalOpen(true);
                                  }}
                                  className="text-blue-500 hover:underline text-sm font-mono cursor-pointer"
                                >
                                  {sale.sales_receipt ||
                                    sale._id.slice(-8).toUpperCase()}
                                </button>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <Calendar className="w-4 h-4 text-muted-foreground" />
                                <span className="text-sm text-foreground">
                                  {formatDate(sale.date_of_receipt)}
                                </span>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <User className="w-4 h-4 text-muted-foreground" />
                                <div>
                                  <p className="text-sm font-medium text-foreground">
                                    {sale.customer_name}
                                  </p>
                                  <p className="text-xs text-muted-foreground">
                                    {sale.customer_phone_number}
                                  </p>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <Building2 className="w-4 h-4 text-muted-foreground" />
                                <span className="text-sm text-foreground">
                                  {typeof sale.branch === "object"
                                    ? sale.branch.name
                                    : getBranchName(sale.branch)}
                                </span>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <User className="w-4 h-4 text-muted-foreground" />
                                <span className="text-sm text-foreground">
                                  {typeof sale.sales_person === "object"
                                    ? sale.sales_person.name
                                    : "N/A"}
                                </span>
                              </div>
                            </TableCell>
                            <TableCell>
                              <span className="text-sm font-medium text-foreground">
                                {sale.seller_item?.reduce(
                                  (sum, item) => sum + item.quantity,
                                  0
                                ) || 0}
                              </span>
                            </TableCell>
                            <TableCell>
                              <span className="text-sm font-medium text-foreground">
                                {formatCurrency(sale.sub_total || 0)}
                              </span>
                            </TableCell>
                            <TableCell>
                              <span className="text-sm text-muted-foreground">
                                {sale.delivery_fee
                                  ? formatCurrency(sale.delivery_fee)
                                  : "—"}
                              </span>
                            </TableCell>
                            <TableCell>
                              <span className="text-sm font-semibold text-foreground">
                                {formatCurrency(sale.total || 0)}
                              </span>
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant="outline"
                                className="flex items-center gap-1 w-fit"
                              >
                                <CreditCard className="w-3 h-3" />
                                {sale.payment_mode?.charAt(0).toUpperCase() +
                                  sale.payment_mode?.slice(1) || "N/A"}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant={
                                  sale.status === "paid"
                                    ? "default"
                                    : sale.status === "unpaid"
                                    ? "destructive"
                                    : "secondary"
                                }
                                className="flex items-center gap-1 w-fit"
                              >
                                {sale.status === "paid" ? (
                                  <CheckCircle2 className="w-3 h-3" />
                                ) : (
                                  <XCircle className="w-3 h-3" />
                                )}
                                {sale.status?.charAt(0).toUpperCase() +
                                  sale.status?.slice(1) || "N/A"}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="flex-1 bg-background min-h-screen p-4 lg:p-8">
      {/* Main Content */}
      <div className="space-y-6">
        <div className="bg-card rounded-lg shadow-sm border border-border">
          {/* Product Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 lg:mb-2 gap-3 lg:gap-4 p-4">
            <h2 className="text-lg lg:text-xl font-semibold text-foreground">
              {product?.itemName || "Product Details"}
            </h2>
            <div className="flex items-center gap-2 lg:gap-3 w-full sm:w-auto">
              {product && (
                <Link
                  href={`/dashboard/accounting/inventory/add-product?id=${product._id}`}
                  className="bg-[#E866B7] text-white px-4 py-2.5 rounded-lg font-medium text-sm flex items-center justify-center gap-2 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200"
                >
                  <Edit className="w-4 h-4" />
                  Edit Stock
                </Link>
              )}
              <button className="flex-1 sm:flex-none bg-muted hover:bg-muted/70 text-muted-foreground px-3 lg:px-4 py-2.5 rounded-lg transition-colors text-sm">
                Download
              </button>
            </div>
          </div>
          {/* Tabs */}
          <div className="border-b border-border overflow-x-auto">
            <nav className="flex space-x-4 lg:space-x-8 px-4 lg:px-6 min-w-max">
              {tabs.map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`py-4 px-2 border-b-2 font-medium text-sm transition-colors ${
                    activeTab === tab
                      ? "border-[#E866B7] text-[#E866B7]"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </nav>
          </div>
          {/* Tab Content */}
          <div className="p-4 lg:p-6">{renderTabContent()}</div>
        </div>
      </div>

      {/* Sale Details Modal */}
      <SaleDetailsModal
        open={isSaleModalOpen}
        onOpenChange={setIsSaleModalOpen}
        saleId={selectedSaleId}
      />
    </div>
  );
};

export default function ProductDetailsPage() {
  return (
    <Suspense fallback={<ProductDetailsSkeleton />}>
      <ProductDetailsContent />
    </Suspense>
  );
}
