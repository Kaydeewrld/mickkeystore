"use client";

import React, { useState, useMemo, useEffect, Suspense } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Icon } from "@iconify/react";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { useBranches } from "@/hooks/useBranches";
import { useProductSales } from "@/hooks/useProductSales";
import { useCustomer } from "@/hooks/useCustomer";
import { useAvailableImeis } from "@/hooks/useAvailableImeis";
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
import { Check, X, Plus, Loader2, UserPlus, ChevronLeft, ChevronRight } from "lucide-react";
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
  counter_balance: z.string().optional(),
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
  nin: z.string().optional(),
  nin_image_url: z.string().optional(),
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
  branch: z.string().min(1, "Branch is required"),
});

type CustomerFormValues = z.infer<typeof customerFormSchema>;

interface SelectedProduct {
  product_id: string;
  product_name: string;
  quantity: number;
  price?: number;
  imeiSku?: string[];
  selectedImeis?: string[]; // Selected IMEIs based on quantity
  discount?: number;
  // Full product data for API submission
  fullProductData?: {
    _id: string;
    itemName: string;
    category: {
      _id: string;
      name: string;
      description: string;
    };
    costPrice: number;
    purchaseDescription: string;
    tax: number;
    profit: string;
    sellingPrice: number;
    vendor:
      | {
          _id: string;
          name: string;
        }
      | string;
    productImages?: string[];
  };
  usesImeiTracking?: boolean;
  availableImeis?: Array<{
    imei: string;
    status: string;
    branch: string;
    notes?: string;
  }>;
}

