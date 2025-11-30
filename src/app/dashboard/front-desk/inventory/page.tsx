"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery, UseQueryOptions } from "@tanstack/react-query";
import {
  Download,
  Filter,
  Plus,
  Package,
  AlertTriangle,
  TrendingUp,
  ShoppingCart,
  Building2,
  ArrowLeft,
  ArrowRight,
} from "lucide-react";
import { frontdeskApi } from "../../../../api/frontdeskApi";
import {
  Card,
  CardContent,
  CardDescription,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useBranches } from "@/hooks/useBranches";
import { exportData } from "@/utils/exportData";
import { toast } from "sonner";

// Type definitions for API responses
interface AnalyticsData {
  period: {
    start: string;
    end: string;
    month: string;
    year: string;
  };
  inventory: {
    totalStock: number;
    lowStockAlert: {
      count: number;
      products: Array<{
        _id: string;
        itemName: string;
        quantity: number;
        category: {
          _id: string;
          name: string;
        };
        vendor: {
          _id: string;
          name: string;
        };
      }>;
    };
    totalStockValue: number;
  };
  unpaidItems: {
    sales: {
      count: number;
      total: number;
    };
    invoices: {
      count: number;
      total: number;
    };
  };
  productDetails: {
    lowStockItems: unknown[];
    unpaidItems: unknown[];
    repairItems: unknown[];
    branches: unknown[];
  };
  salesOverview: {
    onlineSalesRep: number;
    walkInCustomers: number;
    referralSystem: number;
    engineeringSystem: number;
  };
  totalStockPurchased: number;
  stockLogs: Array<{
    _id: string;
    activity_type: string;
    activity_date: string;
    product_id: {
      _id: string;
      itemName: string;
    };
    created_by: {
      _id: string;
      firstName: string;
      lastName: string;
    };
    stock_before: Array<{
      branch: {
        _id: string;
        name: string;
      };
      quantity: number;
    }>;
    stock_after: Array<{
      branch: {
        _id: string;
        name: string;
      };
      quantity: number;
    }>;
  }>;
}

interface Product {
  _id: string;
  itemName: string;
  quantity: number;
  productImages: string[];
  category: {
    _id: string;
    name: string;
    description: string;
  };
  imeiSku: string[];
  costPrice: number;
  purchaseDescription: string;
  tax: number;
  profit: string;
  sellingPrice: number;
  sellingDescription: string;
  sellingTax: number;
  vendor: {
    _id: string;
    name: string;
    product: string;
    phone_number: string;
    email: string;
    type: string;
  };
  stockLocation: Array<{
    branch: {
      _id: string;
      name: string;
      address: string;
      state: string;
    };
    openingQuantity: number;
    closingQuantity: number;
  }>;
  createdBy: {
    _id: string;
    firstName: string;
    lastName: string;
    name: string;
    staffId: string;
  };
  createdAt: string;
  updatedAt: string;
}

