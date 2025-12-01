"use client";

import Link from "next/link";
import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Loader2 } from "lucide-react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useBranches } from "../../../../../hooks/useBranches";
import {
  superAdminProductsApi,
  Category,
} from "../../../../../api/superAdminProductsApi";
import { vendorsApi, Vendor } from "../../../../../api/vendorsApi";
import { frontdeskApi } from "../../../../../api/frontdeskApi";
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
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AxiosError } from "axios";
import { Icon } from "@iconify/react";

// Zod schema for product form
const productFormSchema = z.object({
  itemName: z.string().min(1, "Item name is required"),
  category: z.string().min(1, "Category is required"),
  quantity: z.string().optional(),
  imeiSku: z.array(z.string()).optional(),
  costPrice: z.string().min(1, "Cost price is required"),
  profit: z.string().optional(),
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
  selectedBranch: z.string().min(1, "Branch is required"),
  openingStock: z.string().min(1, "Opening stock is required"),
  closingStock: z.string().min(1, "Closing stock is required"),
});

type ProductFormData = z.infer<typeof productFormSchema>;

const NewItemForm = () => {
  const router = useRouter();
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [imeiFields, setImeiFields] = useState<string[]>([""]);

  const { branches, loading: branchesLoading } = useBranches({
    status: "Active",
    limit: 100,
  });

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
      selectedBranch: "",
      openingStock: "",
      closingStock: "",
    },
  });

  const quantity = form.watch("quantity");

  // Update IMEI fields when quantity changes
  useEffect(() => {
    const quantityNum = parseInt(quantity || "0") || 0;
    if (quantityNum > 0) {
      const newImeiFields = Array(quantityNum)
        .fill("")
        .map((_, index) => {
          return imeiFields[index] || "";
        });
      // Fill remaining slots with empty strings
      while (newImeiFields.length < quantityNum) {
        newImeiFields.push("");
      }
      setImeiFields(newImeiFields.slice(0, quantityNum));
      form.setValue("imeiSku", newImeiFields.slice(0, quantityNum));
    } else {
      setImeiFields([""]);
      form.setValue("imeiSku", [""]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quantity]);

  // Fetch categories
  const { data: categoriesData, isLoading: categoriesLoading } = useQuery({
    queryKey: ["categories"],
    queryFn: async (): Promise<Category[]> => {
      const response = await superAdminProductsApi.getCategories();
      return response.data.categories || [];
    },
  });

  const categories = categoriesData || [];

  // Fetch vendors
  const { data: vendorsData, isLoading: vendorsLoading } = useQuery({
    queryKey: ["vendors"],
    queryFn: async (): Promise<Vendor[]> => {
      const response = await vendorsApi.getVendors();
      if (response.data.success && response.data.data) {
        return response.data.data;
      }
      return [];
    },
  });

  const vendors = vendorsData || [];

  // Create product mutation
  const createProductMutation = useMutation({
    mutationFn: async (data: ProductFormData) => {
      const costPrice = parseFloat(data.costPrice);
      const profit = parseFloat(data.profit || "0") || 0;
      const sellingPrice = costPrice + profit;

      const selectedCategory = categories.find(
        (cat) => cat._id === data.category
      );
      const selectedVendor = vendors.find(
        (vendor) => vendor.name === data.supplier
      );

      // Build product data - branch should be just the _id string
      // frontdeskApi expects imeiSku as string, so join the array
      const imeiSkuString =
        data.imeiSku?.filter((imei) => imei.trim() !== "").join(", ") || "";

      const productData = {
        itemName: data.itemName,
        category: selectedCategory?._id || data.category,
        quantity: parseInt(data.quantity || "0") || 0,
        imeiSku: data.imeiSku, // Convert array to string for frontdeskApi
        costPrice: costPrice,
        sellingPrice: sellingPrice,
        purchaseDescription: data.purchaseDescription,
        sellingDescription: data.salesDescription,
        tax: parseFloat(data.tax) || 7.5,
        profit: data.profit || "0",
        vendor: selectedVendor?._id || data.supplier,
        stockLocation: [
          {
            branch: data.selectedBranch, // Just the _id string
            openingQuantity: parseInt(data.openingStock) || 0,
            closingQuantity: parseInt(data.closingStock) || 0,
          },
        ],
      };

      return await frontdeskApi.createProduct(productData);
    },
    onSuccess: () => {
      toast.success("Product created successfully!");
      form.reset();
      setTimeout(() => {
        router.push("/dashboard/front-desk/inventory");
      }, 1500);
    },
    onError: (error: AxiosError) => {
      const errorMessage =
        error.response?.data &&
        typeof error.response.data === "object" &&
        "error" in error.response.data
          ? (error.response.data as { error: string }).error
          : error.response?.data &&
            typeof error.response.data === "object" &&
            "message" in error.response.data
          ? (error.response.data as { message: string }).message
          : "Failed to create product. Please try again.";
      toast.error(errorMessage);
    },
  });

  const onSubmit = (data: ProductFormData) => {
    createProductMutation.mutate(data);
  };

  const handleCancel = () => {
    setShowCancelModal(true);
  };

  const handleLeaveAndDiscard = () => {
    form.reset();
    setImeiFields([""]);
    setShowCancelModal(false);
    router.back();
  };

  const isLoading = createProductMutation.isPending;

  // Calculate selling price for display
  const costPrice = parseFloat(form.watch("costPrice") || "0") || 0;
  const profit = parseFloat(form.watch("profit") || "0") || 0;
  const calculatedSellingPrice = costPrice + profit;

  return (
    <div className="space-y-6 p-4 lg:p-8 bg-background min-h-screen">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
            Add New Product
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Create a new product entry in the inventory
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
          <Button
            asChild
            className="bg-primary hover:bg-primary/90 text-primary-foreground"
          >
            <Link href="/dashboard/front-desk/inventory">
              <Plus className="w-4 h-4 mr-2" />
              Back to Inventory
            </Link>
          </Button>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* New Item Section */}
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">New Item</CardTitle>
              <CardDescription>Enter basic product information</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Left Column: Item Details */}
                <div className="space-y-6">
                  <FormField
                    control={form.control}
                    name="itemName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-destructive">
                          Item Name *
                        </FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Enter item name"
                            {...field}
                            className="bg-card"
                          />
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
                        <FormLabel className="text-destructive">
                          Category *
                        </FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value}
                          disabled={categoriesLoading}
                        >
                          <FormControl>
                            <SelectTrigger className="bg-card">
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
                        <FormLabel>Quantity</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            placeholder="Enter quantity"
                            {...field}
                            className="bg-card"
                          />
                        </FormControl>
                        <FormMessage />
                        <FormDescription>
                          Optional: Product quantity
                        </FormDescription>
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
                          <FormLabel>IMEI/SKU</FormLabel>
                          <div className="space-y-3 max-h-64 overflow-y-auto">
                            {imeiFields.map((_, index) => (
                              <FormField
                                key={index}
                                control={form.control}
                                name={`imeiSku.${index}`}
                                render={({ field }) => (
                                  <FormItem>
                                    <FormControl>
                                      <Input
                                        placeholder={`Enter IMEI/SKU ${
                                          index + 1
                                        }`}
                                        {...field}
                                        className="bg-card"
                                        onChange={(e) => {
                                          field.onChange(e);
                                          const newImeiFields = [...imeiFields];
                                          newImeiFields[index] = e.target.value;
                                          setImeiFields(newImeiFields);
                                          form.setValue(
                                            "imeiSku",
                                            newImeiFields
                                          );
                                        }}
                                      />
                                    </FormControl>
                                  </FormItem>
                                )}
                              />
                            ))}
                          </div>
                          <FormDescription>
                            Optional: Enter IMEI/SKU for each item
                          </FormDescription>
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
            <CardHeader>
              <CardTitle className="text-xl">Purchase Information</CardTitle>
              <CardDescription>
                Enter purchase and sales details
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Purchase Details */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-foreground">
                    Purchase Details
                  </h3>

                  <FormField
                    control={form.control}
                    name="costPrice"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-destructive">
                          Cost Price *
                        </FormLabel>
                        <FormControl>
                          <div className="relative">
                            <span className="absolute left-2 top-1/2 transform -translate-y-1/2 text-muted-foreground bg-muted px-2 py-2 rounded-lg text-sm">
                              NGN
                            </span>
                            <Input
                              type="number"
                              step="0.01"
                              placeholder="0.00"
                              {...field}
                              className="bg-card pl-16"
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
                        <FormLabel>Profit (NGN)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.01"
                            placeholder="Enter intended profit"
                            {...field}
                            className="bg-card"
                          />
                        </FormControl>
                        <FormMessage />
                        <FormDescription>
                          Optional: Profit amount to add to cost price
                        </FormDescription>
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
                          <Input
                            type="number"
                            step="0.1"
                            placeholder="7.5"
                            {...field}
                            className="bg-card"
                          />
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
                        <FormLabel className="text-destructive">
                          Purchase Description *
                        </FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Enter purchase description"
                            rows={4}
                            {...field}
                            className="bg-card resize-none"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {/* Sales Details */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-foreground">
                    Sales Details
                  </h3>

                  <div>
                    <label className="block text-sm font-medium text-muted-foreground mb-2">
                      Selling Price (Automated)
                    </label>
                    <Input
                      value={
                        calculatedSellingPrice > 0
                          ? `NGN ${calculatedSellingPrice.toFixed(2)}`
                          : "Selling Price (Automated)"
                      }
                      readOnly
                      className="bg-muted text-muted-foreground cursor-not-allowed"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Calculated from cost price + profit
                    </p>
                  </div>

                  <FormField
                    control={form.control}
                    name="supplier"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-destructive">
                          Supplier *
                        </FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value}
                          disabled={vendorsLoading}
                        >
                          <FormControl>
                            <SelectTrigger className="bg-card">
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
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="salesDescription"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-destructive">
                          Sales Description *
                        </FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Enter sales description"
                            rows={4}
                            {...field}
                            className="bg-card resize-none"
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
            <CardHeader>
              <CardTitle className="text-xl">Branch Information</CardTitle>
              <CardDescription>
                Select branch location and stock quantities
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <FormField
                  control={form.control}
                  name="selectedBranch"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-destructive">
                        Branch Location *
                      </FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                        disabled={branchesLoading}
                      >
                        <FormControl>
                          <SelectTrigger className="bg-card">
                            <SelectValue placeholder="Select branch" />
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
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="openingStock"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-destructive">
                        Opening Stock *
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="Enter opening stock quantity"
                          {...field}
                          className="bg-card"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="closingStock"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-destructive">
                        Closing Stock *
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="Enter closing stock quantity"
                          {...field}
                          className="bg-card"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-4 pt-4">
                <Button
                  type="submit"
                  disabled={
                    branchesLoading ||
                    categoriesLoading ||
                    vendorsLoading ||
                    isLoading
                  }
                  className="bg-primary hover:bg-primary/90 text-primary-foreground"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Icon icon="mage:check" className="w-4 h-4 mr-2" />
                      Save Item
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCancel}
                  disabled={isLoading}
                  className="bg-card"
                >
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        </form>
      </Form>

      {/* Cancel Modal */}
      <AlertDialog open={showCancelModal} onOpenChange={setShowCancelModal}>
        <AlertDialogContent className="bg-card border-border">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Icon
                icon="mage:alert-triangle"
                className="w-5 h-5 text-orange-500"
              />
              Leave without saving?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-muted-foreground">
              If you leave, your unsaved changes will be discarded.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-card">Stay Here</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleLeaveAndDiscard}
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
            >
              Leave & Discard Changes
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default NewItemForm;
