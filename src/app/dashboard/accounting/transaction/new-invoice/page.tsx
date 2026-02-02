"use client";

import { useRouter } from "next/navigation";
import React, { useState, useEffect } from "react";
import { Plus, Save, FileText, Mail, UserPlus, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { jsPDF } from "jspdf";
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
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Customer } from "@/api/customersApi";
import { CreateCustomerModal } from "@/components/customers/CreateCustomerModal";

// Helper functions for date formatting (DD/MM/YY format)
const formatDateToDDMMYY = (dateString: string): string => {
  if (!dateString) return "";
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return "";
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = String(date.getFullYear()).slice(-2);
    return `${day}/${month}/${year}`;
  } catch {
    return "";
  }
};

const parseDDMMYYToISO = (ddmmyy: string): string => {
  if (!ddmmyy) return "";
  // Remove any non-digit characters except slashes
  const cleaned = ddmmyy.replace(/[^\d/]/g, "");
  const parts = cleaned.split("/");

  if (parts.length === 3) {
    const day = parts[0].padStart(2, "0");
    const month = parts[1].padStart(2, "0");
    let year = parts[2];

    // Convert 2-digit year to 4-digit (assuming 2000s)
    if (year.length === 2) {
      const yearNum = parseInt(year, 10);
      year = yearNum < 50 ? `20${year}` : `19${year}`;
    }

    // Validate date
    const dateStr = `${year}-${month}-${day}`;
    const date = new Date(dateStr);
    if (!isNaN(date.getTime())) {
      return dateStr;
    }
  }
  return "";
};

const formatDateInput = (value: string): string => {
  // Remove any non-digit characters
  const digits = value.replace(/\D/g, "");

  // Limit to 8 digits (DDMMYY)
  const limited = digits.slice(0, 8);

  // Add slashes in DD/MM/YY format
  if (limited.length <= 2) {
    return limited;
  } else if (limited.length <= 4) {
    return `${limited.slice(0, 2)}/${limited.slice(2)}`;
  } else {
    return `${limited.slice(0, 2)}/${limited.slice(2, 4)}/${limited.slice(4)}`;
  }
};

