"use client";

import React, { useState, useEffect } from "react";
import { User, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useVendors } from "@/hooks/useVendors";
import { CreateVendorRequest } from "@/api/vendorsApi";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface CreateVendorModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onVendorCreated?: (vendor: { name: string; _id: string }) => void;
}

export function CreateVendorModal({
  open,
  onOpenChange,
  onVendorCreated,
}: CreateVendorModalProps) {
  const [supplierType, setSupplierType] = useState<
    "not taking return" | "taking return"
  >("not taking return");
  const [formData, setFormData] = useState({
    vendorName: "",
    buyingPrice: "",
    contactNumber: "",
    email: "",
    type: "not taking return" as "not taking return" | "taking return",
  });

  const { createVendor, refetch } = useVendors();

  // Reset form when modal closes
  useEffect(() => {
    if (!open) {
      setFormData({
        vendorName: "",
        buyingPrice: "",
        contactNumber: "",
        email: "",
        type: "not taking return",
      });
      setSupplierType("not taking return");
    }
  }, [open]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleAddSupplier = async () => {
    if (!formData.vendorName || !formData.contactNumber || !formData.email) {
      toast.error("Please fill in all required fields");
      return;
    }

    try {
      const vendorData: CreateVendorRequest = {
        name: formData.vendorName,
        buying_price: parseFloat(formData.buyingPrice) || 0,
        phone_number: formData.contactNumber,
        email: formData.email,
        type: supplierType,
      };

      const response = await createVendor(vendorData);

      toast.success("Vendor created successfully");

      // Refresh vendor list
      await refetch();

      // Callback with vendor data
      if (onVendorCreated) {
        // Use the response data if available, otherwise use form data
        const vendorName = response?.data?.name || vendorData.name;
        const vendorId = response?.data?._id || "";
        onVendorCreated({
          name: vendorName,
          _id: vendorId,
        });
      }

      onOpenChange(false);
    } catch (error) {
      console.error("Error creating vendor:", error);
      toast.error(
        (error as Error).message || "Failed to create vendor. Please try again."
      );
    }
  };

  const handleDiscard = () => {
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>New Supplier</DialogTitle>
          <DialogDescription>
            Add a new vendor to your supplier list
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Profile Picture Section */}
          <div className="flex flex-col items-center">
            <div className="w-16 h-16 border-2 border-dashed border-border rounded-full flex items-center justify-center mb-2">
              <User className="h-8 w-8 text-muted-foreground" />
            </div>
            <p className="text-sm text-muted-foreground mb-1">
              Drag image here
            </p>
            <p className="text-sm text-muted-foreground mb-2">or</p>
            <button className="text-blue-600 dark:text-blue-400 text-sm hover:underline">
              Browse image
            </button>
          </div>

          {/* Form Fields */}
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="vendorName">Vendor&apos;s Name</Label>
              <Input
                id="vendorName"
                type="text"
                name="vendorName"
                value={formData.vendorName}
                onChange={handleInputChange}
                placeholder="Enter Vendor's name"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="buyingPrice">Buying Price</Label>
              <Input
                id="buyingPrice"
                type="text"
                name="buyingPrice"
                value={formData.buyingPrice}
                onChange={handleInputChange}
                placeholder="Enter buying price"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="contactNumber">
                Contact Number <span className="text-destructive">*</span>
              </Label>
              <Input
                id="contactNumber"
                type="tel"
                name="contactNumber"
                value={formData.contactNumber}
                onChange={handleInputChange}
                placeholder="Enter supplier contact number"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">
                Email <span className="text-destructive">*</span>
              </Label>
              <Input
                id="email"
                type="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                placeholder="Enter supplier email"
              />
            </div>

            <div className="space-y-2">
              <Label>Type</Label>
              <div className="flex flex-col gap-2">
                <Button
                  type="button"
                  variant={
                    supplierType === "not taking return" ? "default" : "outline"
                  }
                  onClick={() => {
                    setSupplierType("not taking return");
                    setFormData((prev) => ({
                      ...prev,
                      type: "not taking return",
                    }));
                  }}
                  className="w-full justify-start"
                >
                  Not taking return
                </Button>
                <Button
                  type="button"
                  variant={
                    supplierType === "taking return" ? "default" : "outline"
                  }
                  onClick={() => {
                    setSupplierType("taking return");
                    setFormData((prev) => ({
                      ...prev,
                      type: "taking return",
                    }));
                  }}
                  className="w-full justify-start"
                >
                  Taking return
                </Button>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleDiscard}>
            Discard
          </Button>
          <Button
            onClick={handleAddSupplier}
            disabled={
              !formData.vendorName || !formData.contactNumber || !formData.email
            }
          >
            Add Supplier
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
