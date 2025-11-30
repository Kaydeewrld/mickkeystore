"use client";

import React, { useState, useMemo, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Plus,
  Download,
  Calendar,
  Image as ImageIcon,
  MoreHorizontal,
  Search,
  Check,
  ChevronsUpDown,
  Loader2,
  X,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useBranches } from "@/hooks/useBranches";
import { useCustomers } from "@/hooks/useCustomers";
import { loyaltyApi, LoyaltyDiscount } from "@/api/loyaltyApi";
import { useProductSales } from "@/hooks/useProductSales";
import { CreateProductSalesRequest } from "@/api/productSalesApi";
import { useEmployees } from "@/app/dashboard/super-admin/hooks/useEmployees";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

// Zod schema for sales form
const salesFormSchema = z.object({
  customerId: z.string().min(1, "Customer selection is required"),
  customerName: z.string().min(1, "Customer name is required"),
  customerNumber: z.string().min(1, "Customer number is required"),
  customerAddress: z.string().min(1, "Customer address is required"),
  dateOfReceipt: z.date({
    error: "Date of receipt is required",
  }),
  branchId: z.string().min(1, "Branch selection is required"),
  loyaltyId: z.string().optional(),
  salesReceipt: z.string().min(1, "Sales receipt is required"),
  salesperson: z.string().min(1, "Salesperson is required"),
  paymentMode: z.string().min(1, "Payment mode is required"),
  bank: z.string().optional(),
  branchSold: z.string().optional(),
  customerNote: z.string().optional(),
  deliveryFee: z
    .string()
    .refine(
      (val) =>
        val === "" ||
        (!isNaN(Number(val.replace(/,/g, ""))) &&
          Number(val.replace(/,/g, "")) >= 0),
      {
        message: "Delivery fee must be a valid number",
      }
    ),
});

type SalesFormData = z.infer<typeof salesFormSchema>;

interface LineItem {
  id: string;
  productId: string;
  description: string;
  imei: string;
  quantity: number;
  price: number;
  discount: number;
  tax: number;
  amount: number;
}

// Helper function to generate sales receipt code: S-R/[5 numbers, 1 uppercase char]
const generateSalesReceipt = (): string => {
  const numbers = Math.floor(10000 + Math.random() * 90000);
  const uppercaseChar = String.fromCharCode(
    65 + Math.floor(Math.random() * 26)
  );
  return `S-R/${numbers}${uppercaseChar}`;
};

// Helper function to generate reference: REF-[6 numbers]
const generateReference = (): string => {
  const numbers = Math.floor(100000 + Math.random() * 900000);
  return `REF-${numbers}`;
};

