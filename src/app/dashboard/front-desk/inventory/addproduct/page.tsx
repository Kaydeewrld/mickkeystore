"use client";

import React, {
  useState,
  useEffect,
  useMemo,
  Suspense,
  useCallback,
} from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  Loader2,
  Plus,
  X,
  Search,
  Check,
  UserPlus,
  ChevronsUpDown,
} from "lucide-react";
import { useBranches } from "../../../../../hooks/useBranches";
import {
  superAdminProductsApi,
  Category,
  CreateProduct,
  Product,
} from "../../../../../api/superAdminProductsApi";
import { vendorsApi, Vendor } from "../../../../../api/vendorsApi";
import { useRouter, useSearchParams } from "next/navigation";
import { useProduct } from "@/hooks/useProduct";
import { CreateVendorModal } from "@/components/vendors/CreateVendorModal";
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
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

// Zod schema for product form validation
const productFormSchema = z.object({
  sellingPrice: z
    .string()
    .min(1, "Selling price is required")
    .refine(
      (val) => {
        const numValue = val.replace(/,/g, "");
        return !isNaN(Number(numValue)) && Number(numValue) > 0;
      },
      {
        message: "Selling price must be a positive number",
      }
    ),
  itemName: z.string().min(1, "Item name is required"),
  quantity: z
    .string()
    .refine((val) => val === "" || (!isNaN(Number(val)) && Number(val) >= 0), {
      message: "Quantity must be a valid number",
    }),
  imeiSku: z.array(z.string()).optional(),
  productUnits: z
    .array(
      z.object({
        imei: z.string().min(1, "IMEI is required"),
        status: z.string().min(1, "Status is required"),
        branch: z.string().min(1, "Branch is required"),
        notes: z.string().optional(),
      })
    )
    .optional(),
  costPrice: z
    .string()
    .min(1, "Cost price is required")
    .refine(
      (val) => {
        const numValue = val.replace(/,/g, "");
        return !isNaN(Number(numValue)) && Number(numValue) > 0;
      },
      {
        message: "Cost price must be a positive number",
      }
    ),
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
  sellingTax: z
    .string()
    .optional()
    .refine(
      (val) => {
        if (!val || val === "") return true;
        const num = parseFloat(val);
        return !isNaN(num) && num >= 0 && num <= 100;
      },
      {
        message: "Selling tax must be a number between 0 and 100",
      }
    ),
  purchaseDescription: z.string().optional(),
  salesDescription: z.string().optional(),
  stockLocations: z
    .array(
      z.object({
        branchId: z.string().min(1, "Branch location is required"),
        openingStock: z
          .string()
          .optional()
          .refine((val) => !isNaN(Number(val)) && Number(val) >= 0, {
            message: "Opening stock must be a valid number",
          }),
        closingStock: z
          .string()
          .optional()
          .refine((val) => !isNaN(Number(val)) && Number(val) >= 0, {
            message: "Closing stock must be a valid number",
          }),
      })
    )
    .min(1, "At least one branch location is required"),
});

type ProductFormData = z.infer<typeof productFormSchema>;

// Helper function to format number with commas
const formatNumberWithCommas = (value: string): string => {
  const numericValue = value.replace(/[^\d.]/g, "");
  if (!numericValue || numericValue === ".") return "";

  const parts = numericValue.split(".");
  const integerPart = parts[0] || "";
  const decimalPart = parts[1] ? `.${parts[1]}` : "";

  const formattedInteger = integerPart
    ? new Intl.NumberFormat("en-NG").format(parseFloat(integerPart) || 0)
    : "";

  return formattedInteger + decimalPart;
};

// Helper function to remove commas from a string
const removeCommas = (value: string): string => {
  return value.replace(/,/g, "");
};

