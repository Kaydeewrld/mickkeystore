"use client";

import { useState } from "react";
import { MetricCards } from "./metric-cards";
import { ProductDetails } from "./product-details";
import { SalesOverview } from "./sales-overview";
import { PurchaseOrder } from "./purchase-order";
import { StockTransfer } from "./stock-transfer";
import { StockLogs } from "./stock-logs";
import { useBranchStore } from "@/stores/branch-store";
import {
  Category,
  Product,
  ProductSale,
  ProductSalesResponse,
  ProductsResponse,
  ProductStats,
} from "@/api/superAdminProductsApi";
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
  };
}

export function InventoryContainer({ initialData }: InventoryContainerProps) {
  const { selectedBranch, selectedBranchId } = useBranchStore();
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const {
    data: branches = [],
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["branches"],
    queryFn: async (): Promise<Branch[]> => {
      const response = await branchesApi.getBranches();
      return response.data?.branches ?? [];
    },
  });

  return (
    <div className="min-h-screen bg-gray-50 space-y-6">
      <div className="space-y-6">
        {/* Header Section */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Hello {user?.name}
            </h1>
            <p className="text-gray-600">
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
