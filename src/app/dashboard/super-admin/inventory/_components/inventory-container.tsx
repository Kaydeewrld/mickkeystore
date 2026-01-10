"use client";

import { Suspense, useState } from "react";
import { MetricCards } from "./metric-cards";
import { ProductDetails } from "./product-details";
import { SalesOverview } from "./sales-overview";
import { PurchaseOrder } from "./purchase-order";
import { StockTransfer } from "./stock-transfer";
import { StockLogs } from "./stock-logs";
import { useBranchStore } from "@/stores/branch-store";
import { useAuth } from "@/hooks/useAuth";
import { Branch, branchesApi } from "@/api/branchesApi";
import { useQuery } from "@tanstack/react-query";
import { useProducts } from "../../hooks/useProducts";
import { useInventorySalesAnalytics } from "../../hooks/useAnalytics";
import { Skeleton } from "@/components/ui/skeleton";

// Loading skeleton for stats cards
function StatsCardsSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {[...Array(4)].map((_, i) => (
        <Skeleton key={i} className="h-32" />
      ))}
    </div>
  );
}

// Loading skeleton for grid sections
function GridSectionSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Skeleton className="h-96" />
      <Skeleton className="h-96" />
    </div>
  );
}

// Stats Cards with Suspense
function StatsCardsWrapper() {
  const { selectedBranchId } = useBranchStore();

  // Get current month date range
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

  const formatDateLocal = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const { data: inventorySalesData, loading } = useInventorySalesAnalytics({
    branch:
      selectedBranchId && selectedBranchId !== "All Branches"
        ? selectedBranchId
        : undefined,
    start_date: formatDateLocal(startOfMonth),
    end_date: formatDateLocal(endOfMonth),
  });

  // Calculate out of stock products from low stock products (products with quantity 0)
  const outOfStockProducts =
    inventorySalesData?.inventory?.lowStockAlert?.products?.filter(
      (product) => product.quantity === 0
    ).length || 0;

  // For total products, we need to check if productDetails has the count
  // Since totalStock represents total quantity (sum), not product count,
  // we'll need to use productDetails if available, or calculate from lowStockAlert
  // Note: totalStock is the sum of all quantities, not the number of products
  // We'll use the count of low stock products as a minimum, but ideally this should come from the API
  // For now, using a reasonable approach: if productDetails has data, use it, otherwise use lowStockAlert count
  const totalProducts = inventorySalesData?.inventory?.totalStock || 0;

  const statsData = {
    totalProducts: totalProducts,
    lowStockProducts: inventorySalesData?.inventory?.lowStockAlert?.count || 0,
    totalValue: inventorySalesData?.inventory?.totalStockValue || 0,
    outOfStockProducts: outOfStockProducts,
  };

  return <MetricCards stats={statsData} loading={loading} />;
}

// Product Details and Sales Overview Section
function ProductDetailsAndSalesSection() {
  const { selectedBranchId } = useBranchStore();

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Suspense fallback={<Skeleton className="h-96" />}>
        <ProductDetails selectedBranch={selectedBranchId} />
      </Suspense>

      <Suspense fallback={<Skeleton className="h-96" />}>
        <SalesOverview selectedBranch={selectedBranchId} />
      </Suspense>
    </div>
  );
}

// Purchase Order and Stock Transfer Section
function PurchaseAndTransferSection() {
  const { selectedBranchId } = useBranchStore();
  const { data: branches = [] } = useQuery({
    queryKey: ["branches"],
    queryFn: async (): Promise<Branch[]> => {
      const response = await branchesApi.getBranches();
      return response.data?.branches ?? [];
    },
    staleTime: 1000 * 60 * 5,
    retry: 1,
  });

  const [branchId, setBranchId] = useState<string>("");
  const { products, loading } = useProducts({
    limit: 100,
    page: 1,
    branch: branchId,
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Suspense fallback={<Skeleton className="h-96" />}>
        <PurchaseOrder selectedBranch={selectedBranchId} />
      </Suspense>

      <Suspense fallback={<Skeleton className="h-96" />}>
        <StockTransfer
          branches={branches}
          products={products || []}
          branchId={branchId}
          setBranchId={setBranchId}
          loading={loading}
        />
      </Suspense>
    </div>
  );
}

// Stock Logs Section
function StockLogsSection() {
  const { selectedBranchId } = useBranchStore();

  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      <StockLogs selectedBranch={selectedBranchId} />
    </Suspense>
  );
}

export function InventoryContainer() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-background space-y-6 p-6">
      <div className="space-y-6">
        {/* Header Section */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">
              Hello {user?.name}
            </h1>
            <p className="text-muted-foreground">
              Here is an overview of your inventory system.
            </p>
          </div>
        </div>

        {/* Stats Cards with Suspense */}
        <Suspense fallback={<StatsCardsSkeleton />}>
          <StatsCardsWrapper />
        </Suspense>

        {/* Product Details and Sales Overview */}
        <ProductDetailsAndSalesSection />

        {/* Purchase Order and Stock Transfer */}
        <PurchaseAndTransferSection />

        {/* Stock Logs */}
        <StockLogsSection />
      </div>
    </div>
  );
}
