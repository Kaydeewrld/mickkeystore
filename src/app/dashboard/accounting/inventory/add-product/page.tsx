"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertTriangle, Loader2 } from "lucide-react";
import { useBranches } from "../../../../../hooks/useBranches";
import {
  superAdminProductsApi,
  Category,
} from "../../../../../api/superAdminProductsApi";
import { vendorsApi, Vendor } from "../../../../../api/vendorsApi";
import { useRouter } from "next/navigation";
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
  selectedBranch: z.string().min(1, "Branch location is required"),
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
});

type ProductFormData = z.infer<typeof productFormSchema>;

const NewItemForm = () => {
  const [showCancelModal, setShowCancelModal] = useState(false);
  const {
    branches,
    loading: branchesLoading,
    error: branchesError,
  } = useBranches();

  const router = useRouter();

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
      selectedBranch: "",
      openingStock: "",
      closingStock: "",
    },
  });

  const quantity = form.watch("quantity");
  const imeiSku = form.watch("imeiSku") || [""];

  // Update IMEI fields when quantity changes
  useEffect(() => {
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
  }, [quantity]);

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
        imeiSku: (data.imeiSku || [""]).filter(Boolean).join(", ") || "",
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
              _id: "",
              name: data.supplier,
              product: "",
              phone_number: "",
              email: "",
              type: "",
            },
        stockLocation: [
          {
            branch: {
              _id: data.selectedBranch,
              name:
                branches.find((b) => b._id === data.selectedBranch)?.name || "",
              address: "",
              state: "",
            },
            openingQuantity: parseInt(data.openingStock) || 0,
            closingQuantity: parseInt(data.closingStock) || 0,
          },
        ],
      };

      const response = await superAdminProductsApi.createProduct(productData);

      if (response.data.product) {
        toast.success("Product created successfully!");
        form.reset();
        setTimeout(() => {
          router.push("/dashboard/accounting/inventory");
        }, 1500);
      }
    } catch (err: unknown) {
      console.error("Error creating product:", err);
      const errorMessage =
        (err as { response?: { data?: { message?: string } } }).response?.data
          ?.message || "Failed to create product";
      toast.error(errorMessage);
    } finally {
      setSaveLoading(false);
    }
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
            Add New Product
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Create a new product entry in your inventory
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
                <CardTitle className="text-xl font-semibold text-gray-900 mb-1">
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
                        <FormLabel className="text-sm font-medium text-gray-900">
                          Item Name <span className="text-red-500">*</span>
                        </FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Enter item name"
                            {...field}
                            className="text-gray-900"
                          />
                        </FormControl>
                        <FormMessage className="text-red-500" />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="category"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium text-gray-900">
                          Category <span className="text-red-500">*</span>
                        </FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value}
                          disabled={categoriesLoading}
                        >
                          <FormControl>
                            <SelectTrigger className="text-gray-900">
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
                        <FormMessage className="text-red-500" />
                        {categoriesError && (
                          <p className="text-xs text-red-500 mt-1">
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
                        <FormLabel className="text-sm font-medium text-gray-900">
                          Quantity
                        </FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            placeholder="Enter quantity"
                            {...field}
                            className="text-gray-900"
                          />
                        </FormControl>
                        <FormMessage className="text-red-500" />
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
                          <FormLabel className="text-sm font-medium text-gray-900">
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
                                        className="text-gray-900"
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
                <CardTitle className="text-xl font-semibold text-gray-900 mb-1">
                  Purchase & Sales Information
                </CardTitle>
                <CardDescription>
                  Enter pricing and supplier details
                </CardDescription>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Purchase Details */}
                <div className="space-y-6">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Purchase Details
                  </h3>

                  <FormField
                    control={form.control}
                    name="costPrice"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium text-gray-900">
                          Cost Price <span className="text-red-500">*</span>
                        </FormLabel>
                        <FormControl>
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 text-sm">
                              ₦
                            </span>
                            <Input
                              placeholder="0.00"
                              {...field}
                              className="pl-8 text-gray-900"
                            />
                          </div>
                        </FormControl>
                        <FormMessage className="text-red-500" />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="profit"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium text-gray-900">
                          Profit (₦)
                        </FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            placeholder="Enter profit amount"
                            {...field}
                            className="text-gray-900"
                          />
                        </FormControl>
                        <FormDescription>
                          Profit will be added to cost price for selling price
                        </FormDescription>
                        <FormMessage className="text-red-500" />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="tax"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium text-gray-900">
                          Tax (%) <span className="text-red-500">*</span>
                        </FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Input
                              type="number"
                              step="0.1"
                              placeholder="7.5"
                              {...field}
                              className="text-gray-900"
                            />
                          </div>
                        </FormControl>
                        <FormDescription>
                          Tax percentage (default: 7.5%)
                        </FormDescription>
                        <FormMessage className="text-red-500" />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="purchaseDescription"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium text-gray-900">
                          Purchase Description{" "}
                          <span className="text-red-500">*</span>
                        </FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Enter purchase description"
                            rows={4}
                            {...field}
                            className="text-gray-900"
                          />
                        </FormControl>
                        <FormMessage className="text-red-500" />
                      </FormItem>
                    )}
                  />
                </div>

                {/* Sales Details */}
                <div className="space-y-6">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Sales Details
                  </h3>

                  <FormItem>
                    <FormLabel className="text-sm font-medium text-gray-900">
                      Selling Price (Auto-calculated)
                    </FormLabel>
                    <FormControl>
                      <Input
                        value={`₦${sellingPrice.toLocaleString("en-US", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}`}
                        readOnly
                        className="bg-gray-50 text-gray-600"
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
                        <FormLabel className="text-sm font-medium text-gray-900">
                          Supplier <span className="text-red-500">*</span>
                        </FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value}
                          disabled={vendorsLoading}
                        >
                          <FormControl>
                            <SelectTrigger className="text-gray-900">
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
                        <FormMessage className="text-red-500" />
                        {vendorsError && (
                          <p className="text-xs text-red-500 mt-1">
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
                        <FormLabel className="text-sm font-medium text-gray-900">
                          Sales Description{" "}
                          <span className="text-red-500">*</span>
                        </FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Enter sales description"
                            rows={4}
                            {...field}
                            className="text-gray-900"
                          />
                        </FormControl>
                        <FormMessage className="text-red-500" />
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
                <CardTitle className="text-xl font-semibold text-gray-900 mb-1">
                  Branch Information
                </CardTitle>
                <CardDescription>
                  Select branch location and stock quantities
                </CardDescription>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
                <FormField
                  control={form.control}
                  name="selectedBranch"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-gray-900">
                        Branch Location <span className="text-red-500">*</span>
                      </FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                        disabled={branchesLoading}
                      >
                        <FormControl>
                          <SelectTrigger className="text-gray-900">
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
                      <FormMessage className="text-red-500" />
                      {branchesError && (
                        <p className="text-xs text-red-500 mt-1">
                          {branchesError}
                        </p>
                      )}
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="openingStock"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-gray-900">
                        Opening Stock <span className="text-red-500">*</span>
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="Enter opening stock"
                          {...field}
                          className="text-gray-900"
                        />
                      </FormControl>
                      <FormMessage className="text-red-500" />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="closingStock"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-gray-900">
                        Closing Stock <span className="text-red-500">*</span>
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="Enter closing stock"
                          {...field}
                          className="text-gray-900"
                        />
                      </FormControl>
                      <FormMessage className="text-red-500" />
                    </FormItem>
                  )}
                />
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-4 pt-4 border-t border-gray-200">
                <Button
                  type="submit"
                  disabled={
                    branchesLoading ||
                    categoriesLoading ||
                    vendorsLoading ||
                    saveLoading
                  }
                  className="bg-[#E866B7] hover:bg-[#D840A3] text-white"
                >
                  {saveLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Saving...
                    </>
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
