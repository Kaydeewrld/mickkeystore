"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertTriangle, Loader2, Plus, X } from "lucide-react";
import { useBranches } from "../../../../../hooks/useBranches";
import {
  superAdminProductsApi,
  Category,
} from "../../../../../api/superAdminProductsApi";
import { vendorsApi, Vendor } from "../../../../../api/vendorsApi";
import { useRouter, useSearchParams } from "next/navigation";
import { useProduct } from "@/hooks/useProduct";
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
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";

// Zod schema for product form validation
const productFormSchema = z.object({
  itemName: z.string().min(1, "Item name is required"),
  category: z.string().min(1, "Category is required"),
  quantity: z
    .string()
    .refine((val) => val === "" || (!isNaN(Number(val)) && Number(val) >= 0), {
      message: "Quantity must be a valid number",
    }),
  imeiSku: z.array(z.string()).optional(),
  costPrice: z
    .string()
    .min(1, "Cost price is required")
    .refine((val) => !isNaN(Number(val)) && Number(val) > 0, {
      message: "Cost price must be a positive number",
    }),
  profit: z
    .string()
    .refine((val) => val === "" || (!isNaN(Number(val)) && Number(val) >= 0), {
      message: "Profit must be a valid number",
    }),
  tax: z
    .string()
    .min(1, "Tax is required")
    .refine(
      (val) => {
        const num = parseFloat(val);
        return !isNaN(num) && num >= 0 && num <= 100;
      },
      {
        message: "Tax must be a number between 0 and 100",
      }
    ),
  purchaseDescription: z.string().min(1, "Purchase description is required"),
  salesDescription: z.string().min(1, "Sales description is required"),
  supplier: z.string().min(1, "Supplier is required"),
  stockLocations: z
    .array(
      z.object({
        branchId: z.string().min(1, "Branch location is required"),
        openingStock: z
          .string()
          .min(1, "Opening stock is required")
          .refine((val) => !isNaN(Number(val)) && Number(val) >= 0, {
            message: "Opening stock must be a valid number",
          }),
        closingStock: z
          .string()
          .min(1, "Closing stock is required")
          .refine((val) => !isNaN(Number(val)) && Number(val) >= 0, {
            message: "Closing stock must be a valid number",
          }),
      })
    )
    .min(1, "At least one branch location is required"),
});

type ProductFormData = z.infer<typeof productFormSchema>;

