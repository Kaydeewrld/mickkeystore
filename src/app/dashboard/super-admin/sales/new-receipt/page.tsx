"use client";

import React, { useState, useMemo, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Icon } from "@iconify/react";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { useBranches } from "@/hooks/useBranches";
import { useProductSales } from "@/hooks/useProductSales";
import { useCustomer } from "@/hooks/useCustomer";
import { loyaltyApi, LoyaltyDiscount } from "@/api/loyaltyApi";
import { superAdminProductsApi } from "@/api/superAdminProductsApi";
import { toast } from "sonner";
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
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
import { Check, X, Plus, Loader2, UserPlus } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CreateProductSalesRequest } from "@/api/productSalesApi";
import { useCustomers } from "@/hooks/useCustomers";
import type { Customer, CreateCustomerRequest } from "@/api/customersApi";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

// Form schema
const receiptFormSchema = z.object({
  customer_name: z.string().min(1, "Customer name is required"),
  customer_phone_number: z.string().min(1, "Phone number is required"),
  customer_address: z.string().min(1, "Customer address is required"),
  loyalty_id: z.string().optional(),
  branch: z.string().min(1, "Branch is required"),
  sales_type: z.enum(["sale", "swap"], {
    message: "Sales type is required",
  }),
  payment_mode: z.enum(["Bank Transfer", "POS", "cash"], {
    message: "Payment mode is required",
  }),
  bank: z.string().optional(),
  reference: z.string().optional(),
  customer_note: z.string().optional(),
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
  points: z
    .string()
    .optional()
    .refine(
      (val) => !val || val === "" || (!isNaN(Number(val)) && Number(val) >= 0),
      {
        message: "Points must be a valid number",
      }
    ),
  delivery_status: z
    .enum(["Pending", "In Transit", "Delivered", "Cancelled"])
    .optional(),
});

type ReceiptFormValues = z.infer<typeof receiptFormSchema>;

// Customer creation schema
const customerFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email address"),
  phoneNumber: z.string().min(1, "Phone number is required"),
  address: z.string().min(1, "Address is required"),
  type: z.enum(["individual", "business"]).refine((val) => val !== undefined, {
    message: "Customer type is required",
  }),
});

type CustomerFormValues = z.infer<typeof customerFormSchema>;

interface SelectedProduct {
  product_id: string;
  product_name: string;
  quantity: number;
  price?: number;
  imeiSku?: string[];
  discount?: number;
}

interface EmailReceipt {
  id: string;
  email: string;
}

// Helper function to generate reference
const generateReference = (): string => {
  const numbers = Math.floor(100000 + Math.random() * 900000);
  return `REF-${numbers}`;
};

