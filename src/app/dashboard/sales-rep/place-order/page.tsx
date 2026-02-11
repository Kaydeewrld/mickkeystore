"use client";

import { useState, useEffect, useMemo } from "react";
import { Icon } from "@iconify/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useProductSales } from "@/hooks/useProductSales";
import { useBranches } from "@/hooks/useBranches";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, UseQueryOptions } from "@tanstack/react-query";
import { superAdminProductsApi } from "@/api/superAdminProductsApi";
import { useAvailableImeis } from "@/hooks/useAvailableImeis";
import { toast } from "sonner";
import { frontdeskApi } from "@/api/frontdeskApi";
import type { Customer } from "@/api/customersApi";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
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
} from "@/components/ui/form";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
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
  Check,
  ChevronLeft,
  Loader2,
  X,
  ChevronsUpDown,
  UserPlus,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { CreateProductSalesRequest } from "@/api/productSalesApi";
import { CreateCustomerModal } from "@/components/customers/CreateCustomerModal";

// Helper function to generate reference
const generateReference = (): string => {
  const numbers = Math.floor(100000 + Math.random() * 900000);
  return `REF-${numbers}`;
};

// Form schema
const placeOrderSchema = z.object({
  customer_name: z.string().min(1, "Customer name is required"),
  customer_phone_number: z.string().min(1, "Phone number is required"),
  customer_address: z.string().min(1, "Customer address is required"),
  email: z.string().email("Invalid email address").optional().or(z.literal("")),
  branch: z.string().min(1, "Branch is required"),
  sales_type: z.enum(["sale", "swap"]),
  payment_mode: z.enum(["Bank Transfer", "POS", "cash"]),
  bank: z.string().optional(),
  reference: z.string().optional(),
  delivery_fee: z
    .string()
    .optional()
    .refine(
      (val) =>
        !val ||
        val === "" ||
        (!isNaN(Number(val.replace(/[N,]/g, ""))) &&
          Number(val.replace(/[N,]/g, "")) >= 0),
      {
        message: "Delivery fee must be a valid number",
      }
    ),
  customer_note: z.string().optional(),
  counter_balance: z.string().optional(),
});

interface SelectedProduct {
  product_id: string;
  product_name: string;
  quantity: number;
  price?: number;
  imeiSku?: string[];
  selectedImeis?: string[]; // Selected IMEIs based on quantity
  usesImeiTracking?: boolean;
  availableImeis?: Array<{
    imei: string;
    status: string;
    branch: string;
    notes?: string;
  }>;
}

interface BuyerItem {
  product_id?: string; // Optional - for selected products
  itemName: string;
  quantity: number;
  costPrice: number;
  sellingPrice: number;
  tax: number;
  profit: string;
  purchaseDescription: string;
  imeis: string[];
  productImages: string[];
}

const steps = [
  {
    number: 1,
    title: "Customer Information",
    fields: ["Customer Name", "Phone Number", "Address", "Email"],
  },
  {
    number: 2,
    title: "Product & Order Details",
    fields: ["Products", "Sales Type", "Payment Mode"],
  },
  {
    number: 3,
    title: "Delivery & Notes",
    fields: ["Delivery Fee", "Customer Notes"],
  },
  {
    number: 4,
    title: "Order Summary",
    fields: [],
  },
];

interface CustomersResponse {
  customers?: Customer[];
}