const NewItemForm = () => {
  const [showCancelModal, setShowCancelModal] = useState(false);
  const searchParams = useSearchParams();
  const productId = searchParams?.get("id");
  const isEditMode = !!productId;

  const {
    branches,
    loading: branchesLoading,
    error: branchesError,
  } = useBranches();

  const router = useRouter();

  // Fetch product if editing
  const { product: existingProduct, loading: productLoading } =
    useProduct(productId);

  // Categories state
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);

  // Vendors state
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [vendorsLoading, setVendorsLoading] = useState(true);
  const [vendorsError, setVendorsError] = useState<string | null>(null);

  // Form submission state
  const [saveLoading, setSaveLoading] = useState(false);

  // Initialize form with React Hook Form
  const form = useForm<ProductFormData>({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      itemName: "",
      category: "",
      quantity: "",
      imeiSku: [""],
      costPrice: "",
      profit: "",
      tax: "7.5",
      purchaseDescription: "",
      salesDescription: "",
      supplier: "",
      stockLocations: [
        {
          branchId: "",
          openingStock: "",
          closingStock: "",
        },
      ],
    },
  });

  // Prefill form when product is loaded (edit mode)
  useEffect(() => {
    if (existingProduct && isEditMode && !productLoading) {
      // Calculate profit from selling price and cost price
      const profitValue =
        existingProduct.sellingPrice - existingProduct.costPrice;

      // Map stock locations
      const stockLocations =
        existingProduct.stockLocation &&
        existingProduct.stockLocation.length > 0
          ? existingProduct.stockLocation.map((loc) => ({
              branchId: loc.branch?._id || "",
              openingStock: loc.openingQuantity?.toString() || "0",
              closingStock: loc.closingQuantity?.toString() || "0",
            }))
          : [
              {
                branchId: "",
                openingStock: "",
                closingStock: "",
              },
            ];

      // Handle IMEI/SKU - use existing values or create array based on quantity
      const quantityNum = existingProduct.quantity || 0;
      let imeiSkuArray: string[] = [];
      if (existingProduct.imeiSku && existingProduct.imeiSku.length > 0) {
        imeiSkuArray = existingProduct.imeiSku;
      } else if (quantityNum > 0) {
        // If no IMEI/SKU but quantity exists, create empty array of that length
        imeiSkuArray = Array(quantityNum).fill("");
      } else {
        imeiSkuArray = [""];
      }

      // Reset form with existing product data
      form.reset({
        itemName: existingProduct.itemName || "",
        category: existingProduct.category?._id || "",
        quantity: quantityNum.toString() || "",
        imeiSku: imeiSkuArray,
        costPrice: existingProduct.costPrice?.toString() || "",
        profit: profitValue?.toString() || "",
        tax: existingProduct.tax?.toString() || "7.5",
        purchaseDescription: existingProduct.purchaseDescription || "",
        salesDescription: existingProduct.sellingDescription || "",
        supplier: existingProduct.vendor?.name || "",
        stockLocations: stockLocations,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [existingProduct, isEditMode, productLoading]);

  // Use field array for dynamic stock locations
  const {
    fields: stockLocationFields,
    append: appendStockLocation,
    remove: removeStockLocation,
  } = useFieldArray({
    control: form.control,
    name: "stockLocations",
  });

  const quantity = form.watch("quantity");
  const imeiSku = form.watch("imeiSku") || [""];

  // Update IMEI fields when quantity changes (only in create mode, not edit mode)
  useEffect(() => {
    // Don't auto-update IMEI fields in edit mode - let user manage them manually
    if (isEditMode) return;

    const quantityNum = parseInt(quantity) || 0;
    const currentImeiCount = imeiSku.length;

    if (quantityNum > currentImeiCount) {
      const newImeiFields = [...imeiSku];
      for (let i = currentImeiCount; i < quantityNum; i++) {
        newImeiFields.push("");
      }
      form.setValue("imeiSku", newImeiFields);
    } else if (quantityNum < currentImeiCount && quantityNum > 0) {
      const newImeiFields = imeiSku.slice(0, quantityNum);
      form.setValue("imeiSku", newImeiFields);
    } else if (quantityNum === 0) {
      form.setValue("imeiSku", [""]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quantity, isEditMode]);

  // Fetch categories on component mount
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        setCategoriesLoading(true);
        setCategoriesError(null);
        const response = await superAdminProductsApi.getCategories();
        if (response.data.categories) {
          setCategories(response.data.categories);
        }
      } catch (err: unknown) {
        console.error("Error fetching categories:", err);
        setCategoriesError(
          (err as { response?: { data?: { message?: string } } }).response?.data
            ?.message || "Failed to load categories"
        );
      } finally {
        setCategoriesLoading(false);
      }
    };

    fetchCategories();
  }, []);

  // Fetch vendors on component mount
  useEffect(() => {
    const fetchVendors = async () => {
      try {
        setVendorsLoading(true);
        setVendorsError(null);
        const response = await vendorsApi.getVendors();
        if (response.data.success && response.data.data) {
          setVendors(response.data.data);
        }
      } catch (err: unknown) {
        console.error("Error fetching vendors:", err);
        setVendorsError(
          (err as { response?: { data?: { message?: string } } }).response?.data
            ?.message || "Failed to load vendors"
        );
      } finally {
        setVendorsLoading(false);
      }
    };

    fetchVendors();
  }, []);

  // Watch cost price and profit for selling price calculation
  const costPrice = form.watch("costPrice");
  const profit = form.watch("profit");

  // Calculate selling price
  const sellingPrice = useMemo(() => {
    const costPriceNum = parseFloat(costPrice) || 0;
    const profitNum = parseFloat(profit) || 0;
    return costPriceNum + profitNum;
  }, [costPrice, profit]);

  const handleCancel = () => {
    setShowCancelModal(true);
  };

  const handleLeaveAndDiscard = () => {
    form.reset();
    setShowCancelModal(false);
  };

  const onSubmit = async (data: ProductFormData) => {
    try {
      setSaveLoading(true);

      // Find selected category and vendor
      const selectedCategory = categories.find(
        (cat) => cat._id === data.category
      );
      const selectedVendor = vendors.find(
        (vendor) => vendor.name === data.supplier
      );

      // Calculate selling price
      const costPrice = parseFloat(data.costPrice);
      const profit = parseFloat(data.profit) || 0;
      const calculatedSellingPrice = costPrice + profit;
      const taxValue = parseFloat(data.tax);

      // Build product data
      const productData = {
        itemName: data.itemName,
        category: selectedCategory || {
          _id: data.category,
          name: data.category,
          description: "",
        },
        quantity: parseInt(data.quantity) || 0,
        imeiSku: (data.imeiSku || [""]).filter(Boolean) || [],
        costPrice: costPrice,
        sellingPrice: calculatedSellingPrice,
        purchaseDescription: data.purchaseDescription,
        sellingDescription: data.salesDescription,
        tax: taxValue,
        profit: data.profit,
        vendor: selectedVendor
          ? {
              _id: selectedVendor._id,
              name: selectedVendor.name,
              product: selectedVendor.products.join(", ") || "",
              phone_number: selectedVendor.phone_number || "",
              email: selectedVendor.email || "",
              type: selectedVendor.type || "",
            }
          : {
              _id: existingProduct?.vendor?._id || "",
              name: data.supplier,
              product: "",
              phone_number: "",
              email: "",
              type: "",
            },
        stockLocation: data.stockLocations.map((location) => {
          const branch = branches.find((b) => b._id === location.branchId);
          return {
            branch: {
              _id: location.branchId,
              name: branch?.name || "",
              address: branch?.address || "",
              state: branch?.state || "",
            },
            openingQuantity: parseInt(location.openingStock) || 0,
            closingQuantity: parseInt(location.closingStock) || 0,
          };
        }),
      };

      if (isEditMode && productId) {
        // Update existing product
        const response = await superAdminProductsApi.updateProduct(
          productId,
          productData
        );

        if (response.data.product) {
          toast.success("Product updated successfully!");
          setTimeout(() => {
            router.push("/dashboard/accounting/inventory");
          }, 1500);
        }
      } else {
        // Create new product
        const response = await superAdminProductsApi.createProduct(productData);

        if (response.data.product) {
          toast.success("Product created successfully!");
          form.reset();
          setTimeout(() => {
            router.push("/dashboard/accounting/inventory");
          }, 1500);
        }
      }
    } catch (err: unknown) {
      console.error(
        `Error ${isEditMode ? "updating" : "creating"} product:`,
        err
      );
      const errorMessage =
        (err as { response?: { data?: { message?: string } } }).response?.data
          ?.message || `Failed to ${isEditMode ? "update" : "create"} product`;
      toast.error(errorMessage);
    } finally {
      setSaveLoading(false);
    }
  };

  // Show loading state when fetching product in edit mode
  if (isEditMode && productLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Loading product details...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
            {isEditMode ? "Edit Product" : "Add New Product"}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {isEditMode
              ? "Update product information in your inventory"
              : "Create a new product entry in your inventory"}
          </p>
        </div>
      </div>

      {/* Main Form */}
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* New Item Section */}
          <Card>
            <CardContent className="p-6">
              <div className="mb-6">
                <CardTitle className="text-xl font-semibold text-foreground mb-1">
                  Product Information
                </CardTitle>
                <CardDescription>
                  Enter the basic details of the product
                </CardDescription>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Left Column: Item Details */}
                <div className="space-y-6">
                  <FormField
                    control={form.control}
                    name="itemName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium text-foreground">
                          Item Name <span className="text-destructive">*</span>
                        </FormLabel>
                        <FormControl>
                          <Input placeholder="Enter item name" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="category"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium text-foreground">
                          Category <span className="text-destructive">*</span>
                        </FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value}
                          disabled={categoriesLoading}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select category" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {categories.map((category) => (
                              <SelectItem
                                key={category._id}
                                value={category._id}
                              >
                                {category.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                        {categoriesError && (
                          <p className="text-xs text-destructive mt-1">
                            {categoriesError}
                          </p>
                        )}
                      </FormItem>
                    )}
                  />
                </div>

                {/* Right Column: Quantity & IMEI */}
                <div className="space-y-6">
                  <FormField
                    control={form.control}
                    name="quantity"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium text-foreground">
                          Quantity
                        </FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            placeholder="Enter quantity"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Dynamic IMEI/SKU Fields */}
                  {quantity && parseInt(quantity) > 0 && (
                    <FormField
                      control={form.control}
                      name="imeiSku"
                      render={() => (
                        <FormItem>
                          <FormLabel className="text-sm font-medium text-foreground">
                            IMEI/SKU
                          </FormLabel>
                          <div className="space-y-3 max-h-64 overflow-y-auto">
                            {imeiSku.map((_, index) => (
                              <FormField
                                key={index}
                                control={form.control}
                                name={`imeiSku.${index}`}
                                render={({ field }) => (
                                  <FormItem>
                                    <FormControl>
                                      <Input
                                        placeholder={`IMEI/SKU ${index + 1}`}
                                        {...field}
                                      />
                                    </FormControl>
                                  </FormItem>
                                )}
                              />
                            ))}
                          </div>
                        </FormItem>
                      )}
                    />
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Purchase Information Section */}
          <Card>
            <CardContent className="p-6">
              <div className="mb-6">
                <CardTitle className="text-xl font-semibold text-foreground mb-1">
                  Purchase & Sales Information
                </CardTitle>
                <CardDescription>
                  Enter pricing and supplier details
                </CardDescription>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Purchase Details */}
                <div className="space-y-6">
                  <h3 className="text-lg font-semibold text-foreground">
                    Purchase Details
                  </h3>

                  <FormField
                    control={form.control}
                    name="costPrice"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium text-foreground">
                          Cost Price <span className="text-destructive">*</span>
                        </FormLabel>
                        <FormControl>
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground text-sm">
                              ₦
                            </span>
                            <Input
                              placeholder="0.00"
                              {...field}
                              className="pl-8"
                            />
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="profit"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium text-foreground">
                          Profit (₦)
                        </FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            placeholder="Enter profit amount"
                            {...field}
                          />
                        </FormControl>
                        <FormDescription>
                          Profit will be added to cost price for selling price
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="tax"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium text-foreground">
                          Tax (%) <span className="text-destructive">*</span>
                        </FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Input
                              type="number"
                              step="0.1"
                              placeholder="7.5"
                              {...field}
                            />
                          </div>
                        </FormControl>
                        <FormDescription>
                          Tax percentage (default: 7.5%)
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="purchaseDescription"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium text-foreground">
                          Purchase Description{" "}
                          <span className="text-destructive">*</span>
                        </FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Enter purchase description"
                            rows={4}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {/* Sales Details */}
                <div className="space-y-6">
                  <h3 className="text-lg font-semibold text-foreground">
                    Sales Details
                  </h3>

                  <FormItem>
                    <FormLabel className="text-sm font-medium text-foreground">
                      Selling Price (Auto-calculated)
                    </FormLabel>
                    <FormControl>
                      <Input
                        value={`₦${sellingPrice.toLocaleString("en-US", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}`}
                        readOnly
                        className="bg-muted text-muted-foreground"
                      />
                    </FormControl>
                    <FormDescription>
                      Calculated from cost price + profit
                    </FormDescription>
                  </FormItem>

                  <FormField
                    control={form.control}
                    name="supplier"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium text-foreground">
                          Supplier <span className="text-destructive">*</span>
                        </FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value}
                          disabled={vendorsLoading}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select supplier" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {vendors.map((vendor) => (
                              <SelectItem key={vendor._id} value={vendor.name}>
                                {vendor.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                        {vendorsError && (
                          <p className="text-xs text-destructive mt-1">
                            {vendorsError}
                          </p>
                        )}
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="salesDescription"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium text-foreground">
                          Sales Description{" "}
                          <span className="text-destructive">*</span>
                        </FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Enter sales description"
                            rows={4}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Branch Information Section */}
          <Card>
            <CardContent className="p-6">
              <div className="mb-6">
                <CardTitle className="text-xl font-semibold text-foreground mb-1">
                  Branch Information
                </CardTitle>
                <CardDescription>
                  Select branch location and stock quantities
                </CardDescription>
              </div>

              <div className="space-y-4 mb-6">
                {stockLocationFields.map((field, index) => (
                  <div
                    key={field.id}
                    className="p-4 border border-border rounded-lg bg-muted/30"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="text-sm font-medium text-foreground">
                        Location {index + 1}
                      </h4>
                      {stockLocationFields.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                          onClick={() => removeStockLocation(index)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                      <FormField
                        control={form.control}
                        name={`stockLocations.${index}.branchId`}
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm font-medium text-foreground">
                              Branch Location{" "}
                              <span className="text-destructive">*</span>
                            </FormLabel>
                            <Select
                              onValueChange={field.onChange}
                              value={field.value}
                              disabled={branchesLoading}
                            >
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select branch" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {branches.map((branch) => (
                                  <SelectItem
                                    key={branch._id}
                                    value={branch._id}
                                  >
                                    {branch.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                            {branchesError && index === 0 && (
                              <p className="text-xs text-destructive mt-1">
                                {branchesError}
                              </p>
                            )}
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name={`stockLocations.${index}.openingStock`}
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm font-medium text-foreground">
                              Opening Stock{" "}
                              <span className="text-destructive">*</span>
                            </FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                placeholder="Enter opening stock"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name={`stockLocations.${index}.closingStock`}
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm font-medium text-foreground">
                              Closing Stock{" "}
                              <span className="text-destructive">*</span>
                            </FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                placeholder="Enter closing stock"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>
                ))}

                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    appendStockLocation({
                      branchId: "",
                      openingStock: "",
                      closingStock: "",
                    })
                  }
                  className="w-full"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add More Locations
                </Button>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-4 pt-4 border-t border-border">
                <Button
                  type="submit"
                  disabled={
                    branchesLoading ||
                    categoriesLoading ||
                    vendorsLoading ||
                    saveLoading ||
                    (isEditMode && productLoading)
                  }
                  className="bg-[#E866B7] hover:bg-[#D840A3] text-white"
                >
                  {saveLoading || (isEditMode && productLoading) ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      {isEditMode && productLoading
                        ? "Loading..."
                        : isEditMode
                        ? "Updating..."
                        : "Saving..."}
                    </>
                  ) : isEditMode ? (
                    "Update Product"
                  ) : (
                    "Save Product"
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCancel}
                  disabled={saveLoading}
                >
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        </form>
      </Form>

      {/* Cancel Confirmation Dialog */}
      <Dialog open={showCancelModal} onOpenChange={setShowCancelModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-500" />
              Leave without saving?
            </DialogTitle>
            <DialogDescription>
              If you leave, your unsaved changes will be discarded.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowCancelModal(false)}
            >
              Stay Here
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleLeaveAndDiscard}
            >
              Leave & Discard Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default NewItemForm;
