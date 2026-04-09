"use client";

import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { ProductSales, ProductSalesView } from "@/api/productSalesApi";
import {
  User,
  Phone,
  MapPin,
  Building2,
  ShoppingBag,
  CreditCard,
  Calendar,
  FileText,
  Package,
  Truck,
  DollarSign,
  Percent,
  Hash,
  Mail,
  BadgeCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Button } from "../ui/button";
import { useResendReceipt } from "@/hooks/useResendReceipt";
import { toast } from "sonner";

interface SalesDetailDialogProps {
  sale: ProductSales | ProductSalesView | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SalesDetailDialog({
  sale,
  open,
  onOpenChange,
}: SalesDetailDialogProps) {
  const { resendReceipt, resendingEmail } = useResendReceipt();

  if (!sale) return null;

  const handleResendReceipt = async (email: string) => {
    const saleId = sale._id;
    if (!saleId) {
      toast.error("Sale ID is missing");
      return;
    }
    const { success, error } = await resendReceipt(saleId, email);
    if (success) {
      toast.success(`Receipt resent to ${email}`);
    } else {
      toast.error(error ?? "Failed to resend receipt");
    }
  };

  // Format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      minimumFractionDigits: 0,
    }).format(amount);
  };

  // Format date
  const formatDate = (dateString?: string) => {
    if (!dateString) return "N/A";
    try {
      return new Date(dateString).toLocaleString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateString;
    }
  };

  // Get status badge color
  const getStatusColor = (status?: string) => {
    switch (status) {
      case "Delivered":
        return "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-400";
      case "In Transit":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-950 dark:text-yellow-400";
      case "Pending":
        return "bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-400";
      case "Cancelled":
        return "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-400";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-950 dark:text-gray-400";
    }
  };

  // Get payment mode badge color
  const getPaymentModeColor = (mode?: string) => {
    switch (mode) {
      case "cash":
        return "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-400";
      case "POS":
        return "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-400";
      case "Bank Transfer":
        return "bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-400";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-950 dark:text-gray-400";
    }
  };

  // Calculate totals
  const sellerItemsTotal =
    sale.seller_item?.reduce((sum, item) => {
      const price =
        typeof item.product_id === "object" && item.product_id?.sellingPrice
          ? item.product_id.sellingPrice
          : 0;
      return sum + price * (item.quantity || 0);
    }, 0) || 0;

  const buyerItemsTotal =
    sale.buyer_item?.reduce((sum, item) => {
      const itemAny = item as unknown as {
        quantity?: number;
        costPrice?: unknown;
        sellingPrice?: unknown;
      };
      const quantity = Number(itemAny.quantity) || 0;

      // Swap trade-ins: value is always costPrice (sellingPrice is often 0)
      if (sale.sales_type === "swap") {
        const costRaw = itemAny.costPrice;
        const cost =
          typeof costRaw === "number"
            ? costRaw
            : costRaw != null && costRaw !== ""
              ? Number(costRaw) || 0
              : 0;
        return sum + cost * quantity;
      }

      const productIdObj =
        typeof item === "object" &&
        "product_id" in item &&
        typeof item.product_id === "object" &&
        item.product_id !== null
          ? (item.product_id as unknown as Record<string, unknown>)
          : null;

      const price =
        productIdObj && "sellingPrice" in productIdObj
          ? Number(productIdObj.sellingPrice) || 0
          : productIdObj && "costPrice" in productIdObj
            ? Number(productIdObj.costPrice) || 0
            : typeof itemAny.sellingPrice === "number" ||
                typeof itemAny.sellingPrice === "string"
              ? Number(itemAny.sellingPrice) || 0
              : Number(itemAny.costPrice) || 0;

      return sum + price * quantity;
    }, 0) || 0;

  const displaySubTotal =
    sale.sales_type === "swap"
      ? Math.max(0, sellerItemsTotal - buyerItemsTotal)
      : sale.sub_total ?? 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold flex items-center gap-2">
            <ShoppingBag className="w-6 h-6 text-[#E866B7]" />
            Sale Details
          </DialogTitle>
          <DialogDescription>
            Comprehensive information about this product sale
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 mt-4">
          {/* Sale Header Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-muted/50 rounded-lg p-4 space-y-2">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Hash className="w-4 h-4" />
                <span>Receipt Number</span>
              </div>
              <p className="font-semibold text-foreground">
                {sale.reference || sale.sales_receipt || "N/A"}
              </p>
            </div>
            <div className="bg-muted/50 rounded-lg p-4 space-y-2">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Calendar className="w-4 h-4" />
                <span>Sale Date</span>
              </div>
              <p className="font-semibold text-foreground">
                {formatDate(sale.createdAt)}
              </p>
            </div>
            <div className="bg-muted/50 rounded-lg p-4 space-y-2">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <ShoppingBag className="w-4 h-4" />
                <span>Sale Type</span>
              </div>
              <Badge variant="outline" className="mt-1 capitalize">
                {sale.sales_type || "N/A"}
              </Badge>
            </div>
            <div className="bg-muted/50 rounded-lg p-4 space-y-2">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Truck className="w-4 h-4" />
                <span>Delivery Status</span>
              </div>
              <Badge className={`mt-1 ${getStatusColor(sale.delivery_status)}`}>
                {sale.delivery_status || "Pending"}
              </Badge>
            </div>
          </div>

          <Separator />

          {/* Customer Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <User className="w-5 h-5 text-[#E866B7]" />
              Customer Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <User className="w-4 h-4" />
                  <span>Customer Name</span>
                </div>
                <p className="font-medium text-foreground">
                  {sale.customer_name || "N/A"}
                </p>
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Phone className="w-4 h-4" />
                  <span>Phone Number</span>
                </div>
                <p className="font-medium text-foreground">
                  {sale.customer_phone_number || "N/A"}
                </p>
              </div>
              <div className="space-y-1 md:col-span-2">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <MapPin className="w-4 h-4" />
                  <span>Address</span>
                </div>
                <p className="font-medium text-foreground">
                  {sale.customer_address || sale.address?.street || "N/A"}
                  {sale.address?.city && `, ${sale.address.city}`}
                  {sale.address?.state && `, ${sale.address.state}`}
                  {sale.address?.country && `, ${sale.address.country}`}
                </p>
              </div>
              {sale.loyalty_id && (
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <BadgeCheck className="w-4 h-4" />
                    <span>Loyalty ID</span>
                  </div>
                  <p className="font-medium text-foreground">
                    {sale.loyalty_id}
                  </p>
                </div>
              )}
            </div>
          </div>

          <Separator />

          {/* Branch & Salesperson Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <Building2 className="w-5 h-5 text-[#E866B7]" />
                Branch Information
              </h3>
              <div className="space-y-3">
                <div>
                  <p className="text-sm text-muted-foreground">Branch Name</p>
                  <p className="font-medium text-foreground">
                    {sale.branch?.name || "N/A"}
                  </p>
                </div>
                {sale.branch?.address && (
                  <div>
                    <p className="text-sm text-muted-foreground">Address</p>
                    <p className="font-medium text-foreground">
                      {sale.branch.address}
                      {sale.branch.state && `, ${sale.branch.state}`}
                      {sale.branch.country && `, ${sale.branch.country}`}
                    </p>
                  </div>
                )}
                {sale.branch?.balance !== undefined && (
                  <div>
                    <p className="text-sm text-muted-foreground">
                      Branch Balance
                    </p>
                    <p className="font-medium text-foreground">
                      {formatCurrency(sale.branch.balance)}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <User className="w-5 h-5 text-[#E866B7]" />
                Salesperson
              </h3>
              <div className="space-y-3">
                <div>
                  <p className="text-sm text-muted-foreground">Name</p>
                  <p className="font-medium text-foreground">
                    {sale.sales_person?.name ||
                      (sale.sales_person?.firstName &&
                      sale.sales_person?.lastName
                        ? `${sale.sales_person.firstName} ${sale.sales_person.lastName}`
                        : "N/A")}
                  </p>
                </div>
                {sale.sales_person?.staffId && (
                  <div>
                    <p className="text-sm text-muted-foreground">Staff ID</p>
                    <p className="font-medium text-foreground">
                      {sale.sales_person.staffId}
                    </p>
                  </div>
                )}
                {sale.sales_person?.email && (
                  <div>
                    <p className="text-sm text-muted-foreground">Email</p>
                    <p className="font-medium text-foreground">
                      {sale.sales_person.email}
                    </p>
                  </div>
                )}
                {sale.sales_person?.phoneNumber && (
                  <div>
                    <p className="text-sm text-muted-foreground">Phone</p>
                    <p className="font-medium text-foreground">
                      {sale.sales_person.phoneNumber}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          <Separator />

          {/* Seller Items (Items customer is selling to us) */}
          {sale.seller_item && sale.seller_item.length > 0 && (
            <>
              <div className="space-y-4">
                <h3 className="text-lg font-semibold flex items-center gap-2">
                  <Package className="w-5 h-5 text-[#E866B7]" />
                  Seller Items
                  <span className="text-sm font-normal text-muted-foreground">
                    (Items customer is selling)
                  </span>
                </h3>
                <div className="space-y-3">
                  {sale.seller_item.map((item, index) => {
                    const product =
                      typeof item.product_id === "object"
                        ? item.product_id
                        : null;
                    const productName = product?.itemName.toUpperCase() || "Unknown Product";
                    const quantity = item.quantity || 0;
                    const price = product?.sellingPrice || 0;
                    const total = price * quantity;

                    return (
                      <div
                        key={item._id || index}
                        className="bg-muted/50 rounded-lg p-4 space-y-2"
                      >
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <p className="font-semibold text-foreground uppercase">
                              {productName}
                            </p>
                            {product?.category?.name && (
                              <p className="text-sm text-muted-foreground">
                                Category: {product.category.name}
                              </p>
                            )}
                          </div>
                          <div className="text-right">
                            <p className="font-semibold text-foreground">
                              {formatCurrency(total)}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {formatCurrency(price)} × {quantity}
                            </p>
                          </div>
                        </div>
                        {item.imeis && item.imeis.length > 0 && (
                          <div className="mt-2 pt-2 border-t border-border">
                            <p className="text-xs text-muted-foreground mb-1">
                              IMEIs/SKUs:
                            </p>
                            <div className="flex flex-wrap gap-1">
                              {item.imeis.map((imei, i) => (
                                <Badge
                                  key={i}
                                  variant="outline"
                                  className="text-xs"
                                >
                                  {imei}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                  <div className="bg-primary/10 rounded-lg p-3 flex justify-between items-center">
                    <span className="font-semibold text-foreground">
                      Seller Items Total:
                    </span>
                    <span className="font-bold text-foreground">
                      {formatCurrency(sellerItemsTotal)}
                    </span>
                  </div>
                </div>
              </div>
              <Separator />
            </>
          )}

          {/* Buyer Items (Items customer is buying from us) */}
          {sale.buyer_item && sale.buyer_item.length > 0 && (
            <>
              <div className="space-y-4">
                <h3 className="text-lg font-semibold flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-[#E866B7]" />
                  Buyer Items
                  <span className="text-sm font-normal text-muted-foreground">
                    (Items customer is buying)
                  </span>
                </h3>
                <div className="space-y-3">
                  {sale.buyer_item.map((item, index) => {
                    // Handle both ProductItem and ProductItemView types
                    // ProductItemView has product_id as an object
                    const productIdObj =
                      typeof item === "object" &&
                      "product_id" in item &&
                      typeof item.product_id === "object" &&
                      item.product_id !== null
                        ? (item.product_id as any)
                        : null;

                    // ProductItem has itemName directly
                    const productName =
                      productIdObj && "itemName" in productIdObj
                        ? String(productIdObj.itemName.toUpperCase())
                        : typeof item === "object" && "itemName" in item
                        ? String(item.itemName.toUpperCase())
                        : "Unknown Product";

                    const quantity =
                      typeof item === "object" && "quantity" in item
                        ? Number(item.quantity) || 0
                        : 0;

                    // Swap: trade-in line value is costPrice; otherwise prefer selling price
                    const price =
                      sale.sales_type === "swap" &&
                      typeof item === "object" &&
                      "costPrice" in item &&
                      (item as { costPrice?: unknown }).costPrice != null &&
                      (item as { costPrice?: unknown }).costPrice !== ""
                        ? Number((item as { costPrice?: unknown }).costPrice) ||
                          0
                        : productIdObj && "sellingPrice" in productIdObj
                          ? Number(productIdObj.sellingPrice) || 0
                          : productIdObj && "costPrice" in productIdObj
                            ? Number(productIdObj.costPrice) || 0
                            : typeof item === "object" && "sellingPrice" in item
                              ? Number((item as { sellingPrice?: unknown }).sellingPrice) ||
                                0
                              : typeof item === "object" && "costPrice" in item
                                ? Number((item as { costPrice?: unknown }).costPrice) ||
                                  0
                                : 0;

                    const total = price * quantity;

                    // Get IMEIs - can be at top level or in product_id
                    const imeis =
                      typeof item === "object" && "imeis" in item
                        ? Array.isArray(item.imeis)
                          ? item.imeis
                          : []
                        : productIdObj && "imeis" in productIdObj
                        ? Array.isArray(productIdObj.imeis)
                          ? productIdObj.imeis
                          : []
                        : [];

                    // Get category
                    const category =
                      productIdObj && "category" in productIdObj
                        ? typeof productIdObj.category === "object" &&
                          productIdObj.category !== null &&
                          "name" in productIdObj.category
                          ? String((productIdObj.category as any).name)
                          : typeof productIdObj.category === "string"
                          ? productIdObj.category
                          : null
                        : typeof item === "object" && "category" in item
                        ? typeof (item as any).category === "string"
                          ? (item as any).category
                          : null
                        : null;

                    const itemKey =
                      typeof item === "object" && "_id" in item
                        ? String(item._id)
                        : productIdObj && "_id" in productIdObj
                        ? String(productIdObj._id)
                        : `buyer-item-${index}`;

                    return (
                      <div
                        key={itemKey}
                        className="bg-muted/50 rounded-lg p-4 space-y-2"
                      >
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <p className="font-semibold text-foreground uppercase">
                              {productName}
                            </p>
                            {category && (
                              <p className="text-sm text-muted-foreground">
                                Category: {category}
                              </p>
                            )}
                            {productIdObj &&
                              "purchaseDescription" in productIdObj &&
                              productIdObj.purchaseDescription && (
                                <p className="text-sm text-muted-foreground mt-1">
                                  {productIdObj.purchaseDescription}
                                </p>
                              )}
                          </div>
                          <div className="text-right">
                            <p className="font-semibold text-foreground">
                              {formatCurrency(total)}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {formatCurrency(price)} × {quantity}
                            </p>
                          </div>
                        </div>
                        {imeis && imeis.length > 0 && (
                          <div className="mt-2 pt-2 border-t border-border">
                            <p className="text-xs text-muted-foreground mb-1">
                              IMEIs/SKUs:
                            </p>
                            <div className="flex flex-wrap gap-1">
                              {imeis.map((imei: string, i: number) => (
                                <Badge
                                  key={i}
                                  variant="outline"
                                  className="text-xs"
                                >
                                  {imei}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                  <div className="bg-primary/10 rounded-lg p-3 flex justify-between items-center">
                    <span className="font-semibold text-foreground">
                      Buyer Items Total:
                    </span>
                    <span className="font-bold text-foreground">
                      {formatCurrency(buyerItemsTotal)}
                    </span>
                  </div>
                </div>
              </div>
              <Separator />
            </>
          )}

          {/* Payment & Financial Summary */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-[#E866B7]" />
              Payment & Financial Summary
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-muted/50 rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">
                    Payment Mode
                  </span>
                  <Badge className={getPaymentModeColor(sale.payment_mode)}>
                    {sale.payment_mode || "N/A"}
                  </Badge>
                </div>
                {sale.bank && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Bank</span>
                    <span className="font-medium text-foreground">
                      {sale.bank}
                    </span>
                  </div>
                )}
                {sale.reference && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">
                      Reference
                    </span>
                    <span className="font-medium text-foreground">
                      {sale.reference}
                    </span>
                  </div>
                )}
              </div>
              <div className="bg-muted/50 rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">
                    Sub Total
                  </span>
                  <span className="font-semibold text-foreground">
                    {formatCurrency(displaySubTotal)}
                  </span>
                </div>
                {sale.discount && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground flex items-center gap-1">
                      <Percent className="w-3 h-3" />
                      Discount
                    </span>
                    <span className="font-semibold text-red-600 dark:text-red-400">
                      -{formatCurrency(sale.discount)}
                    </span>
                  </div>
                )}
                {sale.delivery_fee && sale.delivery_fee > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground flex items-center gap-1">
                      <Truck className="w-3 h-3" />
                      Delivery Fee
                    </span>
                    <span className="font-semibold text-foreground">
                      {formatCurrency(sale.delivery_fee)}
                    </span>
                  </div>
                )}
                {sale.counter_balance && sale.counter_balance !== 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground flex items-center gap-1">
                      <DollarSign className="w-3 h-3" />
                      Counter Balance
                    </span>
                    <span className="font-semibold text-foreground">
                      {formatCurrency(sale.counter_balance)}
                    </span>
                  </div>
                )}
                <Separator />
                <div className="flex items-center justify-between">
                  <span className="text-base font-semibold text-foreground">
                    Total Amount
                  </span>
                  <span className="text-lg font-bold text-[#E866B7]">
                    {formatCurrency(sale.total || 0)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Customer Notes */}
          {sale.customer_note && (
            <>
              <Separator />
              <div className="space-y-2">
                <h3 className="text-lg font-semibold flex items-center gap-2">
                  <FileText className="w-5 h-5 text-[#E866B7]" />
                  Customer Notes
                </h3>
                <div className="bg-muted/50 rounded-lg p-4">
                  <p className="text-foreground">{sale.customer_note}</p>
                </div>
              </div>
            </>
          )}

          {/* Email Receipts */}
          {sale.email_receipt && sale.email_receipt.length > 0 && (
            <>
              <Separator />
              <div className="space-y-2">
                <h3 className="text-lg font-semibold flex items-center gap-2">
                  <Mail className="w-5 h-5 text-[#E866B7]" />
                  Email Receipts
                </h3>
                <div className="space-y-1">
                  {sale.email_receipt.map((email, index) => (
                    <div
                      key={index}
                      className="bg-muted/50 rounded-lg p-3 flex items-center gap-2"
                    >
                      <Mail className="w-4 h-4 text-muted-foreground" />
                      <span className="text-foreground">{email}</span>
                      <Button
                        variant="outline"
                        className="ml-auto"
                        onClick={() => handleResendReceipt(email)}
                        disabled={resendingEmail === email}
                      >
                        {resendingEmail === email ? "Sending…" : "Resend"}
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Additional Info */}
          <Separator />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            {sale.swap_id && (
              <div>
                <p className="text-muted-foreground">Swap ID</p>
                <p className="font-medium text-foreground">{sale.swap_id}</p>
              </div>
            )}
            {sale.points && (
              <div>
                <p className="text-muted-foreground">Loyalty Points</p>
                <p className="font-medium text-foreground">{sale.points}</p>
              </div>
            )}
            {sale.date_of_receipt && (
              <div>
                <p className="text-muted-foreground">Date of Receipt</p>
                <p className="font-medium text-foreground">
                  {formatDate(sale.date_of_receipt)}
                </p>
              </div>
            )}
            {sale.updatedAt && (
              <div>
                <p className="text-muted-foreground">Last Updated</p>
                <p className="font-medium text-foreground">
                  {formatDate(sale.updatedAt)}
                </p>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