interface ProductsResponse {
  products: Product[];
  totalCount: number;
  currentPage: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

const AccountingDashboard = () => {
  // Fetch all products for analytics calculation
  const { data: allProductsData, isLoading: allProductsLoading } = useQuery({
    queryKey: ["frontdesk-all-products"] as const,
    queryFn: async (): Promise<ProductsResponse> => {
      const response = await frontdeskApi.getProducts({
        page: 1,
        limit: 1000,
      });
      return response.data as ProductsResponse;
    },
  } as UseQueryOptions<ProductsResponse, Error>);

  // Calculate analytics from all products
  const analyticsData = useMemo(() => {
    if (!allProductsData?.products) return null;

    const allProducts = allProductsData.products;

    const totalStock = allProducts.reduce((sum, product) => {
      const productQuantity =
        product.stockLocation?.reduce(
          (stockSum, location) => stockSum + location.closingQuantity,
          0
        ) || 0;
      return sum + productQuantity;
    }, 0);

    const totalInventoryValue = allProducts.reduce((sum, product) => {
      const productQuantity =
        product.stockLocation?.reduce(
          (stockSum, location) => stockSum + location.closingQuantity,
          0
        ) || 0;
      return sum + product.costPrice * productQuantity;
    }, 0);

    const lowStockItems = allProducts.filter((product) => {
      const productQuantity =
        product.stockLocation?.reduce(
          (stockSum, location) => stockSum + location.closingQuantity,
          0
        ) || 0;
      return productQuantity <= 5 && productQuantity > 0;
    });

    return {
      period: {
        start: new Date().toISOString().split("T")[0],
        end: new Date().toISOString().split("T")[0],
        month: new Date().toLocaleDateString("en-US", { month: "long" }),
        year: new Date().getFullYear().toString(),
      },
      inventory: {
        totalStock: totalStock,
        totalStockValue: totalInventoryValue,
        lowStockAlert: {
          count: lowStockItems.length,
          products: lowStockItems.map((product) => ({
            _id: product._id,
            itemName: product.itemName,
            quantity:
              product.stockLocation?.reduce(
                (sum, location) => sum + location.closingQuantity,
                0
              ) || 0,
            category: product.category,
            vendor: product.vendor,
          })),
        },
      },
      unpaidItems: {
        sales: { count: 0, total: 0 },
        invoices: { count: 0, total: 0 },
      },
      productDetails: {
        lowStockItems: lowStockItems,
        unpaidItems: [],
        repairItems: [],
        branches: [],
      },
      salesOverview: {
        onlineSalesRep: 0,
        walkInCustomers: 0,
        referralSystem: 0,
        engineeringSystem: 0,
      },
      totalStockPurchased: 0,
      stockLogs: [],
    } as AnalyticsData;
  }, [allProductsData]);

  // Fetch paginated products for the table
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedBranchId, setSelectedBranchId] = useState<string | undefined>(
    undefined
  );

  // Fetch branches for filter
  const { branches, loading: branchesLoading } = useBranches({
    status: "Active",
    limit: 100,
  });

  const {
    data: productsData,
    isLoading: productsLoading,
    error: productsError,
  } = useQuery({
    queryKey: ["frontdesk-products", currentPage, selectedBranchId] as const,
    queryFn: async (): Promise<ProductsResponse> => {
      const response = await frontdeskApi.getProducts({
        page: currentPage,
        limit: 10,
        branch: selectedBranchId,
      });
      return response.data as ProductsResponse;
    },
  } as UseQueryOptions<ProductsResponse, Error>);

  const products = productsData?.products || [];
  const totalPages = productsData?.totalPages || 1;

  const getAvailabilityStatus = (quantity: number) => {
    if (quantity <= 0)
      return { status: "Out of stock", variant: "destructive" as const };
    if (quantity <= 5)
      return { status: "Low stock", variant: "secondary" as const };
    return { status: "In stock", variant: "default" as const };
  };

  const getTotalQuantity = (product: Product) => {
    return (
      product.stockLocation?.reduce(
        (sum, location) => sum + location.closingQuantity,
        0
      ) || 0
    );
  };

