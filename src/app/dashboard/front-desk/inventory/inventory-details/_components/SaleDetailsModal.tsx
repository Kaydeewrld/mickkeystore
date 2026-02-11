"use client";

import React, { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  superAdminProductsApi,
  ProductSale,
  ProductSaleItem,
} from "@/api/superAdminProductsApi";
import { format } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Receipt,
  User,
  Building2,
  Calendar,
  CreditCard,
  CheckCircle2,
  XCircle,
  Package,
  DollarSign,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { Separator } from "@/components/ui/separator";

interface SaleDetailsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  saleId: string | null;
}

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 0,
  }).format(amount);
};

const formatDate = (dateString?: string) => {
  if (!dateString) return "N/A";
  try {
    return format(new Date(dateString), "MMM dd, yyyy HH:mm");
  } catch {
    return dateString;
  }
};

const SaleDetailsContent = ({
  saleId,
  onOpenChange,
}: {
  saleId: string;
  onOpenChange: (open: boolean) => void;
}) => {
  const { data, isLoading, error } = useQuery({
    queryKey: ["product-sale", saleId],
    queryFn: async () => {
      const response = await superAdminProductsApi.getProductSaleById(saleId);
      return response.data.data;
    },
    enabled: !!saleId,
  });

  const sale = data as ProductSale | undefined;

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (error || !sale) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <AlertCircle className="w-12 h-12 text-destructive mb-4" />
        <h3 className="text-lg font-semibold text-foreground mb-2">
          Failed to load sale details
        </h3>
        <p className="text-muted-foreground text-sm">
          {error instanceof Error ? error.message : "Sale not found"}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-h-[80vh] overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Receipt className="w-5 h-5 text-primary" />
          <div>
            <h3 className="text-lg font-semibold text-foreground">
              {sale.sales_receipt || sale._id.slice(-8).toUpperCase()}
            </h3>
            <p className="text-sm text-muted-foreground">
              {formatDate(sale.date_of_receipt)}
            </p>
          </div>
        </div>
        <Badge
          variant={
            sale.status === "paid"
              ? "default"
              : sale.status === "unpaid"
              ? "destructive"
              : "secondary"
          }
          className="flex items-center gap-1"
        >
          {sale.status === "paid" ? (
            <CheckCircle2 className="w-3 h-3" />
          ) : (
            <XCircle className="w-3 h-3" />
          )}
          {sale.status?.charAt(0).toUpperCase() + sale.status?.slice(1) ||
            "N/A"}
        </Badge>
      </div>

      <Separator />

      {/* Customer Information */}
      <div className="space-y-3">
        <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <User className="w-4 h-4" />
          Customer Information
        </h4>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-muted-foreground">Name</p>
            <p className="font-medium text-foreground">{sale.customer_name}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Phone</p>
            <p className="font-medium text-foreground">
              {sale.customer_phone_number}
            </p>
          </div>
          <div className="col-span-2">
            <p className="text-muted-foreground">Address</p>
            <p className="font-medium text-foreground">
              {sale.customer_address || "N/A"}
            </p>
          </div>
        </div>
      </div>

      <Separator />

      {/* Sale Details */}
      <div className="space-y-3">
        <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <Package className="w-4 h-4" />
          Sale Details
        </h4>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-muted-foreground">Branch</p>
            <p className="font-medium text-foreground flex items-center gap-1">
              <Building2 className="w-3 h-3" />
              {typeof sale.branch === "object" ? sale.branch.name : "N/A"}
            </p>
          </div>
          <div>
            <p className="text-muted-foreground">Sales Person</p>
            <p className="font-medium text-foreground">
              {typeof sale.sales_person === "object"
                ? sale.sales_person.name
                : "N/A"}
            </p>
          </div>
          <div>
            <p className="text-muted-foreground">Sales Type</p>
            <Badge variant="outline" className="w-fit">
              {sale.sales_type?.charAt(0).toUpperCase() +
                sale.sales_type?.slice(1) || "N/A"}
            </Badge>
          </div>
          <div>
            <p className="text-muted-foreground">Payment Mode</p>
            <Badge variant="outline" className="w-fit flex items-center gap-1">
              <CreditCard className="w-3 h-3" />
              {sale.payment_mode?.charAt(0).toUpperCase() +
                sale.payment_mode?.slice(1) || "N/A"}
            </Badge>
          </div>
          {sale.reference && (
            <div>
              <p className="text-muted-foreground">Reference</p>
              <p className="font-mono text-xs text-foreground">
                {sale.reference}
              </p>
            </div>
          )}
        </div>
      </div>

      <Separator />

      {/* Items */}
      <div className="space-y-3">
        <h4 className="text-sm font-semibold text-foreground">Items Sold</h4>
        <div className="border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead>Quantity</TableHead>
                <TableHead className="text-right">Price</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sale.seller_item?.map((item, index) => {
                const itemName =
                  typeof item.product_id === "object"
                    ? item.product_id.itemName.toUpperCase()
                    : "N/A";
                const price =
                  typeof item.product_id === "object"
                    ? item.product_id.sellingPrice || 0
                    : 0;
                const total = price * item.quantity;
                return (
                  <TableRow key={index}>
                    <TableCell className="font-medium uppercase">{itemName}</TableCell>
                    <TableCell>{item.quantity}</TableCell>
                    <TableCell className="text-right">
                      {formatCurrency(price)}
                    </TableCell>
                    <TableCell className="text-right font-semibold">
                      {formatCurrency(total)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Totals */}
      <div className="space-y-2 border-t pt-4">
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Subtotal</span>
          <span className="font-medium text-foreground">
            {formatCurrency(sale.sub_total || 0)}
          </span>
        </div>
        {sale.delivery_fee > 0 && (
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Delivery Fee</span>
            <span className="font-medium text-foreground">
              {formatCurrency(sale.delivery_fee)}
            </span>
          </div>
        )}
        {sale.discount > 0 && (
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Discount</span>
            <span className="font-medium text-foreground text-green-600">
              -{formatCurrency(sale.discount)}
            </span>
          </div>
        )}
        <Separator />
        <div className="flex justify-between text-base font-semibold">
          <span className="text-foreground flex items-center gap-2">
            <DollarSign className="w-4 h-4" />
            Total
          </span>
          <span className="text-foreground">
            {formatCurrency(sale.total || 0)}
          </span>
        </div>
      </div>
    </div>
  );
};

export function SaleDetailsModal({
  open,
  onOpenChange,
  saleId,
}: SaleDetailsModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle>Sale Details</DialogTitle>
          <DialogDescription>
            View complete information about this sale
          </DialogDescription>
        </DialogHeader>
        {saleId ? (
          <Suspense
            fallback={
              <div className="space-y-4">
                <Skeleton className="h-8 w-48" />
                <Skeleton className="h-64 w-full" />
              </div>
            }
          >
            <SaleDetailsContent saleId={saleId} onOpenChange={onOpenChange} />
          </Suspense>
        ) : (
          <div className="flex items-center justify-center py-12">
            <p className="text-muted-foreground">No sale ID provided</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
