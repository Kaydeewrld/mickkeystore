"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Link from "next/link";
import {
  Plus,
  Download,
  Package,
  Check,
  ChevronsUpDown,
  Loader2,
} from "lucide-react";
import { useQuery, UseQueryOptions } from "@tanstack/react-query";
import { frontdeskApi } from "../../../../api/frontdeskApi";
import { useBranches } from "@/hooks/useBranches";
import { toast } from "sonner";
import {
  Card,
  CardContent,
  CardDescription,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverAnchor,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import { cn } from "@/lib/utils";

// Zod schema for stock transfer form
const stockTransferSchema = z.object({
  productId: z.string().min(1, "Product selection is required"),
  productName: z.string().min(1, "Product name is required"),
  serialNumber: z.string().min(1, "Serial Number / IMEI is required"),
  fromBranch: z.string().min(1, "From branch is required"),
  toBranch: z.string().min(1, "To branch is required"),
  quantity: z.number().min(1, "Quantity must be at least 1"),
  transferReason: z.string().min(1, "Reason for transfer is required"),
  approval: z.string().optional(),
});

type StockTransferFormData = z.infer<typeof stockTransferSchema>;

interface Product {
  _id: string;
  itemName?: string;
  imeiSku?: string;
}

interface ProductsResponse {
  products: Product[];
}

export default function StockTransferForm() {
  const [productComboboxOpen, setProductComboboxOpen] = useState(false);
  const [productSearchQuery, setProductSearchQuery] = useState("");
  const [debouncedProductQuery, setDebouncedProductQuery] = useState("");

  // Fetch branches
  const { branches, loading: branchesLoading } = useBranches({
    status: "Active",
    limit: 100,
  });

  // Debounce product search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedProductQuery(productSearchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [productSearchQuery]);

  // Fetch products with debounced search
  const { data: productsData, isLoading: productsLoading } = useQuery({
    queryKey: ["stock-transfer-products", debouncedProductQuery] as const,
    queryFn: async (): Promise<ProductsResponse> => {
      if (!debouncedProductQuery || debouncedProductQuery.trim().length < 2) {
        return { products: [] };
      }
      const response = await frontdeskApi.getProducts({
        itemName: debouncedProductQuery,
        limit: 10,
      });
      return response.data as ProductsResponse;
    },
    enabled: debouncedProductQuery.length >= 2,
  } as UseQueryOptions<ProductsResponse, Error>);

  const products = useMemo(
    () => productsData?.products || [],
    [productsData?.products]
  );

  // Initialize form
  const form = useForm<StockTransferFormData>({
    resolver: zodResolver(stockTransferSchema),
    defaultValues: {
      productId: "",
      productName: "",
      serialNumber: "",
      fromBranch: "",
      toBranch: "",
      quantity: 1,
      transferReason: "",
      approval: "",
    },
  });

  const selectedProductId = form.watch("productId");
  const selectedProductName = form.watch("productName");

  // Auto-fill product details when selected
  useEffect(() => {
    if (selectedProductId && products.length > 0) {
      const product = products.find((p) => p._id === selectedProductId);
      if (product) {
        form.setValue("productName", product.itemName || "");
        form.setValue("serialNumber", product.imeiSku || "");
      }
    }
  }, [selectedProductId, products, form]);

  const handleProductSelect = (
    productId: string,
    onChange: (value: string) => void
  ) => {
    const product = products.find((p) => p._id === productId);
    if (product) {
      onChange(product._id);
      form.setValue("productName", product.itemName || "");
      form.setValue("serialNumber", product.imeiSku || "");
      setProductComboboxOpen(false);
      setProductSearchQuery("");
    }
  };

  const onSubmit = async (data: StockTransferFormData) => {
    try {
      const payload = {
        product: data.productId,
        transfer_from: data.fromBranch,
        transfer_to: data.toBranch,
        transfer_reason: data.transferReason,
        quantity: data.quantity,
      };

      await frontdeskApi.createProductTransfer(payload);
      toast.success("Transfer request created successfully");
      form.reset();
    } catch (err: unknown) {
      console.error("Failed to create transfer", err);
      toast.error("Failed to create transfer request");
    }
  };

  const handleCancel = () => {
    form.reset();
    toast.info("Form cancelled");
  };

  // Get current date for display
  const currentDate = useMemo(() => {
    return new Date().toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  }, []);

  return (
    <div className="space-y-6 pb-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
            Stock Transfer
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Transfer products between branches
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

      {/* Breadcrumb */}
      <nav className="flex items-center space-x-2 text-sm text-muted-foreground">
        <Link
          href="/dashboard/front-desk/inventory"
          className="hover:text-foreground"
        >
          Inventory
        </Link>
        <span>›</span>
        <span className="text-foreground">Stock Transfer</span>
        <span>›</span>
        <span className="text-foreground font-medium">New Transfer</span>
      </nav>

      {/* Main Form */}
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Item Info Section */}
          <Card>
            <CardContent className="p-6">
              <div className="mb-6">
                <CardTitle className="text-lg font-semibold text-foreground mb-1">
                  Item Information
                </CardTitle>
                <CardDescription>
                  Select the product and enter item details
                </CardDescription>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Product Selection */}
                <FormField
                  control={form.control}
                  name="productId"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel className="text-sm font-medium text-foreground">
                        Device Name <span className="text-red-500">*</span>
                      </FormLabel>
                      <Popover
                        open={productComboboxOpen}
                        onOpenChange={setProductComboboxOpen}
                        modal={false}
                      >
                        <PopoverAnchor asChild>
                          <div className="relative">
                            <FormControl>
                              <Input
                                placeholder="Search product by name..."
                                value={
                                  selectedProductName || productSearchQuery
                                }
                                onChange={(e) => {
                                  setProductSearchQuery(e.target.value);
                                  if (!productComboboxOpen) {
                                    setProductComboboxOpen(true);
                                  }
                                }}
                                onFocus={() => setProductComboboxOpen(true)}
                                className="text-foreground pr-10"
                              />
                            </FormControl>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                              onClick={() =>
                                setProductComboboxOpen(!productComboboxOpen)
                              }
                            >
                              <ChevronsUpDown className="h-4 w-4 text-muted-foreground" />
                            </Button>
                          </div>
                        </PopoverAnchor>
                        <PopoverContent
                          className="w-[400px] p-0"
                          align="start"
                          onOpenAutoFocus={(e) => e.preventDefault()}
                        >
                          <Command shouldFilter={false}>
                            <CommandInput
                              placeholder="Search products..."
                              value={productSearchQuery}
                              onValueChange={setProductSearchQuery}
                            />
                            <CommandList>
                              {productsLoading ? (
                                <div className="flex items-center justify-center py-6">
                                  <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                                  <span className="ml-2 text-sm text-muted-foreground">
                                    Loading...
                                  </span>
                                </div>
                              ) : products.length === 0 ? (
                                <CommandEmpty>
                                  {productSearchQuery.length < 2
                                    ? "Type at least 2 characters to search"
                                    : "No products found"}
                                </CommandEmpty>
                              ) : (
                                <CommandGroup>
                                  {products.map((product) => (
                                    <CommandItem
                                      key={product._id}
                                      value={product._id}
                                      onSelect={() =>
                                        handleProductSelect(
                                          product._id,
                                          field.onChange
                                        )
                                      }
                                    >
                                      <Check
                                        className={cn(
                                          "mr-2 h-4 w-4",
                                          selectedProductId === product._id
                                            ? "opacity-100"
                                            : "opacity-0"
                                        )}
                                      />
                                      <div className="flex items-center gap-3 flex-1">
                                        <div className="w-8 h-8 bg-gradient-to-br from-blue-100 to-cyan-100 rounded-lg flex items-center justify-center">
                                          <Package className="w-4 h-4 text-blue-600" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                          <p className="text-sm font-medium text-foreground">
                                            {product.itemName || product._id}
                                          </p>
                                          {product.imeiSku && (
                                            <p className="text-xs text-muted-foreground truncate">
                                              IMEI: {product.imeiSku}
                                            </p>
                                          )}
                                        </div>
                                      </div>
                                    </CommandItem>
                                  ))}
                                </CommandGroup>
                              )}
                            </CommandList>
                          </Command>
                        </PopoverContent>
                      </Popover>
                      <FormMessage className="text-red-500" />
                    </FormItem>
                  )}
                />

                {/* Product ID */}
                <FormField
                  control={form.control}
                  name="productId"
                  render={() => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-foreground">
                        Product ID
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Enter product id or scan IMEI"
                          value={form.watch("productId")}
                          readOnly
                          className="bg-background text-muted-foreground"
                        />
                      </FormControl>
                      <FormDescription>
                        Product ID will be auto-filled when you select a product
                      </FormDescription>
                      <FormMessage className="text-red-500" />
                    </FormItem>
                  )}
                />

                {/* Serial Number / IMEI */}
                <FormField
                  control={form.control}
                  name="serialNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-foreground">
                        Serial Number / IMEI{" "}
                        <span className="text-red-500">*</span>
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Serial Number / IMEI"
                          {...field}
                          className="text-foreground"
                        />
                      </FormControl>
                      <FormMessage className="text-red-500" />
                    </FormItem>
                  )}
                />

                {/* Quantity */}
                <FormField
                  control={form.control}
                  name="quantity"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-foreground">
                        Quantity <span className="text-red-500">*</span>
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={1}
                          {...field}
                          onChange={(e) =>
                            field.onChange(Number(e.target.value))
                          }
                          className="w-32 text-foreground"
                        />
                      </FormControl>
                      <FormMessage className="text-red-500" />
                    </FormItem>
                  )}
                />
              </div>
            </CardContent>
          </Card>

          {/* Transfer Details Section */}
          <Card>
            <CardContent className="p-6">
              <div className="mb-6">
                <CardTitle className="text-lg font-semibold text-foreground mb-1">
                  Transfer Details
                </CardTitle>
                <CardDescription>
                  Select source and destination branches
                </CardDescription>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* From Branch */}
                <FormField
                  control={form.control}
                  name="fromBranch"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-foreground">
                        From Branch <span className="text-red-500">*</span>
                      </FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                        disabled={branchesLoading}
                      >
                        <FormControl>
                          <SelectTrigger className="text-foreground">
                            <SelectValue placeholder="Select source branch" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {branches.map((branch) => (
                            <SelectItem key={branch._id} value={branch._id}>
                              {branch.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage className="text-red-500" />
                    </FormItem>
                  )}
                />

                {/* To Branch */}
                <FormField
                  control={form.control}
                  name="toBranch"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-foreground">
                        To Branch <span className="text-red-500">*</span>
                      </FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                        disabled={branchesLoading}
                      >
                        <FormControl>
                          <SelectTrigger className="text-foreground">
                            <SelectValue placeholder="Select destination branch" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {branches.map((branch) => (
                            <SelectItem key={branch._id} value={branch._id}>
                              {branch.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage className="text-red-500" />
                    </FormItem>
                  )}
                />

                {/* Reason for Transfer */}
                <FormField
                  control={form.control}
                  name="transferReason"
                  render={({ field }) => (
                    <FormItem className="lg:col-span-2">
                      <FormLabel className="text-sm font-medium text-foreground">
                        Reason for Transfer{" "}
                        <span className="text-red-500">*</span>
                      </FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="State the reason for the transfer here..."
                          rows={4}
                          {...field}
                          className="text-foreground"
                        />
                      </FormControl>
                      <FormMessage className="text-red-500" />
                    </FormItem>
                  )}
                />

                {/* Date of Transfer Request */}
                <FormItem>
                  <FormLabel className="text-sm font-medium text-foreground">
                    Date of Transfer Request
                  </FormLabel>
                  <Input
                    type="text"
                    value={currentDate}
                    readOnly
                    className="bg-background text-muted-foreground"
                  />
                  <FormDescription>
                    Automatically set to current date
                  </FormDescription>
                </FormItem>
              </div>
            </CardContent>
          </Card>

          {/* Assignment and Approval Section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Assignment */}
            <Card>
              <CardContent className="p-6">
                <div className="mb-6">
                  <CardTitle className="text-lg font-semibold text-foreground mb-1">
                    Assignment
                  </CardTitle>
                  <CardDescription>Transfer initiation details</CardDescription>
                </div>
                <FormItem>
                  <FormLabel className="text-sm font-medium text-foreground">
                    Transfer Initiated By
                  </FormLabel>
                  <Input
                    type="text"
                    value="Auto-filled with current staff"
                    readOnly
                    className="bg-background text-muted-foreground"
                  />
                  <FormDescription>
                    Automatically filled with your account information
                  </FormDescription>
                </FormItem>
              </CardContent>
            </Card>

            {/* Approval */}
            <Card>
              <CardContent className="p-6">
                <div className="mb-6">
                  <CardTitle className="text-lg font-semibold text-foreground mb-1">
                    Approval
                  </CardTitle>
                  <CardDescription>Accountant approval status</CardDescription>
                </div>
                <FormField
                  control={form.control}
                  name="approval"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-foreground">
                        Accountant Approval
                      </FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger className="text-foreground">
                            <SelectValue placeholder="Select approval status" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="pending">Pending</SelectItem>
                          <SelectItem value="approved">Approved</SelectItem>
                          <SelectItem value="rejected">Rejected</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage className="text-red-500" />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>
          </div>

          {/* Form Actions */}
          <div className="flex flex-col sm:flex-row gap-4">
            <Button
              type="submit"
              className="bg-[#E866B7] hover:bg-[#D840A3] text-white"
            >
              Submit Transfer Request
            </Button>
            <Button type="button" variant="outline" onClick={handleCancel}>
              Cancel
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
