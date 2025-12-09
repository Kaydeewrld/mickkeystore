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
import { useProductStats, useProducts } from "../../hooks/useProducts";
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
  const { stats, loading } = useProductStats(selectedBranchId || undefined);

  const statsData = {
    totalProducts: stats?.totalProducts || 0,
    lowStockProducts: stats?.lowStockProducts || 0,
    totalValue: stats?.totalValue || 0,
    outOfStockProducts: stats?.outOfStockProducts || 0,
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
