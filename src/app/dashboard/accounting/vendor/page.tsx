"use client";

import React, { useState, useMemo } from "react";
import {
  Search,
  Download,
  Plus,
  User,
  Users,
  DollarSign,
  TrendingUp,
  Trash2,
  Loader2,
} from "lucide-react";
import { useVendors, useVendorStats } from "../../../../hooks/useVendors";
import {
  Card,
  CardContent,
  CardDescription,
  CardTitle,
} from "@/components/ui/card";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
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
import { toast } from "sonner";
import { exportData } from "@/utils/exportData";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import Link from "next/link";

const VendorsDashboard = () => {
  const [showNewSupplierModal, setShowNewSupplierModal] = useState(false);
  const [supplierType, setSupplierType] = useState("Not taking return");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedType, setSelectedType] = useState<string>("");
  const [productFilter, setProductFilter] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [vendorToDelete, setVendorToDelete] = useState<string | null>(null);
  const [deletingVendorId, setDeletingVendorId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    vendorName: "",
    // product: "",
    // quantity: "",
    // buyingPrice: "",
    contactNumber: "",
    email: "",
    type: "Not taking return",
  });

  // Debounce search
  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setCurrentPage(1);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Fetch vendor statistics
  const { data: stats, loading: statsLoading } = useVendorStats();

  // API hook for vendors with filters
  const {
    data: vendors,
    loading: vendorsLoading,
    error: vendorsError,
    pagination,
    createVendor,
    deleteVendor,
  } = useVendors({
    page: currentPage,
    limit: 10,
    search: debouncedSearch || undefined,
    type: selectedType
      ? (selectedType as "not taking return" | "taking return")
      : undefined,
    product: productFilter || undefined,
  });

  // Handle search input changes
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleAddSupplier = async () => {
    try {
      const vendorData = {
        name: formData.vendorName,
        // products: [formData.product],
        // quantity: parseInt(formData.quantity) || 0,
        // buying_price: parseFloat(formData.buyingPrice) || 0,
        phone_number: formData.contactNumber,
        email: formData.email,
        type: formData.type.toLowerCase() as
          | "not taking return"
          | "taking return",
      };

      await createVendor(vendorData);
      setShowNewSupplierModal(false);
      setFormData({
        vendorName: "",
        // product: "",
        // quantity: "",
        // buyingPrice: "",
        contactNumber: "",
        email: "",
        type: "not taking return",
      });
      toast.success("Vendor created successfully!");
    } catch (error) {
      console.error("Error creating vendor:", error);
      toast.error("Failed to create vendor");
    }
  };

  const handleDiscard = () => {
    setShowNewSupplierModal(false);
    setFormData({
      vendorName: "",
      // product: "",
      // quantity: "",
      // buyingPrice: "",
      contactNumber: "",
      email: "",
      type: "Not taking return",
    });
  };

  const handleDeleteClick = (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setVendorToDelete(id);
  };

  const handleConfirmDelete = async () => {
    if (!vendorToDelete) return;

    setDeletingVendorId(vendorToDelete);
    try {
      await deleteVendor(vendorToDelete);
      toast.success("Vendor deleted successfully");
      setVendorToDelete(null);
    } catch (error) {
      toast.error("Failed to delete vendor");
      console.error("Error deleting vendor:", error);
    } finally {
      setDeletingVendorId(null);
    }
  };

  const handleCancelDelete = () => {
    setVendorToDelete(null);
  };

  // Format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      minimumFractionDigits: 0,
    }).format(amount);
  };

  // Prepare chart data
  const vendorTypeChartData = useMemo(() => {
    if (!stats?.vendors_by_type) return [];
    return stats.vendors_by_type.map((item) => ({
      name:
        item._id === "taking return" ? "Taking Return" : "Not Taking Return",
      value: item.count,
      color: item._id === "taking return" ? "#10b981" : "#ef4444",
    }));
  }, [stats]);

  const chartConfig = {
    "Taking Return": { label: "Taking Return", color: "#10b981" },
    "Not Taking Return": { label: "Not Taking Return", color: "#ef4444" },
  };

  const handleExport = () => {
    try {
      const dataToExport: Array<Record<string, string | number>> = [];

      // Export Vendors
      if (vendors && vendors.length > 0) {
        vendors.forEach((vendor) => {
          dataToExport.push({
            "Vendor Name": vendor.name,
            Products: Array.isArray(vendor.products)
              ? vendor.products.join(", ")
              : vendor.products || "N/A",
            "Contact Number": vendor.phone_number || "N/A",
            Email: vendor.email || "N/A",
            Type:
              vendor.type === "taking return"
                ? "Taking Return"
                : "Not Taking Return",
            Quantity: vendor.quantity || 0,
            // "Buying Price": vendor.buying_price
            //   ? formatCurrency(vendor.buying_price)
            //   : "N/A",
            "Vendor ID": vendor._id || "N/A",
          });
        });
      }

      // Export Statistics Summary (if available)
      if (stats) {
        dataToExport.push({
          "Vendor Name": "=== STATISTICS SUMMARY ===",
          Products: "",
          "Contact Number": "",
          Email: "",
          Type: "",
          Quantity: "",
          "Buying Price": "",
          "Vendor ID": "",
        });
        dataToExport.push({
          "Vendor Name": "Total Vendors",
          Products: stats.total_vendors.toString(),
          "Contact Number": "",
          Email: "",
          Type: "",
          Quantity: "",
          "Buying Price": "",
          "Vendor ID": "",
        });
        // dataToExport.push({
        //   "Vendor Name": "Total Buying Value",
        //   Products: formatCurrency(stats.total_buying_value),
        //   "Contact Number": "",
        //   Email: "",
        //   Type: "",
        //   Quantity: "",
        //   "Buying Price": "",
        //   "Vendor ID": "",
        // });
        if (stats.vendors_by_type && stats.vendors_by_type.length > 0) {
          stats.vendors_by_type.forEach((typeStat) => {
            dataToExport.push({
              "Vendor Name": `Vendors - ${
                typeStat._id === "taking return"
                  ? "Taking Return"
                  : "Not Taking Return"
              }`,
              Products: typeStat.count.toString(),
              "Contact Number": "",
              Email: "",
              Type: "",
              Quantity: "",
              "Buying Price": "",
              "Vendor ID": "",
            });
          });
        }
      }

      if (dataToExport.length === 0) {
        toast.info("No vendor data available to export.");
        return;
      }

      exportData(dataToExport, {
        filename: `vendors-report-${new Date().toISOString().split("T")[0]}`,
        format: "csv",
      });

      toast.success("Vendors data exported successfully!");
    } catch (error) {
      console.error("Error exporting vendors data:", error);
      toast.error("Failed to export vendors data.");
    }
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
            Vendors
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage your vendor relationships and track supplier statistics
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            onClick={() => setShowNewSupplierModal(true)}
            className="bg-primary hover:bg-primary/90 text-primary-foreground"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Vendor
          </Button>
          <Button
            variant="outline"
            className="gap-2"
            onClick={handleExport}
            disabled={vendorsLoading || statsLoading}
          >
            <Download className="h-4 w-4" />
            Export
          </Button>
        </div>
      </div>

      {/* Metric Cards */}
      {statsLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <Skeleton className="h-8 w-32 mb-2" />
                <Skeleton className="h-12 w-24" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : stats ? (
        <div className="grid grid-cols-2 gap-6">
          <Link href="#vendors">
            <Card className="bg-gradient-to-br from-blue-500 to-cyan-500 text-white">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-white/90 mb-1">Total Vendors</p>
                    <p className="text-3xl font-bold">{stats.total_vendors}</p>
                  </div>
                  <Users className="w-12 h-12 text-white/80" />
                </div>
              </CardContent>
            </Card>
          </Link>
          {/* <Link href="#vendors">
            <Card className="bg-gradient-to-br from-emerald-500 to-green-500 text-white">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-white/90 mb-1">
                      Total Buying Value
                    </p>
                    <p className="text-3xl font-bold">
                      {formatCurrency(stats.total_buying_value)}
                    </p>
                  </div>
                  <DollarSign className="w-12 h-12 text-white/80" />
                </div>
              </CardContent>
            </Card>
          </Link> */}
          <Link href="#vendors">
            <Card className="bg-gradient-to-br from-amber-500 to-orange-500 text-white">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-white/90 mb-1">Vendor Types</p>
                    <p className="text-3xl font-bold">
                      {stats.vendors_by_type.length}
                    </p>
                  </div>
                  <TrendingUp className="w-12 h-12 text-white/80" />
                </div>
              </CardContent>
            </Card>
          </Link>
        </div>
      ) : null}

      {/* Charts Section */}
      {stats && vendorTypeChartData.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardContent className="p-6">
              <div className="mb-6">
                <CardTitle className="text-lg font-semibold text-foreground mb-1">
                  Vendor Distribution
                </CardTitle>
                <CardDescription>
                  Breakdown of vendors by return policy
                </CardDescription>
              </div>
              <div className="h-80">
                <ChartContainer config={chartConfig} className="h-full w-full">
                  <PieChart>
                    <Pie
                      data={vendorTypeChartData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({
                        name,
                        percent,
                      }: {
                        name: string;
                        percent: number;
                      }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                      outerRadius={100}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {vendorTypeChartData.map(
                        (
                          entry: { name: string; value: number; color: string },
                          index: number
                        ) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        )
                      )}
                    </Pie>
                    <ChartTooltip
                      content={<ChartTooltipContent />}
                      formatter={(value: unknown) => [
                        `${value} vendors`,
                        "Count",
                      ]}
                    />
                  </PieChart>
                </ChartContainer>
              </div>
              {vendorTypeChartData.length > 0 && (
                <div className="flex flex-wrap justify-center gap-4 mt-4">
                  {vendorTypeChartData.map(
                    (
                      item: { name: string; value: number; color: string },
                      index: number
                    ) => (
                      <div key={index} className="flex items-center gap-2">
                        <div
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="text-sm text-muted-foreground">
                          {item.name}
                        </span>
                        <span className="text-sm font-semibold text-foreground">
                          {item.value}
                        </span>
                      </div>
                    )
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="mb-6">
                <CardTitle className="text-lg font-semibold text-foreground mb-1">
                  Vendor Type Breakdown
                </CardTitle>
                <CardDescription>
                  Visual representation of vendor types
                </CardDescription>
              </div>
              <div className="h-80">
                <ChartContainer config={chartConfig} className="h-full w-full">
                  <BarChart data={vendorTypeChartData}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      className="stroke-border"
                    />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: "hsl(var(--muted-foreground))" }}
                      tickLine={{ stroke: "hsl(var(--muted-foreground))" }}
                    />
                    <YAxis
                      tick={{ fill: "hsl(var(--muted-foreground))" }}
                      tickLine={{ stroke: "hsl(var(--muted-foreground))" }}
                    />
                    <ChartTooltip
                      content={<ChartTooltipContent />}
                      formatter={(value: unknown) => [
                        `${value} vendors`,
                        "Count",
                      ]}
                    />
                    <Bar dataKey="value" fill="#8884d8" radius={[8, 8, 0, 0]}>
                      {vendorTypeChartData.map(
                        (
                          entry: { name: string; value: number; color: string },
                          index: number
                        ) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        )
                      )}
                    </Bar>
                  </BarChart>
                </ChartContainer>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filters and Search */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <Input
                type="text"
                placeholder="Search vendors by name, product, or phone number..."
                value={searchTerm}
                onChange={handleSearchChange}
                className="pl-10"
              />
            </div>
            <Select
              value={selectedType}
              onValueChange={(value) => {
                setSelectedType(value);
                setCurrentPage(1);
              }}
            >
              <SelectTrigger className="w-full sm:w-[200px]">
                <SelectValue placeholder="Filter by type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All Types">All Types</SelectItem>
                <SelectItem value="taking return">Taking Return</SelectItem>
                <SelectItem value="not taking return">
                  Not Taking Return
                </SelectItem>
              </SelectContent>
            </Select>
            <Input
              type="text"
              placeholder="Filter by product..."
              value={productFilter}
              onChange={(e) => {
                setProductFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full sm:w-[200px]"
            />
          </div>
        </CardContent>
      </Card>

      {/* Vendors Table */}
      <Card>
        <CardContent className="p-0" id="vendors">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted">
                  <TableHead className="px-6">Vendor&apos;s Name</TableHead>
                  <TableHead className="px-6">Product</TableHead>
                  <TableHead className="px-6">Contact Number</TableHead>
                  <TableHead className="px-6">Email</TableHead>
                  <TableHead className="px-6">Type</TableHead>
                  <TableHead className="px-6">Quantity</TableHead>
                  <TableHead className="px-6">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {vendorsLoading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="px-6">
                      <div className="flex items-center justify-center py-8">
                        <Skeleton className="h-4 w-full" />
                      </div>
                    </TableCell>
                  </TableRow>
                ) : vendorsError ? (
                  <TableRow>
                    <TableCell
                      colSpan={7}
                      className="px-6 text-center text-destructive py-8"
                    >
                      Error loading vendors: {vendorsError}
                    </TableCell>
                  </TableRow>
                ) : vendors && vendors.length > 0 ? (
                  vendors.map((vendor) => {
                    const isDeleting = deletingVendorId === vendor._id;

                    return (
                      <TableRow key={vendor._id} className="hover:bg-muted/50">
                        <TableCell className="px-6 text-sm text-foreground font-medium">
                          {vendor.name}
                        </TableCell>
                        <TableCell className="px-6 text-sm text-muted-foreground">
                          {vendor.products.length > 0
                            ? vendor.products.join(", ")
                            : "No products"}
                        </TableCell>
                        <TableCell className="px-6 text-sm text-muted-foreground">
                          {vendor.phone_number}
                        </TableCell>
                        <TableCell className="px-6 text-sm text-muted-foreground">
                          {vendor.email}
                        </TableCell>
                        <TableCell className="px-6">
                          {vendor.type === "taking return" ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-400">
                              Taking Return
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-400">
                              Not Taking Return
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="px-6 text-sm text-foreground font-medium">
                          {vendor.quantity}
                        </TableCell>
                        <TableCell className="px-6">
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={(e) => handleDeleteClick(vendor._id, e)}
                            disabled={isDeleting || vendorsLoading}
                            className="hover:bg-destructive/90"
                          >
                            {isDeleting ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Trash2 className="w-4 h-4" />
                            )}
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                ) : (
                  <TableRow>
                    <TableCell
                      colSpan={7}
                      className="px-6 text-center text-muted-foreground py-8"
                    >
                      No vendors found
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          {pagination && (
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-4 border-t border-border">
              <Button
                variant="outline"
                onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
              >
                Previous
              </Button>
              <span className="text-sm text-muted-foreground my-2 sm:my-0">
                Page {pagination.current_page} of {pagination.total_pages}
              </span>
              <Button
                variant="outline"
                onClick={() => setCurrentPage((prev) => prev + 1)}
                disabled={currentPage >= pagination.total_pages}
              >
                Next
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* New Supplier Modal */}
      <Dialog
        open={showNewSupplierModal}
        onOpenChange={setShowNewSupplierModal}
      >
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>New Supplier</DialogTitle>
            <DialogDescription>
              Add a new vendor to your supplier list
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Profile Picture Section */}
            <div className="flex flex-col items-center mb-6">
              <div className="w-16 h-16 border-2 border-dashed border-border rounded-full flex items-center justify-center mb-2">
                <User className="h-8 w-8 text-muted-foreground" />
              </div>
              <p className="text-sm text-muted-foreground mb-1">
                Drag image here
              </p>
              <p className="text-sm text-muted-foreground mb-2">or</p>
              <button className="text-blue-600 dark:text-blue-400 text-sm hover:underline">
                Browse image
              </button>
            </div>

            {/* Form Fields */}
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Vendor&apos;s Name
                </label>
                <Input
                  type="text"
                  name="vendorName"
                  value={formData.vendorName}
                  onChange={handleInputChange}
                  placeholder="Enter Vendor's name"
                />
              </div>

              {/* <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Product
                </label>
                <Input
                  type="text"
                  name="product"
                  value={formData.product}
                  onChange={handleInputChange}
                  placeholder="Enter product"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Quantity
                </label>
                <Input
                  type="text"
                  name="quantity"
                  value={formData.quantity}
                  onChange={handleInputChange}
                  placeholder="Quantity"
                />
              </div> */}

              {/* <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Buying Price
                </label>
                <Input
                  type="text"
                  name="buyingPrice"
                  value={formData.buyingPrice}
                  onChange={handleInputChange}
                  placeholder="Enter buying price"
                />
              </div> */}

              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Contact Number
                </label>
                <Input
                  type="tel"
                  name="contactNumber"
                  value={formData.contactNumber}
                  onChange={handleInputChange}
                  placeholder="Enter supplier contact number"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Email
                </label>
                <Input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  placeholder="Enter supplier email"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Type
                </label>
                <div className="flex flex-col gap-2">
                  <button
                    onClick={() => {
                      setSupplierType("not taking return");
                      setFormData((prev) => ({
                        ...prev,
                        type: "not taking return",
                      }));
                    }}
                    className={`px-4 py-2 rounded-lg border text-sm font-medium text-left transition-colors ${
                      supplierType === "not taking return"
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    Not taking return
                  </button>
                  <button
                    onClick={() => {
                      setSupplierType("taking return");
                      setFormData((prev) => ({
                        ...prev,
                        type: "taking return",
                      }));
                    }}
                    className={`px-4 py-2 rounded-lg border text-sm font-medium text-left transition-colors ${
                      supplierType === "taking return"
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    Taking return
                  </button>
                </div>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={handleDiscard}>
              Discard
            </Button>
            <Button
              onClick={handleAddSupplier}
              className="bg-primary hover:bg-primary/90 text-primary-foreground"
            >
              Add Supplier
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog
        open={vendorToDelete !== null}
        onOpenChange={(open) => {
          if (!open) {
            handleCancelDelete();
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Vendor</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this vendor? This action cannot be
              undone and will permanently remove all vendor data.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={handleCancelDelete}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              disabled={deletingVendorId !== null}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deletingVendorId ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  Deleting...
                </>
              ) : (
                "Delete"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default VendorsDashboard;
