"use client";

import React, { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2 } from "lucide-react";
import {
  customersApi,
  Customer,
  UpdateCustomerRequest,
} from "@/api/customersApi";

interface EditCustomerModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customer: Customer | null;
}

export function EditCustomerModal({
  open,
  onOpenChange,
  customer,
}: EditCustomerModalProps) {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState<UpdateCustomerRequest>({
    name: "",
    email: "",
    phoneNumber: "",
    address: "",
    type: "individual",
  });

  // Initialize form data when customer changes
  useEffect(() => {
    if (customer) {
      setFormData({
        name: customer.name || "",
        email: customer.email || "",
        phoneNumber: customer.phoneNumber || "",
        address: customer.address || "",
        type: customer.type || "individual",
      });
    }
  }, [customer]);

  // Update customer mutation
  const updateCustomerMutation = useMutation({
    mutationFn: async (data: UpdateCustomerRequest) => {
      if (!customer?._id) {
        throw new Error("Customer ID is required");
      }
      return await customersApi.updateCustomer(customer._id, data);
    },
    onSuccess: (response) => {
      toast.success("Customer updated successfully!");

      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: ["customer", customer?._id] });
      queryClient.invalidateQueries({
        queryKey: ["customer-analytics", customer?._id],
      });
      queryClient.invalidateQueries({ queryKey: ["customers"] });

      // Close modal
      onOpenChange(false);
    },
    onError: (error: unknown) => {
      const errorMessage =
        (error as { response?: { data?: { message?: string } } })?.response
          ?.data?.message || "Failed to update customer";
      toast.error(errorMessage);
    },
  });

  const handleInputChange = (
    field: keyof UpdateCustomerRequest,
    value: string
  ) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Basic validation
    if (!formData.name?.trim()) {
      toast.error("Name is required");
      return;
    }
    if (!formData.phoneNumber?.trim()) {
      toast.error("Phone number is required");
      return;
    }

    const payload: UpdateCustomerRequest = {
      name: formData.name?.trim(),
      phoneNumber: formData.phoneNumber?.trim(),
      address: formData.address?.trim(),
      type: formData.type,
    };
    if (formData.email?.trim()) {
      payload.email = formData.email.trim();
    }
    updateCustomerMutation.mutate(payload);
  };

  const isLoading = updateCustomerMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Edit Customer</DialogTitle>
          <DialogDescription>
            Update customer information. All fields are optional except name,
            email, and phone number.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Name */}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Name <span className="text-red-600">*</span>
              </label>
              <Input
                type="text"
                value={formData.name || ""}
                onChange={(e) => handleInputChange("name", e.target.value)}
                placeholder="Enter customer name"
                disabled={isLoading}
                className="w-full"
                required
              />
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Email <span className="text-muted-foreground">(optional)</span>
              </label>
              <Input
                type="text"
                inputMode="email"
                value={formData.email || ""}
                onChange={(e) => handleInputChange("email", e.target.value)}
                placeholder="Enter email address (optional)"
                disabled={isLoading}
                className="w-full"
              />
            </div>

            {/* Phone Number */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Phone Number <span className="text-red-600">*</span>
              </label>
              <Input
                type="tel"
                value={formData.phoneNumber || ""}
                onChange={(e) =>
                  handleInputChange("phoneNumber", e.target.value)
                }
                placeholder="Enter phone number"
                disabled={isLoading}
                className="w-full"
                required
              />
            </div>

            {/* Customer Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Customer Type
              </label>
              <Select
                value={formData.type || "individual"}
                onValueChange={(value) =>
                  handleInputChange("type", value as "individual" | "business")
                }
                disabled={isLoading}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select customer type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="individual">Individual</SelectItem>
                  <SelectItem value="business">Business</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Address */}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Address
              </label>
              <Input
                type="text"
                value={formData.address || ""}
                onChange={(e) => handleInputChange("address", e.target.value)}
                placeholder="Enter address"
                disabled={isLoading}
                className="w-full"
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isLoading}
              className="bg-[#E866B7] hover:bg-pink-400 text-white"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Updating...
                </>
              ) : (
                "Update Customer"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
