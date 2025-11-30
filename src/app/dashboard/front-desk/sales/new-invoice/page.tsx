"use client";

import { useRouter } from "next/navigation";
import React, { useState, useEffect } from "react";
import {
  Plus,
  MoreHorizontal,
  Save,
  FileText,
  Mail,
  UserPlus,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";
import { useInvoiceOperations } from "../../../../../hooks/useInvoices";
import { useBranches } from "@/hooks/useBranches";
import { employeesApi } from "@/api/employeesApi";
import type { Employee } from "@/api/employeesApi";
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
import { useCustomers } from "@/hooks/useCustomers";
import { Check, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { AxiosError } from "axios";
import { useProducts } from "@/hooks/useInventory";
import { Input } from "@/components/ui/input";

export default function NewInvoice() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    customerName: "",
    customerNumber: "",
    dateOfInvoice: new Date().toISOString().split("T")[0], // Current date
    dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
      .toISOString()
      .split("T")[0], // 30 days from now
    branch: "",
    invoiceReceipt: `INV${Date.now().toString().slice(-6)}`, // Auto-generate receipt number
    invoiceType: "sales" as
      | "sales"
      | "repair"
      | "service"
      | "rental"
      | "consultation",
    salesperson: "",
    deliveryFee: "0.00",
    paymentType: "" as "pos" | "cash" | "bank transfer" | "",
    bank: "",
    reference: "",
    emailRecipient: "",
  });

  // Invoice API hook
  const { createInvoice, loading } = useInvoiceOperations();

  // Fetch branches
  const { branches, loading: branchesLoading } = useBranches({
    status: "Active",
    limit: 100,
  });

  // Fetch employees (salespersons)
  const { data: employeesData, isLoading: employeesLoading } = useQuery({
    queryKey: ["employees", { status: "Active", limit: 100 }] as const,
    queryFn: async () => {
      const response = await employeesApi.getEmployees({
        status: "Active",
        limit: 100,
      });
      return response.data;
    },
    cacheTime: 5 * 60 * 1000, // 5 minutes
    staleTime: 2 * 60 * 1000, // 2 minutes
  });

  const { customers, loading: customersLoading } = useCustomers();
  const [customerComboboxOpen, setCustomerComboboxOpen] = useState(false);

  // Product search states - single shared query since only one combobox is active at a time
  const [productSearchQuery, setProductSearchQuery] = useState<string>("");
  const [debouncedProductQuery, setDebouncedProductQuery] =
    useState<string>("");
  const [productComboboxOpen, setProductComboboxOpen] = useState<
    Record<number, boolean>
  >({});

  // Debounce product search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedProductQuery(productSearchQuery);
    }, 500);

    return () => {
      clearTimeout(timer);
    };
  }, [productSearchQuery]);

  // Fetch products with debounced search
  const { products, loading: productsLoading } = useProducts({
    search: debouncedProductQuery,
    limit: 20,
    sortBy: "createdAt",
    sortOrder: "desc",
  });

  const employees: Employee[] =
    employeesData?.users || employeesData?.data || [];

  const [items, setItems] = useState([
    {
      id: 1,
      product_id: "",
      name: "",
      description: "",
      itemSku: [""],
      quantity: 0,
      price: 0,
      discount: 0,
      tax: 0,
      totalAmount: 0,
    },
  ]);

  const [customerNote, setCustomerNote] = useState("");

  // Calculate totals dynamically
  const subTotal = items.reduce(
    (sum, item) => sum + (item.totalAmount || 0),
    0
  );
  const deliveryFee = parseFloat(formData.deliveryFee.replace(/,/g, "")) || 0;
  const totalWithDelivery = subTotal + deliveryFee;

  const addNewItem = () => {
    const newItem = {
      id: items.length + 1,
      product_id: "",
      name: "",
      description: "",
      itemSku: [""],
      quantity: 0,
      price: 0,
      discount: 0,
      tax: 0,
      totalAmount: 0,
    };
    setItems([...items, newItem]);
  };

  const updateItem = (id: number, field: string, value: string | number) => {
    const updatedItems = items.map((item) => {
      if (item.id === id) {
        const updatedItem = { ...item, [field]: value };

        // Recalculate total amount when quantity or price changes
        if (field === "quantity" || field === "price") {
          const quantity =
            field === "quantity" ? Number(value) : updatedItem.quantity;
          const price = field === "price" ? Number(value) : updatedItem.price;
          updatedItem.totalAmount =
            quantity * price -
            (updatedItem.discount || 0) +
            (updatedItem.tax || 0);
        }

        return updatedItem;
      }
      return item;
    });

    setItems(updatedItems);
  };

  // Form validation
  const validateForm = () => {
    const errors: string[] = [];

    if (!formData.customerName.trim()) errors.push("Customer name is required");
    if (!formData.customerNumber.trim())
      errors.push("Customer number is required");
    if (!formData.branch.trim()) errors.push("Branch is required");
    if (!formData.salesperson.trim()) errors.push("Salesperson is required");
    if (!formData.paymentType) errors.push("Payment type is required");

    // Validate items
    const validItems = items.filter(
      (item) => item.product_id && item.quantity > 0
    );
    if (validItems.length === 0)
      errors.push("At least one item with product ID and quantity is required");

    return errors;
  };

  // Save invoice (create)
  const handleSaveInvoice = async () => {
    const validationErrors = validateForm();
    if (validationErrors.length > 0) {
      toast.error(validationErrors.join(", "));
      return;
    }

    try {
      // Prepare invoice data
      const invoiceData = {
        customer_name: formData.customerName,
        customer_number: formData.customerNumber,
        date_of_invoice: formData.dateOfInvoice,
        due_date: formData.dueDate,
        branch: formData.branch, // Branch ID
        invoice_type: formData.invoiceType,
        invoice_items: items
          .filter((item) => item.product_id && item.quantity > 0)
          .map((item) => ({
            product_id: item.product_id,
            quantity: item.quantity,
          })),
        customer_note: customerNote,
        sub_total: subTotal,
        delivery_fee: deliveryFee,
        payment_type: formData.paymentType as "pos" | "cash" | "bank transfer",
        bank: formData.bank,
        reference: formData.reference,
        email_receipt: formData.emailRecipient ? [formData.emailRecipient] : [],
        sales_person: formData.salesperson, // Salesperson ID
      };

      await createInvoice(invoiceData);
      toast.success("Invoice created successfully!");

      // Navigate after successful creation
      setTimeout(() => {
        router.push("/dashboard/accounting/transaction/invoice");
      }, 1500);
    } catch (err: unknown) {
      if (err instanceof AxiosError && err.response?.data?.message) {
        toast.error(err.response?.data?.message || "Failed to create invoice");
      } else {
        toast.error("Failed to create invoice");
      }
    }
  };

  // Save as draft (you can modify status or add draft field)
  const handleSaveAsDraft = async () => {
    // For now, we'll save with unpaid status as "draft"
    await handleSaveInvoice();
  };

  // Handle form input changes
  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  // Handle customer selection from combobox
  const handleCustomerSelect = (customer: {
    name: string;
    phoneNumber: string;
  }) => {
    setFormData((prev) => ({
      ...prev,
      customerName: customer.name,
      customerNumber: customer.phoneNumber,
    }));
    setCustomerComboboxOpen(false);
  };

  // Handle product selection from combobox
  const handleProductSelect = (
    itemId: number,
    product: {
      _id: string;
      itemName: string;
      sellingPrice: number;
      imeiSku: string[];
      sellingDescription?: string;
    }
  ) => {
    // Update all fields in a single state update to avoid race conditions
    setItems((prevItems) =>
      prevItems.map((item) => {
        if (item.id === itemId) {
          const quantity = item.quantity || 0;
          const price = product.sellingPrice;
          return {
            ...item,
            product_id: product._id,
            name: product.itemName,
            price: price,
            itemSku: product.imeiSku,
            description: product.sellingDescription || item.description,
            totalAmount:
              quantity * price - (item.discount || 0) + (item.tax || 0),
          };
        }
        return item;
      })
    );
    setProductComboboxOpen((prev) => ({ ...prev, [itemId]: false }));
    setProductSearchQuery("");
  };

  // Handle product search input change
  const handleProductSearchChange = (itemId: number, value: string) => {
    setProductSearchQuery(value);
    updateItem(itemId, "name", value);
    if (!productComboboxOpen[itemId]) {
      setProductComboboxOpen((prev) => ({ ...prev, [itemId]: true }));
    }
  };

  return (
    <div className="space-y-6 sm:space-y-6">
      <div className="max-w-7xl mx-auto">
        {/* Invoice Form */}
        <div className="bg-card rounded-lg shadow-sm border border-border p-4 sm:p-6">
          {/* Form Title */}
          <h2 className="text-lg sm:text-xl font-semibold text-foreground mb-4 sm:mb-6">
            New Invoice
          </h2>

          {/* Customer Information Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 mb-4 sm:mb-6">
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Customer&apos;s Name
              </label>
              <Popover
                open={customerComboboxOpen}
                onOpenChange={setCustomerComboboxOpen}
              >
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Search or enter customer's name"
                    className="w-full pl-3 pr-10 py-2 text-foreground bg-background border border-input rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                    value={formData.customerName}
                    onChange={(e) => {
                      handleInputChange("customerName", e.target.value);
                      if (!customerComboboxOpen) {
                        setCustomerComboboxOpen(true);
                      }
                    }}
                    onFocus={() => setCustomerComboboxOpen(true)}
                  />
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      className="absolute right-0 top-0 h-full px-3 flex items-center justify-center hover:bg-muted rounded-r-lg transition-colors"
                      onClick={(e) => {
                        e.preventDefault();
                        setCustomerComboboxOpen(!customerComboboxOpen);
                      }}
                    >
                      <ChevronsUpDown className="h-4 w-4 text-muted-foreground" />
                    </button>
                  </PopoverTrigger>
                </div>
                <PopoverContent
                  className="w-[400px] p-0"
                  align="start"
                  onOpenAutoFocus={(e) => e.preventDefault()}
                >
                  <Command shouldFilter={false}>
                    <CommandInput
                      placeholder="Search customers by name or phone..."
                      value={formData.customerName}
                      onValueChange={(value) =>
                        handleInputChange("customerName", value)
                      }
                    />
                    <CommandList>
                      {customersLoading ? (
                        <div className="flex items-center justify-center py-6">
                          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                          <span className="ml-2 text-sm text-muted-foreground">
                            Loading customers...
                          </span>
                        </div>
                      ) : (
                        <>
                          {customers.filter(
                            (customer) =>
                              !formData.customerName ||
                              customer.name
                                .toLowerCase()
                                .includes(
                                  formData.customerName.toLowerCase()
                                ) ||
                              customer.phoneNumber.includes(
                                formData.customerName
                              )
                          ).length === 0 ? (
                            <CommandEmpty>
                              <div className="py-6 text-center text-sm text-muted-foreground">
                                No customer found. You can type to add manually.
                              </div>
                            </CommandEmpty>
                          ) : (
                            <CommandGroup>
                              {customers
                                .filter(
                                  (customer) =>
                                    !formData.customerName ||
                                    customer.name
                                      .toLowerCase()
                                      .includes(
                                        formData.customerName.toLowerCase()
                                      ) ||
                                    customer.phoneNumber.includes(
                                      formData.customerName
                                    )
                                )
                                .slice(0, 10)
                                .map((customer) => (
                                  <CommandItem
                                    key={customer._id}
                                    value={`${customer.name} ${customer.phoneNumber}`}
                                    onSelect={() =>
                                      handleCustomerSelect({
                                        name: customer.name,
                                        phoneNumber: customer.phoneNumber,
                                      })
                                    }
                                    className="cursor-pointer"
                                  >
                                    <Check
                                      className={cn(
                                        "mr-2 h-4 w-4",
                                        formData.customerName ===
                                          customer.name &&
                                          formData.customerNumber ===
                                            customer.phoneNumber
                                          ? "opacity-100"
                                          : "opacity-0"
                                      )}
                                    />
                                    <div className="flex flex-col flex-1">
                                      <span className="font-medium text-foreground">
                                        {customer.name}
                                      </span>
                                      <span className="text-xs text-muted-foreground">
                                        {customer.phoneNumber}
                                      </span>
                                    </div>
                                  </CommandItem>
                                ))}
                            </CommandGroup>
                          )}
                        </>
                      )}
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Customer&apos;s Number
              </label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Phone number will auto-fill from selected customer"
                  className="w-full pl-3 pr-3 py-2 text-foreground bg-background border border-input rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                  value={formData.customerNumber}
                  onChange={(e) =>
                    handleInputChange("customerNumber", e.target.value)
                  }
                />
              </div>
            </div>
          </div>

          {/* Date Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 mb-4 sm:mb-6">
            <div>
              <label className="block text-sm font-medium text-destructive mb-2">
                Date of Invoice
              </label>
              <div className="relative">
                <input
                  type="date"
                  value={formData.dateOfInvoice}
                  onChange={(e) =>
                    handleInputChange("dateOfInvoice", e.target.value)
                  }
                  className="w-full px-3 py-2 text-foreground bg-background border border-input rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent pr-10"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Due Date
              </label>
              <div className="relative">
                <input
                  type="date"
                  value={formData.dueDate}
                  onChange={(e) => handleInputChange("dueDate", e.target.value)}
                  className="w-full px-3 text-gray-600 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E866B7] focus:border-transparent pr-10"
                />
              </div>
            </div>
          </div>

          {/* Branch and Invoice Type Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 mb-4 sm:mb-6">
            <div>
              <label className="block text-sm font-medium text-red-600 mb-2">
                Branch
              </label>
              <Select
                value={formData.branch}
                onValueChange={(value) => handleInputChange("branch", value)}
                disabled={branchesLoading}
              >
                <SelectTrigger className="w-full text-gray-600">
                  <SelectValue placeholder="Select Branch" />
                </SelectTrigger>
                <SelectContent>
                  {branches.map((branch) => (
                    <SelectItem key={branch._id} value={branch._id}>
                      {branch.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Invoice Type
              </label>
              <Select
                value={formData.invoiceType}
                onValueChange={(value) =>
                  handleInputChange("invoiceType", value)
                }
              >
                <SelectTrigger className="w-full text-gray-600">
                  <SelectValue placeholder="Select Invoice Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="sales">Sales</SelectItem>
                  <SelectItem value="repair">Repair</SelectItem>
                  <SelectItem value="service">Service</SelectItem>
                  <SelectItem value="rental">Rental</SelectItem>
                  <SelectItem value="consultation">Consultation</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Invoice Receipt and Salesperson Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 mb-6 sm:mb-8">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Invoice Receipt
              </label>
              <input
                type="text"
                value={formData.invoiceReceipt}
                className="w-full px-3 py-2 text-gray-600 bg-gray-100 border border-gray-300 rounded-lg"
                readOnly
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Salesperson
              </label>
              <Select
                value={formData.salesperson}
                onValueChange={(value) =>
                  handleInputChange("salesperson", value)
                }
                disabled={employeesLoading}
              >
                <SelectTrigger className="w-full text-gray-600">
                  <SelectValue placeholder="Select Salesperson" />
                </SelectTrigger>
                <SelectContent>
                  {employees.map((employee) => (
                    <SelectItem key={employee._id} value={employee._id}>
                      {employee.name ||
                        `${employee.firstName} ${employee.lastName}`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Items Table */}
          <div className="mb-4 sm:mb-6">
            <div className="border border-gray-200 rounded-lg overflow-hidden">
              {/* Desktop Table */}
              <div className="block overflow-x-auto" suppressHydrationWarning>
                <table className="w-full min-w-[800px]">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-200">
                      <th className="text-left p-3 text-sm font-medium text-gray-700 w-80">
                        Item Details
                      </th>
                      <th className="text-left p-3 text-sm font-medium text-gray-700">
                        Product ID
                      </th>
                      <th className="text-left p-3 text-sm font-medium text-gray-700">
                        Quantity
                      </th>
                      {/* <th className="text-left p-3 text-sm font-medium text-gray-700">
                        Price
                      </th> */}
                      <th className="text-left p-3 text-sm font-medium text-gray-700">
                        Total Amount
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item) => (
                      <tr key={item.id} className="border-b border-gray-200">
                        <td className="p-3 border-r border-gray-200">
                          <div className="flex items-start gap-3">
                            <div className="w-12 h-12 bg-gray-100 border-2 border-dashed border-gray-300 rounded flex items-center justify-center flex-shrink-0 mt-1">
                              <div className="w-6 h-4 bg-gray-300 rounded"></div>
                            </div>
                            <div className="flex-1 space-y-2">
                              <Popover
                                open={productComboboxOpen[item.id] || false}
                                onOpenChange={(open) => {
                                  setProductComboboxOpen((prev) => ({
                                    ...prev,
                                    [item.id]: open,
                                  }));
                                }}
                                modal={false}
                              >
                                <div className="relative">
                                  <Input
                                    type="text"
                                    placeholder="Search or enter product name"
                                    className="w-full text-gray-600 text-sm border border-gray-300 rounded p-2 h-10 pr-10 focus:outline-none focus:ring-2 focus:ring-[#E866B7] focus:border-transparent"
                                    value={item.name}
                                    onChange={(e) =>
                                      handleProductSearchChange(
                                        item.id,
                                        e.target.value
                                      )
                                    }
                                    onFocus={() => {
                                      setProductComboboxOpen((prev) => ({
                                        ...prev,
                                        [item.id]: true,
                                      }));
                                    }}
                                  />
                                  <PopoverTrigger asChild>
                                    <button
                                      type="button"
                                      className="absolute right-0 top-0 h-full px-2 flex items-center justify-center hover:bg-gray-50 rounded-r transition-colors"
                                      onClick={(e) => {
                                        e.preventDefault();
                                        setProductComboboxOpen((prev) => ({
                                          ...prev,
                                          [item.id]: !prev[item.id],
                                        }));
                                      }}
                                    >
                                      <ChevronsUpDown className="h-4 w-4 text-muted-foreground" />
                                    </button>
                                  </PopoverTrigger>
                                </div>
                                <PopoverContent
                                  className="w-auto p-2"
                                  align="start"
                                  onOpenAutoFocus={(e) => e.preventDefault()}
                                >
                                  <Command shouldFilter={false}>
                                    <CommandInput
                                      placeholder="Search products by name or SKU..."
                                      value={productSearchQuery}
                                      onValueChange={(value) =>
                                        handleProductSearchChange(
                                          item.id,
                                          value
                                        )
                                      }
                                    />
                                    <CommandList>
                                      {productsLoading ? (
                                        <div className="flex items-center justify-center py-6">
                                          <Loader2 className="h-4 w-4 animate-spin text-gray-400" />
                                          <span className="ml-2 text-sm text-gray-500">
                                            Searching products...
                                          </span>
                                        </div>
                                      ) : (
                                        <>
                                          {products.filter(
                                            (product) =>
                                              !productSearchQuery ||
                                              product.itemName
                                                .toLowerCase()
                                                .includes(
                                                  productSearchQuery.toLowerCase()
                                                ) ||
                                              product.imeiSku.includes(
                                                productSearchQuery
                                              )
                                          ).length === 0 ? (
                                            <CommandEmpty>
                                              <div className="py-6 text-center text-sm text-gray-500">
                                                No product found.
                                              </div>
                                            </CommandEmpty>
                                          ) : (
                                            <CommandGroup>
                                              {products
                                                .filter(
                                                  (product) =>
                                                    !productSearchQuery ||
                                                    product.itemName
                                                      .toLowerCase()
                                                      .includes(
                                                        productSearchQuery.toLowerCase()
                                                      ) ||
                                                    product.imeiSku.includes(
                                                      productSearchQuery
                                                    )
                                                )
                                                .map((product) => (
                                                  <CommandItem
                                                    key={product._id}
                                                    value={`${product.itemName} ${product.imeiSku}`}
                                                    onSelect={() =>
                                                      handleProductSelect(
                                                        item.id,
                                                        {
                                                          _id: product._id,
                                                          itemName:
                                                            product.itemName,
                                                          sellingPrice:
                                                            product.sellingPrice,
                                                          imeiSku:
                                                            product.imeiSku,
                                                          sellingDescription:
                                                            product.sellingDescription,
                                                        }
                                                      )
                                                    }
                                                    className="cursor-pointer"
                                                  >
                                                    <Check
                                                      className={cn(
                                                        "mr-2 h-4 w-4",
                                                        item.product_id ===
                                                          product._id
                                                          ? "opacity-100"
                                                          : "opacity-0"
                                                      )}
                                                    />
                                                    <div className="flex flex-col flex-1">
                                                      <span className="font-medium text-gray-900">
                                                        {product.itemName}
                                                      </span>
                                                      <div className="flex items-center gap-2 text-xs text-gray-500">
                                                        <span>
                                                          SKU: {product.imeiSku}
                                                        </span>
                                                        <span>•</span>
                                                        <span>
                                                          ₦
                                                          {product.sellingPrice.toLocaleString()}
                                                        </span>
                                                      </div>
                                                    </div>
                                                  </CommandItem>
                                                ))}
                                            </CommandGroup>
                                          )}
                                        </>
                                      )}
                                    </CommandList>
                                  </Command>
                                </PopoverContent>
                              </Popover>
                              {/* {item.description && (
                                <textarea
                                  placeholder="Add a description"
                                  className="w-full text-sm text-gray-600 border border-gray-300 rounded p-2 h-10 resize-none focus:outline-none focus:ring-2 focus:ring-[#E866B7] focus:border-transparent"
                                  value={item.description}
                                  onChange={(e) =>
                                    updateItem(
                                      item.id,
                                      "description",
                                      e.target.value
                                    )
                                  }
                                />
                              )} */}
                            </div>
                          </div>
                        </td>
                        <td className="p-3 border-r border-gray-200">
                          <input
                            type="text"
                            placeholder="Product ID"
                            className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                            value={item.product_id}
                            onChange={(e) =>
                              updateItem(item.id, "product_id", e.target.value)
                            }
                            readOnly
                          />
                        </td>
                        <td className="p-3 border-r border-gray-200">
                          <input
                            type="number"
                            placeholder="0"
                            className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                            value={item.quantity}
                            onChange={(e) =>
                              updateItem(
                                item.id,
                                "quantity",
                                parseInt(e.target.value) || 0
                              )
                            }
                          />
                        </td>
                        {/* <td className="p-3 border-r border-gray-200">
                          <input
                            type="number"
                            placeholder="0.00"
                            className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                            value={item.price}
                            onChange={(e) =>
                              updateItem(
                                item.id,
                                "price",
                                parseFloat(e.target.value) || 0
                              )
                            }
                          />
                        </td> */}
                        <td className="p-3 text-gray-600 text-sm font-medium">
                          ₦{item.totalAmount.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card Layout */}
            </div>

            <button
              onClick={addNewItem}
              className="mt-4 w-full sm:w-auto px-4 py-2 bg-[#E866B7] text-white hover:bg-pink-600 transition-colors flex items-center justify-center gap-2 rounded-lg"
            >
              <Plus className="h-4 w-4" />
              Add Another Item
            </button>
          </div>

          {/* Customer Note */}
          <div className="mb-4 sm:mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Add a note for your customer
            </label>
            <div className="relative">
              <textarea
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-pink-500 resize-none"
                value={customerNote}
                onChange={(e) => setCustomerNote(e.target.value)}
              />
              <MoreHorizontal className="absolute bottom-3 right-3 h-5 w-5 text-gray-400" />
            </div>
          </div>

          {/* Bottom Section with Payment and Totals */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-4 sm:mb-6">
            {/* Left Side - Payment Details */}
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-red-600 mb-2">
                    Payment Status
                  </label>
                  <Select
                    value={formData.paymentType}
                    onValueChange={(value) =>
                      handleInputChange("paymentType", value)
                    }
                  >
                    <SelectTrigger className="w-full text-gray-600">
                      <SelectValue placeholder="Choose the Payment Mode" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="cash">Cash</SelectItem>
                      <SelectItem value="pos">POS</SelectItem>
                      <SelectItem value="bank transfer">
                        Bank Transfer
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Bank
                  </label>
                  <input
                    type="text"
                    placeholder="Type the receiving Bank"
                    className="w-full px-3 py-2 border text-gray-600 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E866B7] focus:border-transparent"
                    value={formData.bank}
                    onChange={(e) => handleInputChange("bank", e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Reference
                  </label>
                  <input
                    type="text"
                    className="w-full px-3 py-2 border text-gray-600 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E866B7] focus:border-transparent"
                    value={formData.reference}
                    onChange={(e) =>
                      handleInputChange("reference", e.target.value)
                    }
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Additional Notes
                  </label>
                  <input
                    type="text"
                    placeholder="Any additional notes"
                    className="w-full px-3 py-2 border text-gray-600 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E866B7] focus:border-transparent"
                    value={formData.reference}
                    onChange={(e) =>
                      handleInputChange("reference", e.target.value)
                    }
                  />
                </div>
              </div>
            </div>

            {/* Right Side - Totals */}
            <div className="space-y-4 bg-gray-50 p-4 rounded-lg">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-gray-700">
                  Sub Total
                </span>
                <span className="text-sm text-gray-800 font-medium">
                  ₦{subTotal.toLocaleString()}
                </span>
              </div>
              <div className="text-xs text-gray-500 text-right">
                (Including Tax)
              </div>

              <div className="flex justify-between items-center gap-4">
                <span className="text-sm font-medium text-gray-700">
                  Delivery Fee
                </span>
                <input
                  type="text"
                  className="w-24 px-2 py-1 border text-gray-600 border-gray-300 rounded text-sm text-right"
                  value={formData.deliveryFee}
                  onChange={(e) =>
                    handleInputChange("deliveryFee", e.target.value)
                  }
                />
              </div>

              <div className="border-t pt-4">
                <div className="flex justify-between items-center">
                  <span className="text-lg font-semibold text-gray-800">
                    Total (NGN)
                  </span>
                  <span className="text-lg text-gray-800 font-semibold">
                    ₦{totalWithDelivery.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3 mb-4 sm:mb-6">
            <button
              onClick={handleSaveAsDraft}
              disabled={loading}
              className="px-6 py-2 bg-[#E866B7] text-white rounded-lg hover:bg-pink-600 transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {loading ? "Saving..." : "Save Invoice"}
            </button>
            <button
              onClick={() => window.print()}
              className="px-6 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors flex items-center justify-center gap-2"
            >
              <FileText className="h-4 w-4" />
              Generate PDF
            </button>
          </div>

          {/* Email Receipt Section */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">
              Email receipt
            </h3>
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
              <button className="text-orange-500 hover:text-orange-600 text-sm font-medium flex items-center gap-1">
                <UserPlus className="h-4 w-4" />
                Add New
              </button>
              <input
                type="email"
                placeholder="Enter email address"
                className="flex-1 px-3 py-2 text-gray-700 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E866B7] focus:border-transparent text-sm"
                value={formData.emailRecipient}
                onChange={(e) =>
                  handleInputChange("emailRecipient", e.target.value)
                }
              />
              <button className="w-full sm:w-auto px-4 py-2 bg-[#E866B7] text-white rounded-lg hover:bg-pink-600 transition-colors text-sm flex items-center justify-center gap-2">
                <Mail className="h-4 w-4" />
                Send to Email
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
