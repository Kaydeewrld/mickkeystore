"use client";

import Link from "next/link";
import React, { useState, useEffect, useMemo } from "react";
import {
  Search,
  Download,
  Filter,
  Plus,
  Loader2,
  AlertCircle,
  TrendingUp,
  Package,
  ShoppingCart,
  AlertTriangle,
  DollarSign,
  BarChart3,
  ArrowRight,
  ArrowLeft,
  XCircle,
  CheckCircle2,
  ArrowRightLeft,
  Building2,
  Badge,
  Clock,
} from "lucide-react";
import {
  useProducts,
  useInventoryAnalytics,
  useInventoryUtils,
} from "../../../../hooks/useInventory";
import { branchesApi } from "../../../../api/branchesApi";
import ProtectedRoute from "../../../../components/ProtectedRoute";
import { Card, CardContent, CardDescription, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
} from "@/components/ui/chart";
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { exportData } from "@/utils/exportData";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { formatDate, useTransferOperations, useTransferRequests } from "../../super-admin/hooks";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { cn } from "@/lib/utils";

const AccountingInventoryPage = () => {
  const [selectedLocation, setSelectedLocation] = useState("All Branches");
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [branches, setBranches] = useState<{ _id: string; name: string }[]>([]);
  const [branchesLoading, setBranchesLoading] = useState(false);

   // Transfer Requests
  const [transferPage, setTransferPage] = useState(1);
  const [selectedTransferStatus, setSelectedTransferStatus] = useState<
    "Pending" | "Approved" | "Rejected" | "Completed" | undefined
  >(undefined);
  const [approveDialogOpen, setApproveDialogOpen] = useState(false);
  const [selectedTransferId, setSelectedTransferId] = useState<string | null>(
    null
  );
  const [approveAction, setApproveAction] = useState<"Approved" | "Rejected">(
    "Approved"
  );

  // Utility functions
  const { formatPrice, getStockStatus, getTotalQuantity } = useInventoryUtils();

  // Fetch branches
  useEffect(() => {
    const fetchBranches = async () => {
      try {
        setBranchesLoading(true);
        const response = await branchesApi.getBranches();
        if (response.data && response.data.branches) {
          setBranches(response.data.branches);
        }
      } catch (error) {
        console.error("Error fetching branches:", error);
      } finally {
        setBranchesLoading(false);
      }
    };

    fetchBranches();
  }, []);

  // Fetch products with filtering
  const {
    products,
    loading: productsLoading,
    error: productsError,
    pagination,
  } = useProducts({
    branch: selectedLocation !== "All Branches" ? selectedLocation : undefined,
    search: searchTerm || undefined,
    page: currentPage,
    limit: 10,
  });

  const {
    transfers,
    loading: transfersLoading,
    error: transfersError,
    refetch: refetchTransfers,
  } = useTransferRequests({
    page: transferPage,
    limit: 10,
    status: selectedTransferStatus,
  });

    const { approveTransfer, loading: approveLoading } = useTransferOperations();

  const handleApproveTransfer = async () => {
    if (!selectedTransferId) return;

    try {
      await approveTransfer(selectedTransferId, {
        request_status: approveAction,
      });
      toast.success(
        `Transfer request ${approveAction.toLowerCase()} successfully!`
      );
      setApproveDialogOpen(false);
      setSelectedTransferId(null);
      refetchTransfers();
    } catch (error: any) {
      toast.error(error.response.data.error || `Failed to ${approveAction.toLowerCase()} transfer request`);
    }
  };

  const openApproveDialog = (
    transferId: string,
    action: "Approved" | "Rejected"
  ) => {
    setSelectedTransferId(transferId);
    setApproveAction(action);
    setApproveDialogOpen(true);
  };

    const getStatusBadge = (status: string) => {
    const statusConfig = {
      Pending: { variant: "secondary" as const, icon: Clock, label: "Pending" },
      Approved: {
        variant: "default" as const,
        icon: CheckCircle2,
        label: "Approved",
      },
      Rejected: {
        variant: "destructive" as const,
        icon: XCircle,
        label: "Rejected",
      },
      Completed: {
        variant: "default" as const,
        icon: CheckCircle2,
        label: "Completed",
      },
    };

    const config =
      statusConfig[status as keyof typeof statusConfig] || statusConfig.Pending;
    const Icon = config.icon;

    return (
      <Badge className={cn("flex items-center gap-1", config.variant)}>
        <Icon className="w-3 h-3" />
        {config.label}
      </Badge>
    );
  };


  // Fetch inventory analytics
  const {
    analytics,
    loading: analyticsLoading,
    error: analyticsError,
  } = useInventoryAnalytics({
    branch: selectedLocation !== "All Branches" ? selectedLocation : undefined,
  });

  // Handle search
  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1);
  };

  // Handle location change
  const handleLocationChange = (location: string) => {
    setSelectedLocation(location);
    setCurrentPage(1);
  };

  // Handle pagination
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  // Prepare layered pie chart data - Outer ring (Sales)
  // Outer ring: 75% filled starting at 7 o'clock (210 degrees)
  const outerRingData = useMemo(() => {
    if (!analytics) return [];
    const totalSales =
      analytics.salesOverview.onlineSalesRep +
      analytics.salesOverview.walkInCustomers +
      analytics.salesOverview.referralSystem +
      analytics.salesOverview.engineeringSystem;

    if (totalSales === 0) return [];

    // 75% filled, 25% empty
    return [
      {
        name: "Sales",
        value: 75,
        color: "#d97706", // Burnt orange/terracotta
      },
      {
        name: "Empty",
        value: 25,
        color: "#e5e7eb", // Light gray
      },
    ];
  }, [analytics]);

  // Inner ring data - 67% filled starting at 1 o'clock (30 degrees)
  const innerRingData = useMemo(() => {
    if (!analytics) return [];
    const totalStock = analytics.inventory.totalStock;

    if (totalStock === 0) return [];

    // 67% filled, 33% empty
    return [
      {
        name: "Stock",
        value: 67,
        color: "#14b8a6", // Teal/cyan
      },
      {
        name: "Empty",
        value: 33,
        color: "#e5e7eb", // Light gray
      },
    ];
  }, [analytics]);

  const layeredChartConfig = {
    Sales: { label: "Sales", color: "#d97706" },
    Stock: { label: "Stock", color: "#14b8a6" },
    Empty: { label: "Empty", color: "#e5e7eb" },
  };

  // Prepare stock status data for bar chart using inventory analytics data
  const stockStatusData = useMemo(() => {
    if (!analytics?.inventory?.lowStockAlert?.products) return [];

    const lowStockProducts = analytics.inventory.lowStockAlert.products;
    const totalStock = analytics.inventory.totalStock; // Total products with physical stock

    // Count products by stock status
    const outOfStock = lowStockProducts.filter((p) => p.quantity === 0).length;
    const lowStock = lowStockProducts.filter((p) => p.quantity > 0).length;
    // In Stock = total products with stock minus those in low stock alert
    const inStock = Math.max(
      0,
      totalStock - analytics.inventory.lowStockAlert.count
    );

    return [
      { name: "In Stock", value: inStock, color: "#10b981" },
      { name: "Low Stock", value: lowStock, color: "#f59e0b" },
      { name: "Out of Stock", value: outOfStock, color: "#ef4444" },
    ];
  }, [analytics]);

  const stockChartConfig = {
    "In Stock": { label: "In Stock", color: "#10b981" },
    "Low Stock": { label: "Low Stock", color: "#f59e0b" },
    "Out of Stock": { label: "Out of Stock", color: "#ef4444" },
  };

  // Handle export
  const handleExport = () => {
    try {
      const dataToExport: Array<Record<string, string | number>> = [];

      // Export Products
      if (products && products.length > 0) {
        products.forEach((product) => {
          const totalQuantity = getTotalQuantity(product);
          const stockStatus = getStockStatus(product);

          dataToExport.push({
            "Product Name": product.itemName,
            "IMEI/SKU": Array.isArray(product.imeiSku)
              ? product.imeiSku.join(", ")
              : product.imeiSku || "N/A",
            "Cost Price": formatPrice(product.costPrice),
            "Selling Price": formatPrice(product.sellingPrice),
            Stock: totalQuantity,
            "Stock Status": stockStatus.status,
            Category: product.category?.name || "N/A",
            Branch:
              selectedLocation !== "All Branches"
                ? selectedLocation
                : "All Branches",
          });
        });
      }

      // Export Analytics Summary (if available)
      if (analytics) {
        dataToExport.push({
          "Product Name": "=== ANALYTICS SUMMARY ===",
          "IMEI/SKU": "",
          "Cost Price": "",
          "Selling Price": "",
          Stock: "",
          "Stock Status": "",
          Category: "",
          Branch: "",
        });
        dataToExport.push({
          "Product Name": "Total Stock",
          "IMEI/SKU": analytics.inventory.totalStock.toString(),
          "Cost Price": "",
          "Selling Price": "",
          Stock: "",
          "Stock Status": "",
          Category: "",
          Branch: "",
        });
        dataToExport.push({
          "Product Name": "Total Stock Value",
          "IMEI/SKU": formatPrice(analytics.inventory.totalStockValue),
          "Cost Price": "",
          "Selling Price": "",
          Stock: "",
          "Stock Status": "",
          Category: "",
          Branch: "",
        });
        dataToExport.push({
          "Product Name": "Low Stock Alert",
          "IMEI/SKU": analytics.inventory.lowStockAlert.count.toString(),
          "Cost Price": "",
          "Selling Price": "",
          Stock: "",
          "Stock Status": "",
          Category: "",
          Branch: "",
        });
      }

      if (dataToExport.length === 0) {
        toast.info("No inventory data available to export.");
        return;
      }

      exportData(dataToExport, {
        filename: `inventory-report-${
          selectedLocation !== "All Branches"
            ? selectedLocation.replace(/\s+/g, "-")
            : "all-branches"
        }-${new Date().toISOString().split("T")[0]}`,
        format: "csv",
      });

      toast.success("Inventory data exported successfully!");
    } catch (error) {
      console.error("Error exporting inventory data:", error);
      toast.error("Failed to export inventory data.");
    }
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
            Inventory Management
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Track and manage your inventory across all branches
          </p>
        </div>
      </div>

      {/* Filters Section */}

      <div className="flex justify-end items-center flex-wrap gap-4">
        <Link href="/dashboard/accounting/inventory/add-product">
          <Button className="w-full lg:w-auto bg-[#FBB906] hover:bg-yellow-500">
            <Plus className="w-4 h-4 mr-2" />
            Add Product
          </Button>
        </Link>
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={handleExport}>
            <Download className="w-4 h-4 mr-2" />
            Export Report
          </Button>
        </div>
      </div>

      {/* Key Metrics Cards - Colorful */}
      {analyticsLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      ) : analyticsError ? (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-red-500" />
              <div>
                <p className="text-red-800 font-medium">
                  Error Loading Analytics
                </p>
                <p className="text-red-600 text-sm">{analyticsError}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : analytics ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Total Sales */}
          <Link href="/dashboard/accounting/reports/inventory">
            <Card className="border-0 shadow-lg bg-gradient-to-br from-blue-500 to-cyan-600">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                    <ShoppingCart className="w-5 h-5 text-white" />
                  </div>
                  <span className="text-xs font-medium text-white/80 uppercase tracking-wide">
                    Total Sales
                  </span>
                </div>
                <div className="space-y-2">
                  <p className="text-2xl font-bold text-white">
                    {formatPrice(
                      analytics.unpaidItems.sales.total +
                        analytics.unpaidItems.invoices.total
                    )}{" "}
                  </p>
                  <div className="flex items-center gap-1 text-xs text-white/90">
                    <TrendingUp className="w-3 h-3" />
                    <span>Last 7 days</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>

          {/* Total Products */}
          <Link href="/dashboard/accounting/reports/inventory">
            <Card className="border-0 shadow-lg bg-gradient-to-br from-emerald-500 to-green-600">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                    <Package className="w-5 h-5 text-white" />
                  </div>
                  <span className="text-xs font-medium text-white/80 uppercase tracking-wide">
                    Total Products
                  </span>
                </div>
                <div className="space-y-2">
                  <p className="text-2xl font-bold text-white">
                    {analytics.inventory.totalStock}
                  </p>
                  <p className="text-xs text-white/90">
                    {formatPrice(analytics.inventory.totalStockValue)} TIC
                  </p>
                </div>
              </CardContent>
            </Card>
          </Link>
          {/* Low Stock Alert */}
          <Link href="/dashboard/accounting/reports/inventory">
            <Card className="border-0 shadow-lg bg-gradient-to-br from-amber-500 to-orange-600">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                    <AlertTriangle className="w-5 h-5 text-white" />
                  </div>
                  <span className="text-xs font-medium text-white/80 uppercase tracking-wide">
                    Low Stock
                  </span>
                </div>
                <div className="space-y-2">
                  <p className="text-2xl font-bold text-white">
                    {analytics.inventory.lowStockAlert.count}
                  </p>
                  <p className="text-xs text-white/90">Items need attention</p>
                </div>
              </CardContent>
            </Card>
          </Link>
          {/* Total Stock Value */}
          <Link href="/dashboard/accounting/reports/inventory">
            <Card className="border-0 shadow-lg bg-gradient-to-br from-purple-500 to-indigo-600">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                    <DollarSign className="w-5 h-5 text-white" />
                  </div>
                  <span className="text-xs font-medium text-white/80 uppercase tracking-wide">
                    Stock Value
                  </span>
                </div>
                <div className="space-y-2">
                  <p className="text-2xl font-bold text-white">
                    {formatPrice(analytics.inventory.totalStockValue)}
                  </p>
                  <p className="text-xs text-white/90">Total inventory cost</p>
                </div>
              </CardContent>
            </Card>
          </Link>
        </div>
      ) : null}

      {/* Charts Section */}
      {analytics && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Sales Overview Pie Chart */}
          <Card>
            <CardContent className="p-6">
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-foreground mb-1">
                  Sales Overview
                </h3>
                <p className="text-sm text-muted-foreground">
                  Distribution by sales channel
                </p>
              </div>
              <div className="h-80">
                {outerRingData.length > 0 && innerRingData.length > 0 ? (
                  <ChartContainer
                    config={layeredChartConfig}
                    className="h-full w-full"
                  >
                    <PieChart>
                      {/* Outer Ring - Sales (starts at 7 o'clock = 210°, fills 75% = 270°) */}
                      <Pie
                        data={outerRingData}
                        cx="50%"
                        cy="50%"
                        outerRadius={110}
                        innerRadius={80}
                        startAngle={210}
                        dataKey="value"
                        stroke="none"
                        paddingAngle={0}
                      >
                        {outerRingData.map((entry, index) => (
                          <Cell key={`outer-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      {/* Inner Ring - Stock (starts at 1 o'clock = 30°, fills 67% = 241.2°) */}
                      <Pie
                        data={innerRingData}
                        cx="50%"
                        cy="50%"
                        outerRadius={70}
                        innerRadius={40}
                        startAngle={30}
                        dataKey="value"
                        stroke="none"
                        paddingAngle={0}
                      >
                        {innerRingData.map((entry, index) => (
                          <Cell key={`inner-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <ChartTooltip
                        content={<ChartTooltipContent />}
                        formatter={(value: unknown) => [
                          `${Number(value)}%`,
                          "Percentage",
                        ]}
                      />
                    </PieChart>
                  </ChartContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-muted-foreground">
                    <div className="text-center">
                      <BarChart3 className="w-12 h-12 mx-auto mb-4 text-muted-foreground/30" />
                      <p className="text-sm">No sales data available</p>
                    </div>
                  </div>
                )}
              </div>
              {outerRingData.length > 0 && innerRingData.length > 0 && (
                <div className="flex flex-wrap justify-center gap-6 mt-4">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-4 h-4 rounded-full"
                      style={{ backgroundColor: "#d97706" }}
                    />
                    <span className="text-sm text-muted-foreground">
                      Sales (Outer)
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div
                      className="w-4 h-4 rounded-full"
                      style={{ backgroundColor: "#14b8a6" }}
                    />
                    <span className="text-sm text-muted-foreground">
                      Stock (Inner)
                    </span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Stock Status Bar Chart */}
          <Card>
            <CardContent className="p-6">
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-foreground mb-1">
                  Stock Status
                </h3>
                <p className="text-sm text-muted-foreground">
                  Current inventory distribution
                </p>
              </div>
              <div className="h-80">
                {stockStatusData.length > 0 ? (
                  <ChartContainer
                    config={stockChartConfig}
                    className="h-full w-full"
                  >
                    <BarChart data={stockStatusData}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        className="stroke-border"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="name"
                        axisLine={false}
                        tickLine={false}
                        tick={{
                          fontSize: 12,
                          fill: "hsl(var(--muted-foreground))",
                        }}
                      />
                      <YAxis
                        axisLine={false}
                        tickLine={false}
                        tick={{
                          fontSize: 12,
                          fill: "hsl(var(--muted-foreground))",
                        }}
                      />
                      <ChartTooltip
                        content={<ChartTooltipContent />}
                        cursor={{ fill: "hsl(var(--muted))", opacity: 0.5 }}
                      />
                      <ChartLegend />
                      <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                        {stockStatusData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ChartContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-muted-foreground">
                    <div className="text-center">
                      <Package className="w-12 h-12 mx-auto mb-4 text-muted-foreground/30" />
                      <p className="text-sm">No stock data available</p>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filters Section */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <Input
                type="text"
                placeholder="Search products..."
                value={searchTerm}
                onChange={handleSearch}
                className="pl-10"
              />
            </div>
            <Select
              value={selectedLocation}
              onValueChange={handleLocationChange}
              disabled={branchesLoading}
            >
              <SelectTrigger className="w-full lg:w-[200px]">
                <SelectValue placeholder="All Branches" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All Branches">All Branches</SelectItem>
                {branches.map((branch) => (
                  <SelectItem key={branch._id} value={branch._id}>
                    {branch.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Link href="/dashboard/accounting/inventory/add-product">
              <Button className="w-full lg:w-auto bg-[#FBB906] hover:bg-yellow-500">
                <Plus className="w-4 h-4 mr-2" />
                Add Product
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
      {/* Products Table */}
      <Card>
        <CardContent className="p-0">
          <div className="p-6 border-b border-border">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div>
                <h3 className="text-lg font-semibold text-foreground mb-1">
                  Products
                </h3>
                <p className="text-sm text-muted-foreground">
                  {pagination.total_items > 0
                    ? `${pagination.total_items} total products`
                    : "No products found"}
                </p>
              </div>
              <div className="flex items-center gap-3">
                {/* <Button variant="outline" size="sm">
                  <Filter className="w-4 h-4 mr-2" />
                  Filters
                </Button> */}
                <Button variant="outline" size="sm" onClick={handleExport}>
                  Download all
                </Button>
              </div>
            </div>
          </div>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted">
                  <TableHead className="text-xs font-semibold text-muted-foreground uppercase px-6">
                    Product
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-muted-foreground uppercase px-6">
                    Cost Price
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-muted-foreground uppercase px-6">
                    Selling Price
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-muted-foreground uppercase px-6">
                    Stock
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-muted-foreground uppercase px-6">
                    Category
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-muted-foreground uppercase px-6">
                    Status
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {productsLoading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-32 px-6">
                      <div className="flex items-center justify-center">
                        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground mr-2" />
                        <span className="text-muted-foreground">
                          Loading products...
                        </span>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : productsError ? (
                  <TableRow>
                    <TableCell
                      colSpan={6}
                      className="h-32 px-6 text-center text-red-600"
                    >
                      Error: {productsError}
                    </TableCell>
                  </TableRow>
                ) : products.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-32 px-6 text-center">
                      <div className="flex flex-col items-center justify-center">
                        <Package className="w-12 h-12 text-muted-foreground/30 mb-2" />
                        <p className="text-muted-foreground font-medium">
                          {searchTerm
                            ? `No products found for "${searchTerm}"`
                            : "No products available"}
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  products.map((product) => {
                    const stockStatus = getStockStatus(product);
                    const totalQuantity = getTotalQuantity(product);

                    return (
                      <TableRow
                        key={product._id}
                        className="hover:bg-muted/50 transition-colors"
                      >
                        <TableCell className="px-6">
                          <Link
                            href={`/dashboard/accounting/inventory/inventory-details?id=${product._id}`}
                            className="group"
                          >
                            <div>
                              <span className="text-sm uppercase font-medium text-blue-600 dark:text-blue-400 group-hover:text-blue-800 dark:group-hover:text-blue-300 transition-colors">
                                {product.itemName}
                              </span>
                              <p className="text-xs text-muted-foreground mt-1">
                                {product.imeiSku?.join(", ") || product.productUnits.map((productUnit) => productUnit.imei).join(", ") || "N/A"}
                              </p>
                            </div>
                          </Link>
                        </TableCell>
                        <TableCell className="px-6 text-sm text-foreground">
                          {formatPrice(product.costPrice)}
                        </TableCell>
                        <TableCell className="px-6 text-sm text-foreground">
                          {formatPrice(product.sellingPrice)}
                        </TableCell>
                        <TableCell className="px-6">
                          <span
                            className={`text-sm font-medium ${
                              totalQuantity === 0
                                ? "text-red-600 dark:text-red-400"
                                : totalQuantity < 5
                                ? "text-yellow-600 dark:text-yellow-400"
                                : "text-emerald-600 dark:text-emerald-400"
                            }`}
                          >
                            {totalQuantity}{" "}
                            {totalQuantity === 1 ? "piece" : "pieces"}
                          </span>
                        </TableCell>
                        <TableCell className="px-6 text-sm text-foreground capitalize">
                          {product.category?.name || "N/A"}
                        </TableCell>
                        <TableCell className="px-6">
                          <span
                            className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                              stockStatus.status === "In Stock"
                                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400"
                                : stockStatus.status === "Low Stock"
                                ? "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400"
                                : "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-400"
                            }`}
                          >
                            {stockStatus.status}
                          </span>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          {pagination.total_pages > 1 && (
            <div className="border-t border-border bg-muted px-6 py-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <span className="text-sm text-muted-foreground text-center sm:text-left">
                  Page {pagination.current_page} of {pagination.total_pages}
                  {pagination.total_items > 0 &&
                    ` (${pagination.total_items} items)`}
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === pagination.total_pages}
                  >
                    Next
                  </Button>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

        {/* Transfer Requests Section */}
      <Card>
        <CardContent className="p-0">
          {/* Table Header */}
          <div className="flex flex-col md:flex-row md:justify-between md:items-center p-6 border-b border-border gap-4">
            <div>
              <CardTitle className="text-xl font-semibold text-foreground flex items-center gap-2">
                <ArrowRightLeft className="w-5 h-5" />
                Transfer Requests
              </CardTitle>
              <CardDescription className="mt-1">
                Manage product transfer requests between branches
              </CardDescription>
            </div>
            <div className="flex items-center gap-3">
              <Select
                value={selectedTransferStatus || "all"}
                onValueChange={(value) => {
                  setSelectedTransferStatus(
                    value === "all"
                      ? undefined
                      : (value as
                          | "Pending"
                          | "Approved"
                          | "Rejected"
                          | "Completed")
                  );
                  setTransferPage(1);
                }}
              >
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="Pending">Pending</SelectItem>
                  <SelectItem value="Approved">Approved</SelectItem>
                  <SelectItem value="Rejected">Rejected</SelectItem>
                  <SelectItem value="Completed">Completed</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Transfer Requests Table */}
          {transfersLoading ? (
            <div className="p-6 space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-4">
                  <Skeleton className="h-12 w-12 rounded" />
                  <Skeleton className="h-4 flex-1" />
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-4 w-20" />
                </div>
              ))}
            </div>
          ) : transfersError ? (
            <div className="p-6">
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>Error</AlertTitle>
                <AlertDescription>
                  {transfersError || "Failed to load transfer requests"}
                </AlertDescription>
              </Alert>
            </div>
          ) : transfers.length === 0 ? (
            <div className="p-12 text-center">
              <ArrowRightLeft className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground text-sm">
                No transfer requests found
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="px-6">Product</TableHead>
                      <TableHead className="px-6">From Branch</TableHead>
                      <TableHead className="px-6">To Branch</TableHead>
                      <TableHead className="px-6">Quantity</TableHead>
                      <TableHead className="px-6">Reason</TableHead>
                      <TableHead className="px-6">Status</TableHead>
                      <TableHead className="px-6">Requested By</TableHead>
                      <TableHead className="px-6">Date</TableHead>
                      <TableHead className="px-6">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {transfers.map((transfer) => (
                      <TableRow key={transfer._id}>
                        <TableCell className="px-6">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-gradient-to-br from-purple-100 to-pink-100 rounded-lg flex items-center justify-center">
                              <Package className="w-5 h-5 text-purple-600" />
                            </div>
                            <div>
                              <p className="text-sm font-medium text-foreground">
                                {transfer.product?.itemName || "N/A"}
                              </p>
                              {transfer.product?.imeiSku &&
                                transfer.product.imeiSku.length > 0 && (
                                  <p className="text-xs text-muted-foreground">
                                    IMEI: {transfer.product.imeiSku.join(", ")}
                                  </p>
                                )}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="px-6">
                          <div className="flex items-center gap-2">
                            <Building2 className="w-4 h-4 text-muted-foreground" />
                            <span className="text-sm text-foreground">
                              {transfer.transfer_from?.name || "N/A"}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="px-6">
                          <div className="flex items-center gap-2">
                            <Building2 className="w-4 h-4 text-muted-foreground" />
                            <span className="text-sm text-foreground">
                              {transfer.transfer_to?.name || "N/A"}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="px-6">
                          <span className="text-sm font-medium text-foreground">
                            {transfer.quantity} pieces
                          </span>
                        </TableCell>
                        <TableCell className="px-6">
                          <span className="text-sm text-foreground line-clamp-2 max-w-[200px]">
                            {transfer.transfer_reason || "N/A"}
                          </span>
                        </TableCell>
                        <TableCell className="px-6">
                          {getStatusBadge(transfer.request_status)}
                        </TableCell>
                        <TableCell className="px-6">
                          <span className="text-sm text-foreground">
                            {transfer.createdBy?.name ||
                              `${transfer.createdBy?.firstName || ""} ${
                                transfer.createdBy?.lastName || ""
                              }`.trim() ||
                              "N/A"}
                          </span>
                        </TableCell>
                        <TableCell className="px-6">
                          <span className="text-sm text-muted-foreground">
                            {formatDate(transfer.date_of_transfer_request)}
                          </span>
                        </TableCell>
                        <TableCell className="px-6">
                          {transfer.request_status === "Pending" && (
                            <div className="flex items-center gap-2">
                              <Button
                                size="sm"
                                variant="default"
                                className="bg-green-600 hover:bg-green-700 text-white"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openApproveDialog(transfer._id, "Approved");
                                }}
                                disabled={approveLoading}
                              >
                                <CheckCircle2 className="w-4 h-4 mr-1" />
                                Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openApproveDialog(transfer._id, "Rejected");
                                }}
                                disabled={approveLoading}
                              >
                                <XCircle className="w-4 h-4 mr-1" />
                                Reject
                              </Button>
                            </div>
                          )}
                          {transfer.request_status !== "Pending" && (
                            <span className="text-xs text-muted-foreground">
                              {transfer.approvedBy?.name ||
                                `${transfer.approvedBy?.firstName || ""} ${
                                  transfer.approvedBy?.lastName || ""
                                }`.trim() ||
                                "N/A"}
                            </span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              {transfers.length > 0 && (
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between px-6 py-4 border-t border-border gap-4">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setTransferPage((prev) => Math.max(1, prev - 1))
                    }
                    disabled={transferPage === 1 || transfersLoading}
                    className="gap-2"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Previous
                  </Button>
                  <span className="text-sm text-muted-foreground text-center">
                    Page {transferPage}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setTransferPage((prev) => prev + 1)}
                    disabled={transfers.length < 10 || transfersLoading}
                    className="gap-2"
                  >
                    Next
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Approve/Reject Dialog */}
      <AlertDialog open={approveDialogOpen} onOpenChange={setApproveDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {approveAction === "Approved" ? "Approve" : "Reject"} Transfer
              Request
            </AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to {approveAction.toLowerCase()} this
              transfer request? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleApproveTransfer}
              className={
                approveAction === "Approved"
                  ? "bg-green-600 hover:bg-green-700"
                  : "bg-red-600 hover:bg-red-700"
              }
              disabled={approveLoading}
            >
              {approveLoading
                ? "Processing..."
                : approveAction === "Approved"
                ? "Approve"
                : "Reject"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

const AccountingInventory = () => {
  return <AccountingInventoryPage />;
};

export default AccountingInventory;