export default function PlaceOrder() {
  const { user } = useAuth();
  const { branches, loading: branchesLoading } = useBranches({});
  const { createSale } = useProductSales({ autoFetch: false });
  const [currentStep, setCurrentStep] = useState(1);
  const [selectedProducts, setSelectedProducts] = useState<SelectedProduct[]>(
    []
  );
  const [buyerItems, setBuyerItems] = useState<BuyerItem[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [productSearchOpen, setProductSearchOpen] = useState(false);
  const [buyerProductSearchOpen, setBuyerProductSearchOpen] = useState(false);
  const [selectedProductForImei, setSelectedProductForImei] = useState<{
    productId: string;
    branchId: string;
    itemIndex: number;
  } | null>(null);

  // Customer search state
  const [customerComboboxOpen, setCustomerComboboxOpen] = useState(false);
  const [customerInputValue, setCustomerInputValue] = useState("");
  const [customerSearchQuery, setCustomerSearchQuery] = useState("");
  const [debouncedCustomerQuery, setDebouncedCustomerQuery] = useState("");
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(
    null
  );
  const [createCustomerModalOpen, setCreateCustomerModalOpen] = useState(false);

  // Debounce customer input to search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setCustomerSearchQuery(customerInputValue);
    }, 300);
    return () => clearTimeout(timer);
  }, [customerInputValue]);

  // Debounce customer search query for API call
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedCustomerQuery(customerSearchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [customerSearchQuery]);

  // Fetch customers with debounced search
  const { data: customersData, isLoading: customersLoading } = useQuery({
    queryKey: ["place-order-customers", debouncedCustomerQuery] as const,
    queryFn: async (): Promise<CustomersResponse> => {
      if (!debouncedCustomerQuery || debouncedCustomerQuery.trim().length < 2) {
        return { customers: [] };
      }
      const response = await frontdeskApi.getCustomers({
        search: debouncedCustomerQuery,
        limit: 10,
      });
      return response.data as CustomersResponse;
    },
    enabled: !!debouncedCustomerQuery && debouncedCustomerQuery.length >= 2,
  } as UseQueryOptions<CustomersResponse, Error>);

  const customers = useMemo(
    () => customersData?.customers || [],
    [customersData?.customers]
  );

  // Handle customer selection
  const handleCustomerSelect = (customer: Customer) => {
    setSelectedCustomerId(customer._id);
    form.setValue("customer_name", customer.name || "");
    form.setValue("customer_phone_number", customer.phoneNumber || "");
    form.setValue("customer_address", customer.address || "");
    form.setValue("email", customer.email || "");
    setCustomerComboboxOpen(false);
    setCustomerInputValue("");
    setCustomerSearchQuery("");
  };

  // Handle new customer creation
  const handleCustomerCreated = (customer: {
    name: string;
    phoneNumber: string;
    email: string;
    address: string;
  }) => {
    form.setValue("customer_name", customer.name);
    form.setValue("customer_phone_number", customer.phoneNumber);
    form.setValue("customer_address", customer.address);
    form.setValue("email", customer.email);
    setCreateCustomerModalOpen(false);
    setCustomerComboboxOpen(false);
    setCustomerInputValue("");
    setCustomerSearchQuery("");
    toast.success("Customer created and added to form");
  };

  const form = useForm({
    resolver: zodResolver(placeOrderSchema),
    defaultValues: {
      customer_name: "",
      customer_phone_number: "",
      customer_address: "",
      email: "",
      branch: "",
      sales_type: "sale",
      payment_mode: "cash",
      bank: "",
      reference: generateReference(),
      delivery_fee: "",
      customer_note: "",
      counter_balance: "",
    },
  });

  const watchedValues = form.watch();

  // Fetch products with branch filter
  const { data: productsData } = useQuery({
    queryKey: ["products", { limit: 100, branch: watchedValues.branch }],
    queryFn: () =>
      superAdminProductsApi.getProducts({
        limit: 100,
        branch: watchedValues.branch,
        inStock: "true",
      }),
    enabled: !!watchedValues.branch,
  });

  const products = productsData?.data?.products || [];

  // Fetch available IMEIs when a product is selected
  const { availableImeis, loading: imeisLoading } = useAvailableImeis(
    selectedProductForImei?.productId || null,
    selectedProductForImei?.branchId || null
  );

  const handleAddProduct = (product: {
    _id: string;
    itemName: string;
    sellingPrice?: number;
    imeiSku?: string[];
  }) => {
    const branchId = form.getValues("branch");
    if (!branchId) {
      toast.error("Please select a branch first");
      return;
    }

    const existingProduct = selectedProducts.find(
      (p) => p.product_id === product._id
    );
    if (existingProduct) {
      const updatedProducts = selectedProducts.map((p) =>
        p.product_id === product._id ? { ...p, quantity: p.quantity + 1 } : p
      );
      setSelectedProducts(updatedProducts);

      // Fetch IMEIs if needed
      const itemIndex = updatedProducts.findIndex(
        (p) => p.product_id === product._id
      );
      setSelectedProductForImei({
        productId: product._id,
        branchId,
        itemIndex,
      });
    } else {
      const newIndex = selectedProducts.length;
      setSelectedProducts([
        ...selectedProducts,
        {
          product_id: product._id,
          product_name: product.itemName,
          quantity: 1,
          price: product.sellingPrice,
          imeiSku: product.imeiSku || [],
          selectedImeis: [],
        },
      ]);
      // Fetch available IMEIs for this product
      setSelectedProductForImei({
        productId: product._id,
        branchId,
        itemIndex: newIndex,
      });
    }
    setProductSearchOpen(false);
  };

  const handleAddBuyerProduct = (product: any) => {
    const costPrice = product.costPrice || 0;
    const sellingPrice = product.sellingPrice || 0;
    const profit = sellingPrice - costPrice;
    setBuyerItems([
      ...buyerItems,
      {
        product_id: product._id,
        itemName: product.itemName || "",
        quantity: 1,
        costPrice: costPrice,
        sellingPrice: sellingPrice,
        tax: product.tax || 7.5,
        profit: profit.toString(),
        purchaseDescription: product.purchaseDescription || "",
        imeis: product.imeiSku || [],
        productImages: product.productImages || [],
      },
    ]);
    setBuyerProductSearchOpen(false);
  };

  const handleRemoveProduct = (productId: string) => {
    setSelectedProducts(
      selectedProducts.filter((p) => p.product_id !== productId)
    );
    // Clear IMEI selection if it was for this product
    if (selectedProductForImei?.productId === productId) {
      setSelectedProductForImei(null);
    }
  };

  const handleUpdateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      handleRemoveProduct(productId);
      return;
    }
    const updatedProducts = selectedProducts.map((p) =>
      p.product_id === productId
        ? {
            ...p,
            quantity,
            // Reset selected IMEIs if quantity changed
            selectedImeis: p.selectedImeis?.slice(0, quantity) || [],
          }
        : p
    );
    setSelectedProducts(updatedProducts);

    // If this product needs IMEI selection, update the selection state
    const item = updatedProducts.find((p) => p.product_id === productId);
    if (item && selectedProductForImei?.productId === productId) {
      const branchId = form.getValues("branch");
      const itemIndex = updatedProducts.findIndex(
        (p) => p.product_id === productId
      );
      setSelectedProductForImei({
        productId,
        branchId,
        itemIndex,
      });
    }
  };

  // Handle IMEI selection
  const handleSelectImei = (imei: string, itemIndex: number) => {
    const item = selectedProducts[itemIndex];
    if (!item) return;

    const currentSelected = item.selectedImeis || [];
    const isSelected = currentSelected.includes(imei);

    let newSelected: string[];
    if (isSelected) {
      // Deselect
      newSelected = currentSelected.filter((i) => i !== imei);
    } else {
      // Select - but only up to quantity
      if (currentSelected.length >= item.quantity) {
        toast.error(
          `You can only select ${item.quantity} IMEI(s) for quantity ${item.quantity}`
        );
        return;
      }
      newSelected = [...currentSelected, imei];
    }

    setSelectedProducts(
      selectedProducts.map((p, idx) =>
        idx === itemIndex ? { ...p, selectedImeis: newSelected } : p
      )
    );
  };

  // Effect to update available IMEIs when fetched
  useEffect(() => {
    if (availableImeis && selectedProductForImei) {
      const { itemIndex } = selectedProductForImei;
      setSelectedProducts(
        selectedProducts.map((item, idx) =>
          idx === itemIndex
            ? {
                ...item,
                usesImeiTracking: availableImeis.usesImeiTracking,
                availableImeis: availableImeis.availableImeis,
              }
            : item
        )
      );

      // If no IMEIs available and product uses IMEI tracking, show error
      if (
        availableImeis.usesImeiTracking &&
        availableImeis.availableImeis.length === 0
      ) {
        toast.error(
          `No available IMEIs for ${availableImeis.productName} in this branch`
        );
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [availableImeis]);

  const handleContinue = async () => {
    if (currentStep === 1) {
      const isValid = await form.trigger([
        "customer_name",
        "customer_phone_number",
        "customer_address",
        "branch",
      ]);
      if (isValid) {
        setCurrentStep(2);
      }
    } else if (currentStep === 2) {
      const isValid = await form.trigger(["sales_type", "payment_mode"]);
      if (selectedProducts.length === 0) {
        toast.error("Please add at least one product");
        return;
      }
      if (watchedValues.sales_type === "swap") {
        if (buyerItems.length === 0) {
          toast.error("Please add at least one trade-in item for swap deals");
          return;
        }
        // Validate buyer items have required fields
        for (const item of buyerItems) {
          if (!item.itemName || !item.itemName.trim()) {
            toast.error("All trade-in items must have an item name");
            return;
          }
          if (!item.costPrice || item.costPrice <= 0) {
            toast.error("All trade-in items must have a valid cost price");
            return;
          }
          if (!item.sellingPrice || item.sellingPrice <= 0) {
            toast.error("All trade-in items must have a valid selling price");
            return;
          }
          if (!item.purchaseDescription || !item.purchaseDescription.trim()) {
            toast.error("All trade-in items must have a purchase description");
            return;
          }
        }
      }
      if (isValid) {
        setCurrentStep(3);
      }
    } else if (currentStep === 3) {
      setCurrentStep(4);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSubmitOrder = async () => {
    try {
      setIsSubmitting(true);
      const values = form.getValues();

      // Prepare seller_item array
      const seller_item = selectedProducts.map((product) => ({
        product_id: product.product_id,
        quantity: product.quantity,
        imeis:
          product.selectedImeis && product.selectedImeis.length > 0
            ? product.selectedImeis
            : product.imeiSku || [],
      }));

      // Prepare buyer_item array for swap deals
      const buyer_item =
        values.sales_type === "swap"
          ? buyerItems.map((item) => ({
              product_id: item.product_id || "", // Empty for manual entries
              quantity: item.quantity,
              itemName: item.itemName,
              category: "692e1dfa1a3469113cefa7e8",
              costPrice: item.costPrice,
              purchaseDescription: item.purchaseDescription,
              tax: item.tax,
              profit: item.profit,
              sellingPrice: item.sellingPrice,
              imeis: item.imeis || [],
              productImages: item.productImages || [],
            }))
          : undefined;

      // Parse delivery fee
      const delivery_fee = values.delivery_fee
        ? Number(values.delivery_fee.replace(/[N,]/g, ""))
        : undefined;

      // Prepare email_receipt if email is provided
      const email_receipt = values.email ? [values.email] : undefined;

      const saleData: CreateProductSalesRequest = {
        customer_name: values.customer_name,
        customer_phone_number: values.customer_phone_number,
        customer_address: values.customer_address,
        branch: values.branch,
        sales_type: values.sales_type,
        payment_mode: values.payment_mode,
        seller_item,
        buyer_item,
        delivery_fee,
        customer_note: values.customer_note || undefined,
        bank: values.bank || undefined,
        reference: values.reference || undefined,
        email_receipt,
        counter_balance: values.counter_balance
          ? Number(values.counter_balance)
          : undefined,
      };

      const result = await createSale(saleData, (error) => toast.error(error));

      if (result) {
        toast.success("Order placed successfully!");
        form.reset();
        setSelectedProducts([]);
        setBuyerItems([]);
        setCurrentStep(1);
      } else {
      }
    } catch (error) {
      console.error("Error placing order:", error);
      const msg =
        (error as { response?: { data?: { message?: string } } }).response?.data
          ?.message || "An error occurred while placing the order";
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClearForm = () => {
    form.reset({
      ...form.getValues(),
      reference: generateReference(),
    });
    setSelectedProducts([]);
    setBuyerItems([]);
    setSelectedProductForImei(null);
    setCurrentStep(1);
  };

  const calculateTotal = () => {
    const sellerTotal = selectedProducts.reduce(
      (sum, product) => sum + (product.price || 0) * product.quantity,
      0
    );
    const deliveryFee = watchedValues.delivery_fee
      ? Number(watchedValues.delivery_fee.replace(/[N,]/g, "")) || 0
      : 0;

    if (watchedValues.sales_type === "swap" && buyerItems.length > 0) {
      const buyerTotal = buyerItems.reduce(
        (sum, item) => sum + item.sellingPrice * item.quantity,
        0
      );
      // Calculate VAT on buyer items (weighted average)
      let totalTaxAmount = 0;
      buyerItems.forEach((item) => {
        const itemTotal = item.sellingPrice * item.quantity;
        totalTaxAmount += (itemTotal * (item.tax || 7.5)) / 100;
      });
      
      // Swap Total = (Buying from Customer) - (Product to Customer) + Delivery + VAT
      return sellerTotal - buyerTotal + deliveryFee + totalTaxAmount;
    }

    return sellerTotal + deliveryFee;
  };

  return (
    <div className="space-y-4 max-w-7xl mx-auto p-4 lg:p-6">
      {/* Header */}
      <Card className="border-b-0 rounded-b-none">
        <CardHeader>
          <div className="flex items-center gap-3">
            {currentStep > 1 && (
              <Button
                variant="ghost"
                size="icon"
                onClick={handleBack}
                className="h-8 w-8"
              >
                <ChevronLeft className="w-5 h-5" />
              </Button>
            )}
            <div className="flex-1">
              <CardTitle className="text-xl lg:text-2xl">Place Order</CardTitle>
              <CardDescription>
                Place a new order for your customer
              </CardDescription>
            </div>
            <Badge
              className={
                currentStep === 4
                  ? "bg-green-100/20 text-green-400 border-green-200/20"
                  : "bg-blue-100/20 text-blue-400 border-blue-200/20"
              }
            >
              {currentStep === 4 ? "Success" : "In progress"}
            </Badge>
          </div>
        </CardHeader>
      </Card>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Progress Steps - Left Sidebar */}
        <Card className="lg:w-80 xl:w-96">
          <CardContent className="p-4 lg:p-6">
            <div className="space-y-4">
              {steps.map((step) => (
                <div key={step.number} className="flex items-start gap-3">
                  <div
                    className={cn(
                      "flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-colors",
                      step.number === currentStep
                        ? "bg-[#E866B7] text-white"
                        : step.number < currentStep
                        ? "bg-green-500 text-white"
                        : "bg-muted text-muted-foreground"
                    )}
                  >
                    {step.number}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3
                      className={cn(
                        "font-medium text-sm lg:text-base",
                        step.number <= currentStep
                          ? "text-foreground"
                          : "text-muted-foreground"
                      )}
                    >
                      {step.title}
                    </h3>
                    <div className="mt-1 space-y-1">
                      {step.fields.map((field, index) => (
                        <div
                          key={index}
                          className={cn(
                            "w-2 h-2 rounded-full transition-colors",
                            step.number < currentStep
                              ? "bg-green-400"
                              : "bg-muted"
                          )}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Main Content */}
        <Card className="flex-1">
          <CardContent className="p-4 lg:p-6">
            <Form {...form}>
              <form className="space-y-6">
                {/* Step 1: Customer Information */}
                {currentStep === 1 && (
                  <div className="space-y-6">
                    <FormField
                      control={form.control}
                      name="customer_name"
                      render={({ field }) => (
                        <FormItem className="flex flex-col">
                          <div className="flex items-center justify-between">
                            <FormLabel>Customer Name</FormLabel>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setCustomerComboboxOpen(false);
                                setCreateCustomerModalOpen(true);
                              }}
                              className="text-xs h-7"
                            >
                              <UserPlus className="h-3 w-3 mr-1" />
                              New Customer
                            </Button>
                          </div>
                          <Popover
                            open={customerComboboxOpen}
                            onOpenChange={setCustomerComboboxOpen}
                            modal={false}
                          >
                            <PopoverAnchor asChild>
                              <div className="relative">
                                <FormControl>
                                  <Input
                                    placeholder="Search customer by name..."
                                    value={
                                      customerInputValue || field.value || ""
                                    }
                                    onChange={(e) => {
                                      setCustomerInputValue(e.target.value);
                                      field.onChange(e.target.value);
                                      if (!customerComboboxOpen) {
                                        setCustomerComboboxOpen(true);
                                      }
                                    }}
                                    onFocus={() =>
                                      setCustomerComboboxOpen(true)
                                    }
                                    className="pr-10"
                                  />
                                </FormControl>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                                  onClick={() =>
                                    setCustomerComboboxOpen(
                                      !customerComboboxOpen
                                    )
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
                                  placeholder="Search customers..."
                                  value={customerInputValue}
                                  onValueChange={setCustomerInputValue}
                                />
                                <CommandList>
                                  {customersLoading &&
                                  debouncedCustomerQuery.length >= 2 ? (
                                    <div className="flex items-center justify-center py-6">
                                      <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                                      <span className="ml-2 text-sm text-muted-foreground">
                                        Loading...
                                      </span>
                                    </div>
                                  ) : customers.length === 0 ? (
                                    <CommandEmpty>
                                      <div className="flex flex-col items-center gap-2 py-4">
                                        <p>
                                          {customerInputValue.length < 2
                                            ? "Type at least 2 characters to search"
                                            : "No customers found"}
                                        </p>
                                        <Button
                                          type="button"
                                          variant="outline"
                                          size="sm"
                                          onClick={() => {
                                            setCustomerComboboxOpen(false);
                                            setCreateCustomerModalOpen(true);
                                          }}
                                        >
                                          <UserPlus className="h-3 w-3 mr-1" />
                                          Create New Customer
                                        </Button>
                                      </div>
                                    </CommandEmpty>
                                  ) : (
                                    <>
                                      <CommandGroup>
                                        {customers.map((customer) => (
                                          <CommandItem
                                            key={customer._id}
                                            value={customer._id}
                                            onSelect={() =>
                                              handleCustomerSelect(customer)
                                            }
                                          >
                                            <Check
                                              className={cn(
                                                "mr-2 h-4 w-4",
                                                selectedCustomerId ===
                                                  customer._id
                                                  ? "opacity-100"
                                                  : "opacity-0"
                                              )}
                                            />
                                            <div className="flex flex-col flex-1 min-w-0">
                                              <p className="text-sm font-medium text-foreground">
                                                {customer.name}
                                              </p>
                                              {customer.phoneNumber && (
                                                <p className="text-xs text-muted-foreground truncate">
                                                  {customer.phoneNumber}
                                                </p>
                                              )}
                                            </div>
                                          </CommandItem>
                                        ))}
                                      </CommandGroup>
                                      <div className="border-t p-2">
                                        <Button
                                          type="button"
                                          variant="outline"
                                          size="sm"
                                          className="w-full"
                                          onClick={() => {
                                            setCustomerComboboxOpen(false);
                                            setCreateCustomerModalOpen(true);
                                          }}
                                        >
                                          <UserPlus className="h-3 w-3 mr-1" />
                                          Create New Customer
                                        </Button>
                                      </div>
                                    </>
                                  )}
                                </CommandList>
                              </Command>
                            </PopoverContent>
                          </Popover>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="customer_phone_number"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Phone Number</FormLabel>
                          <FormControl>
                            <Input
                              type="tel"
                              placeholder="+234 802 063 1277"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="customer_address"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Customer Address</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="Enter full delivery address"
                              rows={3}
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email Address (Optional)</FormLabel>
                          <FormControl>
                            <Input
                              type="email"
                              placeholder="customer@example.com"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="branch"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Branch</FormLabel>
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

                    <Button
                      type="button"
                      onClick={handleContinue}
                      className="w-full bg-[#E866B7] hover:bg-[#D840A3] text-white"
                    >
                      Continue →
                    </Button>
                  </div>
                )}

                {/* Step 2: Product & Order Details */}
                {currentStep === 2 && (
                  <div className="space-y-6">
                    <div>
                      <FormLabel>Products</FormLabel>
                      <Popover
                        open={productSearchOpen}
                        onOpenChange={setProductSearchOpen}
                      >
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            role="combobox"
                            className="w-full justify-between"
                          >
                            <span>Select products...</span>
                            <Icon
                              icon="mage:chevron-down"
                              className="ml-2 h-4 w-4 shrink-0 opacity-50"
                            />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-full p-0" align="start">
                          <Command>
                            <CommandInput
                              placeholder="Search products..."
                              className="h-9"
                            />
                            <CommandList>
                              <CommandEmpty>No products found.</CommandEmpty>
                              <CommandGroup>
                                {products.map((product) => (
                                  <CommandItem
                                    key={product._id}
                                    value={product.itemName}
                                    onSelect={() => handleAddProduct(product)}
                                  >
                                    {product.itemName}
                                    <Check
                                      className={cn(
                                        "ml-auto h-4 w-4",
                                        selectedProducts.some(
                                          (p) => p.product_id === product._id
                                        )
                                          ? "opacity-100"
                                          : "opacity-0"
                                      )}
                                    />
                                  </CommandItem>
                                ))}
                              </CommandGroup>
                            </CommandList>
                          </Command>
                        </PopoverContent>
                      </Popover>

                      {/* Selected Products List */}
                      {selectedProducts.length > 0 && (
                        <div className="mt-4 space-y-2">
                          {selectedProducts.map((product, index) => (
                            <Card key={product.product_id}>
                              <CardContent className="p-3">
                                <div className="space-y-2">
                                  <div className="flex items-center justify-between">
                                    <div className="flex-1">
                                      <p className="font-medium text-foreground">
                                        {product.product_name}
                                      </p>
                                      {product.price && (
                                        <p className="text-sm text-muted-foreground">
                                          ₦{product.price.toLocaleString()} each
                                        </p>
                                      )}
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <Button
                                        variant="outline"
                                        size="icon"
                                        className="h-8 w-8"
                                        onClick={() =>
                                          handleUpdateQuantity(
                                            product.product_id,
                                            product.quantity - 1
                                          )
                                        }
                                      >
                                        <Icon
                                          icon="mage:minus"
                                          className="w-4 h-4"
                                        />
                                      </Button>
                                      <span className="w-8 text-center font-medium">
                                        {product.quantity}
                                      </span>
                                      <Button
                                        variant="outline"
                                        size="icon"
                                        className="h-8 w-8"
                                        onClick={() =>
                                          handleUpdateQuantity(
                                            product.product_id,
                                            product.quantity + 1
                                          )
                                        }
                                      >
                                        <Icon
                                          icon="mage:plus"
                                          className="w-4 h-4"
                                        />
                                      </Button>
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-destructive hover:text-destructive"
                                        onClick={() =>
                                          handleRemoveProduct(
                                            product.product_id
                                          )
                                        }
                                      >
                                        <X className="w-4 h-4" />
                                      </Button>
                                    </div>
                                  </div>

                                  {/* IMEI Selection UI */}
                                  {product.usesImeiTracking && (
                                    <div className="mt-2">
                                      <p className="text-xs text-muted-foreground mb-1">
                                        Select IMEI (
                                        {product.selectedImeis?.length || 0}/
                                        {product.quantity} selected):
                                      </p>
                                      {imeisLoading &&
                                      selectedProductForImei?.productId ===
                                        product.product_id ? (
                                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                          <Loader2 className="w-3 h-3 animate-spin" />
                                          Loading available IMEIs...
                                        </div>
                                      ) : product.availableImeis &&
                                        product.availableImeis.length > 0 ? (
                                        <div className="space-y-2">
                                          <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
                                            {product.availableImeis.map(
                                              (imeiData) => {
                                                const isSelected =
                                                  product.selectedImeis?.includes(
                                                    imeiData.imei
                                                  ) || false;
                                                const canSelect =
                                                  (product.selectedImeis
                                                    ?.length || 0) <
                                                  product.quantity;
                                                return (
                                                  <button
                                                    key={imeiData.imei}
                                                    type="button"
                                                    onClick={() => {
                                                      handleSelectImei(
                                                        imeiData.imei,
                                                        index
                                                      );
                                                    }}
                                                    disabled={
                                                      !isSelected && !canSelect
                                                    }
                                                    className={cn(
                                                      "inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs transition-colors",
                                                      isSelected
                                                        ? "bg-primary text-primary-foreground"
                                                        : canSelect
                                                        ? "bg-muted text-foreground hover:bg-muted/80"
                                                        : "bg-muted/50 text-muted-foreground cursor-not-allowed opacity-50"
                                                    )}
                                                  >
                                                    <span>{imeiData.imei}</span>
                                                    {isSelected && (
                                                      <Check className="w-3 h-3" />
                                                    )}
                                                  </button>
                                                );
                                              }
                                            )}
                                          </div>
                                          {product.selectedImeis &&
                                            product.selectedImeis.length >
                                              0 && (
                                              <div className="mt-2">
                                                <p className="text-xs font-medium text-foreground mb-1">
                                                  Selected IMEIs:
                                                </p>
                                                <div className="flex flex-wrap gap-2">
                                                  {product.selectedImeis.map(
                                                    (imei) => (
                                                      <div
                                                        key={imei}
                                                        className="inline-flex items-center gap-1 px-2 py-1 bg-primary/10 text-primary rounded-md text-xs"
                                                      >
                                                        <span>{imei}</span>
                                                        <button
                                                          type="button"
                                                          onClick={() => {
                                                            handleSelectImei(
                                                              imei,
                                                              index
                                                            );
                                                          }}
                                                          className="hover:bg-primary/20 rounded-full p-0.5 transition-colors"
                                                          aria-label={`Remove ${imei}`}
                                                        >
                                                          <X className="w-3 h-3" />
                                                        </button>
                                                      </div>
                                                    )
                                                  )}
                                                </div>
                                              </div>
                                            )}
                                        </div>
                                      ) : product.usesImeiTracking ? (
                                        <p className="text-xs text-destructive">
                                          No available IMEIs for this product in
                                          the selected branch
                                        </p>
                                      ) : null}
                                    </div>
                                  )}

                                  {!product.usesImeiTracking &&
                                    product.imeiSku &&
                                    product.imeiSku.length > 0 && (
                                      <div className="mt-2">
                                        <p className="text-xs text-muted-foreground mb-1">
                                          IMEI/SKU:
                                        </p>
                                        <div className="flex flex-wrap gap-2">
                                          {product.imeiSku.map((sku) => (
                                            <div
                                              key={sku}
                                              className="inline-flex items-center gap-1 px-2 py-1 bg-primary/10 text-primary rounded-md text-xs"
                                            >
                                              <span>{sku}</span>
                                            </div>
                                          ))}
                                        </div>
                                      </div>
                                    )}
                                </div>
                              </CardContent>
                            </Card>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Buyer Items for Swap */}
                    {watchedValues.sales_type === "swap" && (
                      <div className="space-y-3 p-3 bg-muted/30 rounded-lg border border-border">
                        <div className="flex items-center justify-between">
                          <FormLabel className="text-xs font-semibold text-foreground">
                            Trade-In Items
                          </FormLabel>
                          <div className="flex gap-2">
                            {/* <Popover
                              open={buyerProductSearchOpen}
                              onOpenChange={setBuyerProductSearchOpen}
                            >
                              <PopoverTrigger asChild>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  className="h-7 text-xs"
                                >
                                  <Icon icon="mage:search" className="w-3 h-3 mr-1" />
                                  Select Product
                                </Button>
                              </PopoverTrigger>
                              <PopoverContent className="w-full p-0" align="start">
                                <Command>
                                  <CommandInput
                                    placeholder="Search products..."
                                    className="h-9"
                                  />
                                  <CommandList>
                                    <CommandEmpty>No products found.</CommandEmpty>
                                    <CommandGroup>
                                      {products.map((product) => (
                                        <CommandItem
                                          key={product._id}
                                          value={product.itemName}
                                          onSelect={() => handleAddBuyerProduct(product)}
                                        >
                                          {product.itemName}
                                          <Check
                                            className={cn(
                                              "ml-auto h-4 w-4",
                                              buyerItems.some(
                                                (p) => p.product_id === product._id
                                              )
                                                ? "opacity-100"
                                                : "opacity-0"
                                            )}
                                          />
                                        </CommandItem>
                                      ))}
                                    </CommandGroup>
                                  </CommandList>
                                </Command>
                              </PopoverContent>
                            </Popover> */}
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                setBuyerItems([
                                  ...buyerItems,
                                  {
                                    itemName: "",
                                    quantity: 1,
                                    costPrice: 0,
                                    sellingPrice: 0,
                                    tax: 7.5,
                                    profit: "0",
                                    purchaseDescription: "",
                                    imeis: [],
                                    productImages: [],
                                  },
                                ])
                              }
                              className="h-7 text-xs"
                            >
                              <Icon icon="mage:plus" className="w-3 h-3 mr-1" />
                              Manual
                            </Button>
                          </div>
                        </div>
                        {buyerItems.length === 0 ? (
                          <p className="text-xs text-muted-foreground text-center py-2">
                            No trade-in items added
                          </p>
                        ) : (
                          <div className="space-y-2">
                            {buyerItems.map((item, index) => (
                              <Card key={index} className="p-2">
                                <div className="space-y-2">
                                  <div className="flex items-center justify-between gap-2">
                                    <Input
                                      placeholder="Item name"
                                      value={item.itemName}
                                      onChange={(e) => {
                                        const updated = [...buyerItems];
                                        updated[index].itemName = e.target.value;
                                        setBuyerItems(updated);
                                      }}
                                      className="text-xs h-8 flex-1"
                                    />
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon"
                                      className="h-7 w-7 text-destructive"
                                      onClick={() => setBuyerItems(buyerItems.filter((_, i) => i !== index))}
                                    >
                                      <X className="w-3 h-3" />
                                    </Button>
                                  </div>
                                  <div className="grid grid-cols-2 gap-2">
                                    <Input
                                      type="number"
                                      placeholder="Cost price"
                                      value={item.costPrice || ""}
                                      onChange={(e) => {
                                        const updated = [...buyerItems];
                                        const costPrice = parseFloat(e.target.value) || 0;
                                        updated[index].costPrice = costPrice;
                                        const profit = updated[index].sellingPrice - costPrice;
                                        updated[index].profit = profit.toString();
                                        setBuyerItems(updated);
                                      }}
                                      className="text-xs h-8"
                                    />
                                    <Input
                                      type="number"
                                      placeholder="Selling price"
                                      value={item.sellingPrice || ""}
                                      onChange={(e) => {
                                        const updated = [...buyerItems];
                                        const sellingPrice = parseFloat(e.target.value) || 0;
                                        updated[index].sellingPrice = sellingPrice;
                                        const profit = sellingPrice - updated[index].costPrice;
                                        updated[index].profit = profit.toString();
                                        setBuyerItems(updated);
                                      }}
                                      className="text-xs h-8"
                                    />
                                  </div>
                                  <div className="grid grid-cols-2 gap-2">
                                    <Input
                                      type="number"
                                      step="0.1"
                                      placeholder="Tax %"
                                      value={item.tax || ""}
                                      onChange={(e) => {
                                        const updated = [...buyerItems];
                                        updated[index].tax = parseFloat(e.target.value) || 7.5;
                                        setBuyerItems(updated);
                                      }}
                                      className="text-xs h-8"
                                    />
                                    <Input
                                      type="text"
                                      placeholder="Profit (auto)"
                                      value={item.profit}
                                      readOnly
                                      className="text-xs h-8 bg-muted"
                                    />
                                  </div>
                                  <Textarea
                                    placeholder="Purchase description"
                                    value={item.purchaseDescription}
                                    onChange={(e) => {
                                      const updated = [...buyerItems];
                                      updated[index].purchaseDescription = e.target.value;
                                      setBuyerItems(updated);
                                    }}
                                    className="text-xs min-h-[60px]"
                                    rows={2}
                                  />
                                  <div className="flex items-center gap-2">
                                    <div className="flex items-center gap-1">
                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="icon"
                                        className="h-7 w-7"
                                        onClick={() => {
                                          const updated = [...buyerItems];
                                          updated[index].quantity = Math.max(1, updated[index].quantity - 1);
                                          setBuyerItems(updated);
                                        }}
                                      >
                                        <Icon icon="mage:minus" className="w-3 h-3" />
                                      </Button>
                                      <span className="w-6 text-center text-xs font-medium">
                                        {item.quantity}
                                      </span>
                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="icon"
                                        className="h-7 w-7"
                                        onClick={() => {
                                          const updated = [...buyerItems];
                                          updated[index].quantity += 1;
                                          setBuyerItems(updated);
                                        }}
                                      >
                                        <Icon icon="mage:plus" className="w-3 h-3" />
                                      </Button>
                                    </div>
                                  </div>
                                </div>
                              </Card>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <FormField
                        control={form.control}
                        name="sales_type"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Sales Type</FormLabel>
                            <Select
                              onValueChange={field.onChange}
                              value={field.value}
                            >
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select sales type" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="sale">Sale</SelectItem>
                                <SelectItem value="swap">Swap</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="payment_mode"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Payment Mode</FormLabel>
                            <Select
                              onValueChange={field.onChange}
                              value={field.value}
                            >
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select payment mode" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="cash">Cash</SelectItem>
                                <SelectItem value="POS">POS</SelectItem>
                                <SelectItem value="Bank Transfer">
                                  Bank Transfer
                                </SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="counter_balance"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Counter Balance</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="Enter counter balance"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <FormField
                      control={form.control}
                      name="reference"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Reference Number</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Enter reference number"
                              {...field}
                              readOnly
                              className="bg-muted"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {watchedValues.payment_mode === "Bank Transfer" && (
                      <FormField
                        control={form.control}
                        name="bank"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Bank</FormLabel>
                            <FormControl>
                              <Input placeholder="Enter bank name" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}

                    <Button
                      type="button"
                      onClick={handleContinue}
                      className="w-full bg-[#E866B7] hover:bg-[#D840A3] text-white"
                    >
                      Continue →
                    </Button>
                  </div>
                )}

                {/* Step 3: Delivery & Notes */}
                {currentStep === 3 && (
                  <div className="space-y-6">
                    <FormField
                      control={form.control}
                      name="delivery_fee"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Delivery Fee (Optional)</FormLabel>
                          <FormControl>
                            <Input placeholder="N20,000.00" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="customer_note"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Customer Notes (Optional)</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="Add any additional notes..."
                              rows={4}
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <Button
                      type="button"
                      onClick={handleContinue}
                      className="w-full bg-[#E866B7] hover:bg-[#D840A3] text-white"
                    >
                      Continue →
                    </Button>
                  </div>
                )}

                {/* Step 4: Order Summary */}
                {currentStep === 4 && (
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-lg font-semibold text-foreground mb-4">
                        Order Summary
                      </h3>
                      <div className="space-y-3">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">
                            Customer Name:
                          </span>
                          <span className="text-foreground font-medium">
                            {watchedValues.customer_name}
                          </span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">
                            Phone Number:
                          </span>
                          <span className="text-foreground font-medium">
                            {watchedValues.customer_phone_number}
                          </span>
                        </div>
                        <Separator />
                        {watchedValues.sales_type === "swap" ? (
                          <>
                            <div>
                              <p className="text-sm font-medium text-foreground mb-2">
                                Store Products:
                              </p>
                              <div className="space-y-2">
                                {selectedProducts.map((product) => (
                                  <div
                                    key={product.product_id}
                                    className="flex justify-between text-sm"
                                  >
                                    <span className="text-muted-foreground">
                                      {product.product_name} × {product.quantity}
                                    </span>
                                    <span className="text-foreground font-medium">
                                      ₦
                                      {(
                                        (product.price || 0) * product.quantity
                                      ).toLocaleString()}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                            {buyerItems.length > 0 && (
                              <>
                                <Separator />
                                <div>
                                  <p className="text-sm font-medium text-foreground mb-2">
                                    Trade-In Items:
                                  </p>
                                  <div className="space-y-2">
                                    {buyerItems.map((item, idx) => (
                                      <div
                                        key={idx}
                                        className="flex justify-between text-sm"
                                      >
                                        <span className="text-muted-foreground">
                                          {item.itemName?.toUpperCase()} × {item.quantity}
                                        </span>
                                        <span className="text-foreground font-medium">
                                          -₦{(item.sellingPrice * item.quantity).toLocaleString()}
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              </>
                            )}
                            <Separator />
                            <div className="flex justify-between text-sm">
                              <span className="text-muted-foreground">VAT:</span>
                              <span className="text-foreground font-medium">
                                ₦
                                {(() => {
                                  let totalTaxAmount = 0;
                                  buyerItems.forEach((item) => {
                                    const itemTotal = item.sellingPrice * item.quantity;
                                    totalTaxAmount += (itemTotal * (item.tax || 7.5)) / 100;
                                  });
                                  return totalTaxAmount.toLocaleString();
                                })()}
                              </span>
                            </div>
                          </>
                        ) : (
                          <div>
                            <p className="text-sm font-medium text-foreground mb-2">
                              Products:
                            </p>
                            <div className="space-y-2">
                              {selectedProducts.map((product) => (
                                <div
                                  key={product.product_id}
                                  className="flex justify-between text-sm"
                                >
                                  <span className="text-muted-foreground">
                                    {product.product_name} × {product.quantity}
                                  </span>
                                  <span className="text-foreground font-medium">
                                    ₦
                                    {(
                                      (product.price || 0) * product.quantity
                                    ).toLocaleString()}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                        <Separator />
                        {watchedValues.delivery_fee && (
                          <>
                            <div className="flex justify-between text-sm">
                              <span className="text-muted-foreground">
                                Delivery Fee:
                              </span>
                              <span className="text-foreground font-medium">
                                ₦
                                {Number(
                                  watchedValues.delivery_fee.replace(/[N,]/g, "")
                                ).toLocaleString()}
                              </span>
                            </div>
                            <Separator />
                          </>
                        )}
                        <div className="flex justify-between text-lg font-semibold">
                          <span className="text-foreground">Total Amount:</span>
                          <span className="text-[#E866B7]">
                            ₦{calculateTotal().toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <Button
                        type="button"
                        onClick={handleSubmitOrder}
                        disabled={isSubmitting}
                        className="w-full bg-[#E866B7] hover:bg-[#D840A3] text-white"
                      >
                        {isSubmitting ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Submitting...
                          </>
                        ) : (
                          <>
                            <Icon
                              icon="mage:shopping-cart"
                              className="w-4 h-4 mr-2"
                            />
                            Submit Order
                          </>
                        )}
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleClearForm}
                        className="w-full"
                      >
                        Clear Form
                      </Button>
                    </div>
                  </div>
                )}
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>

      {/* Create Customer Modal */}
      <CreateCustomerModal
        open={createCustomerModalOpen}
        onOpenChange={setCreateCustomerModalOpen}
        onCustomerCreated={handleCustomerCreated}
        defaultBranchId={form.watch("branch")}
      />
    </div>
  );
}