export default function NewSalesReceipt() {
  const searchParams = useSearchParams();
  const customerId = searchParams.get("customerId");

  const { createSale } = useProductSales({ autoFetch: false });
  const [activeTab, setActiveTab] = useState<"sale" | "swap">("sale");
  const [sellerItems, setSellerItems] = useState<SelectedProduct[]>([]);
  const [buyerItems, setBuyerItems] = useState<SelectedProduct[]>([]);
  const [emailReceipts, setEmailReceipts] = useState<EmailReceipt[]>([]);
  const [newEmail, setNewEmail] = useState("");
  const [productSearchOpen, setProductSearchOpen] = useState<string | null>(
    null
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [customerSearchOpen, setCustomerSearchOpen] = useState(false);
  const [customerSearchQuery, setCustomerSearchQuery] = useState("");
  const [newCustomerDialogOpen, setNewCustomerDialogOpen] = useState(false);

  // Fetch customer by ID if customerId is in URL
  const { customer: selectedCustomer, loading: customerLoading } =
    useCustomer(customerId);

  // Customer hooks
  const {
    customers,
    loading: customersLoading,
    searchLoading: customersSearchLoading,
    createLoading: createCustomerLoading,
    searchCustomers,
    createCustomer,
  } = useCustomers();

  // Fetch branches
  const { branches, loading: branchesLoading } = useBranches({
    status: "Active",
    limit: 100,
  });

  // Fetch loyalty discounts
  const { data: loyaltyDiscountsData, isLoading: loyaltyDiscountsLoading } =
    useQuery({
      queryKey: ["loyalty-discounts"],
      queryFn: async () => {
        const response = await loyaltyApi.getLoyaltyDiscounts();
        return response.data;
      },
    });

  const loyaltyDiscounts: LoyaltyDiscount[] =
    loyaltyDiscountsData?.loyaltyDiscounts || [];

  // Fetch products
  const { data: productsData, isLoading: productsLoading } = useQuery({
    queryKey: ["products", { limit: 100 }],
    queryFn: () =>
      superAdminProductsApi.getProducts({
        limit: 100,
      }),
  });

  const products = productsData?.data?.products || [];

  const form = useForm<ReceiptFormValues>({
    resolver: zodResolver(receiptFormSchema),
    defaultValues: {
      customer_name: "",
      customer_phone_number: "",
      customer_address: "",
      loyalty_id: "",
      branch: "",
      sales_type: "sale",
      payment_mode: "cash",
      bank: "",
      reference: generateReference(),
      customer_note: "",
      delivery_fee: "",
      points: "",
      delivery_status: "Pending",
    },
  });

  // Customer creation form
  const customerForm = useForm<CustomerFormValues>({
    resolver: zodResolver(customerFormSchema),
    defaultValues: {
      name: "",
      email: "",
      phoneNumber: "",
      address: "",
      type: "individual",
    },
  });

  // Auto-populate form when customer is loaded from URL
  useEffect(() => {
    if (selectedCustomer && !customerLoading) {
      form.setValue("customer_name", selectedCustomer.name);
      form.setValue("customer_phone_number", selectedCustomer.phoneNumber);
      form.setValue("customer_address", selectedCustomer.address);

      // Prefill email receipts with customer email if available
      if (selectedCustomer.email) {
        setEmailReceipts([
          { id: Date.now().toString(), email: selectedCustomer.email },
        ]);
      }
    }
  }, [selectedCustomer, customerLoading, form]);

  // Handle customer search
  const handleCustomerSearch = (query: string) => {
    setCustomerSearchQuery(query);
    searchCustomers(query);
  };

  // Handle customer selection
  const handleCustomerSelect = (customer: Customer) => {
    form.setValue("customer_name", customer.name);
    form.setValue("customer_phone_number", customer.phoneNumber);
    form.setValue("customer_address", customer.address);
    setCustomerSearchOpen(false);
    setCustomerSearchQuery("");
  };

  // Handle create new customer
  const handleCreateCustomer = async (data: CustomerFormValues) => {
    const branchValue = form.getValues("branch");
    const customerData: CreateCustomerRequest = {
      name: data.name,
      email: data.email,
      phoneNumber: data.phoneNumber,
      address: data.address,
      type: data.type,
      branch: branchValue || "",
    };

    const success = await createCustomer(customerData);
    if (success) {
      toast.success("Customer created successfully!");
      customerForm.reset();
      setNewCustomerDialogOpen(false);
      // Select the newly created customer
      const newCustomer = customers[0]; // New customer is added at the beginning
      if (newCustomer) {
        handleCustomerSelect(newCustomer);
      }
    } else {
      toast.error("Failed to create customer");
    }
  };

  const watchedValues = form.watch();

  const handleAddProduct = (
    product: {
      _id: string;
      itemName: string;
      sellingPrice?: number;
      imeiSku?: string[];
    },
    itemId: string
  ) => {
    const newProduct: SelectedProduct = {
      product_id: product._id,
      product_name: product.itemName,
      quantity: 1,
      price: product.sellingPrice,
      imeiSku: product.imeiSku || [],
      discount: 0,
    };

    if (itemId.startsWith("seller-")) {
      setSellerItems([...sellerItems, newProduct]);
    } else {
      setBuyerItems([...buyerItems, newProduct]);
    }
    setProductSearchOpen(null);
  };

  const handleRemoveProduct = (productId: string, type: "seller" | "buyer") => {
    if (type === "seller") {
      setSellerItems(sellerItems.filter((p) => p.product_id !== productId));
    } else {
      setBuyerItems(buyerItems.filter((p) => p.product_id !== productId));
    }
  };

  const handleUpdateQuantity = (
    productId: string,
    quantity: number,
    type: "seller" | "buyer"
  ) => {
    if (quantity <= 0) {
      handleRemoveProduct(productId, type);
      return;
    }
    if (type === "seller") {
      setSellerItems(
        sellerItems.map((p) =>
          p.product_id === productId ? { ...p, quantity } : p
        )
      );
    } else {
      setBuyerItems(
        buyerItems.map((p) =>
          p.product_id === productId ? { ...p, quantity } : p
        )
      );
    }
  };

  const handleAddEmail = () => {
    if (newEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
      setEmailReceipts([
        ...emailReceipts,
        { id: Date.now().toString(), email: newEmail },
      ]);
      setNewEmail("");
    } else {
      toast.error("Please enter a valid email address");
    }
  };

  const handleRemoveEmail = (id: string) => {
    setEmailReceipts(emailReceipts.filter((e) => e.id !== id));
  };

  // Remove IMEI/SKU from an item
  const handleRemoveImeiSku = (
    productId: string,
    imeiSku: string,
    type: "seller" | "buyer"
  ) => {
    if (type === "seller") {
      setSellerItems(
        sellerItems.map((item) =>
          item.product_id === productId
            ? {
                ...item,
                imeiSku: item.imeiSku?.filter((sku) => sku !== imeiSku) || [],
              }
            : item
        )
      );
    } else {
      setBuyerItems(
        buyerItems.map((item) =>
          item.product_id === productId
            ? {
                ...item,
                imeiSku: item.imeiSku?.filter((sku) => sku !== imeiSku) || [],
              }
            : item
        )
      );
    }
  };

  const handleSubmit = async (values: ReceiptFormValues) => {
    try {
      setIsSubmitting(true);

      // Validate items
      if (activeTab === "sale" && sellerItems.length === 0) {
        toast.error("Please add at least one product for sale");
        return;
      }

      if (
        activeTab === "swap" &&
        (sellerItems.length === 0 || buyerItems.length === 0)
      ) {
        toast.error(
          "Please add products for both seller and buyer in swap deals"
        );
        return;
      }

      // Prepare payload
      const payload: CreateProductSalesRequest = {
        customer_name: values.customer_name,
        customer_phone_number: values.customer_phone_number,
        customer_address: values.customer_address,
        branch: values.branch,
        sales_type: values.sales_type,
        payment_mode: values.payment_mode,
        seller_item: sellerItems.map((item) => ({
          product_id: item.product_id,
          quantity: item.quantity,
        })),
        buyer_item:
          activeTab === "swap"
            ? buyerItems.map((item) => ({
                product_id: item.product_id,
                quantity: item.quantity,
              }))
            : undefined,
        customer_note: values.customer_note || undefined,
        delivery_fee: values.delivery_fee
          ? Number(values.delivery_fee.replace(/[N,]/g, ""))
          : undefined,
        loyalty_id: values.loyalty_id || undefined,
        bank: values.bank || undefined,
        reference: values.reference || undefined,
        email_receipt:
          emailReceipts.length > 0
            ? emailReceipts.map((e) => e.email)
            : undefined,
        points: values.points ? Number(values.points) : undefined,
        delivery_status: values.delivery_status || undefined,
      };

      const result = await createSale(payload);

      if (result) {
        toast.success("Receipt created successfully!");
        form.reset();
        setSellerItems([]);
        setBuyerItems([]);
        setEmailReceipts([]);
        setActiveTab("sale");
      } else {
        toast.error("Failed to create receipt");
      }
    } catch (error) {
      console.error("Error creating receipt:", error);
      toast.error("An error occurred while creating the receipt");
    } finally {
      setIsSubmitting(false);
    }
  };

  const calculateSubtotal = (items: SelectedProduct[]) => {
    return items.reduce(
      (sum, item) => sum + (item.price || 0) * item.quantity,
      0
    );
  };

  const subTotal = useMemo(() => {
    return calculateSubtotal(sellerItems);
  }, [sellerItems]);

  const deliveryFee = useMemo(() => {
    return watchedValues.delivery_fee
      ? Number(watchedValues.delivery_fee.replace(/[N,]/g, "")) || 0
      : 0;
  }, [watchedValues.delivery_fee]);

  const total = subTotal + deliveryFee;

  return (
    <div className="space-y-6 p-4 lg:p-6 bg-background min-h-screen">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground mb-2">
          New Sales Receipt
        </h1>
        <p className="text-muted-foreground">
          Create a new sales receipt or swap deal
        </p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
          <Card>
            <CardContent className="p-6 space-y-6">
              {/* Customer Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="customer_name"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel className="text-destructive">
                        Customer&apos;s Name
                      </FormLabel>
                      <Popover
                        open={customerSearchOpen}
                        onOpenChange={setCustomerSearchOpen}
                      >
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant="outline"
                              role="combobox"
                              className={cn(
                                "w-full justify-between text-left font-normal",
                                !field.value && "text-muted-foreground"
                              )}
                            >
                              {field.value || "Search for customer..."}
                              <Icon
                                icon="mage:arrow-down-2"
                                className="ml-2 h-4 w-4 shrink-0 opacity-50"
                              />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent
                          className="w-[400px] p-0"
                          align="start"
                          onOpenAutoFocus={(e) => e.preventDefault()}
                        >
                          <Command shouldFilter={false}>
                            <CommandInput
                              placeholder="Search customers by name, phone, or email..."
                              value={customerSearchQuery}
                              onValueChange={handleCustomerSearch}
                            />
                            <CommandList>
                              {customersLoading || customersSearchLoading ? (
                                <div className="flex items-center justify-center py-6">
                                  <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                                  <span className="ml-2 text-sm text-muted-foreground">
                                    Loading customers...
                                  </span>
                                </div>
                              ) : customers.length === 0 ? (
                                <CommandEmpty>No customers found.</CommandEmpty>
                              ) : (
                                <CommandGroup>
                                  {customers.map((customer) => (
                                    <CommandItem
                                      key={customer._id}
                                      value={customer.name}
                                      onSelect={() =>
                                        handleCustomerSelect(customer)
                                      }
                                    >
                                      <Check
                                        className={cn(
                                          "mr-2 h-4 w-4",
                                          field.value === customer.name
                                            ? "opacity-100"
                                            : "opacity-0"
                                        )}
                                      />
                                      <div className="flex flex-col">
                                        <span className="font-medium">
                                          {customer.name}
                                        </span>
                                        <span className="text-xs text-muted-foreground">
                                          {customer.phoneNumber}
                                          {customer.email &&
                                            ` • ${customer.email}`}
                                        </span>
                                      </div>
                                    </CommandItem>
                                  ))}
                                </CommandGroup>
                              )}
                            </CommandList>
                            <div className="border-t border-border p-2">
                              <Button
                                type="button"
                                variant="outline"
                                className="w-full"
                                onClick={() => {
                                  setCustomerSearchOpen(false);
                                  setNewCustomerDialogOpen(true);
                                }}
                              >
                                <UserPlus className="mr-2 h-4 w-4" />
                                Add New Customer
                              </Button>
                            </div>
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
                      <FormLabel className="text-destructive">
                        Customer&apos;s Number
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="tel"
                          placeholder="+2348012345678"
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
                    <FormItem className="md:col-span-2">
                      <FormLabel className="text-destructive">
                        Customer Address
                      </FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Enter customer address"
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
                  name="branch"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-destructive">Branch</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                        disabled={branchesLoading}
                      >
                        <FormControl>
                          <SelectTrigger className="w-full">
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
                  name="loyalty_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Loyalty ID</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                        disabled={loyaltyDiscountsLoading}
                      >
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select loyalty code" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {loyaltyDiscounts.map((discount) => (
                            <SelectItem key={discount._id} value={discount._id}>
                              {discount.loyalty_id}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Sales Type Tabs */}
              <div className="flex border-b border-border">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("sale");
                    form.setValue("sales_type", "sale");
                  }}
                  className={cn(
                    "px-4 py-2 font-medium text-sm border-b-2 transition-colors",
                    activeTab === "sale"
                      ? "border-foreground text-foreground"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  )}
                >
                  Sales
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("swap");
                    form.setValue("sales_type", "swap");
                  }}
                  className={cn(
                    "px-4 py-2 font-medium text-sm border-b-2 transition-colors",
                    activeTab === "swap"
                      ? "border-foreground text-foreground"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  )}
                >
                  Swap Deal
                </button>
              </div>

              {/* Products Section */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-foreground">
                    {activeTab === "sale" ? "Products" : "Seller's Items"}
                  </h3>
                  <Popover
                    open={productSearchOpen === "seller"}
                    onOpenChange={(open) =>
                      setProductSearchOpen(open ? "seller" : null)
                    }
                  >
                    <PopoverTrigger asChild>
                      <Button type="button" variant="outline" size="sm">
                        <Plus className="w-4 h-4 mr-2" />
                        Add Product
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[400px] p-0" align="start">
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
                                onSelect={() =>
                                  handleAddProduct(product, "seller-1")
                                }
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    sellerItems.some(
                                      (p) => p.product_id === product._id
                                    )
                                      ? "opacity-100"
                                      : "opacity-0"
                                  )}
                                />
                                {product.itemName}
                                {product.sellingPrice && (
                                  <span className="ml-auto text-muted-foreground">
                                    ₦{product.sellingPrice.toLocaleString()}
                                  </span>
                                )}
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>

                {sellerItems.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground border border-dashed border-border rounded-lg">
                    No products added. Click &quot;Add Product&quot; to get
                    started.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {sellerItems.map((item) => (
                      <Card key={item.product_id}>
                        <CardContent className="p-4 space-y-3">
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              <p className="font-medium text-foreground">
                                {item.product_name}
                              </p>
                              {item.price && (
                                <p className="text-sm text-muted-foreground">
                                  ₦{item.price.toLocaleString()} each
                                </p>
                              )}
                              {item.imeiSku && item.imeiSku.length > 0 && (
                                <div className="mt-2">
                                  <p className="text-xs text-muted-foreground mb-1">
                                    IMEI/SKU:
                                  </p>
                                  <div className="flex flex-wrap gap-2">
                                    {item.imeiSku.map((sku) => (
                                      <div
                                        key={sku}
                                        className="inline-flex items-center gap-1 px-2 py-1 bg-primary/10 text-primary rounded-md text-xs"
                                      >
                                        <span>{sku}</span>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleRemoveImeiSku(
                                              item.product_id,
                                              sku,
                                              "seller"
                                            )
                                          }
                                          className="hover:bg-primary/20 rounded-full p-0.5 transition-colors"
                                          aria-label={`Remove ${sku}`}
                                        >
                                          <X className="h-3 w-3" />
                                        </button>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() =>
                                  handleUpdateQuantity(
                                    item.product_id,
                                    item.quantity - 1,
                                    "seller"
                                  )
                                }
                              >
                                <Icon icon="mage:minus" className="w-4 h-4" />
                              </Button>
                              <span className="w-8 text-center font-medium">
                                {item.quantity}
                              </span>
                              <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() =>
                                  handleUpdateQuantity(
                                    item.product_id,
                                    item.quantity + 1,
                                    "seller"
                                  )
                                }
                              >
                                <Plus className="w-4 h-4" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-destructive hover:text-destructive"
                                onClick={() =>
                                  handleRemoveProduct(item.product_id, "seller")
                                }
                              >
                                <X className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                          <div className="pt-2 border-t border-border">
                            <label className="block text-sm font-medium text-foreground mb-2">
                              Discount (₦)
                            </label>
                            <Input
                              type="number"
                              step="0.01"
                              placeholder="0.00"
                              value={item.discount || 0}
                              onChange={(e) => {
                                const discount =
                                  parseFloat(e.target.value) || 0;
                                setSellerItems(
                                  sellerItems.map((p) =>
                                    p.product_id === item.product_id
                                      ? { ...p, discount }
                                      : p
                                  )
                                );
                              }}
                              className="bg-card"
                            />
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}

                {/* Buyer Items for Swap */}
                {activeTab === "swap" && (
                  <div className="space-y-4 mt-6">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-semibold text-foreground">
                        Buyer&apos;s Items
                      </h3>
                      <Popover
                        open={productSearchOpen === "buyer"}
                        onOpenChange={(open) =>
                          setProductSearchOpen(open ? "buyer" : null)
                        }
                      >
                        <PopoverTrigger asChild>
                          <Button type="button" variant="outline" size="sm">
                            <Plus className="w-4 h-4 mr-2" />
                            Add Product
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-[400px] p-0" align="start">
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
                                    onSelect={() =>
                                      handleAddProduct(product, "buyer-1")
                                    }
                                  >
                                    <Check
                                      className={cn(
                                        "mr-2 h-4 w-4",
                                        buyerItems.some(
                                          (p) => p.product_id === product._id
                                        )
                                          ? "opacity-100"
                                          : "opacity-0"
                                      )}
                                    />
                                    <div className="flex flex-col flex-1">
                                      <span className="font-medium">
                                        {product.itemName}
                                      </span>
                                      {product.imeiSku &&
                                        product.imeiSku.length > 0 && (
                                          <span className="text-xs text-muted-foreground">
                                            IMEI: {product.imeiSku.join(", ")}
                                          </span>
                                        )}
                                    </div>
                                    {product.sellingPrice && (
                                      <span className="ml-auto text-muted-foreground">
                                        ₦{product.sellingPrice.toLocaleString()}
                                      </span>
                                    )}
                                  </CommandItem>
                                ))}
                              </CommandGroup>
                            </CommandList>
                          </Command>
                        </PopoverContent>
                      </Popover>
                    </div>

                    {buyerItems.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground border border-dashed border-border rounded-lg">
                        No products added. Click &quot;Add Product&quot; to get
                        started.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {buyerItems.map((item) => (
                          <Card key={item.product_id}>
                            <CardContent className="p-4 space-y-3">
                              <div className="flex items-center justify-between">
                                <div className="flex-1">
                                  <p className="font-medium text-foreground">
                                    {item.product_name}
                                  </p>
                                  {item.price && (
                                    <p className="text-sm text-muted-foreground">
                                      ₦{item.price.toLocaleString()} each
                                    </p>
                                  )}
                                  {item.imeiSku && item.imeiSku.length > 0 && (
                                    <div className="mt-2">
                                      <p className="text-xs text-muted-foreground mb-1">
                                        IMEI/SKU:
                                      </p>
                                      <div className="flex flex-wrap gap-2">
                                        {item.imeiSku.map((sku) => (
                                          <div
                                            key={sku}
                                            className="inline-flex items-center gap-1 px-2 py-1 bg-primary/10 text-primary rounded-md text-xs"
                                          >
                                            <span>{sku}</span>
                                            <button
                                              type="button"
                                              onClick={() =>
                                                handleRemoveImeiSku(
                                                  item.product_id,
                                                  sku,
                                                  "buyer"
                                                )
                                              }
                                              className="hover:bg-primary/20 rounded-full p-0.5 transition-colors"
                                              aria-label={`Remove ${sku}`}
                                            >
                                              <X className="h-3 w-3" />
                                            </button>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </div>
                                <div className="flex items-center gap-2">
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="icon"
                                    className="h-8 w-8"
                                    onClick={() =>
                                      handleUpdateQuantity(
                                        item.product_id,
                                        item.quantity - 1,
                                        "buyer"
                                      )
                                    }
                                  >
                                    <Icon
                                      icon="mage:minus"
                                      className="w-4 h-4"
                                    />
                                  </Button>
                                  <span className="w-8 text-center font-medium">
                                    {item.quantity}
                                  </span>
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="icon"
                                    className="h-8 w-8"
                                    onClick={() =>
                                      handleUpdateQuantity(
                                        item.product_id,
                                        item.quantity + 1,
                                        "buyer"
                                      )
                                    }
                                  >
                                    <Plus className="w-4 h-4" />
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 text-destructive hover:text-destructive"
                                    onClick={() =>
                                      handleRemoveProduct(
                                        item.product_id,
                                        "buyer"
                                      )
                                    }
                                  >
                                    <X className="w-4 h-4" />
                                  </Button>
                                </div>
                              </div>
                              <div className="pt-2 border-t border-border">
                                <label className="block text-sm font-medium text-foreground mb-2">
                                  Discount (₦)
                                </label>
                                <Input
                                  type="number"
                                  step="0.01"
                                  placeholder="0.00"
                                  value={item.discount || 0}
                                  onChange={(e) => {
                                    const discount =
                                      parseFloat(e.target.value) || 0;
                                    setBuyerItems(
                                      buyerItems.map((p) =>
                                        p.product_id === item.product_id
                                          ? { ...p, discount }
                                          : p
                                      )
                                    );
                                  }}
                                  className="bg-card"
                                />
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Customer Note */}
              <FormField
                control={form.control}
                name="customer_note"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Customer Note</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Add a note for your customer..."
                        rows={4}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Payment Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="payment_mode"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-destructive">
                        Payment Mode
                      </FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Choose payment mode" />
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
                  name="reference"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Reference</FormLabel>
                      <FormControl>
                        <Input readOnly {...field} />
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
                          <Input
                            placeholder="Type the receiving bank"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}

                <FormField
                  control={form.control}
                  name="delivery_fee"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Delivery Fee</FormLabel>
                      <FormControl>
                        <Input placeholder="N5,000.00" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="points"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Points</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="Enter points"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="delivery_status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Delivery Status</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select status" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="Pending">Pending</SelectItem>
                          <SelectItem value="In Transit">In Transit</SelectItem>
                          <SelectItem value="Delivered">Delivered</SelectItem>
                          <SelectItem value="Cancelled">Cancelled</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Email Receipt Section */}
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-foreground">
                      Email Receipt
                    </h3>
                    <div className="flex items-center gap-2">
                      <Input
                        type="email"
                        placeholder="Enter email address"
                        value={newEmail}
                        onChange={(e) => setNewEmail(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleAddEmail();
                          }
                        }}
                        className="w-64"
                      />
                      <Button
                        type="button"
                        onClick={handleAddEmail}
                        size="sm"
                        variant="outline"
                      >
                        <Plus className="w-4 h-4 mr-2" />
                        Add
                      </Button>
                    </div>
                  </div>

                  {emailReceipts.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {emailReceipts.map((email) => (
                        <Badge
                          key={email.id}
                          variant="secondary"
                          className="flex items-center gap-2 px-3 py-1"
                        >
                          <span>{email.email}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveEmail(email.id)}
                            className="ml-2 hover:bg-destructive/20 rounded-full p-0.5"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </Badge>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Order Summary */}
              <Card>
                <CardContent className="p-6">
                  <h3 className="text-lg font-semibold text-foreground mb-4">
                    Order Summary
                  </h3>
                  <div className="space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Subtotal</span>
                      <span className="text-foreground font-medium">
                        ₦{subTotal.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">
                        Delivery Fee
                      </span>
                      <span className="text-foreground font-medium">
                        ₦{deliveryFee.toLocaleString()}
                      </span>
                    </div>
                    <div className="border-t border-border pt-3">
                      <div className="flex justify-between text-lg font-semibold">
                        <span className="text-foreground">Total (NGN)</span>
                        <span className="text-foreground">
                          ₦{total.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-4">
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-[#E866B7] hover:bg-[#D840A3] text-white"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    "Save"
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    // Handle print logic here
                    form.handleSubmit(handleSubmit)();
                  }}
                >
                  Save and Print
                </Button>
              </div>
            </CardContent>
          </Card>
        </form>
      </Form>

      {/* New Customer Dialog */}
      <Dialog
        open={newCustomerDialogOpen}
        onOpenChange={setNewCustomerDialogOpen}
      >
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Add New Customer</DialogTitle>
            <DialogDescription>
              Create a new customer profile. All fields are required.
            </DialogDescription>
          </DialogHeader>
          <Form {...customerForm}>
            <form
              onSubmit={customerForm.handleSubmit(handleCreateCustomer)}
              className="space-y-4"
            >
              <FormField
                control={customerForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-foreground">
                      Name <span className="text-destructive">*</span>
                    </FormLabel>
                    <FormControl>
                      <Input placeholder="Enter customer name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={customerForm.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-foreground">
                      Email <span className="text-destructive">*</span>
                    </FormLabel>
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
                control={customerForm.control}
                name="phoneNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-foreground">
                      Phone Number <span className="text-destructive">*</span>
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="tel"
                        placeholder="+2348012345678"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={customerForm.control}
                name="address"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-foreground">
                      Address <span className="text-destructive">*</span>
                    </FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Enter customer address"
                        rows={3}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={customerForm.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-foreground">
                      Customer Type <span className="text-destructive">*</span>
                    </FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select customer type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="individual">Individual</SelectItem>
                        <SelectItem value="business">Business</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setNewCustomerDialogOpen(false);
                    customerForm.reset();
                  }}
                  disabled={createCustomerLoading}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={createCustomerLoading}>
                  {createCustomerLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    "Create Customer"
                  )}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
