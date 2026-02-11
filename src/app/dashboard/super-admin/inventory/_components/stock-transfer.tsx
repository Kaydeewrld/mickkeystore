"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { ChevronDown, Loader2 } from "lucide-react";
import {
  CreateTransferRequest,
  productTransfersApi,
} from "@/api/productTransfersApi";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Branch } from "@/api/branchesApi";
import { Product } from "@/api/superAdminProductsApi";
import { AxiosError } from "axios";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

interface StockTransferProps {
  branches: Branch[];
  products: Product[];
  branchId: string;
  setBranchId: (branchId: string) => void;
  loading: boolean;
}

export function StockTransfer({
  branches,
  products,
  branchId,
  setBranchId,
  loading,
}: StockTransferProps) {
  const [transferForm, setTransferForm] = useState({
    productId: "",
    fromBranchId: "",
    toBranchId: "",
    quantity: "",
    notes: "",
  });
  const [transferError, setTransferError] = useState("");
  const [transferSuccess, setTransferSuccess] = useState("");

  const transferMutation = useMutation({
    mutationFn: async (data: CreateTransferRequest) => {
      return await productTransfersApi.createTransferRequest(data);
    },
    onSuccess: (response) => {
      if (response.data.success) {
        toast.success(response.data.message || "Transfer created successfully");
        setTransferSuccess("Transfer request created successfully!");
        setTransferForm({
          productId: "",
          fromBranchId: "",
          toBranchId: "",
          quantity: "",
          notes: "",
        });
        toast.success(response.data.message || "Transfer created successfully");
        setTimeout(() => {
          setTransferSuccess("");
        }, 3000);
      } else {
        setTransferError(
          response.data.message || "Failed to create transfer request"
        );
        // toast.error(response.data.message);
      }
    },
    onError: (error: unknown) => {
      const errorMessage =
        (error as AxiosError<{ error: string }>)?.response?.data?.error ||
        (error as Error)?.message ||
        "Failed to create transfer request";
      setTransferError(errorMessage);
      toast.error(errorMessage);
    },
  });

  const handleTransferSubmit = async () => {
    if (
      !transferForm.productId ||
      !transferForm.fromBranchId ||
      !transferForm.toBranchId ||
      !transferForm.quantity
    ) {
      setTransferError("Please fill in all required fields");
      return;
    }

    setTransferError("");
    setTransferSuccess("");

    const transferData = {
      product: transferForm.productId,
      transfer_from: transferForm.fromBranchId,
      transfer_to: transferForm.toBranchId,
      transfer_reason: transferForm.notes || "Stock transfer request",
      quantity: parseInt(transferForm.quantity),
    };

    transferMutation.mutate(transferData);
  };

  const handleTransferCancel = () => {
    setTransferForm({
      productId: "",
      fromBranchId: "",
      toBranchId: "",
      quantity: "",
      notes: "",
    });
    setTransferError("");
    setTransferSuccess("");
  };

  return (
    <div className="bg-card rounded-lg shadow-sm border border-border">
      <div className="mb-6 bg-muted rounded-t-lg px-6 py-3">
        <h2 className="text-lg font-semibold text-foreground">
          Stock Transfer
        </h2>
      </div>

      <div className="space-y-4 px-6 pb-6">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              From Branch
            </label>
            <div className="relative">
              <Select
                value={transferForm.fromBranchId}
                onValueChange={(value) => {
                  setBranchId(value);
                  setTransferForm({
                    ...transferForm,
                    fromBranchId: value,
                  });
                }}
                disabled={loading}
              >
                <SelectTrigger className="w-full px-3 py-2 border text-foreground border-border rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent appearance-none bg-background">
                  <SelectValue placeholder="Select from branch" />
                </SelectTrigger>
                <SelectContent>
                  {branches.map((branch) => (
                    <SelectItem key={branch._id} value={branch._id}>
                      {branch.name} - {branch.state}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              Product
            </label>
            <div className="relative">
              <Select
                value={transferForm.productId}
                onValueChange={(value) =>
                  setTransferForm({
                    ...transferForm,
                    productId: value,
                  })
                }
                disabled={loading}
              >
                <SelectTrigger className="w-full px-3 py-2 border text-foreground border-border rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent appearance-none bg-background">
                  <SelectValue placeholder="Select product" />
                </SelectTrigger>
                <SelectContent>
                  {products.map((product) => (
                    <SelectItem key={product._id} value={product._id}>
                      {product.itemName?.toUpperCase()} (Qty: {product.quantity})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              To Branch
            </label>
            <div className="relative">
              <Select
                value={transferForm.toBranchId}
                onValueChange={(value) =>
                  setTransferForm({
                    ...transferForm,
                    toBranchId: value,
                  })
                }
              >
                <SelectTrigger className="w-full px-3 py-2 border text-foreground border-border rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent appearance-none bg-background">
                  <SelectValue placeholder="Select to branch" />
                </SelectTrigger>
                <SelectContent>
                  {branches
                    .filter(
                      (branch) => branch._id !== transferForm.fromBranchId
                    )
                    .map((branch) => (
                      <SelectItem key={branch._id} value={branch._id}>
                        {branch.name} - {branch.state}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
              <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              Quantity
            </label>
            <Input
              type="number"
              value={transferForm.quantity}
              onChange={(e) =>
                setTransferForm({ ...transferForm, quantity: e.target.value })
              }
              className="w-full px-3 py-2 border text-foreground border-border rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-background"
              placeholder="Enter quantity"
              min="1"
            />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-foreground mb-2">
            Optional Notes
          </label>
          <textarea
            value={transferForm.notes}
            onChange={(e) =>
              setTransferForm({ ...transferForm, notes: e.target.value })
            }
            className="w-full px-3 py-2 border text-foreground border-border rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent resize-none bg-background placeholder:text-muted-foreground"
            rows={3}
            placeholder="Add optional notes..."
          />
        </div>
        <div className="flex space-x-3 pt-2">
          <button
            onClick={handleTransferCancel}
            disabled={transferMutation.isPending}
            className="px-4 py-2 text-muted-foreground border border-border rounded-md hover:bg-muted transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Cancel
          </button>
          <button
            onClick={handleTransferSubmit}
            disabled={
              !transferForm.productId ||
              !transferForm.fromBranchId ||
              !transferForm.toBranchId ||
              !transferForm.quantity ||
              transferMutation.isPending
            }
            className="px-4 py-2 bg-[#E866B7] text-white rounded-md hover:bg-pink-600 transition-colors disabled:bg-muted disabled:text-muted-foreground disabled:cursor-not-allowed flex items-center gap-2"
          >
            {transferMutation.isPending && (
              <Loader2 className="w-4 h-4 animate-spin" />
            )}
            {transferMutation.isPending ? "Creating..." : "Transfer"}
          </button>
        </div>
      </div>
    </div>
  );
}
