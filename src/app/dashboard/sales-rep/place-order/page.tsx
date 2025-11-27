"use client";

import { useState } from "react";
import { Icon } from "@iconify/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useProductSales } from "@/hooks/useProductSales";
import { useBranches } from "@/hooks/useBranches";
import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { superAdminProductsApi } from "@/api/superAdminProductsApi";
import { toast } from "sonner";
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
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Check, ChevronLeft, Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CreateProductSalesRequest } from "@/api/productSalesApi";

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
  loyalty_id: z.string().optional(),
});

interface SelectedProduct {
  product_id: string;
  product_name: string;
  quantity: number;
  price?: number;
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

export default function PlaceOrder() {
  const { user } = useAuth();
  const { branches, loading: branchesLoading } = useBranches({});
  const { createSale } = useProductSales({ autoFetch: false });
  const [currentStep, setCurrentStep] = useState(1);
  const [selectedProducts, setSelectedProducts] = useState<SelectedProduct[]>(
    []
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [productSearchOpen, setProductSearchOpen] = useState(false);

  // Fetch products
  const { data: productsData } = useQuery({
    queryKey: ["products", { limit: 100 }],
    queryFn: () =>
      superAdminProductsApi.getProducts({
        limit: 100,
      }),
  });

  const products = productsData?.data?.products || [];

  // Get user's branch ID
  const userBranchId =
    typeof user?.branchId === "object" &&
    user?.branchId !== null &&
    "_id" in user.branchId
      ? user.branchId._id
      : typeof user?.branchId === "string"
      ? user.branchId
      : "";

  const form = useForm({
    resolver: zodResolver(placeOrderSchema),
    defaultValues: {
      customer_name: "",
      customer_phone_number: "",
      customer_address: "",
      email: "",
      branch: userBranchId,
      sales_type: "sale",
      payment_mode: "cash",
      bank: "",
      reference: "",
      delivery_fee: "",
      customer_note: "",
      loyalty_id: "",
    },
  });

  const watchedValues = form.watch();

  const handleAddProduct = (product: {
    _id: string;
    itemName: string;
    sellingPrice?: number;
  }) => {
    const existingProduct = selectedProducts.find(
      (p) => p.product_id === product._id
    );
    if (existingProduct) {
      setSelectedProducts(
        selectedProducts.map((p) =>
          p.product_id === product._id ? { ...p, quantity: p.quantity + 1 } : p
        )
      );
    } else {
      setSelectedProducts([
        ...selectedProducts,
        {
          product_id: product._id,
          product_name: product.itemName,
          quantity: 1,
          price: product.sellingPrice,
        },
      ]);
    }
    setProductSearchOpen(false);
  };

  const handleRemoveProduct = (productId: string) => {
    setSelectedProducts(
      selectedProducts.filter((p) => p.product_id !== productId)
    );
  };

  const handleUpdateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      handleRemoveProduct(productId);
      return;
    }
    setSelectedProducts(
      selectedProducts.map((p) =>
        p.product_id === productId ? { ...p, quantity } : p
      )
    );
  };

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
      }));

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
        delivery_fee,
        customer_note: values.customer_note || undefined,
        loyalty_id: values.loyalty_id || undefined,
        bank: values.bank || undefined,
        reference: values.reference || undefined,
        email_receipt,
      };

      const result = await createSale(saleData);

      if (result) {
        toast.success("Order placed successfully!");
        form.reset();
        setSelectedProducts([]);
        setCurrentStep(1);
      } else {
        toast.error("Failed to place order. Please try again.");
      }
    } catch (error) {
      console.error("Error placing order:", error);
      toast.error("An error occurred while placing the order");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClearForm = () => {
    form.reset();
    setSelectedProducts([]);
    setCurrentStep(1);
  };

  const calculateTotal = () => {
    const productsTotal = selectedProducts.reduce(
      (sum, product) => sum + (product.price || 0) * product.quantity,
      0
    );
    const deliveryFee = watchedValues.delivery_fee
      ? Number(watchedValues.delivery_fee.replace(/[N,]/g, "")) || 0
      : 0;
    return productsTotal + deliveryFee;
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
                        <FormItem>
                          <FormLabel>Customer Name</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Enter customer's full name"
                              {...field}
                            />
                          </FormControl>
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
                          {selectedProducts.map((product) => (
                            <Card key={product.product_id}>
                              <CardContent className="p-3">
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
                                        handleRemoveProduct(product.product_id)
                                      }
                                    >
                                      <X className="w-4 h-4" />
                                    </Button>
                                  </div>
                                </div>
                              </CardContent>
                            </Card>
                          ))}
                        </div>
                      )}
                    </div>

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

                    {watchedValues.payment_mode === "Bank Transfer" && (
                      <>
                        <FormField
                          control={form.control}
                          name="bank"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Bank</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="Enter bank name"
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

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
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </>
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

                    <FormField
                      control={form.control}
                      name="loyalty_id"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Loyalty ID (Optional)</FormLabel>
                          <FormControl>
                            <Input placeholder="Enter loyalty ID" {...field} />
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
                        <Separator />
                        {watchedValues.delivery_fee && (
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
                        )}
                        <Separator />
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
    </div>
  );
}