  const getPrimaryBranch = (product: Product) => {
    return product.stockLocation?.[0]?.branch?.name || "Unknown";
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const handleDownloadProducts = () => {
    if (!allProductsData?.products || allProductsData.products.length === 0) {
      toast.info("No product data to export.");
      return;
    }

    try {
      const dataToExport = allProductsData.products.map((product) => {
        const totalQuantity = getTotalQuantity(product);
        const primaryBranch = getPrimaryBranch(product);
        const availability = getAvailabilityStatus(totalQuantity);

        return {
          "Product Name": product.itemName,
          "Cost Price": formatCurrency(product.costPrice),
          "Selling Price": formatCurrency(product.sellingPrice),
          Quantity: totalQuantity,
          Branch: primaryBranch,
          Availability: availability.status,
          Category: product.category?.name || "N/A",
          Vendor: product.vendor?.name || "N/A",
          "IMEI/SKU": product.imeiSku?.join(", ") || "N/A",
          "Created At": new Date(product.createdAt).toLocaleDateString(),
        };
      });

      exportData(dataToExport, {
        filename: `products-inventory-${
          new Date().toISOString().split("T")[0]
        }`,
        format: "csv",
      });

      toast.success("Products data exported successfully!");
    } catch (error) {
      console.error("Error exporting products:", error);
      toast.error("Failed to export products data.");
    }
  };

  const handleBranchFilterChange = (branchId: string) => {
    setSelectedBranchId(branchId === "all" ? undefined : branchId);
    setCurrentPage(1); // Reset to first page when filter changes
  };

  const loading = allProductsLoading || productsLoading;

  if (productsError) {
    return (
      <div className="space-y-6 pb-8 p-4 lg:p-8">
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>
            {productsError instanceof Error
              ? productsError.message
              : "Failed to load inventory data"}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8 p-4 lg:p-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
            Inventory Management
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Monitor stock levels, product availability, and inventory value
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <Button
            asChild
            className="bg-[#E866B7] hover:bg-[#D840A3] text-white"
          >
            <Link href="/dashboard/front-desk/sales">
              <Plus className="w-4 h-4 mr-2" />
              New Receipt
            </Link>
          </Button>
          <Button variant="outline" className="gap-2">
            <Download className="h-4 w-4" />
            Download Report
          </Button>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Total Stock */}
        <Card className="bg-gradient-to-br from-blue-500 to-cyan-500 border-0">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-white/90 mb-1">
                  Total Stock
                </p>
                {loading ? (
                  <Skeleton className="h-8 w-24 bg-card/20" />
                ) : (
                  <p className="text-2xl font-bold text-white">
                    {analyticsData?.inventory?.totalStock || 0}
                  </p>
                )}
                <p className="text-xs text-white/70 mt-1">Total items</p>
              </div>
              <div className="w-12 h-12 bg-card/20 rounded-lg flex items-center justify-center">
                <Package className="w-6 h-6 text-white" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Inventory Value */}
        <Card className="bg-gradient-to-br from-emerald-500 to-green-500 border-0">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-white/90 mb-1">
                  Inventory Value
                </p>
                {loading ? (
                  <Skeleton className="h-8 w-32 bg-card/20" />
                ) : (
                  <p className="text-2xl font-bold text-white">
                    {formatCurrency(
                      analyticsData?.inventory?.totalStockValue || 0
                    )}
                  </p>
                )}
                <p className="text-xs text-white/70 mt-1">Total worth</p>
              </div>
              <div className="w-12 h-12 bg-card/20 rounded-lg flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-white" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Low Stock Alert */}
        <Card className="bg-gradient-to-br from-amber-500 to-orange-500 border-0">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-white/90 mb-1">
                  Low Stock Alert
                </p>
                {loading ? (
                  <Skeleton className="h-8 w-16 bg-card/20" />
                ) : (
                  <p className="text-2xl font-bold text-white">
                    {analyticsData?.inventory?.lowStockAlert?.count || 0}
                  </p>
                )}
                <p className="text-xs text-white/70 mt-1">Items ≤ 5 pieces</p>
              </div>
              <div className="w-12 h-12 bg-card/20 rounded-lg flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-white" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Total Products */}
        <Card className="bg-gradient-to-br from-rose-500 to-pink-500 border-0">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-white/90 mb-1">
                  Total Products
                </p>
                {loading ? (
                  <Skeleton className="h-8 w-16 bg-card/20" />
                ) : (
                  <p className="text-2xl font-bold text-white">
                    {allProductsData?.products?.length || 0}
                  </p>
                )}
                <p className="text-xs text-white/70 mt-1">Unique items</p>
              </div>
              <div className="w-12 h-12 bg-card/20 rounded-lg flex items-center justify-center">
                <ShoppingCart className="w-6 h-6 text-white" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Products Table Section */}
      <Card>
        <CardContent className="p-0">
          {/* Table Header */}
          <div className="flex flex-col md:flex-row md:justify-between md:items-center p-6 border-b border-border gap-4">
            <div>
              <CardTitle className="text-xl font-semibold text-foreground">
                Products
              </CardTitle>
              <CardDescription className="mt-1">
                View and manage your product inventory
              </CardDescription>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <Button
                asChild
                className="bg-[#FBB906] hover:bg-yellow-500 text-white"
              >
                <Link href="/dashboard/front-desk/inventory/addproduct">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Product
                </Link>
              </Button>
              <div className="flex gap-3">
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" size="sm" className="gap-2">
                      <Filter className="w-4 h-4" />
                      Filters
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-64" align="end">
                    <div className="space-y-4">
                      <div>
                        <label className="text-sm font-medium text-foreground mb-2 block">
                          Filter by Branch
                        </label>
                        <Select
                          value={selectedBranchId || "all"}
                          onValueChange={handleBranchFilterChange}
                          disabled={branchesLoading}
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="All Branches" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">All Branches</SelectItem>
                            {branches.map((branch) => (
                              <SelectItem key={branch._id} value={branch._id}>
                                {branch.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </PopoverContent>
                </Popover>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleDownloadProducts}
                  disabled={loading || !allProductsData?.products?.length}
                >
                  <Download className="w-4 h-4 mr-2" />
                  Download all
                </Button>
              </div>
            </div>
          </div>

          {/* Products Table */}
          {loading ? (
            <div className="p-6 space-y-4">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="flex items-center gap-4">
                  <Skeleton className="h-12 w-12 rounded" />
                  <Skeleton className="h-4 flex-1" />
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-4 w-20" />
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="p-12 text-center">
              <Package className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground text-sm">No products found</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="px-6">Gadgets</TableHead>
                      <TableHead className="px-6">Cost Price</TableHead>
                      <TableHead className="px-6">Selling Price</TableHead>
                      <TableHead className="px-6">Pieces</TableHead>
                      <TableHead className="px-6">Branch</TableHead>
                      <TableHead className="px-6">Availability</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {products.map((product) => {
                      const totalQuantity = getTotalQuantity(product);
                      const availability = getAvailabilityStatus(totalQuantity);
                      const primaryBranch = getPrimaryBranch(product);

                      return (
                        <TableRow
                          key={product._id}
                          className="hover:bg-background cursor-pointer transition-colors"
                          onClick={() => {
                            window.location.href = `/dashboard/front-desk/inventory/inventory-details?id=${product._id}`;
                          }}
                        >
                          <TableCell className="px-6">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 bg-gradient-to-br from-blue-100 to-cyan-100 rounded-lg flex items-center justify-center">
                                <Package className="w-5 h-5 text-blue-600" />
                              </div>
                              <span className="text-sm font-medium text-foreground hover:text-blue-600 transition-colors">
                                {product.itemName}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="px-6">
                            <span className="text-sm text-foreground">
                              {formatCurrency(product.costPrice)}
                            </span>
                          </TableCell>
                          <TableCell className="px-6">
                            <span className="text-sm text-foreground">
                              {formatCurrency(product.sellingPrice)}
                            </span>
                          </TableCell>
                          <TableCell className="px-6">
                            <span
                              className={`text-sm font-medium ${
                                totalQuantity <= 0
                                  ? "text-red-600"
                                  : "text-foreground"
                              }`}
                            >
                              {totalQuantity} pieces
                            </span>
                          </TableCell>
                          <TableCell className="px-6">
                            <div className="flex items-center gap-2">
                              <Building2 className="w-4 h-4 text-muted-foreground" />
                              <span className="text-sm text-foreground">
                                {primaryBranch}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="px-6">
                            <Badge variant={availability.variant}>
                              {availability.status}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between px-6 py-4 border-t border-border gap-4">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setCurrentPage((prev) => Math.max(1, prev - 1))
                  }
                  disabled={currentPage === 1 || loading}
                  className="gap-2"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Previous
                </Button>
                <span className="text-sm text-muted-foreground text-center">
                  Page {currentPage} of {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setCurrentPage((prev) => Math.min(totalPages, prev + 1))
                  }
                  disabled={currentPage === totalPages || loading}
                  className="gap-2"
                >
                  Next
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AccountingDashboard;