interface BuyerItem {
  product_id?: string;
  quantity: number;
  itemName: string;
  category: string;
  costPrice: number;
  purchaseDescription: string;
  tax: number;
  profit: string;
  sellingPrice?: number; // Optional for swap deals
  vendor: string;
  imeis: string[];
  productImages: string[];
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

function NewSalesReceipt() {
  const searchParams = useSearchParams();
  const customerId = searchParams.get("customerId");

  const { createSale } = useProductSales({ autoFetch: false });
  const [activeTab, setActiveTab] = useState<"sale" | "swap">("sale");
  const [sellerItems, setSellerItems] = useState<SelectedProduct[]>([]);
  const [buyerItems, setBuyerItems] = useState<BuyerItem[]>([]);
  const [emailReceipts, setEmailReceipts] = useState<EmailReceipt[]>([{id: Date.now().toString(), email: "Mickkystoreventures@gmail.com"}, {id: Date.now().toString(), email: "Mickkystore1@gmail.com"}]);
  const [selectedProductForImei, setSelectedProductForImei] = useState<{
    productId: string;
    branchId: string;
    itemIndex: number;
    type: "seller" | "buyer";
  } | null>(null);
  const [newEmail, setNewEmail] = useState("");
  const [productSearchOpen, setProductSearchOpen] = useState<string | null>(
    null
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [customerSearchOpen, setCustomerSearchOpen] = useState(false);
  const [customerSearchQuery, setCustomerSearchQuery] = useState("");
  const [newCustomerDialogOpen, setNewCustomerDialogOpen] = useState(false);
  const [ninImageUploading, setNinImageUploading] = useState(false);
  const [productSearchQuery, setProductSearchQuery] = useState("");
  const [productPage, setProductPage] = useState(1);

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

  // Fetch products with pagination and search
  const { data: productsData, isLoading: productsLoading } = useQuery({
    queryKey: ["products", { page: productPage, limit: 20, search: productSearchQuery }],
    queryFn: () =>
      superAdminProductsApi.getProducts({
        page: productPage,
        limit: 20,
        search: productSearchQuery || undefined,
      }),
    enabled: productSearchOpen !== null, // Only fetch when popover is open
  });

  const products = productsData?.data?.products || [];
  const productPagination = productsData?.data
    ? {
        current_page: productsData.data.currentPage || 1,
        total_pages: productsData.data.totalPages || 1,
        total_items: productsData.data.totalCount || 0,
        items_per_page: 20,
      }
    : null;

  // Fetch available IMEIs when a product is selected
  const { availableImeis, loading: imeisLoading } = useAvailableImeis(
    selectedProductForImei?.productId || null,
    selectedProductForImei?.branchId || null
  );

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
      counter_balance: "",
      nin: "",
      nin_image_url: "",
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

  // Debounce product search
  useEffect(() => {
    if (productSearchOpen === null) {
      setProductSearchQuery("");
      setProductPage(1);
      return;
    }

    const timer = setTimeout(() => {
      setProductPage(1); // Reset to first page when search changes
    }, 500);

    return () => clearTimeout(timer);
  }, [productSearchQuery, productSearchOpen]);

  // Handle customer selection
  const handleCustomerSelect = (customer: Customer) => {
    form.setValue("customer_name", customer.name);
    form.setValue("customer_phone_number", customer.phoneNumber);
    form.setValue("customer_address", customer.address);
    if (customer.email) {
      setEmailReceipts([
        ...emailReceipts,
        { id: Date.now().toString(), email: customer.email },
      ]);
    }

    setCustomerSearchOpen(false);
    setCustomerSearchQuery("");
  };

  // Handle create new customer
  const handleCreateCustomer = async (data: CustomerFormValues) => {
    const customerData: CreateCustomerRequest = {
      name: data.name,
      email: data.email,
      phoneNumber: data.phoneNumber,
      address: data.address,
      type: data.type,
      branch: data.branch || "",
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

  const handleAddProduct = (productId: string, itemId: string) => {
    // Find the full product from the products array
    const product = products.find((p) => p._id === productId);
    if (!product) {
      toast.error("Product not found");
      return;
    }

    const branchId = form.getValues("branch");
    if (!branchId) {
      toast.error("Please select a branch first");
      return;
    }

    const newProduct: SelectedProduct = {
      product_id: product._id,
      product_name: product.itemName,
      quantity: 1,
      price: product.sellingPrice,
      imeiSku: product.imeiSku || [],
      selectedImeis: [],
      discount: 0,
      fullProductData: {
        _id: product._id,
        itemName: product.itemName,
        category: product.category || {
          _id: "",
          name: "",
          description: "",
        },
        costPrice: product.costPrice || 0,
        purchaseDescription: product.purchaseDescription || "",
        tax: product.tax || 0,
        profit: product.profit || "0",
        sellingPrice: product.sellingPrice || 0,
        vendor:
          typeof product.vendor === "string"
            ? product.vendor
            : product.vendor?._id || "",
        productImages: product.productImages || [],
      },
    };

    if (itemId.startsWith("seller-")) {
      const newIndex = sellerItems.length;
      setSellerItems([...sellerItems, newProduct]);
      // Fetch available IMEIs for this product
      setSelectedProductForImei({
        productId: product._id,
        branchId,
        itemIndex: newIndex,
        type: "seller",
      });
    } else {
      // For buyer items in swap, we don't add products - they fill manually
      toast.info("For swap deals, please fill in buyer item details manually");
    }
    setProductSearchOpen(null);
  };

  const handleRemoveProduct = (
    productId: string | number,
    type: "seller" | "buyer"
  ) => {
    if (type === "seller") {
      setSellerItems(sellerItems.filter((p) => p.product_id !== productId));
      // Clear IMEI selection if it was for this product
      if (selectedProductForImei?.productId === productId) {
        setSelectedProductForImei(null);
      }
    } else {
      // For buyer items, productId is actually the index
      setBuyerItems(buyerItems.filter((_, index) => index !== productId));
    }
  };

  const handleUpdateQuantity = (
    productId: string | number,
    quantity: number,
    type: "seller" | "buyer"
  ) => {
    if (quantity <= 0) {
      handleRemoveProduct(productId, type);
      return;
    }
    if (type === "seller") {
      const updatedItems = sellerItems.map((p) =>
        p.product_id === productId
          ? {
              ...p,
              quantity,
              // Reset selected IMEIs if quantity changed
              selectedImeis: p.selectedImeis?.slice(0, quantity) || [],
            }
          : p
      );
      setSellerItems(updatedItems);

      // If this product needs IMEI selection, update the selection state
      const item = updatedItems.find((p) => p.product_id === productId);
      if (item && selectedProductForImei?.productId === productId) {
        const branchId = form.getValues("branch");
        const itemIndex = updatedItems.findIndex(
          (p) => p.product_id === productId
        );
        setSelectedProductForImei({
          productId: productId as string,
          branchId,
          itemIndex,
          type: "seller",
        });
      }
    } else {
      // For buyer items, productId is actually the index
      const updatedItems = buyerItems.map((item, index) =>
        index === productId ? { ...item, quantity } : item
      );
      setBuyerItems(updatedItems);
    }
  };

  // Handle IMEI selection
  const handleSelectImei = (
    imei: string,
    itemIndex: number,
    type: "seller"
  ) => {
    if (type === "seller") {
      const item = sellerItems[itemIndex];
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

      setSellerItems(
        sellerItems.map((p, idx) =>
          idx === itemIndex ? { ...p, selectedImeis: newSelected } : p
        )
      );
    }
  };

  // Effect to update available IMEIs when fetched
  useEffect(() => {
    if (availableImeis && selectedProductForImei) {
      const { itemIndex, type } = selectedProductForImei;
      if (type === "seller") {
        setSellerItems(
          sellerItems.map((item, idx) =>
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
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [availableImeis]);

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

  // Handle NIN image upload
  const handleNinImageUpload = async (file: File) => {
    try {
      setNinImageUploading(true);
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/uploadthing/upload", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to upload image");
      }

      const data = await response.json();
      form.setValue("nin_image_url", data.fileUrl);
      toast.success("NIN image uploaded successfully");
    } catch (error) {
      console.error("Error uploading NIN image:", error);
      toast.error(
        error instanceof Error ? error.message : "Failed to upload NIN image"
      );
    } finally {
      setNinImageUploading(false);
    }
  };

  // Print receipt function
  const printReceipt = (values: ReceiptFormValues) => {
    const selectedBranch = branches.find((b) => b._id === values.branch);
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      toast.error("Please allow popups to print the receipt");
      return;
    }

    const formatCurrency = (amount: number) => {
      return new Intl.NumberFormat("en-NG", {
        style: "currency",
        currency: "NGN",
        minimumFractionDigits: 0,
      }).format(amount);
    };

    const printContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Sales Receipt - ${values.reference}</title>
          <style>
            @media print {
              @page { size: A4; margin: 12mm 14mm; }
              body { margin: 0; padding: 0; }
            }
            * { box-sizing: border-box; }
            body {
              font-family: Arial, sans-serif;
              max-width: 780px;
              margin: 0 auto;
              padding: 14px;
              color: #111;
              font-size: 10px;
              line-height: 1.4;
            }
            .header {
              text-align: center;
              border-bottom: 2px solid #111;
              padding-bottom: 8px;
              margin-bottom: 8px;
            }
            .header h1 {
              margin: 0 0 2px;
              font-size: 18px;
              font-weight: bold;
              letter-spacing: 2px;
            }
            .header .sub { font-size: 9px; color: #555; }
            .receipt-meta {
              display: flex;
              justify-content: space-between;
              background: #f5f5f5;
              padding: 5px 10px;
              border-radius: 3px;
              margin-bottom: 8px;
              font-size: 10px;
            }
            .receipt-meta span { color: #555; }
            .receipt-meta strong { color: #111; }
            .two-col { display: flex; gap: 12px; margin-bottom: 8px; }
            .two-col .section { flex: 1; margin-bottom: 0; }
            .section { margin-bottom: 8px; }
            .section-title {
              font-weight: bold;
              font-size: 9px;
              text-transform: uppercase;
              letter-spacing: 0.5px;
              margin-bottom: 4px;
              border-bottom: 1px solid #ccc;
              padding-bottom: 3px;
              color: #333;
            }
            .info-grid {
              display: grid;
              grid-template-columns: auto 1fr;
              gap: 2px 8px;
              font-size: 10px;
            }
            .info-grid .label { color: #555; white-space: nowrap; }
            .info-grid .value { font-weight: 600; }
            table {
              width: 100%;
              border-collapse: collapse;
              margin-bottom: 6px;
              font-size: 10px;
            }
            th {
              background-color: #111;
              color: #fff;
              font-weight: bold;
              padding: 4px 7px;
              text-align: left;
              font-size: 9px;
              text-transform: uppercase;
              letter-spacing: 0.4px;
            }
            td {
              border-bottom: 1px solid #e8e8e8;
              padding: 4px 7px;
              text-align: left;
            }
            tr:nth-child(even) td { background: #fafafa; }
            .text-right { text-align: right; }
            .imei-row td {
              background: #fff8f0 !important;
              border-bottom: 1px solid #f0d9b5;
              padding: 3px 7px;
            }
            .imei-label {
              font-weight: bold;
              font-size: 10px;
              color: #222;
            }
            .imei-value {
              font-weight: bold;
              font-size: 10px;
              color: #111;
              font-family: 'Courier New', monospace;
            }
            .totals {
              border-top: 2px solid #111;
              padding-top: 6px;
              margin-top: 4px;
            }
            .total-row {
              display: flex;
              justify-content: space-between;
              margin-bottom: 2px;
              font-size: 10px;
              padding: 1px 0;
            }
            .total-row.highlight {
              background: #f5f5f5;
              padding: 2px 4px;
              border-radius: 2px;
            }
            .total-final {
              display: flex;
              justify-content: space-between;
              font-weight: bold;
              font-size: 13px;
              margin-top: 5px;
              padding: 5px 8px;
              background: #111;
              color: #fff;
              border-radius: 3px;
            }
            .footer {
              margin-top: 12px;
              text-align: center;
              font-size: 9px;
              color: #888;
              border-top: 1px dashed #ccc;
              padding-top: 6px;
            }
            .note {
              margin-top: 6px;
              padding: 5px 9px;
              background-color: #fffbeb;
              border-left: 3px solid #f59e0b;
              font-size: 10px;
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>SALES RECEIPT</h1>
            <div class="sub">Official Receipt &mdash; Keep for your records</div>
          </div>

          <div class="receipt-meta">
            <div><span>Receipt #: </span><strong>${values.reference}</strong></div>
            <div><span>Date: </span><strong>${new Date().toLocaleDateString("en-NG", {
              year: "numeric",
              month: "long",
              day: "numeric",
            })}</strong></div>
            ${selectedBranch ? `<div><span>Branch: </span><strong>${selectedBranch.name}</strong></div>` : ""}
          </div>

          <div class="two-col">
            <div class="section">
              <div class="section-title">Customer Information</div>
              <div class="info-grid">
                <span class="label">Name:</span><span class="value">${values.customer_name}</span>
                <span class="label">Phone:</span><span class="value">${values.customer_phone_number}</span>
                <span class="label">Address:</span><span class="value">${values.customer_address}</span>
              </div>
            </div>
            <div class="section">
              <div class="section-title">Payment Information</div>
              <div class="info-grid">
                <span class="label">Mode:</span><span class="value">${values.payment_mode}</span>
                ${values.bank ? `<span class="label">Bank:</span><span class="value">${values.bank}</span>` : ""}
                ${values.reference ? `<span class="label">Ref:</span><span class="value">${values.reference}</span>` : ""}
              </div>
            </div>
          </div>

          <div class="section">
            <div class="section-title">Items Sold</div>
            <table>
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Qty</th>
                  <th class="text-right">Unit Price</th>
                  <th class="text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                ${sellerItems
                  .map(
                    (item) => `
                  <tr>
                    <td>${item.product_name}</td>
                    <td>${item.quantity}</td>
                    <td class="text-right">${formatCurrency(item.price || 0)}</td>
                    <td class="text-right">${formatCurrency((item.price || 0) * item.quantity)}</td>
                  </tr>
                  ${
                    item.selectedImeis && item.selectedImeis.length > 0
                      ? `<tr class="imei-row"><td colspan="4"><span class="imei-label">IMEI/SKU:&nbsp;</span><span class="imei-value">${item.selectedImeis.join(" &nbsp;|&nbsp; ")}</span></td></tr>`
                      : ""
                  }
                `
                  )
                  .join("")}
              </tbody>
            </table>
          </div>

          ${
            activeTab === "swap" && buyerItems.length > 0
              ? `
          <div class="section">
            <div class="section-title">Swap Items (Received from Customer)</div>
            <table>
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Qty</th>
                  <th class="text-right">Value</th>
                </tr>
              </thead>
              <tbody>
                ${buyerItems
                  .map(
                    (item) => `
                  <tr>
                    <td>${item.itemName}</td>
                    <td>${item.quantity}</td>
                    <td class="text-right">${formatCurrency(item.costPrice || 0)}</td>
                  </tr>
                `
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
          `
              : ""
          }

          <div class="totals">
            ${
              activeTab === "swap"
                ? `
            <div class="total-row">
              <span>Buying from Customer:</span>
              <span>${formatCurrency(subTotal)}</span>
            </div>
            <div class="total-row">
              <span>Cost of Trade-In Items:</span>
              <span>-${formatCurrency(
                buyerItems.reduce(
                  (sum, item) => sum + (item.costPrice || 0) * item.quantity,
                  0
                )
              )}</span>
            </div>
            <div class="total-row">
              <span>VAT:</span>
              <span>${formatCurrency(
                (() => {
                  let totalTaxAmount = 0;
                  buyerItems.forEach((item) => {
                    const itemTotal = (item.costPrice || 0) * item.quantity;
                    totalTaxAmount += (itemTotal * (item.tax || 7.5)) / 100;
                  });
                  return totalTaxAmount;
                })()
              )}</span>
            </div>
            ${
              deliveryFee > 0
                ? `<div class="total-row"><span>Delivery Fee:</span><span>${formatCurrency(deliveryFee)}</span></div>`
                : ""
            }
            `
                : `
            <div class="total-row">
              <span>Subtotal:</span>
              <span>${formatCurrency(subTotal)}</span>
            </div>
            ${
              deliveryFee > 0
                ? `<div class="total-row"><span>Delivery Fee:</span><span>${formatCurrency(deliveryFee)}</span></div>`
                : ""
            }
            `
            }
            ${
              totalDiscount > 0
                ? `<div class="total-row highlight"><span>Discount:</span><span>-${formatCurrency(totalDiscount)}</span></div>`
                : ""
            }
            ${
              counterBalance > 0
                ? `<div class="total-row highlight"><span>Counter Balance:</span><span>-${formatCurrency(counterBalance)}</span></div>`
                : ""
            }
            <div class="total-final">
              <span>TOTAL</span>
              <span>${formatCurrency(total)}</span>
            </div>
          </div>

          ${
            values.customer_note
              ? `<div class="note"><strong>Note:</strong> ${values.customer_note}</div>`
              : ""
          }

          <div class="footer">
            <p>Thank you for your business!</p>
            <p>Generated on ${new Date().toLocaleString("en-NG")}</p>
          </div>
        </body>
      </html>
    `;

    printWindow.document.write(printContent);
    printWindow.document.close();

    // Wait for content to load, then print
    setTimeout(() => {
      printWindow.print();
      // Close window after printing (optional)
      // printWindow.close();
    }, 250);
  };

  const handleSubmit = async (
    values: ReceiptFormValues,
    shouldPrint?: boolean
  ) => {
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

      // Validate IMEI selection for seller items
      for (const item of sellerItems) {
        if (item.usesImeiTracking) {
          const requiredImeis = item.quantity;
          const selectedImeis = item.selectedImeis?.length || 0;
          if (selectedImeis < requiredImeis) {
            toast.error(
              `Please select ${requiredImeis} IMEI(s) for ${item.product_name} (quantity: ${item.quantity})`
            );
            return;
          }
          if (item.availableImeis && item.availableImeis.length === 0) {
            toast.error(
              `No available IMEIs for ${item.product_name} in this branch. Cannot create sale.`
            );
            return;
          }
        }
      }

      // Prepare payload
      const payload: CreateProductSalesRequest = {
        customer_name: values.customer_name,
        customer_phone_number: values.customer_phone_number,
        customer_address: values.customer_address,
        branch: values.branch,
        sales_type: values.sales_type,
        payment_mode: values.payment_mode,
        ...(activeTab === "swap" && {
          nin: values.nin || "",
          nin_image_url: values.nin_image_url || "",
        }),
        // seller_item uses ProductItemCreate format (simpler)
        seller_item: sellerItems.map((item) => ({
          product_id: item.product_id,
          quantity: item.quantity,
          imeis:
            item.selectedImeis && item.selectedImeis.length > 0
              ? item.selectedImeis
              : item.imeiSku || [],
        })),
        // buyer_item uses ProductItem format (full structure) - manual form data
        buyer_item:
          activeTab === "swap"
            ? buyerItems.map((item) => ({
                product_id: "", // No product ID for manual entries
                quantity: item.quantity,
                itemName: item.itemName,
                category: "692e1dfa1a3469113cefa7e8",
                costPrice: item.costPrice,
                purchaseDescription: item.purchaseDescription,
                tax: item.tax,
                profit: item.profit,
                sellingPrice: item.sellingPrice ?? 0, // Optional for swap deals, default to 0
                // vendor: item.vendor,
                imeis: (item.imeis || []).filter(Boolean), // Filter out empty IMEIs
                productImages: item.productImages || [],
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
        counter_balance: counterBalance > 0 ? counterBalance : undefined,
        discount: totalDiscount > 0 ? totalDiscount : undefined,
      };

      const result = await createSale(payload, (error: string) => {
        toast.error(error);
      });

      if (result) {
        toast.success("Receipt created successfully!");

        // Print receipt if requested
        if (shouldPrint) {
          setTimeout(() => {
            printReceipt(values);
          }, 500);
        }

        form.reset();
        setSellerItems([]);
        setBuyerItems([]);
        setEmailReceipts([]);
        setActiveTab("sale");
      }
    } catch (error) {
      console.error("Error creating receipt:", error);
      const msg =
        (error as { response?: { data?: { message?: string } } }).response?.data
          ?.message || "An error occurred while creating the receipt";
      toast.error(msg);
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

  const buyerItemsTotal = useMemo(() => {
    // For swap deals, use costPrice (what we're buying from customer)
    return buyerItems.reduce(
      (sum, item) => sum + (item.costPrice || 0) * item.quantity,
      0
    );
  }, [buyerItems]);

  const totalDiscount = useMemo(() => {
    return sellerItems.reduce((sum, item) => sum + (item.discount || 0), 0);
  }, [sellerItems]);

  const deliveryFee = useMemo(() => {
    return watchedValues.delivery_fee
      ? Number(watchedValues.delivery_fee.replace(/[N,]/g, "")) || 0
      : 0;
  }, [watchedValues.delivery_fee]);

  const counterBalance = useMemo(() => {
    return watchedValues.counter_balance
      ? Number(String(watchedValues.counter_balance).replace(/[N,]/g, "")) || 0
      : 0;
  }, [watchedValues.counter_balance]);

  // Swap deal calculations
  const swapVAT = useMemo(() => {
    if (activeTab !== "swap") return 0;
    // Calculate VAT on buyer items cost price (what we're buying from customer)
    let totalTaxAmount = 0;
    buyerItems.forEach((item) => {
      const itemTotal = (item.costPrice || 0) * item.quantity;
      totalTaxAmount += (itemTotal * (item.tax || 7.5)) / 100;
    });
    return totalTaxAmount;
  }, [activeTab, buyerItems]);

  const total = useMemo(() => {
    if (activeTab === "swap") {
      // For swap: (What we're buying from them) - (What they're getting from us) + Delivery + VAT
      return subTotal - buyerItemsTotal + deliveryFee + swapVAT - totalDiscount - counterBalance;
    }
    // Regular sale
    return subTotal + deliveryFee - totalDiscount - counterBalance;
  }, [activeTab, subTotal, buyerItemsTotal, deliveryFee, swapVAT, totalDiscount, counterBalance]);

  // Wrapper for regular form submission (without printing)
  const handleFormSubmit = async (values: ReceiptFormValues) => {
    await handleSubmit(values, false);
  };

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
        <form
          onSubmit={form.handleSubmit(handleFormSubmit)}
          className="space-y-6"
        >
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

                {/* NIN Fields - Only for Swap Deals */}
                {activeTab === "swap" && (
                  <>
                    <FormField
                      control={form.control}
                      name="nin"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>NIN (National Identification Number)</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Enter NIN"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="nin_image_url"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>NIN Image</FormLabel>
                          <FormControl>
                            <div className="space-y-2">
                              <Input
                                type="file"
                                accept="image/*"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) {
                                    handleNinImageUpload(file);
                                  }
                                }}
                                disabled={ninImageUploading}
                                className="cursor-pointer"
                              />
                              {ninImageUploading && (
                                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                  Uploading...
                                </div>
                              )}
                              {field.value && (
                                <div className="mt-2">
                                  <p className="text-xs text-muted-foreground mb-1">
                                    Uploaded image:
                                  </p>
                                  <a
                                    href={field.value}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-xs text-primary hover:underline"
                                  >
                                    View Image
                                  </a>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="ml-2 h-6 text-xs"
                                    onClick={() => {
                                      field.onChange("");
                                    }}
                                  >
                                    <X className="w-3 h-3" />
                                  </Button>
                                </div>
                              )}
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </>
                )}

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
                    onOpenChange={(open) => {
                      setProductSearchOpen(open ? "seller" : null);
                      if (!open) {
                        setProductSearchQuery("");
                        setProductPage(1);
                      }
                    }}
                  >
                    <PopoverTrigger asChild>
                      <Button type="button" variant="outline" size="sm">
                        <Plus className="w-4 h-4 mr-2" />
                        Add Product
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[400px] p-0" align="start">
                      <Command shouldFilter={false}>
                        <CommandInput
                          placeholder="Search products..."
                          className="h-9"
                          value={productSearchQuery}
                          onValueChange={setProductSearchQuery}
                        />
                        <CommandList>
                          {productsLoading ? (
                            <div className="flex items-center justify-center py-6">
                              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground mr-2" />
                              <span className="text-sm text-muted-foreground">
                                Loading products...
                              </span>
                            </div>
                          ) : products.length === 0 ? (
                            <CommandEmpty>No products found.</CommandEmpty>
                          ) : (
                            <>
                              <CommandGroup>
                                {products.map((product) => (
                                  <CommandItem
                                    key={product._id}
                                    value={product.itemName}
                                    onSelect={() =>
                                      handleAddProduct(product._id, "seller-1")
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
                              {productPagination &&
                                productPagination.total_pages > 1 && (
                                  <div className="border-t border-border p-2">
                                    <div className="flex items-center justify-between gap-2">
                                      <div className="text-xs text-muted-foreground">
                                        Page {productPagination.current_page} of{" "}
                                        {productPagination.total_pages} (
                                        {productPagination.total_items} total)
                                      </div>
                                      <div className="flex items-center gap-1">
                                        <Button
                                          type="button"
                                          variant="ghost"
                                          size="icon"
                                          className="h-7 w-7"
                                          onClick={(e) => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            if (productPage > 1) {
                                              setProductPage(productPage - 1);
                                            }
                                          }}
                                          disabled={productPage === 1 || productsLoading}
                                        >
                                          <ChevronLeft className="h-4 w-4" />
                                        </Button>
                                        <Button
                                          type="button"
                                          variant="ghost"
                                          size="icon"
                                          className="h-7 w-7"
                                          onClick={(e) => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            if (
                                              productPagination &&
                                              productPage <
                                                productPagination.total_pages
                                            ) {
                                              setProductPage(productPage + 1);
                                            }
                                          }}
                                          disabled={
                                            !productPagination ||
                                            productPage >=
                                              productPagination.total_pages ||
                                            productsLoading
                                          }
                                        >
                                          <ChevronRight className="h-4 w-4" />
                                        </Button>
                                      </div>
                                    </div>
                                  </div>
                                )}
                            </>
                          )}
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
                              {/* IMEI Selection UI */}
                              {item.usesImeiTracking && (
                                <div className="mt-2">
                                  <p className="text-xs text-muted-foreground mb-1">
                                    Select IMEI (
                                    {item.selectedImeis?.length || 0}/
                                    {item.quantity} selected):
                                  </p>
                                  {imeisLoading &&
                                  selectedProductForImei?.productId ===
                                    item.product_id ? (
                                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                      <Loader2 className="w-3 h-3 animate-spin" />
                                      Loading available IMEIs...
                                    </div>
                                  ) : item.availableImeis &&
                                    item.availableImeis.length > 0 ? (
                                    <div className="space-y-2">
                                      <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
                                        {item.availableImeis.map((imeiData) => {
                                          const isSelected =
                                            item.selectedImeis?.includes(
                                              imeiData.imei
                                            ) || false;
                                          const canSelect =
                                            (item.selectedImeis?.length || 0) <
                                            item.quantity;
                                          return (
                                            <button
                                              key={imeiData.imei}
                                              type="button"
                                              onClick={() => {
                                                const itemIndex =
                                                  sellerItems.findIndex(
                                                    (p) =>
                                                      p.product_id ===
                                                      item.product_id
                                                  );
                                                handleSelectImei(
                                                  imeiData.imei,
                                                  itemIndex,
                                                  "seller"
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
                                        })}
                                      </div>
                                      {item.selectedImeis &&
                                        item.selectedImeis.length > 0 && (
                                          <div className="mt-2">
                                            <p className="text-xs font-medium text-foreground mb-1">
                                              Selected IMEIs:
                                            </p>
                                            <div className="flex flex-wrap gap-2">
                                              {item.selectedImeis.map(
                                                (imei) => (
                                                  <div
                                                    key={imei}
                                                    className="inline-flex items-center gap-1 px-2 py-1 bg-primary/10 text-primary rounded-md text-xs"
                                                  >
                                                    <span>{imei}</span>
                                                    <button
                                                      type="button"
                                                      onClick={() => {
                                                        const itemIndex =
                                                          sellerItems.findIndex(
                                                            (p) =>
                                                              p.product_id ===
                                                              item.product_id
                                                          );
                                                        handleSelectImei(
                                                          imei,
                                                          itemIndex,
                                                          "seller"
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
                                  ) : item.usesImeiTracking ? (
                                    <p className="text-xs text-destructive">
                                      No available IMEIs for this product in the
                                      selected branch
                                    </p>
                                  ) : null}
                                </div>
                              )}
                              {/* Fallback to old IMEI/SKU display if not using IMEI tracking */}
                              {!item.usesImeiTracking &&
                                item.imeiSku &&
                                item.imeiSku.length > 0 && (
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
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setBuyerItems([
                            ...buyerItems,
                            {
                              itemName: "",
                              category: "",
                              costPrice: 0,
                              purchaseDescription: "",
                              tax: 7.5,
                              profit: "0",
                              sellingPrice: undefined,
                              vendor: "",
                              imeis: [""], // Initialize with one empty string to match quantity: 1
                              productImages: [],
                              quantity: 1,
                            },
                          ]);
                        }}
                      >
                        <Plus className="w-4 h-4 mr-2" />
                        Add Buyer Item
                      </Button>
                    </div>

                    {buyerItems.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground border border-dashed border-border rounded-lg">
                        No buyer items added. Click &quot;Add Buyer Item&quot;
                        to get started.
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {buyerItems.map((item, index) => (
                          <Card key={index}>
                            <CardContent className="p-6 space-y-4">
                              <div className="flex items-center justify-between mb-4">
                                <h4 className="font-semibold text-foreground">
                                  Buyer Item {index + 1}
                                </h4>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 text-destructive hover:text-destructive"
                                  onClick={() => {
                                    setBuyerItems(
                                      buyerItems.filter((_, i) => i !== index)
                                    );
                                  }}
                                >
                                  <X className="w-4 h-4" />
                                </Button>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                  <label className="block text-sm font-medium text-foreground mb-1">
                                    Item Name{" "}
                                    <span className="text-destructive">*</span>
                                  </label>
                                  <Input
                                    value={item.itemName}
                                    onChange={(e) => {
                                      const updated = [...buyerItems];
                                      updated[index].itemName = e.target.value;
                                      setBuyerItems(updated);
                                    }}
                                    placeholder="Enter item name"
                                  />
                                </div>

                                <div>
                                  <label className="block text-sm font-medium text-foreground mb-1">
                                    Cost Price{" "}
                                    <span className="text-destructive">*</span>
                                  </label>
                                  <Input
                                    type="number"
                                    step="0.01"
                                    value={item.costPrice || ""}
                                    onChange={(e) => {
                                      const updated = [...buyerItems];
                                      const costPrice = parseFloat(e.target.value) || 0;
                                      updated[index].costPrice = costPrice;
                                      // Auto-calculate profit if selling price is provided
                                      if (updated[index].sellingPrice !== undefined) {
                                        const profit = updated[index].sellingPrice - costPrice;
                                        updated[index].profit = profit.toString();
                                      } else {
                                        updated[index].profit = "0";
                                      }
                                      setBuyerItems(updated);
                                    }}
                                    placeholder="0.00"
                                  />
                                </div>

                                <div>
                                  <label className="block text-sm font-medium text-foreground mb-1">
                                    Selling Price (Optional)
                                  </label>
                                  <Input
                                    type="number"
                                    step="0.01"
                                    value={item.sellingPrice || ""}
                                    onChange={(e) => {
                                      const updated = [...buyerItems];
                                      const sellingPrice = e.target.value ? parseFloat(e.target.value) : undefined;
                                      updated[index].sellingPrice = sellingPrice;
                                      // Auto-calculate profit if selling price is provided
                                      if (sellingPrice !== undefined) {
                                        const profit = sellingPrice - updated[index].costPrice;
                                        updated[index].profit = profit.toString();
                                      } else {
                                        updated[index].profit = "0";
                                      }
                                      setBuyerItems(updated);
                                    }}
                                    placeholder="Optional"
                                  />
                                </div>

                                <div>
                                  <label className="block text-sm font-medium text-foreground mb-1">
                                    Tax (%)
                                  </label>
                                  <Input
                                    type="number"
                                    step="0.1"
                                    value={item.tax || ""}
                                    onChange={(e) => {
                                      const updated = [...buyerItems];
                                      updated[index].tax =
                                        parseFloat(e.target.value) || 0;
                                      setBuyerItems(updated);
                                    }}
                                    placeholder="7.5"
                                  />
                                </div>

                                <div>
                                  <label className="block text-sm font-medium text-foreground mb-1">
                                    Profit
                                  </label>
                                  <Input
                                    type="text"
                                    value={item.profit}
                                    readOnly
                                    placeholder="0.00"
                                    className="bg-muted"
                                  />
                                </div>

                                {/* <div>
                                  <label className="block text-sm font-medium text-foreground mb-1">
                                    Vendor{" "}
                                    <span className="text-destructive">*</span>
                                  </label>
                                  <Input
                                    value={item.vendor}
                                    onChange={(e) => {
                                      const updated = [...buyerItems];
                                      updated[index].vendor = e.target.value;
                                      setBuyerItems(updated);
                                    }}
                                    placeholder="Enter vendor"
                                  />
                                </div> */}

                                <div>
                                  <label className="block text-sm font-medium text-foreground mb-1">
                                    Quantity{" "}
                                    <span className="text-destructive">*</span>
                                  </label>
                                  <div className="flex items-center gap-2">
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="icon"
                                      className="h-8 w-8"
                                      onClick={() => {
                                        if (item.quantity > 1) {
                                          const updated = [...buyerItems];
                                          const newQuantity = item.quantity - 1;
                                          updated[index].quantity = newQuantity;
                                          // Adjust imeis array to match new quantity
                                          updated[index].imeis = updated[index].imeis.slice(0, newQuantity);
                                          setBuyerItems(updated);
                                        }
                                      }}
                                    >
                                      <Icon
                                        icon="mage:minus"
                                        className="w-4 h-4"
                                      />
                                    </Button>
                                    <Input
                                      type="number"
                                      value={item.quantity}
                                      onChange={(e) => {
                                        const updated = [...buyerItems];
                                        const newQuantity = parseInt(e.target.value) || 1;
                                        updated[index].quantity = newQuantity;
                                        // Adjust imeis array to match new quantity
                                        const currentImeis = updated[index].imeis || [];
                                        if (newQuantity > currentImeis.length) {
                                          // Add empty strings for new slots
                                          while (updated[index].imeis.length < newQuantity) {
                                            updated[index].imeis.push("");
                                          }
                                        } else {
                                          // Remove excess IMEIs
                                          updated[index].imeis = currentImeis.slice(0, newQuantity);
                                        }
                                        setBuyerItems(updated);
                                      }}
                                      className="w-20 text-center"
                                      min="1"
                                    />
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="icon"
                                      className="h-8 w-8"
                                      onClick={() => {
                                        const updated = [...buyerItems];
                                        const newQuantity = item.quantity + 1;
                                        updated[index].quantity = newQuantity;
                                        // Add empty string for new IMEI slot
                                        updated[index].imeis.push("");
                                        setBuyerItems(updated);
                                      }}
                                    >
                                      <Plus className="w-4 h-4" />
                                    </Button>
                                  </div>
                                </div>

                                <div className="md:col-span-2">
                                  <label className="block text-sm font-medium text-foreground mb-1">
                                    Purchase Description{" "}
                                    <span className="text-destructive">*</span>
                                  </label>
                                  <Textarea
                                    value={item.purchaseDescription}
                                    onChange={(e) => {
                                      const updated = [...buyerItems];
                                      updated[index].purchaseDescription =
                                        e.target.value;
                                      setBuyerItems(updated);
                                    }}
                                    placeholder="Enter purchase description"
                                    rows={3}
                                  />
                                </div>

                                <div className="md:col-span-2">
                                  <label className="block text-sm font-medium text-foreground mb-2">
                                    IMEIs ({item.imeis.filter(Boolean).length}/{item.quantity})
                                  </label>
                                  <div className="space-y-2">
                                    {Array.from({ length: item.quantity }).map((_, imeiIndex) => (
                                      <div key={imeiIndex} className="flex items-center gap-2">
                                        <span className="text-xs text-muted-foreground w-8">
                                          #{imeiIndex + 1}
                                        </span>
                                        <Input
                                          value={item.imeis[imeiIndex] || ""}
                                          onChange={(e) => {
                                            const updated = [...buyerItems];
                                            // Ensure imeis array matches quantity
                                            if (!updated[index].imeis) {
                                              updated[index].imeis = [];
                                            }
                                            while (updated[index].imeis.length < item.quantity) {
                                              updated[index].imeis.push("");
                                            }
                                            updated[index].imeis[imeiIndex] = e.target.value.trim();
                                            setBuyerItems(updated);
                                          }}
                                          placeholder={`Enter IMEI for device ${imeiIndex + 1}`}
                                          className="flex-1"
                                        />
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="counter_balance"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Counter Balance</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter counter balance" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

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
              </div>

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

                {/* <FormField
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
                /> */}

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
                    {activeTab === "swap" ? (
                      <>
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">
                            Buying from Customer
                          </span>
                          <span className="text-foreground font-medium">
                            ₦{subTotal.toLocaleString()}
                          </span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">
                            Cost of Trade-In Items
                          </span>
                          <span className="text-foreground font-medium">
                            -₦{buyerItemsTotal.toLocaleString()}
                          </span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">
                            VAT
                          </span>
                          <span className="text-foreground font-medium">
                            ₦{swapVAT.toLocaleString()}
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
                      </>
                    ) : (
                      <>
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
                      </>
                    )}
                    {totalDiscount > 0 && (
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Discount</span>
                        <span className="text-foreground font-medium">
                          -₦{totalDiscount.toLocaleString()}
                        </span>
                      </div>
                    )}
                    {counterBalance > 0 && (
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">
                          Counter Balance
                        </span>
                        <span className="text-foreground font-medium">
                          -₦{counterBalance.toLocaleString()}
                        </span>
                      </div>
                    )}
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
                  disabled={isSubmitting}
                  onClick={async () => {
                    const isValid = await form.trigger();
                    if (isValid) {
                      const values = form.getValues();
                      await handleSubmit(values, true);
                    }
                  }}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    "Save and Print"
                  )}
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
                name="branch"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-foreground">
                      Branch <span className="text-destructive">*</span>
                    </FormLabel>
                    <FormControl>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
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

export default function NewSalesReceiptPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Loading sales receipt...</p>
        </div>
      }
    >
      <NewSalesReceipt />
    </Suspense>
  );
}
