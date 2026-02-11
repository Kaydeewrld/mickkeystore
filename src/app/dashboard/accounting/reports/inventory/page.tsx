"use client";

import React, { useState, useMemo } from "react";
import {
  Calendar,
  Loader2,
  Package,
  AlertTriangle,
  DollarSign,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useInventorySalesAnalytics } from "../../../../../hooks/useInventorySalesAnalytics";
import { useReportsFilterStore } from "../../../../../stores/reports-filter-store";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface ProductDetail {
  _id: string;
  transaction_id: string;
  date: string;
  product_name: string;
  category: string;
  quantity: number;
  cost_price: number;
  selling_price: number;
  profit: number;
  stock_location: string;
}

interface LowStockProductFromAPI {
  _id: string;
  itemName: string;
  quantity: number;
  costPrice?: number;
  sellingPrice?: number;
  profit?: string | number;
  updatedAt?: string;
  createdAt?: string;
  category?: {
    _id: string;
    name: string;
  };
  stockLocation?: Array<{
    branch: string;
    openingQuantity?: number;
    closingQuantity?: number;
    _id?: string;
  }>;
}

export default function InventoryReportPage() {
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedProducts, setSelectedProducts] = useState<string[]>([]);
  const [isLowStockModalOpen, setIsLowStockModalOpen] = useState(false);
  const router = useRouter();
  const itemsPerPage = 10;

  // Get filters from Zustand store
  const { branch, year, month } = useReportsFilterStore();

  // Convert month name to number (1-12)
  const monthNumber = useMemo(() => {
    const monthIndex = [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ].indexOf(month);
    return monthIndex >= 0
      ? String(monthIndex + 1).padStart(2, "0")
      : undefined;
  }, [month]);

  const { data: inventorySalesData, loading: inventorySalesLoading } =
    useInventorySalesAnalytics({
      branch: branch === "All Branches" ? undefined : branch,
      month: monthNumber,
      year: year,
    });

  // Format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      minimumFractionDigits: 0,
    }).format(amount);
  };

  // Generate product details from inventory sales data
  const productDetails = useMemo(() => {
    if (!inventorySalesData?.inventory?.lowStockAlert?.products) {
      return [];
    }

    return inventorySalesData.inventory.lowStockAlert.products.map(
      (product: LowStockProductFromAPI, index: number): ProductDetail => ({
        _id: product._id,
        transaction_id: `PRD${String(index + 1).padStart(4, "0")}`,
        date:
          product.updatedAt || product.createdAt || new Date().toISOString(),
        product_name: product.itemName?.toUpperCase() || `Product ${index + 1}`,
        category: product.category?.name || "Uncategorized",
        quantity: product.quantity || 0,
        cost_price: product.costPrice || 0,
        selling_price: product.sellingPrice || 0,
        profit:
          typeof product.profit === "string"
            ? parseFloat(product.profit) || 0
            : product.profit || 0,
        stock_location: product.stockLocation?.[0]?.branch || "Unknown Branch",
      })
    );
  }, [inventorySalesData]);

  // Pagination
  const totalPages = Math.ceil(productDetails.length / itemsPerPage);
  const paginatedProducts = productDetails.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedProducts(paginatedProducts.map((p) => p._id));
    } else {
      setSelectedProducts([]);
    }
  };

  const handleSelectProduct = (productId: string, checked: boolean) => {
    if (checked) {
      setSelectedProducts([...selectedProducts, productId]);
    } else {
      setSelectedProducts(selectedProducts.filter((id) => id !== productId));
    }
  };

  const isAllSelected =
    paginatedProducts.length > 0 &&
    paginatedProducts.every((p) => selectedProducts.includes(p._id));

  return (
    <div className="space-y-6 pb-8">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Total Stock */}
        <Card className="bg-gradient-to-br from-blue-500 to-cyan-500 text-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-white/90 mb-1">Total Stock</p>
                {inventorySalesLoading ? (
                  <Skeleton className="h-8 w-24 bg-white/20" />
                ) : (
                  <p className="text-3xl font-bold">
                    {inventorySalesData?.inventory?.totalStock?.toLocaleString() ||
                      "0"}
                  </p>
                )}
              </div>
              <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
                <Package className="w-6 h-6 text-white" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Low Stock Alert */}
        <Card
          className="bg-gradient-to-br from-rose-500 to-pink-500 text-white cursor-pointer hover:opacity-90 transition-opacity"
          onClick={() => setIsLowStockModalOpen(true)}
        >
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-white/90 mb-1">Low Stock Alert</p>
                {inventorySalesLoading ? (
                  <Skeleton className="h-8 w-24 bg-white/20" />
                ) : (
                  <p className="text-3xl font-bold">
                    {inventorySalesData?.inventory?.lowStockAlert?.count || "0"}
                  </p>
                )}
              </div>
              <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-white" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Total Stock Value */}
        <Card className="bg-gradient-to-br from-emerald-500 to-green-500 text-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-white/90 mb-1">Total Stock Value</p>
                {inventorySalesLoading ? (
                  <Skeleton className="h-8 w-32 bg-white/20" />
                ) : (
                  <p className="text-2xl font-bold">
                    {formatCurrency(
                      inventorySalesData?.inventory?.totalStockValue || 0
                    )}
                  </p>
                )}
              </div>
              <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
                <DollarSign className="w-6 h-6 text-white" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Product Details Table */}
      <Card>
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-2xl font-bold text-foreground">
                Product Details
              </CardTitle>
              <CardDescription className="mt-1.5">
                View inventory and product transaction details
              </CardDescription>
            </div>
            {selectedProducts.length > 0 && (
              <Badge variant="secondary" className="text-sm">
                {selectedProducts.length} selected
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead className="w-12 px-6">
                    <Checkbox
                      checked={isAllSelected}
                      onCheckedChange={handleSelectAll}
                      aria-label="Select all"
                    />
                  </TableHead>
                  <TableHead className="px-6 font-semibold">
                    Transaction ID
                  </TableHead>
                  <TableHead className="px-6 font-semibold">Date</TableHead>
                  <TableHead className="px-6 font-semibold">
                    Product Name
                  </TableHead>
                  <TableHead className="px-6 font-semibold">Category</TableHead>
                  <TableHead className="px-6 font-semibold text-right">
                    Quantity
                  </TableHead>
                  <TableHead className="px-6 font-semibold text-right">
                    Cost Price
                  </TableHead>
                  <TableHead className="px-6 font-semibold text-right">
                    Selling Price
                  </TableHead>
                  <TableHead className="px-6 font-semibold text-right">
                    Profit
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {inventorySalesLoading ? (
                  <TableRow>
                    <TableCell colSpan={9} className="px-6 py-16 text-center">
                      <div className="flex flex-col items-center justify-center gap-3">
                        <Loader2 className="w-8 h-8 animate-spin text-primary" />
                        <span className="text-sm text-muted-foreground font-medium">
                          Loading product details...
                        </span>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : paginatedProducts && paginatedProducts.length > 0 ? (
                  paginatedProducts.map((product) => (
                 
                    <TableRow
                      key={product._id}
                      className="hover:bg-muted/50 transition-colors"
                      onClick={()=> router.push(`/dashboard/accounting/inventory/inventory-details?id=${product._id}`)}
                    >
                      <TableCell className="w-12 px-6">
                        <Checkbox
                          checked={selectedProducts.includes(product._id)}
                          onCheckedChange={(checked) =>
                            handleSelectProduct(product._id, checked as boolean)
                          }
                          aria-label={`Select ${product.product_name}`}
                        />
                      </TableCell>
                      <TableCell className="px-6">
                        <span className="text-sm font-medium text-blue-600 dark:text-blue-400">
                          {product.transaction_id}
                        </span>
                      </TableCell>
                      <TableCell className="px-6">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-muted-foreground" />
                          <span className="text-sm text-foreground">
                            {new Date(product.date).toLocaleDateString(
                              "en-US",
                              {
                                year: "numeric",
                                month: "short",
                                day: "numeric",
                              }
                            )}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="px-6">
                        <span className="text-sm font-medium text-foreground">
                          {product.product_name}
                        </span>
                      </TableCell>
                      <TableCell className="px-6">
                        <Badge variant="outline" className="text-xs">
                          {product.category}
                        </Badge>
                      </TableCell>
                      <TableCell className="px-6 text-right">
                        <span
                          className={`text-sm font-semibold ${
                            product.quantity === 0
                              ? "text-red-600 dark:text-red-400"
                              : product.quantity < 5
                              ? "text-orange-600 dark:text-orange-400"
                              : "text-green-600 dark:text-green-400"
                          }`}
                        >
                          {product.quantity}
                        </span>
                      </TableCell>
                      <TableCell className="px-6 text-right">
                        <span className="text-sm font-semibold text-foreground">
                          {formatCurrency(product.cost_price)}
                        </span>
                      </TableCell>
                      <TableCell className="px-6 text-right">
                        <span className="text-sm font-semibold text-blue-600 dark:text-blue-400">
                          {formatCurrency(product.selling_price)}
                        </span>
                      </TableCell>
                      <TableCell className="px-6 text-right">
                        <span className="text-sm font-semibold text-green-600 dark:text-green-400">
                          {formatCurrency(product.profit)}
                        </span>
                      </TableCell>
                    </TableRow>

                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={9} className="px-6 py-16 text-center">
                      <div className="flex flex-col items-center justify-center gap-3">
                        <Package className="w-16 h-16 text-muted-foreground/30" />
                        <span className="text-sm text-muted-foreground font-medium">
                          No product details found
                        </span>
                        <span className="text-xs text-muted-foreground/70">
                          Try adjusting your filters or check back later
                        </span>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          {productDetails.length > 0 && (
            <div className="border-t border-border bg-muted/30 px-6 py-4 flex items-center justify-between">
              <div className="text-sm text-muted-foreground">
                Showing {(currentPage - 1) * itemsPerPage + 1} to{" "}
                {Math.min(currentPage * itemsPerPage, productDetails.length)} of{" "}
                {productDetails.length} products
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setCurrentPage((prev) => Math.max(1, prev - 1))
                  }
                  disabled={currentPage === 1}
                >
                  Previous
                </Button>
                <span className="text-sm text-muted-foreground px-3">
                  Page {currentPage} of {totalPages || 1}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setCurrentPage((prev) => Math.min(totalPages, prev + 1))
                  }
                  disabled={currentPage >= totalPages}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Low Stock Products Modal */}
      <Dialog open={isLowStockModalOpen} onOpenChange={setIsLowStockModalOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold flex items-center gap-2">
              <AlertTriangle className="w-6 h-6 text-rose-500" />
              Low Stock Products
            </DialogTitle>
            <DialogDescription>
              {inventorySalesData?.inventory?.lowStockAlert?.count || 0} product
              {inventorySalesData?.inventory?.lowStockAlert?.count !== 1
                ? "s"
                : ""}{" "}
              with low stock levels
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto mt-4 pr-2">
            {inventorySalesLoading ? (
              <div className="flex flex-col items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-primary mb-4" />
                <span className="text-sm text-muted-foreground">
                  Loading products...
                </span>
              </div>
            ) : inventorySalesData?.inventory?.lowStockAlert?.products &&
              inventorySalesData.inventory.lowStockAlert.products.length > 0 ? (
              <div className="space-y-4">
                {inventorySalesData.inventory.lowStockAlert.products.map(
                  (product: LowStockProductFromAPI) => (
                    <div
                      key={product._id}
                      className="border rounded-lg p-4 hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold uppercase text-base mb-2 truncate">
                            {product.itemName}
                          </h3>
                          <div className="space-y-2 text-sm">
                            <div className="flex items-center gap-2">
                              <span className="text-muted-foreground">
                                Category:
                              </span>
                              <Badge variant="outline" className="text-xs">
                                {product.category?.name || "Uncategorized"}
                              </Badge>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-muted-foreground">
                                Quantity:
                              </span>
                              <span
                                className={`font-semibold ${
                                  product.quantity === 0
                                    ? "text-red-600 dark:text-red-400"
                                    : "text-orange-600 dark:text-orange-400"
                                }`}
                              >
                                {product.quantity}
                              </span>
                            </div>
                            <div className="grid grid-cols-2 gap-4 mt-3 pt-3 border-t">
                              <div>
                                <span className="text-muted-foreground text-xs">
                                  Cost Price
                                </span>
                                <p className="font-medium">
                                  {formatCurrency(product.costPrice || 0)}
                                </p>
                              </div>
                              <div>
                                <span className="text-muted-foreground text-xs">
                                  Selling Price
                                </span>
                                <p className="font-medium text-blue-600 dark:text-blue-400">
                                  {formatCurrency(product.sellingPrice || 0)}
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12">
                <Package className="w-16 h-16 text-muted-foreground/30 mb-4" />
                <span className="text-sm text-muted-foreground font-medium">
                  No low stock products found
                </span>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