export default function NewInvoice() {
  const router = useRouter();

  // Initialize dates
  const initialDateOfInvoice = new Date().toISOString().split("T")[0];
  const initialDueDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
    .toISOString()
    .split("T")[0];

  const [formData, setFormData] = useState({
    customerNote: "",
    customerName: "",
    customerNumber: "",
    customerEmail: "",
    dateOfInvoice: initialDateOfInvoice,
    dueDate: initialDueDate,
    branch: "",
    invoiceReceipt: `INV${Date.now().toString().slice(-6)}`,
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
  });

  // Display format dates (DD/MM/YY)
  const [displayDateOfInvoice, setDisplayDateOfInvoice] = useState(
    formatDateToDDMMYY(initialDateOfInvoice)
  );
  const [displayDueDate, setDisplayDueDate] = useState(
    formatDateToDDMMYY(initialDueDate)
  );

  // Email recipients state - array to support multiple emails
  const [emailRecipients, setEmailRecipients] = useState<string[]>(["Mickkystoreventures@gmail.com", "Mickkystore1@gmail.com"]);
  const [newEmailInput, setNewEmailInput] = useState("");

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
    cacheTime: 5 * 60 * 1000,
    staleTime: 2 * 60 * 1000,
  });

  const {
    customers,
    loading: customersLoading,
    searchCustomers,
  } = useCustomers();
  const [customerComboboxOpen, setCustomerComboboxOpen] = useState(false);
  const [createCustomerModalOpen, setCreateCustomerModalOpen] = useState(false);

  // Product search states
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
    branch: formData.branch,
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

  // Calculate totals dynamically
  const subTotal = items.reduce(
    (sum, item) => sum + (item.totalAmount || 0),
    0
  );
  const deliveryFee = parseFloat(formData.deliveryFee.replace(/,/g, "")) || 0;
  const totalWithDelivery = subTotal + deliveryFee;

  // Auto-fill customer email when customer is selected
  useEffect(() => {
    if (formData.customerEmail) {
      if (emailRecipients.length === 0) {
        setEmailRecipients([formData.customerEmail]);
      } else if (!emailRecipients.includes(formData.customerEmail)) {
        // Add customer email if not already in the list
        setEmailRecipients((prev) => [formData.customerEmail, ...prev]);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData.customerEmail]);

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
        invoice_receipt: formData.invoiceReceipt,
        customer_name: formData.customerName,
        customer_number: formData.customerNumber,
        date_of_invoice: formData.dateOfInvoice,
        due_date: formData.dueDate,
        branch: formData.branch,
        invoice_type: formData.invoiceType,
        invoice_items: items
          .filter((item) => item.product_id && item.quantity > 0)
          .map((item) => ({
            product_id: item.product_id,
            quantity: item.quantity,
          })),
        customer_note: formData.customerNote,
        sub_total: subTotal,
        delivery_fee: deliveryFee,
        payment_type: formData.paymentType as "pos" | "cash" | "bank transfer",
        bank: formData.bank,
        reference: formData.reference,
        email_receipt: emailRecipients.filter((email) => email.trim() !== ""),
        sales_person: formData.salesperson,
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

  // Save as draft
  const handleSaveAsDraft = async () => {
    await handleSaveInvoice();
  };

  // Handle form input changes
  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  // Handle date input changes with DD/MM/YY format
  const handleDateChange = (
    field: "dateOfInvoice" | "dueDate",
    value: string
  ) => {
    // Format the input as user types
    const formatted = formatDateInput(value);

    // Update display value
    if (field === "dateOfInvoice") {
      setDisplayDateOfInvoice(formatted);
    } else {
      setDisplayDueDate(formatted);
    }

    // Convert to ISO format and update formData when valid
    const isoDate = parseDDMMYYToISO(formatted);
    if (isoDate) {
      setFormData((prev) => ({
        ...prev,
        [field]: isoDate,
      }));
    }
  };

  // Handle date blur to ensure valid date
  const handleDateBlur = (field: "dateOfInvoice" | "dueDate") => {
    const displayValue =
      field === "dateOfInvoice" ? displayDateOfInvoice : displayDueDate;
    const isoDate = parseDDMMYYToISO(displayValue);

    if (isoDate) {
      // Update display with properly formatted date
      if (field === "dateOfInvoice") {
        setDisplayDateOfInvoice(formatDateToDDMMYY(isoDate));
      } else {
        setDisplayDueDate(formatDateToDDMMYY(isoDate));
      }
      setFormData((prev) => ({
        ...prev,
        [field]: isoDate,
      }));
    } else if (displayValue) {
      // Invalid date, reset to current formData value
      const currentISO = formData[field];
      if (field === "dateOfInvoice") {
        setDisplayDateOfInvoice(formatDateToDDMMYY(currentISO));
      } else {
        setDisplayDueDate(formatDateToDDMMYY(currentISO));
      }
    }
  };

  // Handle customer selection from combobox
  const handleCustomerSelect = (customer: Customer) => {
    setFormData((prev) => ({
      ...prev,
      customerName: customer.name,
      customerNumber: customer.phoneNumber,
      customerEmail: customer.email || "",
    }));
    setCustomerComboboxOpen(false);
  };

  // Handle new customer creation
  const handleCustomerCreated = (customer: {
    name: string;
    phoneNumber: string;
    email: string;
  }) => {
    setFormData((prev) => ({
      ...prev,
      customerName: customer.name,
      customerNumber: customer.phoneNumber,
      customerEmail: customer.email,
    }));
    setCustomerComboboxOpen(false);
    toast.success("Customer created and selected!");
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
            itemSku: [], // Start with empty array - user will select which IMEI/SKU to include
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

  // Get available IMEI/SKU values for an item (from the selected product)
  const getAvailableImeiSku = (itemId: number): string[] => {
    const item = items.find((i) => i.id === itemId);
    if (!item || !item.product_id) return [];

    const product = products.find((p) => p._id === item.product_id);
    return product?.imeiSku || [];
  };

  // Add IMEI/SKU to item
  const addImeiSku = (itemId: number, imeiSku: string) => {
    setItems((prevItems) =>
      prevItems.map((item) => {
        if (item.id === itemId) {
          if (!item.itemSku.includes(imeiSku)) {
            return {
              ...item,
              itemSku: [...item.itemSku, imeiSku],
            };
          }
        }
        return item;
      })
    );
  };

  // Remove IMEI/SKU from item
  const removeImeiSku = (itemId: number, imeiSku: string) => {
    setItems((prevItems) =>
      prevItems.map((item) => {
        if (item.id === itemId) {
          return {
            ...item,
            itemSku: item.itemSku.filter((sku) => sku !== imeiSku),
          };
        }
        return item;
      })
    );
  };

  // Handle product search input change
  const handleProductSearchChange = (itemId: number, value: string) => {
    setProductSearchQuery(value);
    updateItem(itemId, "name", value);
    if (!productComboboxOpen[itemId]) {
      setProductComboboxOpen((prev) => ({ ...prev, [itemId]: true }));
    }
  };

  // Email recipient management
  const addEmailRecipient = () => {
    const email = newEmailInput.trim();
    if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      if (!emailRecipients.includes(email)) {
        setEmailRecipients((prev) => [...prev, email]);
        setNewEmailInput("");
      } else {
        toast.error("Email already added");
      }
    } else {
      toast.error("Please enter a valid email address");
    }
  };

  const removeEmailRecipient = (email: string) => {
    setEmailRecipients((prev) => prev.filter((e) => e !== email));
  };

  // Generate PDF invoice
  const generatePDF = () => {
    try {
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      const margin = 20;
      let yPos = margin;

      // Helper function to add a new page if needed
      const checkPageBreak = (requiredSpace: number) => {
        if (yPos + requiredSpace > doc.internal.pageSize.getHeight() - margin) {
          doc.addPage();
          yPos = margin;
        }
      };

      // Header
      doc.setFontSize(20);
      doc.setFont("helvetica", "bold");
      doc.text("INVOICE", pageWidth / 2, yPos, { align: "center" });
      yPos += 10;

      // Invoice details
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      const selectedBranch = branches.find((b) => b._id === formData.branch);
      const selectedEmployee = employees.find(
        (e) => e._id === formData.salesperson
      );

      doc.text(`Invoice #: ${formData.invoiceReceipt}`, margin, yPos);
      doc.text(`Date: ${formData.dateOfInvoice}`, pageWidth - margin, yPos, {
        align: "right",
      });
      yPos += 6;

      if (formData.dueDate) {
        doc.text(`Due Date: ${formData.dueDate}`, pageWidth - margin, yPos, {
          align: "right",
        });
        yPos += 6;
      }

      if (selectedBranch) {
        doc.text(`Branch: ${selectedBranch.name}`, margin, yPos);
        yPos += 6;
      }

      if (selectedEmployee) {
        doc.text(
          `Salesperson: ${
            selectedEmployee.name ||
            `${selectedEmployee.firstName} ${selectedEmployee.lastName}`
          }`,
          margin,
          yPos
        );
        yPos += 6;
      }

      yPos += 5;

      // Customer Information
      doc.setFontSize(12);
      doc.setFont("helvetica", "bold");
      doc.text("Bill To:", margin, yPos);
      yPos += 8;

      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.text(`Name: ${formData.customerName}`, margin, yPos);
      yPos += 6;
      doc.text(`Phone: ${formData.customerNumber}`, margin, yPos);
      yPos += 6;
      if (formData.customerEmail) {
        doc.text(`Email: ${formData.customerEmail}`, margin, yPos);
        yPos += 6;
      }

      yPos += 5;

      // Items Table Header
      checkPageBreak(15);
      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      doc.text("Item", margin, yPos);
      doc.text("IMEI/SKU", margin + 60, yPos);
      doc.text("Qty", margin + 110, yPos);
      doc.text("Price", margin + 130, yPos);
      doc.text("Total", pageWidth - margin, yPos, { align: "right" });
      yPos += 5;

      // Draw line
      doc.setLineWidth(0.5);
      doc.line(margin, yPos, pageWidth - margin, yPos);
      yPos += 5;

      // Items
      doc.setFont("helvetica", "normal");
      const validItems = items.filter(
        (item) => item.product_id && item.quantity > 0
      );

      validItems.forEach((item) => {
        checkPageBreak(15);
        const itemName = item.name || "N/A";
        const imeiSku =
          item.itemSku && item.itemSku.length > 0
            ? item.itemSku.join(", ")
            : "N/A";
        const quantity = item.quantity || 0;
        const price = item.price || 0;
        const total = item.totalAmount || 0;

        // Wrap text if needed
        const maxWidth = 50;
        const itemLines = doc.splitTextToSize(itemName, maxWidth);
        const imeiLines = doc.splitTextToSize(imeiSku, 40);

        doc.text(itemLines[0] || "N/A", margin, yPos);
        doc.text(imeiLines[0] || "N/A", margin + 60, yPos);
        doc.text(quantity.toString(), margin + 110, yPos);
        doc.text(`₦${price.toLocaleString()}`, margin + 130, yPos);
        doc.text(`₦${total.toLocaleString()}`, pageWidth - margin, yPos, {
          align: "right",
        });

        // Handle multi-line items
        if (itemLines.length > 1 || imeiLines.length > 1) {
          yPos += Math.max(itemLines.length, imeiLines.length) * 5;
        } else {
          yPos += 8;
        }
      });

      yPos += 5;

      // Totals Section
      checkPageBreak(30);
      doc.setLineWidth(0.5);
      doc.line(margin, yPos, pageWidth - margin, yPos);
      yPos += 8;

      doc.setFont("helvetica", "normal");
      doc.text("Subtotal:", pageWidth - margin - 50, yPos);
      doc.text(`₦${subTotal.toLocaleString()}`, pageWidth - margin, yPos, {
        align: "right",
      });
      yPos += 6;

      if (deliveryFee > 0) {
        doc.text("Delivery Fee:", pageWidth - margin - 50, yPos);
        doc.text(`₦${deliveryFee.toLocaleString()}`, pageWidth - margin, yPos, {
          align: "right",
        });
        yPos += 6;
      }

      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.text("Total:", pageWidth - margin - 50, yPos);
      doc.text(
        `₦${totalWithDelivery.toLocaleString()}`,
        pageWidth - margin,
        yPos,
        {
          align: "right",
        }
      );
      yPos += 10;

      // Payment Details
      if (formData.paymentType) {
        checkPageBreak(20);
        doc.setFontSize(10);
        doc.setFont("helvetica", "bold");
        doc.text("Payment Details:", margin, yPos);
        yPos += 6;

        doc.setFont("helvetica", "normal");
        doc.text(
          `Payment Type: ${formData.paymentType.toUpperCase()}`,
          margin,
          yPos
        );
        yPos += 6;

        if (formData.bank) {
          doc.text(`Bank: ${formData.bank}`, margin, yPos);
          yPos += 6;
        }

        if (formData.reference) {
          doc.text(`Reference: ${formData.reference}`, margin, yPos);
          yPos += 6;
        }
      }

      // Customer Note
      if (formData.customerNote.trim()) {
        checkPageBreak(20);
        yPos += 5;
        doc.setFont("helvetica", "bold");
        doc.text("Note:", margin, yPos);
        yPos += 6;

        doc.setFont("helvetica", "normal");
        const noteLines = doc.splitTextToSize(
          formData.customerNote,
          pageWidth - 2 * margin
        );
        noteLines.forEach((line: string) => {
          checkPageBreak(8);
          doc.text(line, margin, yPos);
          yPos += 6;
        });
      }

      // Footer
      const pageCount = doc.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setFont("helvetica", "italic");
        doc.text(
          `Page ${i} of ${pageCount}`,
          pageWidth / 2,
          doc.internal.pageSize.getHeight() - 10,
          { align: "center" }
        );
      }

      // Save PDF
      const filename = `Invoice_${formData.invoiceReceipt}_${formData.dateOfInvoice}.pdf`;
      doc.save(filename);
      toast.success("PDF generated successfully!");
    } catch (error) {
      console.error("Error generating PDF:", error);
      toast.error("Failed to generate PDF. Please try again.");
    }
  };

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <div className="max-w-7xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl font-bold">New Invoice</CardTitle>
            <CardDescription>
              Create a new invoice for your customer
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Customer Information */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label
                    htmlFor="customer-name"
                    className="text-sm font-medium"
                  >
                    Customer&apos;s Name{" "}
                    <span className="text-destructive">*</span>
                  </Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setCreateCustomerModalOpen(true)}
                    className="text-xs"
                  >
                    <UserPlus className="h-3 w-3 mr-1" />
                    New Customer
                  </Button>
                </div>
                <Popover
                  open={customerComboboxOpen}
                  onOpenChange={setCustomerComboboxOpen}
                >
                  <div className="relative">
                    <Input
                      id="customer-name"
                      type="text"
                      placeholder="Search or enter customer's name"
                      className="w-full pr-10"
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
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="absolute right-0 top-0 h-full px-3"
                        onClick={(e) => {
                          e.preventDefault();
                          setCustomerComboboxOpen(!customerComboboxOpen);
                        }}
                      >
                        <ChevronsUpDown className="h-4 w-4" />
                      </Button>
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
                                <div className="py-6 text-center">
                                  <p className="text-sm text-muted-foreground mb-2">
                                    No customer found.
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
                                        handleCustomerSelect(customer)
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
                          </>
                        )}
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>
              <div className="space-y-2">
                <Label
                  htmlFor="customer-number"
                  className="text-sm font-medium"
                >
                  Customer&apos;s Number{" "}
                  <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="customer-number"
                  type="text"
                  placeholder="Phone number will auto-fill from selected customer"
                  value={formData.customerNumber}
                  onChange={(e) =>
                    handleInputChange("customerNumber", e.target.value)
                  }
                />
              </div>
            </div>

            {/* Date Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
              <div className="space-y-2">
                <Label
                  htmlFor="date-of-invoice"
                  className="text-sm font-medium text-destructive"
                >
                  Date of Invoice <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="date-of-invoice"
                  type="text"
                  placeholder="DD/MM/YY"
                  value={displayDateOfInvoice}
                  onChange={(e) =>
                    handleDateChange("dateOfInvoice", e.target.value)
                  }
                  onBlur={() => handleDateBlur("dateOfInvoice")}
                  maxLength={10}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="due-date" className="text-sm font-medium">
                  Due Date
                </Label>
                <Input
                  id="due-date"
                  type="text"
                  placeholder="DD/MM/YY"
                  value={displayDueDate}
                  onChange={(e) => handleDateChange("dueDate", e.target.value)}
                  onBlur={() => handleDateBlur("dueDate")}
                  maxLength={10}
                />
              </div>
            </div>

            {/* Branch and Invoice Type Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
              <div className="space-y-2">
                <Label
                  htmlFor="branch"
                  className="text-sm font-medium text-destructive"
                >
                  Branch <span className="text-destructive">*</span>
                </Label>
                <Select
                  value={formData.branch}
                  onValueChange={(value) => handleInputChange("branch", value)}
                  disabled={branchesLoading}
                >
                  <SelectTrigger id="branch">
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
              <div className="space-y-2">
                <Label htmlFor="invoice-type" className="text-sm font-medium">
                  Invoice Type
                </Label>
                <Select
                  value={formData.invoiceType}
                  onValueChange={(value) =>
                    handleInputChange("invoiceType", value)
                  }
                >
                  <SelectTrigger id="invoice-type">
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
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
              <div className="space-y-2">
                <Label
                  htmlFor="invoice-receipt"
                  className="text-sm font-medium"
                >
                  Invoice Receipt
                </Label>
                <Input
                  id="invoice-receipt"
                  type="text"
                  value={formData.invoiceReceipt}
                  className="bg-muted"
                  readOnly
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="salesperson" className="text-sm font-medium">
                  Salesperson <span className="text-destructive">*</span>
                </Label>
                <Select
                  value={formData.salesperson}
                  onValueChange={(value) =>
                    handleInputChange("salesperson", value)
                  }
                  disabled={employeesLoading}
                >
                  <SelectTrigger id="salesperson">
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
            <div className="space-y-4">
              <div className="rounded-lg border overflow-hidden">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-80">Item Details</TableHead>
                        <TableHead>Product ID</TableHead>
                        <TableHead>IMEI/SKU</TableHead>
                        <TableHead>Quantity</TableHead>
                        <TableHead className="text-right">
                          Total Amount
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {items.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell>
                            <div className="flex items-start gap-3">
                              <div className="w-12 h-12 bg-muted border-2 border-dashed border-border rounded flex items-center justify-center flex-shrink-0 mt-1">
                                <div className="w-6 h-4 bg-muted-foreground/20 rounded"></div>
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
                                      className="w-full pr-10"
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
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className="absolute right-0 top-0 h-full px-2"
                                        onClick={(e) => {
                                          e.preventDefault();
                                          setProductComboboxOpen((prev) => ({
                                            ...prev,
                                            [item.id]: !prev[item.id],
                                          }));
                                        }}
                                      >
                                        <ChevronsUpDown className="h-4 w-4" />
                                      </Button>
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
                                            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                                            <span className="ml-2 text-sm text-muted-foreground">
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
                                                <div className="py-6 text-center text-sm text-muted-foreground">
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
                                                        <span className="font-medium capitalize">
                                                          {product.itemName}
                                                        </span>
                                                        <div className="flex items-center gap-2 text-xs hover:text-white text-gray-600">
                                                          <span>
                                                            SKU:{" "}
                                                            {product.imeiSku
                                                              .map((sku) => sku)
                                                              .join(", ")}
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
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Input
                              type="text"
                              placeholder="Product ID"
                              className="w-full"
                              value={item.product_id}
                              onChange={(e) =>
                                updateItem(
                                  item.id,
                                  "product_id",
                                  e.target.value
                                )
                              }
                              readOnly
                            />
                          </TableCell>
                          <TableCell>
                            <div className="space-y-2">
                              {/* Selected IMEI/SKU chips */}
                              {item.itemSku && item.itemSku.length > 0 && (
                                <div className="flex flex-wrap gap-2">
                                  {item.itemSku.map((sku) => (
                                    <div
                                      key={sku}
                                      className="inline-flex items-center gap-1 px-2 py-1 bg-primary/10 text-primary rounded-md text-xs"
                                    >
                                      <span>{sku}</span>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          removeImeiSku(item.id, sku)
                                        }
                                        className="hover:bg-primary/20 rounded-full p-0.5 transition-colors"
                                        aria-label={`Remove ${sku}`}
                                      >
                                        <X className="h-3 w-3" />
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              )}

                              {!item.product_id && (
                                <span className="text-xs text-muted-foreground">
                                  Select a product first
                                </span>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              placeholder="0"
                              className="w-full"
                              value={item.quantity}
                              onChange={(e) =>
                                updateItem(
                                  item.id,
                                  "quantity",
                                  parseInt(e.target.value) || 0
                                )
                              }
                            />
                          </TableCell>
                          <TableCell className="text-right font-medium">
                            ₦{item.totalAmount.toLocaleString()}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>

              <Button
                onClick={addNewItem}
                variant="outline"
                className="w-full sm:w-auto"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Another Item
              </Button>
            </div>

            {/* Customer Note */}
            <div className="space-y-2">
              <Label htmlFor="customer-note" className="text-sm font-medium">
                Add a note for your customer
              </Label>
              <Textarea
                id="customer-note"
                rows={4}
                placeholder="Enter any additional notes for the customer..."
                value={formData.customerNote}
                onChange={(e) =>
                  handleInputChange("customerNote", e.target.value)
                }
              />
            </div>

            {/* Bottom Section with Payment and Totals */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              {/* Left Side - Payment Details */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Payment Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label
                        htmlFor="payment-type"
                        className="text-sm font-medium text-destructive"
                      >
                        Payment Method{" "}
                        <span className="text-destructive">*</span>
                      </Label>
                      <Select
                        value={formData.paymentType}
                        onValueChange={(value) =>
                          handleInputChange("paymentType", value)
                        }
                      >
                        <SelectTrigger id="payment-type">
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
                    <div className="space-y-2">
                      <Label htmlFor="bank" className="text-sm font-medium">
                        Bank
                      </Label>
                      <Input
                        id="bank"
                        type="text"
                        placeholder="Type the receiving Bank"
                        value={formData.bank}
                        onChange={(e) =>
                          handleInputChange("bank", e.target.value)
                        }
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label
                        htmlFor="reference"
                        className="text-sm font-medium"
                      >
                        Reference
                      </Label>
                      <Input
                        id="reference"
                        type="text"
                        value={formData.reference}
                        onChange={(e) =>
                          handleInputChange("reference", e.target.value)
                        }
                      />
                    </div>
                    {/* <div className="space-y-2">
                      <Label
                        htmlFor="additional-notes"
                        className="text-sm font-medium"
                      >
                        Additional Notes
                      </Label>
                      <Input
                        id="additional-notes"
                        type="text"
                        placeholder="Any additional notes"
                        value={formData.customerNote}
                        onChange={(e) =>
                          handleInputChange("customerNote", e.target.value)
                        }
                      />
                    </div> */}
                  </div>
                </CardContent>
              </Card>

              {/* Right Side - Totals */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Sub Total</span>
                    <span className="text-sm font-medium">
                      ₦{subTotal.toLocaleString()}
                    </span>
                  </div>
                  <div className="text-xs text-muted-foreground text-right">
                    (Including Tax)
                  </div>

                  <div className="flex justify-between items-center gap-4">
                    <Label
                      htmlFor="delivery-fee"
                      className="text-sm font-medium"
                    >
                      Delivery Fee
                    </Label>
                    <Input
                      id="delivery-fee"
                      type="text"
                      className="w-24 text-right"
                      value={formData.deliveryFee}
                      onChange={(e) =>
                        handleInputChange("deliveryFee", e.target.value)
                      }
                    />
                  </div>

                  <div className="border-t pt-4">
                    <div className="flex justify-between items-center">
                      <span className="text-lg font-semibold">Total (NGN)</span>
                      <span className="text-lg font-semibold">
                        ₦{totalWithDelivery.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3">
              <Button
                onClick={handleSaveAsDraft}
                disabled={loading}
                className="bg-pink-500 hover:bg-pink-600"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                {loading ? "Saving..." : "Save Invoice"}
              </Button>
              <Button onClick={generatePDF} variant="outline">
                <FileText className="h-4 w-4 mr-2" />
                Generate PDF
              </Button>
            </div>

            {/* Email Receipt Section */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Email Receipt</CardTitle>
                <CardDescription>
                  Send invoice receipt to customer email addresses
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Email Recipients List */}
                {emailRecipients.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {emailRecipients.map((email) => (
                      <div
                        key={email}
                        className="flex items-center gap-2 px-3 py-1.5 bg-primary/10 text-primary rounded-md text-sm"
                      >
                        <Mail className="h-3 w-3" />
                        <span>{email}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-4 w-4 p-0 hover:bg-destructive/20"
                          onClick={() => removeEmailRecipient(email)}
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Add Email Input */}
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="flex-1 flex gap-2">
                    <Input
                      type="email"
                      placeholder="Enter email address"
                      value={newEmailInput}
                      onChange={(e) => setNewEmailInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addEmailRecipient();
                        }
                      }}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={addEmailRecipient}
                    >
                      <UserPlus className="h-4 w-4 mr-2" />
                      Add
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </CardContent>
        </Card>
      </div>

      {/* Create Customer Modal */}
      <CreateCustomerModal
        open={createCustomerModalOpen}
        onOpenChange={setCreateCustomerModalOpen}
        onCustomerCreated={handleCustomerCreated}
        defaultBranchId={formData.branch}
      />
    </div>
  );
}
