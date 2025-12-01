"use client";

import { MetricCards } from "./metric-cards";
import { ProductDetails } from "./product-details";
import { SalesOverview } from "./sales-overview";
import { PurchaseOrder } from "./purchase-order";
import { StockTransfer } from "./stock-transfer";
import { StockLogs } from "./stock-logs";
import { useBranchStore } from "@/stores/branch-store";
import {
  Category,
  ProductSale,
  ProductSalesResponse,
  ProductsResponse,
  ProductStats,
} from "@/api/superAdminProductsApi";
import { InventorySalesAnalytics } from "@/api/superAdminApi";
import { useAuth } from "@/hooks/useAuth";
import { Branch, branchesApi } from "@/api/branchesApi";
import { useQuery } from "@tanstack/react-query";

interface InventoryContainerProps {
  initialData: {
    products: ProductsResponse;
    categories: Category[];
    stats: ProductStats;
    sales: ProductSale[];
    salesPagination: ProductSalesResponse["pagination"];
    analytics?: InventorySalesAnalytics | null;
  };
}

export function InventoryContainer({ initialData }: InventoryContainerProps) {
  const { selectedBranchId } = useBranchStore();
  const { user } = useAuth();
  const { data: branches = [] } = useQuery({
    queryKey: ["branches"],
    queryFn: async (): Promise<Branch[]> => {
      const response = await branchesApi.getBranches();
      return response.data?.branches ?? [];
    },
    staleTime: 1000 * 60 * 5, // 5 minutes - branches don't change often
    gcTime: 1000 * 60 * 30, // 30 minutes
    retry: 1, // Only retry once for branches
  });

  return (
    <div className="min-h-screen bg-background space-y-6">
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

        {/* Stats Cards */}
        <MetricCards stats={initialData.stats} />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Product Details */}
          <ProductDetails selectedBranch={selectedBranchId} />

          {/* Sales Overview */}
          <SalesOverview selectedBranch={selectedBranchId} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Purchase Order */}
          <PurchaseOrder selectedBranch={selectedBranchId} />

          {/* Stock Transfer */}
          <StockTransfer
            branches={branches}
            products={initialData.products.products}
          />
        </div>

        {/* Stock Logs */}
        <StockLogs selectedBranch={selectedBranchId} />
      </div>
    </div>
  );
}