const NewItemForm = () => {
  const [showCancelModal, setShowCancelModal] = useState(false);
  const searchParams = useSearchParams();
  const productId = searchParams?.get("id");
  const isEditMode = !!productId;

  // Product search state
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Product[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchDebounceTimer, setSearchDebounceTimer] =
    useState<NodeJS.Timeout | null>(null);

  // Separate state for select fields to allow independent processing
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedVendor, setSelectedVendor] = useState("");
  const [vendorOpen, setVendorOpen] = useState(false);
  const [selectedPurchaseSource, setSelectedPurchaseSource] = useState("");

  const {
    branches,
    loading: branchesLoading,
    error: branchesError,
  } = useBranches();

  const router = useRouter();

  // Fetch product if editing via URL param
  const { product: existingProduct, loading: productLoading } =
    useProduct(productId);

  // Vendor modal state
  const [createVendorModalOpen, setCreateVendorModalOpen] = useState(false);

  // Fetch categories using useQuery
  const {
    data: categoriesData,
    isLoading: categoriesLoading,
    error: categoriesErrorQuery,
  } = useQuery({
    queryKey: ["categories"] as const,
    queryFn: async () => {
      const response = await superAdminProductsApi.getCategories();
      return response.data.categories || [];
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
    cacheTime: 1000 * 60 * 10, // 10 minutes
  });

  const categories = categoriesData || [];
  const categoriesError = categoriesErrorQuery
    ? categoriesErrorQuery instanceof Error
      ? categoriesErrorQuery.message
      : String(categoriesErrorQuery)
    : null;

  // Fetch vendors using useQuery
  const {
    data: vendorsData,
    isLoading: vendorsLoading,
    error: vendorsErrorQuery,
    refetch: refetchVendors,
  } = useQuery({
    queryKey: ["vendors"] as const,
    queryFn: async () => {
      const response = await vendorsApi.getVendors({
        limit: 200,
      });
      return response.data.data || [];
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
    cacheTime: 1000 * 60 * 10, // 10 minutes
  });

  const vendors = vendorsData || [];
  const vendorsError = vendorsErrorQuery
    ? vendorsErrorQuery instanceof Error
      ? vendorsErrorQuery.message
      : String(vendorsErrorQuery)
    : null;

  // Form submission state
  const [saveLoading, setSaveLoading] = useState(false);

  // Initialize form with React Hook Form
  const form = useForm<ProductFormData>({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      itemName: "",
      quantity: "",
      imeiSku: [""],
      productUnits: [],
      costPrice: "",
      sellingPrice: "",
      profit: "",
      tax: "7.5",
      sellingTax: "",
      purchaseDescription: "",
      salesDescription: "",
      stockLocations: [
        {
          branchId: "",
          openingStock: "",
          closingStock: "",
        },
      ],
    },
  });

  // Search products function
  const searchProducts = useCallback(async (query: string) => {
    if (!query || query.trim().length < 2) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    try {
      setIsSearching(true);
      const response = await superAdminProductsApi.getProducts({
        search: query.trim(),
        limit: 10,
        page: 1,
      });

      if (response.data.products) {
        setSearchResults(response.data.products);
      } else {
        setSearchResults([]);
      }
    } catch (err) {
      console.error("Error searching products:", err);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  }, []);

  // Debounced search
  useEffect(() => {
    if (searchDebounceTimer) {
      clearTimeout(searchDebounceTimer);
    }

    if (searchQuery.trim().length >= 2) {
      const timer = setTimeout(() => {
        searchProducts(searchQuery);
      }, 300);
      setSearchDebounceTimer(timer);
    } else {
      setSearchResults([]);
    }

    return () => {
      if (searchDebounceTimer) {
        clearTimeout(searchDebounceTimer);
      }
    };
  }, [searchQuery, searchProducts]);

  // Load product data into form
  const loadProductIntoForm = (product: Product) => {
    const categoryId =
      typeof product.category === "string"
        ? product.category
        : product.category?._id || "";

    const vendorId =
      typeof product.vendor === "string"
        ? product.vendor
        : product.vendor?._id || "";


    const purchaseSourceValue =
      (
        product as Product & { purchaseSource?: string; purchaseType?: string }
      ).purchaseSource ||
      (product as Product & { purchaseType?: string }).purchaseType ||
      "";

    const profitValue = product.sellingPrice - product.costPrice;

    const stockLocations =
      product.stockLocation && product.stockLocation.length > 0
        ? product.stockLocation.map((loc) => ({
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

    const quantityNum = product.quantity || 0;
    let imeiSkuArray: string[] = [];
    if (product.imeiSku && product.imeiSku.length > 0) {
      imeiSkuArray = product.imeiSku;
    } else if (quantityNum > 0) {
      imeiSkuArray = Array(quantityNum).fill("");
    } else {
      imeiSkuArray = [""];
    }

    let productUnitsArray: Array<{
      imei: string;
      status: string;
      branch: string;
      notes?: string;
    }> = [];

    if (product.productUnits && product.productUnits.length > 0) {
      productUnitsArray = product.productUnits.map((unit) => ({
        imei: unit.imei,
        status: unit.status,
        branch:
          typeof unit.branch === "string"
            ? unit.branch
            : unit.branch?._id || "",
        notes: unit.notes || "",
      }));
    } else if (product.imeiSku && product.imeiSku.length > 0) {
      productUnitsArray = product.imeiSku.map((imei) => ({
        imei: imei,
        status: "available",
        branch: stockLocations[0]?.branchId || "",
        notes: "",
      }));
    }

    form.reset({
      itemName: product.itemName || "",
      quantity: quantityNum.toString() || "",
      imeiSku: imeiSkuArray,
      productUnits: productUnitsArray,
      costPrice: formatNumberWithCommas(product.costPrice?.toString() || ""),
      sellingPrice: formatNumberWithCommas(
        product.sellingPrice?.toString() || ""
      ),
      profit: formatNumberWithCommas(profitValue?.toString() || ""),
      tax: product.tax?.toString() || "7.5",
      sellingTax:
        (
          product as Product & { sellingTax?: number }
        ).sellingTax?.toString() || "",
      purchaseDescription: product.purchaseDescription || "",
      salesDescription: product.sellingDescription || "",
      stockLocations: stockLocations,
    });

    // Set select field values independently (use IDs to match SelectItem values)
    setSelectedCategory(categoryId);
    setSelectedVendor(vendorId);
    setSelectedPurchaseSource(purchaseSourceValue);

    setSelectedProduct(product);
    setIsSearchOpen(false);
    setSearchQuery(product.itemName);
  };

  // Handle product selection from search
  const handleProductSelect = (product: Product) => {
    loadProductIntoForm(product);
    toast.success(`Loaded "${product.itemName}" for editing`);
  };

  // Handle search input change
  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    form.setValue("itemName", value);

    // Clear selected product if user is typing a new name
    if (selectedProduct && value !== selectedProduct.itemName) {
      setSelectedProduct(null);
    }

    if (value.trim().length >= 2) {
      setIsSearchOpen(true);
    } else {
      setIsSearchOpen(false);
    }
  };

  // Prefill form when product is loaded via URL (edit mode)
  useEffect(() => {
    if (existingProduct && isEditMode && !productLoading && !vendorsLoading && !categoriesLoading) {
      loadProductIntoForm(existingProduct);
      setSearchQuery(existingProduct.itemName);
    }
  }, [existingProduct, isEditMode, productLoading, vendorsLoading, categoriesLoading, productId]);

  // Update category when categories load
  useEffect(() => {
    if (selectedCategory && categories.length > 0 && !categoriesLoading) {
      const categoryExists = categories.find(cat => cat._id === selectedCategory);
      if (!categoryExists) {
        // If the selected category ID doesn't exist, clear it
        setSelectedCategory("");
      }
    }
  }, [selectedCategory, categories, categoriesLoading, productId]);

  // Update vendor when vendors load (selectedVendor is vendor ID)
  useEffect(() => {
    if (selectedVendor && vendors.length > 0 && !vendorsLoading) {
      const vendorExists = vendors.find((v) => v._id === selectedVendor);
      if (!vendorExists) {
        // Vendor may have been deleted; clear selection
        setSelectedVendor("");
      }
    }
  }, [selectedVendor, vendors, vendorsLoading]);

  // Use field array for dynamic stock locations
  const {
    fields: stockLocationFields,
    append: appendStockLocation,
    remove: removeStockLocation,
  } = useFieldArray({
    control: form.control,
    name: "stockLocations",
  });

  // Use field array for product units
  const {
    fields: productUnitFields,
    append: appendProductUnit,
    remove: removeProductUnit,
  } = useFieldArray({
    control: form.control,
    name: "productUnits",
  });

  const quantity = form.watch("quantity");
  const imeiSku = form.watch("imeiSku") || [""];
  const itemName = form.watch("itemName");
  const stockLocations = form.watch("stockLocations") || [];

  // Sync search query with form itemName
  useEffect(() => {
    if (itemName && itemName !== searchQuery && !selectedProduct) {
      setSearchQuery(itemName);
    }
  }, [itemName, searchQuery, selectedProduct]);

  // Update IMEI fields and Product Units when quantity changes (only in create mode, not edit mode)
  useEffect(() => {
    if (selectedProduct) return;
    if (!quantity || quantity === "") return;

    const quantityNum = parseInt(quantity) || 0;
    const currentImeiCount = imeiSku.length;
    const currentProductUnitsCount = productUnitFields.length;

    // Get default branch from first stock location
    const defaultBranch = stockLocations[0]?.branchId || "";

    // Update IMEI/SKU array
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

    // Update Product Units array - only sync when quantity changes
    if (quantityNum > currentProductUnitsCount) {
      // Add new product units
      const unitsToAdd = quantityNum - currentProductUnitsCount;
      for (let i = 0; i < unitsToAdd; i++) {
        appendProductUnit({
          imei: "",
          status: "available",
          branch: defaultBranch,
          notes: "",
        });
      }
    } else if (quantityNum < currentProductUnitsCount && quantityNum > 0) {
      // Remove excess product units (remove from the end)
      const unitsToRemove = currentProductUnitsCount - quantityNum;
      for (let i = 0; i < unitsToRemove; i++) {
        removeProductUnit(currentProductUnitsCount - 1 - i);
      }
    } else if (quantityNum === 0) {
      // Clear all product units
      const currentCount = productUnitFields.length;
      for (let i = currentCount - 1; i >= 0; i--) {
        removeProductUnit(i);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quantity, selectedProduct]);

  // Handle vendor creation
  const handleVendorCreated = (vendor: { name: string; _id: string }) => {
    // Refresh vendors list
    refetchVendors();

    // Set the newly created vendor as selected (use ID to match SelectItem)
    setSelectedVendor(vendor._id);

    toast.success(`Vendor "${vendor.name}" created and selected!`);
  };

  // Watch cost price and profit for selling price calculation
  const costPrice = form.watch("costPrice");
  const sellingPrice = form.watch("sellingPrice");

  // Calculate selling price
  const profitPrice = useMemo(() => {
    const costPriceNum = parseFloat(removeCommas(costPrice || "")) || 0;
    const sellingPriceNum = parseFloat(removeCommas(sellingPrice || "")) || 0;
    return sellingPriceNum - costPriceNum;
  }, [costPrice, sellingPrice]);

  // Sync profitPrice with form state (only when costPrice or sellingPrice changes)
  useEffect(() => {
    // Only sync if both costPrice and sellingPrice have values
    const costPriceValue = removeCommas(costPrice || "");
    const sellingPriceValue = removeCommas(sellingPrice || "");

    if (costPriceValue && sellingPriceValue) {
      const profitValue = formatNumberWithCommas(profitPrice.toString());
      const currentProfit = form.getValues("profit");
      // Only update if the calculated value is different from current value
      // This prevents overwriting when loading a product
      if (
        !currentProfit ||
        currentProfit === "" ||
        currentProfit !== profitValue
      ) {
        form.setValue("profit", profitValue, {
          shouldValidate: false,
          shouldDirty: false,
        });
      }
    }

    console.log("profitValue", form.watch("profit"));
  }, [profitPrice, costPrice, sellingPrice, form]);

  const handleCancel = () => {
    setShowCancelModal(true);
  };

  const handleLeaveAndDiscard = () => {
    form.reset();
    setSelectedProduct(null);
    setSearchQuery("");
    setShowCancelModal(false);
  };

  const onSubmit = async (data: ProductFormData) => {
    // Validate required select fields
    if (!selectedCategory) {
      toast.error("Please select a category");
      return;
    }
    if (!selectedVendor) {
      toast.error("Please select a supplier");
      return;
    }
    if (!selectedPurchaseSource) {
      toast.error("Please select a purchase source");
      return;
    }

    try {
      setSaveLoading(true);

      // Find selected vendor (selectedVendor is the vendor ID)
      const selectedVendorObj = vendors.find(
        (vendor) => vendor._id === selectedVendor
      );

      // Calculate selling price
      const costPrice = parseFloat(removeCommas(data.costPrice));
      const profit = removeCommas(String(profitPrice)) || 0;
      const sellingTaxValue = data.sellingTax
        ? parseFloat(data.sellingTax)
        : undefined;

      // Extract IMEI/SKU from productUnits for backward compatibility
      const imeiSkuArray =
        data.productUnits && data.productUnits.length > 0
          ? data.productUnits.map((unit) => unit.imei).filter(Boolean)
          : (data.imeiSku || [""]).filter(Boolean);

      // Build product data according to new API structure
      const productData = {
        itemName: data.itemName.toUpperCase(),
        category: selectedCategory,
        quantity: parseInt(data.quantity) || 0,
        productImages: [],
        imeiSku: imeiSkuArray,
        productUnits: (data.productUnits || [])
          .filter((unit) => unit.imei && unit.status && unit.branch)
          .map((unit) => ({
            imei: unit.imei,
            status: unit.status,
            branch: unit.branch,
            notes: unit.notes || "",
          })),
        costPrice: costPrice,
        sellingPrice: parseFloat(removeCommas(data.sellingPrice)),
        purchaseDescription: data.purchaseDescription,
        sellingDescription: data.salesDescription,
        tax: parseFloat(data.tax),
        sellingTax: sellingTaxValue,
        profit: removeCommas(String(profit)),
        vendor: selectedVendorObj?._id || selectedVendor,
        purchaseSource: selectedPurchaseSource || "",
        stockLocation: data.stockLocations.map((location) => ({
          branch: location.branchId,
        })),
      };

      if (selectedProduct || (isEditMode && productId)) {
        // Update existing product
        const productIdToUpdate = selectedProduct?._id || productId;
        const response = await superAdminProductsApi.updateProduct(
          productIdToUpdate!,
          productData as Partial<CreateProduct>
        );

        if (response.data.product) {
          toast.success("Product updated successfully!");
          setTimeout(() => {
            router.push("/dashboard/front-desk/inventory");
          }, 1500);
        }
      } else {
        // Create new product
        const response = await superAdminProductsApi.createProduct(productData);

        if (response.data.product) {
          toast.success("Product created successfully!");
          form.reset();
          setSelectedProduct(null);
          setSearchQuery("");
          setTimeout(() => {
            router.push("/dashboard/front-desk/inventory");
          }, 1500);
        }
      }
    } catch (err: unknown) {
      console.error(
        `Error ${
          selectedProduct || isEditMode ? "updating" : "creating"
        } product:`,
        err
      );
      const errorMessage =
        (err as { response?: { data?: { error?: string } } }).response?.data
          ?.error ||
        `Failed to ${
          selectedProduct || isEditMode ? "update" : "create"
        } product`;
      toast.error(errorMessage);
    } finally {
      setSaveLoading(false);
    }
  };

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

  const isUpdating = !!selectedProduct || (isEditMode && productId);

  return (
    <div className="space-y-6 pb-8 p-4 lg:p-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-foreground">
            {isUpdating ? "Update Product" : "Create New Product"}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {isUpdating
              ? "Update product information in your inventory"
              : "Search for an existing product or create a new one"}
          </p>
        </div>
        {selectedProduct && (
          <Badge variant="secondary" className="text-sm">
            <Check className="w-3 h-3 mr-1" />
            Editing: {selectedProduct.itemName.toUpperCase()}
          </Badge>
        )}
      </div>

      {/* Main Form */}
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Product Search Section */}
          <Card>
            <CardContent className="p-6">
              <div className="mb-4">
                <CardTitle className="text-lg font-semibold text-foreground mb-1">
                  Product Search
                </CardTitle>
                <CardDescription>
                  Start typing to search for existing products or create a new
                  one
                </CardDescription>
              </div>

              <FormField
                control={form.control}
                name="itemName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-medium text-foreground">
                      Product Name <span className="text-destructive">*</span>
                    </FormLabel>
                    <FormControl>
                      <Popover
                        open={isSearchOpen && searchResults.length > 0}
                        onOpenChange={setIsSearchOpen}
                      >
                        <PopoverTrigger asChild>
                          <div className="relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                            <Input
                              placeholder="Type product name to search or create new..."
                              {...field}
                              className="pl-10"
                              value={searchQuery}
                              onChange={(e) => {
                                handleSearchChange(e.target.value);
                              }}
                              onFocus={() => {
                                if (
                                  searchQuery.trim().length >= 2 &&
                                  searchResults.length > 0
                                ) {
                                  setIsSearchOpen(true);
                                }
                              }}
                            />
                            {isSearching && (
                              <Loader2 className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 animate-spin text-muted-foreground" />
                            )}
                          </div>
                        </PopoverTrigger>
                        <PopoverContent
                          className="w-[var(--radix-popover-trigger-width)] p-0"
                          align="start"
                        >
                          <div className="max-h-[300px] overflow-y-auto">
                            {isSearching ? (
                              <div className="flex items-center justify-center py-8">
                                <Loader2 className="w-5 h-5 animate-spin text-muted-foreground mr-2" />
                                <span className="text-sm text-muted-foreground">
                                  Searching...
                                </span>
                              </div>
                            ) : searchResults.length > 0 ? (
                              <div className="p-2">
                                <div className="text-xs text-muted-foreground px-2 py-1.5 font-medium">
                                  Select a product to edit:
                                </div>
                                {searchResults.map((product) => (
                                  <button
                                    key={product._id}
                                    type="button"
                                    onClick={() => handleProductSelect(product)}
                                    className="w-full text-left px-3 py-2.5 rounded-md hover:bg-accent transition-colors flex items-center justify-between group"
                                  >
                                    <div className="flex-1 min-w-0">
                                      <div className="font-medium text-sm uppercase text-foreground truncate">
                                        {product.itemName}
                                      </div>
                                      <div className="text-xs text-muted-foreground mt-0.5">
                                        {product.category?.name ||
                                          "Uncategorized"}{" "}
                                        • ₦
                                        {formatNumberWithCommas(
                                          product.sellingPrice?.toString() ||
                                            "0"
                                        )}
                                      </div>
                                    </div>
                                    <Check className="w-4 h-4 text-primary opacity-0 group-hover:opacity-100 transition-opacity" />
                                  </button>
                                ))}
                              </div>
                            ) : searchQuery.trim().length >= 2 ? (
                              <div className="p-4 text-center">
                                <p className="text-sm text-muted-foreground">
                                  No products found. Continue typing to create a
                                  new product.
                                </p>
                              </div>
                            ) : null}
                          </div>
                        </PopoverContent>
                      </Popover>
                    </FormControl>
                    <FormMessage />
                    {selectedProduct && (
                      <FormDescription className="text-xs text-green-600 dark:text-green-400">
                        ✓ Product loaded. You can modify any field and save to
                        update.
                      </FormDescription>
                    )}
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Product Information Section */}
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
                  <div className="space-y-2">
                    <FormLabel className="text-sm font-medium text-foreground">
                      Category <span className="text-destructive">*</span>
                    </FormLabel>
                    <Select
                      onValueChange={setSelectedCategory}
                      value={selectedCategory}
                      disabled={categoriesLoading}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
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
                    {categoriesError && (
                      <p className="text-xs text-destructive mt-1">
                        {categoriesError}
                      </p>
                    )}
                  </div>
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

                  {/* Product Units Section */}
                  <FormField
                    control={form.control}
                    name="productUnits"
                    render={() => (
                      <FormItem>
                        <div className="flex items-center justify-between mb-2">
                          <FormLabel className="text-sm font-medium text-foreground">
                            Product Units (IMEI/SKU)
                          </FormLabel>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              appendProductUnit({
                                imei: "",
                                status: "available",
                                branch: "",
                                notes: "",
                              })
                            }
                          >
                            <Plus className="w-4 h-4 mr-1" />
                            Add Unit
                          </Button>
                        </div>
                        <div className="space-y-4 max-h-96 overflow-y-auto">
                          {productUnitFields.map((field, index) => (
                            <Card key={field.id} className="p-4">
                              <div className="flex items-start justify-between mb-3">
                                <span className="text-sm font-medium text-foreground">
                                  Unit {index + 1}
                                </span>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => removeProductUnit(index)}
                                  className="text-destructive hover:text-destructive"
                                >
                                  <X className="w-4 h-4" />
                                </Button>
                              </div>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <FormField
                                  control={form.control}
                                  name={`productUnits.${index}.imei`}
                                  render={({ field }) => (
                                    <FormItem>
                                      <FormLabel className="text-xs text-muted-foreground">
                                        IMEI/SKU{" "}
                                        <span className="text-destructive">
                                          *
                                        </span>
                                      </FormLabel>
                                      <FormControl>
                                        <Input
                                          placeholder="Enter IMEI/SKU"
                                          {...field}
                                        />
                                      </FormControl>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                                <FormField
                                  control={form.control}
                                  name={`productUnits.${index}.status`}
                                  render={({ field }) => (
                                    <FormItem>
                                      <FormLabel className="text-xs text-muted-foreground">
                                        Status{" "}
                                        <span className="text-destructive">
                                          *
                                        </span>
                                      </FormLabel>
                                      <Select
                                        onValueChange={field.onChange}
                                        value={field.value}
                                      >
                                        <FormControl>
                                          <SelectTrigger>
                                            <SelectValue placeholder="Select status" />
                                          </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                          <SelectItem value="available">
                                            Available
                                          </SelectItem>
                                          <SelectItem value="sold">
                                            Sold
                                          </SelectItem>
                                          <SelectItem value="reserved">
                                            Reserved
                                          </SelectItem>
                                          <SelectItem value="damaged">
                                            Damaged
                                          </SelectItem>
                                          <SelectItem value="returned">
                                            Returned
                                          </SelectItem>
                                        </SelectContent>
                                      </Select>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                                <FormField
                                  control={form.control}
                                  name={`productUnits.${index}.branch`}
                                  render={({ field }) => (
                                    <FormItem>
                                      <FormLabel className="text-xs text-muted-foreground">
                                        Branch{" "}
                                        <span className="text-destructive">
                                          *
                                        </span>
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
                                    </FormItem>
                                  )}
                                />
                                <FormField
                                  control={form.control}
                                  name={`productUnits.${index}.notes`}
                                  render={({ field }) => (
                                    <FormItem>
                                      <FormLabel className="text-xs text-muted-foreground">
                                        Notes
                                      </FormLabel>
                                      <FormControl>
                                        <Input
                                          placeholder="Optional notes"
                                          {...field}
                                        />
                                      </FormControl>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                              </div>
                            </Card>
                          ))}
                          {productUnitFields.length === 0 && (
                            <div className="text-center py-8 text-muted-foreground border border-dashed border-border rounded-lg">
                              <p className="text-sm">
                                No product units added yet.
                              </p>
                              <p className="text-xs mt-1">
                                Click &quot;Add Unit&quot; to add IMEI/SKU
                                entries
                              </p>
                            </div>
                          )}
                        </div>
                      </FormItem>
                    )}
                  />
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
                              onChange={(e) => {
                                const formatted = formatNumberWithCommas(
                                  e.target.value
                                );
                                field.onChange(formatted);
                              }}
                              value={field.value}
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
                            type="text"
                            placeholder="Enter profit amount"
                            {...field}
                            value={field.value || ""}
                            readOnly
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

                  <div className="space-y-2">
                    <FormLabel className="text-sm font-medium text-foreground">
                      Purchase Source
                    </FormLabel>
                    <Select
                      onValueChange={setSelectedPurchaseSource}
                      value={selectedPurchaseSource}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select purchase source" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="local_purchase">
                          Local Purchase
                        </SelectItem>
                        <SelectItem value="vendor">Vendor</SelectItem>
                        <SelectItem value="swap">Swap</SelectItem>
                        <SelectItem value="transfer">Transfer</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormDescription>
                      Where the product was purchased from
                    </FormDescription>
                  </div>
                </div>

                {/* Sales Details */}
                <div className="space-y-6">
                  <h3 className="text-lg font-semibold text-foreground">
                    Sales Details
                  </h3>
                  <FormField
                    control={form.control}
                    name="sellingPrice"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium text-foreground">
                          Selling Price{" "}
                          <span className="text-destructive">*</span>
                        </FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Enter selling price"
                            {...field}
                            className="text-muted-foreground"
                            onChange={(e) => {
                              const formatted = formatNumberWithCommas(
                                e.target.value
                              );
                              field.onChange(formatted);
                            }}
                            value={field.value}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <FormLabel className="text-sm font-medium text-foreground">
                        Supplier <span className="text-destructive">*</span>
                      </FormLabel>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setCreateVendorModalOpen(true)}
                        className="text-xs"
                      >
                        <UserPlus className="h-3 w-3 mr-1" />
                        New Supplier
                      </Button>
                    </div>
                    <Popover open={vendorOpen} onOpenChange={setVendorOpen}>
                      <PopoverTrigger asChild>
                        <Button
                          type="button"
                          variant="outline"
                          role="combobox"
                          aria-expanded={vendorOpen}
                          className="w-full justify-between font-normal"
                          disabled={vendorsLoading}
                        >
                          {selectedVendor
                            ? vendors.find((v) => v._id === selectedVendor)?.name
                            : "Select supplier"}
                          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-full p-0">
                        <Command>
                          <CommandInput placeholder="Search supplier..." />
                          <CommandList>
                            <CommandEmpty>
                              {vendorsLoading ? (
                                <Loader2 className="h-4 w-4 animate-spin mx-auto" />
                              ) : (
                                <div className="py-4 text-center">
                                  <p className="text-sm text-muted-foreground mb-2">
                                    No suppliers found.
                                  </p>
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setCreateVendorModalOpen(true)}
                                  >
                                    <UserPlus className="h-3 w-3 mr-1" />
                                    Create New Supplier
                                  </Button>
                                </div>
                              )}
                            </CommandEmpty>
                            <CommandGroup>
                              {vendors.map((vendor) => (
                                <CommandItem
                                  key={vendor._id}
                                  value={vendor.name}
                                  onSelect={() => {
                                    setSelectedVendor(
                                      vendor._id === selectedVendor ? "" : vendor._id,
                                    );
                                    setVendorOpen(false);
                                  }}
                                >
                                  <Check
                                    className={`mr-2 h-4 w-4 ${selectedVendor === vendor._id ? "opacity-100" : "opacity-0"}`}
                                  />
                                  {vendor.name}
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                    {vendorsError && (
                      <p className="text-xs text-destructive mt-1">
                        {vendorsError}
                      </p>
                    )}
                  </div>

                  {/* <FormField
                    control={form.control}
                    name="salesDescription"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium text-foreground">
                          Sales Description{" "}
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
                  /> */}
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

                      {/* <FormField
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
                      /> */}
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
                        : isUpdating
                        ? "Updating..."
                        : "Saving..."}
                    </>
                  ) : isUpdating ? (
                    "Update Product"
                  ) : (
                    "Create Product"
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

      {/* Create Vendor Modal */}
      <CreateVendorModal
        open={createVendorModalOpen}
        onOpenChange={setCreateVendorModalOpen}
        onVendorCreated={handleVendorCreated}
      />
    </div>
  );
};

export default function NewItemFormPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Loading product details...</p>
        </div>
      }
    >
      <NewItemForm />
    </Suspense>
  );
}
