"use client";

import React, { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { CalendarIcon, Upload, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import {
  accountingApi,
  CreateTransactionRequest,
  TransactionCategoriesResponse,
} from "@/api/accountingApi";
import { branchesApi, Branch } from "@/api/branchesApi";
import { uploadFile } from "@/utils/uploadFile";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";
import { AxiosError } from "axios";
import { paymentType } from "@/lib/payment-type";

// Static categories list
const categories = [
  { id: "repairs", value: "repairs", label: "Repairs" },
  { id: "expenses", value: "expenses", label: "Expenses" },
  { id: "petty-cash", value: "petty-cash", label: "Petty Cash" },
  { id: "local-purchase", value: "local-purchase", label: "Local Purchase" },
  { id: "budget", value: "budget", label: "Budget" },
  { id: "sales", value: "sales", label: "Sales" },
  { id: "miscellaneous", value: "miscellaneous", label: "Miscellaneous" },
  { id: "invoice", value: "invoice", label: "Invoice" },
];

// Bank options
const bankOptions = [
  { id: "moniepoint", value: "Moniepoint", label: "Moniepoint" },
  { id: "chipper-cash", value: "Chipper cash", label: "Chipper cash" },
];

// Zod schema with all fields required
const transactionFormSchema = z.object({
  date: z
    .date()
    .refine((date) => date instanceof Date && !isNaN(date.getTime()), {
      message: "Date is required",
    }),
  branch: z.string().min(1, "Branch selection is required"),
  transactionType: z.string().min(1, "Transaction type is required"),
  description: z.string().min(1, "Description is required"),
  category: z.string().min(1, "Category is required"),
  category_id: z.string().min(1, "Category ID is required"),
  paymentMethod: z.string().min(1, "Payment method is required"),
  amount: z
    .string()
    .min(1, "Amount is required")
    .refine((val) => !isNaN(Number(val)) && Number(val) > 0, {
      message: "Amount must be a valid positive number",
    }),
  status: z.enum(["paid", "unpaid", "approved", "unapproved"], {
    message: "Status is required",
  }),
  dueDate: z.date(),
  approver: z.string().min(1, "Approver is required"),
  receiptFile: z.instanceof(File).optional(),
  invoice_image: z.string().optional(),
  bank: z.string().optional(),
});

type TransactionFormData = z.infer<typeof transactionFormSchema>;

const AddTransactionPage = () => {
  const router = useRouter();
  const [isUploadingReceipt, setIsUploadingReceipt] = useState(false);
  const [uploadedReceiptUrl, setUploadedReceiptUrl] = useState<string | null>(
    null
  );

  // Initialize react-hook-form
  const form = useForm<TransactionFormData>({
    resolver: zodResolver(transactionFormSchema),
    defaultValues: {
      date: new Date(),
      branch: "",
      transactionType: "",
      description: "",
      category: "",
      paymentMethod: "",
      amount: "",
      status: "unpaid",
      dueDate: new Date(),
      approver: "68dfa8265ff4f45e77d01e89",
      receiptFile: undefined,
      invoice_image: "",
      bank: "",
    },
  });

  // Load transaction types and branches
  const { data: transactionTypes, isLoading: typesLoading } = useQuery({
    queryKey: ["transactionTypes"],
    queryFn: async (): Promise<TransactionCategoriesResponse> => {
      const response = await accountingApi.getTransactionCategories();
      return response.data?.data;
    },
  });

  const { data: branches = [], isLoading: branchesLoading } = useQuery({
    queryKey: ["branches"],
    queryFn: async (): Promise<Branch[]> => {
      const response = await branchesApi.getBranches({
        status: "Active",
        limit: 100,
      });
      return response.data?.branches ?? [];
    },
  });

  // Create transaction mutation
  const createTransactionMutation = useMutation({
    mutationFn: async (data: CreateTransactionRequest) => {
      return accountingApi.createTransaction(data);
    },
    onSuccess: () => {
      toast.success("Transaction created successfully");
      form.reset();
      setTimeout(() => {
        router.push("/dashboard/accounting/transaction");
      }, 1500);
    },
    onError: (error: unknown) => {
      if (error instanceof AxiosError && error.response?.data?.message) {
        toast.error(error.response.data.message);
      } else {
        toast.error("Failed to create transaction");
      }
    },
  });

  const onSubmit = (data: TransactionFormData) => {
    const transactionData: CreateTransactionRequest = {
      description: data.description,
      category: data.category,
      branch: data.branch,
      amount: Number(data.amount),
      status: data.status,
      payment_method: data.paymentMethod,
      approver: "68dfa8265ff4f45e77d01e89",
      due_date: data.dueDate
        ? format(data.dueDate as Date, "yyyy-MM-dd")
        : undefined,
      category_id: data.category_id,
      transaction_type: data.transactionType,
      invoice_image: data.invoice_image || undefined,
      bank: data.bank || undefined,
    };

    createTransactionMutation.mutate(transactionData);
  };

  const handleFileUpload = async (file: File) => {
    if (!file) return;

    setIsUploadingReceipt(true);
    try {
      const uploaded = await uploadFile(file);
      setUploadedReceiptUrl(uploaded.fileUrl);
      form.setValue("invoice_image", uploaded.fileUrl);
      toast.success("Receipt uploaded successfully");
    } catch (error) {
      console.error("Error uploading receipt:", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to upload receipt. Please try again."
      );
      form.setValue("receiptFile", undefined);
    } finally {
      setIsUploadingReceipt(false);
    }
  };

  const handleRemoveReceipt = () => {
    setUploadedReceiptUrl(null);
    form.setValue("receiptFile", undefined);
    form.setValue("invoice_image", "");
  };

  const category = form.watch("category");
  const paymentMethod = form.watch("paymentMethod");

  useEffect(() => {
    const category_id = categories.find(
      (c) => c.value === category
    )?.id;

    if (category_id) {
      form.setValue("category_id", category_id);
    }
  }, [category, form]);

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-semibold text-foreground">
          Add New Transaction
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Fill in the form below to create a new transaction
        </p>
      </div>

      {/* Form */}
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Basic Info Section */}
          <div className="bg-card rounded-lg border border-border p-6">
            <div className="mb-6">
              <h2 className="text-lg font-semibold text-foreground mb-1">
                Basic Information
              </h2>
              <p className="text-sm text-muted-foreground">
                Provide the essential details for this transaction
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Date */}
              <FormField
                control={form.control}
                name="date"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel className="text-sm font-medium text-foreground">
                      Date <span className="text-destructive">*</span>
                    </FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant={"outline"}
                            className={cn(
                              "w-full pl-3 text-left font-normal",
                              !field.value && "text-muted-foreground"
                            )}
                          >
                            {field.value ? (
                              format(field.value, "PPP")
                            ) : (
                              <span>Pick a date</span>
                            )}
                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={field.value}
                          onSelect={field.onChange}
                          disabled={(date) =>
                            date > new Date() || date < new Date("1900-01-01")
                          }
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Receiving Branch */}
              <FormField
                control={form.control}
                name="branch"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-medium text-foreground">
                      Receiving Branch{" "}
                      <span className="text-destructive">*</span>
                    </FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value}
                      disabled={branchesLoading}
                    >
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue
                            placeholder={
                              branchesLoading
                                ? "Loading branches..."
                                : "Select branch"
                            }
                          />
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

              {/* Transaction Type */}
              <FormField
                control={form.control}
                name="transactionType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-medium text-foreground">
                      Transaction Type{" "}
                      <span className="text-destructive">*</span>
                    </FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value}
                      disabled={typesLoading}
                    >
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue
                            placeholder={
                              typesLoading
                                ? "Loading types..."
                                : "Select transaction type"
                            }
                          />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {transactionTypes?.transaction_types?.map((type) => (
                          <SelectItem key={type.id} value={type.value}>
                            {type.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </div>

          {/* Details Section */}
          <div className="bg-card rounded-lg border border-border p-6">
            <div className="mb-6">
              <h2 className="text-lg font-semibold text-foreground mb-1">
                Transaction Details
              </h2>
              <p className="text-sm text-muted-foreground">
                Provide detailed information about this transaction
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              {/* Category */}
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
                    >
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {categories.map((category) => (
                          <SelectItem key={category.id} value={category.value}>
                            {category.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Payment Method */}
              <FormField
                control={form.control}
                name="paymentMethod"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-medium text-foreground">
                      Payment Method <span className="text-destructive">*</span>
                    </FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select payment method" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {paymentType.map((payment) => (
                          <SelectItem key={payment.id} value={payment.value}>
                            {payment.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Bank Field - Only show for Bank Transfer */}
            {paymentMethod === "bank transfer" && (
              <FormField
                control={form.control}
                name="bank"
                render={({ field }) => (
                  <FormItem className="md:w-1/2">
                    <FormLabel className="text-sm font-medium text-foreground">
                      Bank (Optional)
                    </FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select bank" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {bankOptions.map((bank) => (
                          <SelectItem key={bank.id} value={bank.value}>
                            {bank.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
            {/* Description */}
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm font-medium text-foreground">
                    Description <span className="text-destructive">*</span>
                  </FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Enter transaction description"
                      rows={4}
                      className="resize-none"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* Finance Section */}
          <div className="bg-card rounded-lg border border-border p-6">
            <div className="mb-6">
              <h2 className="text-lg font-semibold text-foreground mb-1">
                Financial Information
              </h2>
              <p className="text-sm text-muted-foreground">
                Enter the financial details for this transaction
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              {/* Amount */}
              <FormField
                control={form.control}
                name="amount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-medium text-foreground">
                      Amount <span className="text-destructive">*</span>
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="text"
                        placeholder="Enter amount"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Status */}
              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-medium text-foreground">
                      Status <span className="text-destructive">*</span>
                    </FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="paid">Paid</SelectItem>
                        <SelectItem value="unpaid">Unpaid</SelectItem>
                        <SelectItem value="approved">Approved</SelectItem>
                        <SelectItem value="unapproved">Unapproved</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Due Date */}
            <FormField
              control={form.control}
              name="dueDate"
              render={({ field }) => (
                <FormItem className="flex flex-col md:w-1/2">
                  <FormLabel className="text-sm font-medium text-foreground">
                    Due Date (Optional)
                  </FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant={"outline"}
                          className={cn(
                            "w-full pl-3 text-left font-normal",
                            !field.value && "text-muted-foreground"
                          )}
                        >
                          {field.value ? (
                            format(field.value as Date, "PPP")
                          ) : (
                            <span>Pick a due date (if invoice or budget)</span>
                          )}
                          <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={field.value as Date | undefined}
                        onSelect={field.onChange}
                        disabled={(date) => date < new Date()}
                      />
                    </PopoverContent>
                  </Popover>
                  <FormDescription className="text-xs text-muted-foreground">
                    Required for invoices or budgets
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Upload Receipt */}
            <FormField
              control={form.control}
              name="receiptFile"
              render={({ field: { value, onChange, ...field } }) => (
                <FormItem className="mt-6">
                  <FormLabel className="text-sm font-medium text-foreground">
                    Receipt or Invoice (Optional)
                  </FormLabel>
                  <FormControl>
                    <div className="space-y-3">
                      <div className="flex items-center gap-3">
                        <Input
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png"
                          {...field}
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              onChange(file);
                              await handleFileUpload(file);
                            }
                          }}
                          className="hidden"
                          id="receipt-upload"
                          disabled={isUploadingReceipt}
                        />
                        <label
                          htmlFor="receipt-upload"
                          className={cn(
                            "flex items-center gap-2 border border-border rounded-lg px-4 py-2.5 text-sm font-medium text-foreground hover:bg-muted cursor-pointer transition-colors",
                            isUploadingReceipt &&
                              "opacity-50 cursor-not-allowed"
                          )}
                        >
                          {isUploadingReceipt ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" />
                              Uploading...
                            </>
                          ) : (
                            <>
                              <Upload className="w-4 h-4" />
                              {value ? value.name : "Upload Receipt or Invoice"}
                            </>
                          )}
                        </label>
                        {uploadedReceiptUrl && !isUploadingReceipt && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={handleRemoveReceipt}
                            className="h-8 w-8"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                      {uploadedReceiptUrl && !isUploadingReceipt && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <span className="text-green-600 dark:text-green-400">
                            ✓ Uploaded successfully
                          </span>
                        </div>
                      )}
                    </div>
                  </FormControl>
                  <FormDescription className="text-xs text-muted-foreground">
                    PDF, JPG, JPEG, or PNG format
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* Submit Button */}
          <div className="flex items-center justify-end gap-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={createTransactionMutation.isPending}
              className="min-w-[120px]"
            >
              {createTransactionMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating...
                </>
              ) : (
                "Create Transaction"
              )}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
};

export default AddTransactionPage;