export default function NewSalesReceipt() {
  const [activeTab, setActiveTab] = useState<"sales" | "swap">("sales");
  const [customerComboboxOpen, setCustomerComboboxOpen] = useState(false);
  const [customerSearchQuery, setCustomerSearchQuery] = useState("");
  const [debouncedCustomerQuery, setDebouncedCustomerQuery] = useState("");
  const [lineItems, setLineItems] = useState<LineItem[]>([
    {
      id: "1",
      productId: "",
      description: "Type or click to select an Item",
      imei: "00000",
      quantity: 0,
      price: 0,
      discount: 0,
      tax: 0,
      amount: 0,
    },
  ]);
  const [swapItems, setSwapItems] = useState<LineItem[]>([
    {
      id: "1",
      productId: "",
      description: "Seller's Item",
      imei: "00000",
      quantity: 0,
      price: 0,
      discount: 0,
      tax: 0,
      amount: 0,
    },
  ]);

  // Fetch branches
  const { branches, loading: branchesLoading } = useBranches({
    status: "Active",
    limit: 100,
  });

  // Fetch employees for salesperson dropdown
  const { employees: salesPersons, loading: salesPersonsLoading } =
    useEmployees({
      limit: 100,
      status: "Active",
    });

  // Fetch customers with search
  const {
    customers,
    loading: customersLoading,
    searchCustomers,
    searchLoading: customersSearchLoading,
  } = useCustomers();

  // Product sales hook
  const {
    createSale,
    loading: isSubmitting,
    error: salesError,
  } = useProductSales({
    autoFetch: false,
  });

  // Debounce customer search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedCustomerQuery(customerSearchQuery);
    }, 500);
    return () => clearTimeout(timer);
  }, [customerSearchQuery]);

  // Search customers when debounced query changes
  useEffect(() => {
    if (debouncedCustomerQuery) {
      searchCustomers(debouncedCustomerQuery);
    }
  }, [debouncedCustomerQuery, searchCustomers]);

  // Fetch loyalty discounts
  const { data: loyaltyDiscountsData, isLoading: loyaltyDiscountsLoading } =
    useQuery({
      queryKey: ["loyalty-discounts"] as const,
      queryFn: async () => {
        const response = await loyaltyApi.getLoyaltyDiscounts();
        return response.data;
      },
    });

  const loyaltyDiscounts: LoyaltyDiscount[] =
    loyaltyDiscountsData?.loyaltyDiscounts || [];

  // Initialize form
  const form = useForm<SalesFormData>({
    resolver: zodResolver(salesFormSchema),
    defaultValues: {
      customerId: "",
      customerName: "",
      customerNumber: "",
      customerAddress: "",
      dateOfReceipt: new Date(),
      branchId: "",
      loyaltyId: "",
      salesReceipt: generateSalesReceipt(),
      salesperson: "",
      paymentMode: "",
      bank: "",
      branchSold: "",
      customerNote: "",
      deliveryFee: "5000",
    },
  });

  const selectedCustomerId = form.watch("customerId");
  const selectedLoyaltyId = form.watch("loyaltyId");
  const deliveryFee = form.watch("deliveryFee");

  // Get selected customer details
  const selectedCustomer = useMemo(() => {
    if (!selectedCustomerId) return null;
    return customers.find((c) => c._id === selectedCustomerId);
  }, [selectedCustomerId, customers]);

  // Auto-fill customer details when selected
  useEffect(() => {
    if (selectedCustomer) {
      form.setValue("customerName", selectedCustomer.name);
      form.setValue("customerNumber", selectedCustomer.phoneNumber);
      // Set address if available, otherwise leave empty for user to fill
      if (selectedCustomer.address) {
        form.setValue("customerAddress", selectedCustomer.address);
      }
    }
  }, [selectedCustomer, form]);

  // Calculate selected loyalty discount
  const selectedLoyaltyDiscount = useMemo(() => {
    if (!selectedLoyaltyId) return null;
    return loyaltyDiscounts.find(
      (discount) => discount._id === selectedLoyaltyId
    );
  }, [selectedLoyaltyId, loyaltyDiscounts]);

  // Calculate subtotal from line items
  const subTotal = useMemo(() => {
    const items = activeTab === "sales" ? lineItems : swapItems;
    return items.reduce((sum, item) => sum + item.amount, 0);
  }, [lineItems, swapItems, activeTab]);

  // Calculate loyalty discount amount
  const loyaltyDiscountAmount = useMemo(() => {
    if (!selectedLoyaltyDiscount || subTotal === 0) return 0;
    return (subTotal * selectedLoyaltyDiscount.percentage_deduction) / 100;
  }, [selectedLoyaltyDiscount, subTotal]);

  // Calculate total
  const deliveryFeeNum = parseFloat(deliveryFee?.replace(/,/g, "") || "0") || 0;
  const total = useMemo(() => {
    return subTotal - loyaltyDiscountAmount + deliveryFeeNum;
  }, [subTotal, loyaltyDiscountAmount, deliveryFeeNum]);

  const handleCustomerSelect = (customerId: string) => {
    const customer = customers.find((c) => c._id === customerId);
    if (customer) {
      form.setValue("customerId", customer._id);
      form.setValue("customerName", customer.name);
      form.setValue("customerNumber", customer.phoneNumber);
      setCustomerComboboxOpen(false);
      setCustomerSearchQuery("");
    }
  };

  const addNewItem = () => {
    const newItem: LineItem = {
      id: Date.now().toString(),
      productId: "",
      description:
        activeTab === "sales"
          ? "Type or click to select an Item"
          : lineItems.length % 2 === 0
          ? "Seller's Item"
          : "Buyer's Item",
      imei: "00000",
      quantity: 0,
      price: 0,
      discount: 0,
      tax: 0,
      amount: 0,
    };

    if (activeTab === "sales") {
      setLineItems([...lineItems, newItem]);
    } else {
      setSwapItems([...swapItems, newItem]);
    }
  };

  const updateItem = (
    id: string,
    field: keyof LineItem,
    value: string | number
  ) => {
    const updateItems = (items: LineItem[]) =>
      items.map((item) => {
        if (item.id === id) {
          const updated = { ...item, [field]: value };
          if (field === "quantity" || field === "price") {
            const qty = field === "quantity" ? Number(value) : updated.quantity;
            const price = field === "price" ? Number(value) : updated.price;
            updated.amount = qty * price - updated.discount + updated.tax;
          }
          return updated;
        }
        return item;
      });

    if (activeTab === "sales") {
      setLineItems(updateItems(lineItems));
    } else {
      setSwapItems(updateItems(swapItems));
    }
  };

  const onSubmit = async (data: SalesFormData) => {
    try {
      // Validate items
      const currentItems = activeTab === "sales" ? lineItems : swapItems;
      const validItems = currentItems.filter(
        (item) => item.productId && item.quantity > 0
      );

      if (validItems.length === 0) {
        toast.error("Please add at least one valid product with quantity");
        return;
      }

      // For swap deals, validate both seller and buyer items
      if (activeTab === "swap") {
        const sellerItems = lineItems.filter(
          (item) => item.productId && item.quantity > 0
        );
        const buyerItems = swapItems.filter(
          (item) => item.productId && item.quantity > 0
        );

        if (sellerItems.length === 0 || buyerItems.length === 0) {
          toast.error("Swap deals require products for both seller and buyer");
          return;
        }
      }

      // Get customer address from form
      const customerAddress = data.customerAddress || "Not provided";

      // Map payment mode to API format
      const paymentModeMap: Record<string, "Bank Transfer" | "POS" | "cash"> = {
        "Bank Transfer": "Bank Transfer",
        bank_transfer: "Bank Transfer",
        Card: "POS",
        card: "POS",
        POS: "POS",
        pos: "POS",
        Cash: "cash",
        cash: "cash",
      };

      const apiPaymentMode = paymentModeMap[data.paymentMode] || "cash";

      // Prepare API payload
      const salesPayload: CreateProductSalesRequest = {
        customer_name: data.customerName,
        customer_phone_number: data.customerNumber,
        customer_address: customerAddress,
        branch: data.branchId,
        sales_type: activeTab === "sales" ? "sale" : "swap",
        payment_mode: apiPaymentMode,
        loyalty_id: data.loyaltyId || undefined,
        bank: data.bank || undefined,
        reference: data.salesReceipt || undefined,
        customer_note: data.customerNote || undefined,
        delivery_fee: deliveryFeeNum > 0 ? deliveryFeeNum : undefined,
      };

      // Map items to API format
      if (activeTab === "sales") {
        // For sales, use seller_item
        salesPayload.seller_item = lineItems
          .filter((item) => item.productId && item.quantity > 0)
          .map((item) => ({
            product_id: item.productId,
            quantity: item.quantity,
          }));
      } else {
        // For swap, use both seller_item and buyer_item
        salesPayload.seller_item = lineItems
          .filter((item) => item.productId && item.quantity > 0)
          .map((item) => ({
            product_id: item.productId,
            quantity: item.quantity,
          }));

        salesPayload.buyer_item = swapItems
          .filter((item) => item.productId && item.quantity > 0)
          .map((item) => ({
            product_id: item.productId,
            quantity: item.quantity,
          }));
      }

      // Call API to create sales receipt
      const result = await createSale(salesPayload);

      if (result) {
        toast.success(
          activeTab === "sales"
            ? "Sales receipt created successfully!"
            : "Swap deal created successfully!"
        );
        // Reset form
        form.reset({
          ...form.getValues(),
          dateOfReceipt: new Date(),
          salesReceipt: generateSalesReceipt(),
          deliveryFee: "5000",
        });
        setLineItems([
          {
            id: "1",
            productId: "",
            description: "Type or click to select an Item",
            imei: "00000",
            quantity: 0,
            price: 0,
            discount: 0,
            tax: 0,
            amount: 0,
          },
        ]);
        setSwapItems([
          {
            id: "1",
            productId: "",
            description: "Seller's Item",
            imei: "00000",
            quantity: 0,
            price: 0,
            discount: 0,
            tax: 0,
            amount: 0,
          },
        ]);
        setActiveTab("sales");
      } else {
        // Error message from hook or default message
        const errorMessage =
          salesError ||
          (activeTab === "sales"
            ? "Failed to create sales receipt. Please try again."
            : "Failed to create swap deal. Please try again.");
        toast.error(errorMessage);
      }
    } catch (error: unknown) {
      console.error("Error saving sales receipt:", error);
      // Extract error message from Axios error response
      const axiosError = error as {
        response?: { data?: { message?: string; error?: string } };
        message?: string;
      };
      const errorMessage =
        axiosError?.response?.data?.message ||
        axiosError?.response?.data?.error ||
        axiosError?.message ||
        (activeTab === "sales"
          ? "Failed to create sales receipt. Please try again."
          : "Failed to create swap deal. Please try again.");
      toast.error(errorMessage);
    }
  };

  const currentItems = activeTab === "sales" ? lineItems : swapItems;

  // Format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      minimumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
            New Sales Receipt
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Create a new sales receipt for customer transactions
          </p>
        </div>
      </div>

      {/* Main Form */}
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Customer & Date Information */}
          <Card>
            <CardContent className="p-6">
              <div className="mb-6">
                <CardTitle className="text-lg font-semibold text-foreground mb-1">
                  Customer Information
                </CardTitle>
                <CardDescription>
                  Select customer and enter receipt details
                </CardDescription>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Customer Selection */}
                <FormField
                  control={form.control}
                  name="customerId"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel className="text-sm font-medium text-foreground">
                        Customer <span className="text-red-500">*</span>
                      </FormLabel>
                      <Popover
                        open={customerComboboxOpen}
                        onOpenChange={setCustomerComboboxOpen}
                        modal={false}
                      >
                        <PopoverAnchor asChild>
                          <div className="relative">
                            <FormControl>
                              <Input
                                placeholder="Search customer by name or phone..."
                                value={form.watch("customerName")}
                                onChange={(e) => {
                                  setCustomerSearchQuery(e.target.value);
                                  if (!customerComboboxOpen) {
                                    setCustomerComboboxOpen(true);
                                  }
                                }}
                                onFocus={() => setCustomerComboboxOpen(true)}
                                className="text-foreground pr-10"
                              />
                            </FormControl>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                              onClick={() =>
                                setCustomerComboboxOpen(!customerComboboxOpen)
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
                              value={customerSearchQuery}
                              onValueChange={setCustomerSearchQuery}
                            />
                            <CommandList>
                              {customersLoading || customersSearchLoading ? (
                                <div className="flex items-center justify-center py-6">
                                  <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                                  <span className="ml-2 text-sm text-muted-foreground">
                                    Loading...
                                  </span>
                                </div>
                              ) : customers.length === 0 ? (
                                <CommandEmpty>
                                  <div className="py-6 text-center">
                                    <p className="text-sm text-muted-foreground mb-2">
                                      No customers found
                                    </p>
                                  </div>
                                </CommandEmpty>
                              ) : (
                                <CommandGroup>
                                  {customers.map((customer) => (
                                    <CommandItem
                                      key={customer._id}
                                      value={customer._id}
                                      onSelect={() =>
                                        handleCustomerSelect(customer._id)
                                      }
                                    >
                                      <Check
                                        className={cn(
                                          "mr-2 h-4 w-4",
                                          selectedCustomerId === customer._id
                                            ? "opacity-100"
                                            : "opacity-0"
                                        )}
                                      />
                                      <div className="flex items-center gap-3 flex-1">
                                        <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-full flex items-center justify-center text-white text-sm font-medium">
                                          {customer.name
                                            .charAt(0)
                                            .toUpperCase()}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                          <p className="text-sm font-medium text-foreground">
                                            {customer.name}
                                          </p>
                                          <p className="text-xs text-muted-foreground truncate">
                                            {customer.phoneNumber}
                                          </p>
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

                {/* Customer Number */}
                <FormField
                  control={form.control}
                  name="customerNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-foreground">
                        Customer Number <span className="text-red-500">*</span>
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Customer phone number"
                          {...field}
                          className="text-foreground"
                        />
                      </FormControl>
                      <FormMessage className="text-red-500" />
                    </FormItem>
                  )}
                />

                {/* Customer Address */}
                <FormField
                  control={form.control}
                  name="customerAddress"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-foreground">
                        Customer Address <span className="text-red-500">*</span>
                      </FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Enter customer address"
                          rows={3}
                          {...field}
                          className="text-foreground"
                        />
                      </FormControl>
                      <FormMessage className="text-red-500" />
                    </FormItem>
                  )}
                />

                {/* Date of Receipt */}
                <FormField
                  control={form.control}
                  name="dateOfReceipt"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-foreground">
                        Date of Receipt <span className="text-red-500">*</span>
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="date"
                          {...field}
                          value={
                            field.value
                              ? new Date(field.value)
                                  .toISOString()
                                  .split("T")[0]
                              : ""
                          }
                          onChange={(e) => {
                            field.onChange(new Date(e.target.value));
                          }}
                          className="text-foreground"
                        />
                      </FormControl>
                      <FormMessage className="text-red-500" />
                    </FormItem>
                  )}
                />

                {/* Branch */}
                <FormField
                  control={form.control}
                  name="branchId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-foreground">
                        Branch <span className="text-red-500">*</span>
                      </FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                        disabled={branchesLoading}
                      >
                        <FormControl>
                          <SelectTrigger className="text-foreground">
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
                    </FormItem>
                  )}
                />

                {/* Loyalty ID */}
                <FormField
                  control={form.control}
                  name="loyaltyId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-foreground">
                        Loyalty ID
                      </FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                        disabled={loyaltyDiscountsLoading}
                      >
                        <FormControl>
                          <SelectTrigger className="text-foreground">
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
                      <FormMessage className="text-red-500" />
                    </FormItem>
                  )}
                />
              </div>
            </CardContent>
          </Card>

          {/* Sales Receipt & Salesperson */}
          <Card>
            <CardContent className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="salesReceipt"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-foreground">
                        Sales Receipt
                      </FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          readOnly
                          className="bg-background text-muted-foreground"
                        />
                      </FormControl>
                      <FormDescription>
                        Auto-generated receipt number
                      </FormDescription>
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="salesperson"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-foreground">
                        Salesperson <span className="text-red-500">*</span>
                      </FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger
                            className="text-foreground"
                            disabled={salesPersonsLoading}
                          >
                            <SelectValue
                              placeholder={
                                salesPersonsLoading
                                  ? "Loading..."
                                  : "Select salesperson"
                              }
                            />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {salesPersonsLoading ? (
                            <SelectItem value="loading" disabled>
                              Loading salespersons...
                            </SelectItem>
                          ) : salesPersons.length === 0 ? (
                            <SelectItem value="no-data" disabled>
                              No salespersons available
                            </SelectItem>
                          ) : (
                            salesPersons.map((employee) => (
                              <SelectItem
                                key={employee._id}
                                value={employee._id}
                              >
                                {employee.name ||
                                  `${employee.firstName || ""} ${
                                    employee.lastName || ""
                                  }`.trim() ||
                                  employee.staffId}
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
                      <FormMessage className="text-red-500" />
                    </FormItem>
                  )}
                />
              </div>
            </CardContent>
          </Card>

          {/* Items Section */}
          <Card>
            <CardContent className="p-6">
              <div className="mb-6">
                <CardTitle className="text-lg font-semibold text-foreground mb-1">
                  Items
                </CardTitle>
                <CardDescription>
                  Add products and services to the receipt
                </CardDescription>
              </div>

              <Tabs
                value={activeTab}
                onValueChange={(v) => setActiveTab(v as "sales" | "swap")}
              >
                <TabsList className="mb-6">
                  <TabsTrigger value="sales">Sales</TabsTrigger>
                  <TabsTrigger value="swap">Swap Deal</TabsTrigger>
                </TabsList>

                <TabsContent value={activeTab} className="space-y-4">
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="px-6">Item Details</TableHead>
                          <TableHead className="px-6">IMEI/SKU</TableHead>
                          <TableHead className="px-6">Quantity</TableHead>
                          <TableHead className="px-6">Price</TableHead>
                          <TableHead className="px-6">Discount</TableHead>
                          <TableHead className="px-6">Tax</TableHead>
                          <TableHead className="px-6">Amount</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {currentItems.map((item) => (
                          <TableRow key={item.id}>
                            <TableCell className="px-6">
                              <div className="flex items-center gap-3">
                                <div className="w-12 h-12 bg-muted rounded border-2 border-dashed border-border flex items-center justify-center">
                                  <ImageIcon className="h-6 w-6 text-muted-foreground" />
                                </div>
                                <Input
                                  placeholder="Select or type item"
                                  value={item.description}
                                  onChange={(e) =>
                                    updateItem(
                                      item.id,
                                      "description",
                                      e.target.value
                                    )
                                  }
                                  className="text-foreground"
                                />
                              </div>
                            </TableCell>
                            <TableCell className="px-6">
                              <Input
                                value={item.imei}
                                onChange={(e) =>
                                  updateItem(item.id, "imei", e.target.value)
                                }
                                className="text-center text-foreground"
                              />
                            </TableCell>
                            <TableCell className="px-6">
                              <Input
                                type="number"
                                value={item.quantity}
                                onChange={(e) =>
                                  updateItem(
                                    item.id,
                                    "quantity",
                                    Number(e.target.value)
                                  )
                                }
                                className="text-center text-foreground"
                              />
                            </TableCell>
                            <TableCell className="px-6">
                              <Input
                                type="number"
                                value={item.price}
                                onChange={(e) =>
                                  updateItem(
                                    item.id,
                                    "price",
                                    Number(e.target.value)
                                  )
                                }
                                className="text-center text-foreground"
                              />
                            </TableCell>
                            <TableCell className="px-6">
                              <Input
                                type="number"
                                value={item.discount}
                                onChange={(e) =>
                                  updateItem(
                                    item.id,
                                    "discount",
                                    Number(e.target.value)
                                  )
                                }
                                className="text-center text-foreground"
                              />
                            </TableCell>
                            <TableCell className="px-6">
                              <Input
                                type="number"
                                value={item.tax}
                                onChange={(e) =>
                                  updateItem(
                                    item.id,
                                    "tax",
                                    Number(e.target.value)
                                  )
                                }
                                className="text-center text-foreground"
                              />
                            </TableCell>
                            <TableCell className="px-6">
                              <Input
                                value={formatCurrency(item.amount)}
                                readOnly
                                className="text-center bg-background text-muted-foreground"
                              />
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    onClick={addNewItem}
                    className="gap-2"
                  >
                    <Plus className="h-4 w-4" />
                    Add New Row
                  </Button>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          {/* Customer Notes */}
          <Card>
            <CardContent className="p-6">
              <FormField
                control={form.control}
                name="customerNote"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-medium text-foreground">
                      Customer Note
                    </FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Add a note for your customer..."
                        rows={4}
                        {...field}
                        className="text-foreground"
                      />
                    </FormControl>
                    <FormMessage className="text-red-500" />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Payment & Summary */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Payment Details */}
            <Card>
              <CardContent className="p-6">
                <div className="mb-6">
                  <CardTitle className="text-lg font-semibold text-foreground mb-1">
                    Payment Details
                  </CardTitle>
                  <CardDescription>
                    Select payment method and enter details
                  </CardDescription>
                </div>

                <div className="space-y-4">
                  <FormField
                    control={form.control}
                    name="paymentMode"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium text-foreground">
                          Payment Mode <span className="text-red-500">*</span>
                        </FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value}
                        >
                          <FormControl>
                            <SelectTrigger className="text-foreground">
                              <SelectValue placeholder="Choose payment mode" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="cash">Cash</SelectItem>
                            <SelectItem value="card">Card</SelectItem>
                            <SelectItem value="bank_transfer">
                              Bank Transfer
                            </SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage className="text-red-500" />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="bank"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium text-foreground">
                          Bank
                        </FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Type the receiving bank"
                            {...field}
                            className="text-foreground"
                          />
                        </FormControl>
                        <FormMessage className="text-red-500" />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="branchSold"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium text-foreground">
                          Branch Sold From
                        </FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Type the branch sold from"
                            {...field}
                            className="text-foreground"
                          />
                        </FormControl>
                        <FormMessage className="text-red-500" />
                      </FormItem>
                    )}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Order Summary */}
            <Card>
              <CardContent className="p-6">
                <div className="mb-6">
                  <CardTitle className="text-lg font-semibold text-foreground mb-1">
                    Order Summary
                  </CardTitle>
                  <CardDescription>Review totals and discounts</CardDescription>
                </div>

                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">
                      Sub Total
                    </span>
                    <span className="text-sm font-medium text-foreground">
                      {formatCurrency(subTotal)}
                    </span>
                  </div>

                  {selectedLoyaltyDiscount && (
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">
                        Loyalty Discount (
                        {selectedLoyaltyDiscount.percentage_deduction}%)
                      </span>
                      <span className="text-sm font-medium text-red-600">
                        - {formatCurrency(loyaltyDiscountAmount)}
                      </span>
                    </div>
                  )}

                  <FormField
                    control={form.control}
                    name="deliveryFee"
                    render={({ field }) => (
                      <FormItem>
                        <div className="flex justify-between items-center">
                          <FormLabel className="text-sm text-muted-foreground">
                            Delivery Fee
                          </FormLabel>
                          <FormControl>
                            <Input
                              {...field}
                              className="text-right w-32 text-foreground"
                              onChange={(e) => {
                                const value = e.target.value.replace(/,/g, "");
                                if (!isNaN(Number(value)) || value === "") {
                                  field.onChange(value);
                                }
                              }}
                            />
                          </FormControl>
                        </div>
                        <FormMessage className="text-red-500" />
                      </FormItem>
                    )}
                  />

                  <div className="border-t border-border pt-4 mt-4">
                    <div className="flex justify-between items-center">
                      <span className="text-lg font-semibold text-foreground">
                        Total (NGN)
                      </span>
                      <span className="text-lg font-bold text-foreground">
                        {formatCurrency(total)}
                      </span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-4">
            <Button
              type="submit"
              className="bg-[#E866B7] hover:bg-[#D840A3] text-white"
            >
              Save Receipt
            </Button>
            <Button type="button" variant="outline" className="gap-2">
              <Download className="h-4 w-4" />
              Save and Print
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
