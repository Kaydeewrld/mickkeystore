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
  X,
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
import { AxiosError } from "axios";

// Zod schema for stock transfer form
const stockTransferSchema = z.object({
  productId: z.string().min(1, "Product selection is required"),
  productName: z.string().min(1, "Product name is required"),
  serialNumber: z.string().optional(),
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
  imeiSku?: string | string[];
}

interface ProductsResponse {
  products: Product[];
}

export default function StockTransferForm() {
  const [productComboboxOpen, setProductComboboxOpen] = useState(false);
  const [productSearchQuery, setProductSearchQuery] = useState("");
  const [debouncedProductQuery, setDebouncedProductQuery] = useState("");
  const [availableImeis, setAvailableImeis] = useState<string[]>([]);
  const [selectedImeis, setSelectedImeis] = useState<string[]>([]);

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
        search: debouncedProductQuery,
        limit: 10,
      });
      return response.data as ProductsResponse;
    },
    enabled: !!debouncedProductQuery && debouncedProductQuery.length >= 2,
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
  const quantity = form.watch("quantity");

  // Auto-fill product details when selected
  useEffect(() => {
    if (selectedProductId && products.length > 0) {
      const product = products.find((p) => p._id === selectedProductId);
      if (product) {
        form.setValue("productName", product.itemName || "");
        const imeis = Array.isArray(product.imeiSku)
          ? product.imeiSku.filter(Boolean)
          : product.imeiSku
          ? [product.imeiSku]
          : [];
        setAvailableImeis(imeis);
        setSelectedImeis([]);
      }
    }
  }, [selectedProductId, products, form]);

  // Trim selected IMEIs if quantity decreases
  useEffect(() => {
    if (selectedImeis.length > quantity) {
      setSelectedImeis((prev) => prev.slice(0, quantity));
    }
  }, [quantity, selectedImeis.length]);

  const handleProductSelect = (
    productId: string,
    onChange: (value: string) => void
  ) => {
    const product = products.find((p) => p._id === productId);
    if (product) {
      onChange(product._id);
      form.setValue("productName", product.itemName || "");
      const imeis = Array.isArray(product.imeiSku)
        ? product.imeiSku.filter(Boolean)
        : product.imeiSku
        ? [product.imeiSku]
        : [];
      setAvailableImeis(imeis);
      setSelectedImeis([]);
      setProductComboboxOpen(false);
      setProductSearchQuery("");
    }
  };

  const handleImeiToggle = (imei: string) => {
    setSelectedImeis((prev) => {
      if (prev.includes(imei)) {
        return prev.filter((i) => i !== imei);
      }
      if (prev.length >= quantity) return prev;
      return [...prev, imei];
    });
  };

  const onSubmit = async (data: StockTransferFormData) => {
    // Validate IMEI selection when IMEIs are available
    if (availableImeis.length > 0) {
      if (selectedImeis.length === 0) {
        toast.error("Please select at least one IMEI");
        return;
      }
      if (selectedImeis.length !== data.quantity) {
        toast.error(
          `Please select exactly ${data.quantity} IMEI${data.quantity > 1 ? "s" : ""} (${selectedImeis.length} selected)`
        );
        return;
      }
    }

    try {
      const serialNumberArray =
        availableImeis.length > 0
          ? selectedImeis
          : data.serialNumber
          ? data.serialNumber
              .split(",")
              .map((s) => s.trim())
              .filter((s) => s.length > 0)
          : [];

      const payload = {
        product: data.productId,
        transfer_from: data.fromBranch,
        transfer_to: data.toBranch,
        transfer_reason: data.transferReason,
        quantity: data.quantity,
        serialNumber: serialNumberArray,
      };

      await frontdeskApi.createProductTransfer(payload);
      toast.success("Transfer request created successfully");
      form.reset();
      setAvailableImeis([]);
      setSelectedImeis([]);
    } catch (err: unknown) {
      console.error("Failed to create transfer", err);
      toast.error("Failed to create transfer request", {
        description:
          (err as AxiosError<{ error: string }>)?.response?.data?.error ||
          "Failed to create transfer request",
      });
    }
  };

  const handleCancel = () => {
    form.reset();
    setAvailableImeis([]);
    setSelectedImeis([]);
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
    <div className="space-y-6 pb-8 p-4 lg:p-8">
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
            <Link href="/dashboard/front-desk/sales/new-receipt">
              <Plus className="w-4 h-4 mr-2" />
              New Receipt
            </Link>
          </Button>
        </div>
      </div>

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
                              {productsLoading &&
                              debouncedProductQuery.length >= 2 ? (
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
                                          <p className="text-sm capitalize font-medium text-foreground">
                                            {product.itemName || product._id}
                                          </p>
                                          {product.imeiSku && (
                                            <p className="text-xs text-muted-foreground truncate">
                                              IMEI:{" "}
                                              {Array.isArray(product.imeiSku)
                                                ? product.imeiSku.join(", ")
                                                : product.imeiSku}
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
                <div className="flex flex-col gap-1.5 lg:col-span-2">
                  <p className="text-sm font-medium text-foreground">
                    Serial Number / IMEI{" "}
                    <span className="text-red-500">*</span>
                  </p>

                  {availableImeis.length > 0 ? (
                    <div className="space-y-3">
                      <p className="text-xs text-muted-foreground">
                        Select IMEI ({selectedImeis.length}/{quantity} selected):
                      </p>
                      <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto rounded-md border border-border p-3 bg-background">
                        {availableImeis.map((imei) => {
                          const isSelected = selectedImeis.includes(imei);
                          const canSelect = selectedImeis.length < quantity;
                          return (
                            <button
                              key={imei}
                              type="button"
                              onClick={() => handleImeiToggle(imei)}
                              disabled={!isSelected && !canSelect}
                              className={cn(
                                "inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors",
                                isSelected
                                  ? "bg-primary text-primary-foreground"
                                  : canSelect
                                  ? "bg-muted text-foreground hover:bg-muted/80"
                                  : "bg-muted/50 text-muted-foreground cursor-not-allowed opacity-50"
                              )}
                            >
                              <span>{imei}</span>
                              {isSelected && <Check className="w-3 h-3" />}
                            </button>
                          );
                        })}
                      </div>

                      {selectedImeis.length > 0 && (
                        <div>
                          <p className="text-xs font-medium text-foreground mb-1.5">
                            Selected IMEIs:
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {selectedImeis.map((imei) => (
                              <div
                                key={imei}
                                className="inline-flex items-center gap-1 px-2.5 py-1 bg-primary/10 text-primary rounded-md text-xs font-medium"
                              >
                                <span>{imei}</span>
                                <button
                                  type="button"
                                  onClick={() => handleImeiToggle(imei)}
                                  className="hover:bg-primary/20 rounded-full p-0.5 transition-colors"
                                  aria-label={`Remove ${imei}`}
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : selectedProductId ? (
                    <FormField
                      control={form.control}
                      name="serialNumber"
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <Input
                              placeholder="Enter Serial Number / IMEI manually"
                              {...field}
                              className="text-foreground"
                            />
                          </FormControl>
                          <FormDescription>
                            No IMEI records found for this product — enter
                            manually
                          </FormDescription>
                          <FormMessage className="text-red-500" />
                        </FormItem>
                      )}
                    />
                  ) : (
                    <Input
                      placeholder="Select a product first"
                      disabled
                      className="text-muted-foreground"
                    />
                  )}
                </div>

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

                {/* <div className="flex lg:flex-row justify-between flex-col gap-6 w-full">
                  <div>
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
                  <div>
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
                  </div>
                </div> */}
              </div>
            </CardContent>
          </Card>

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
