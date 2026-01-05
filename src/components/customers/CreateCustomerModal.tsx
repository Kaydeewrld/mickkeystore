"use client";

import React, { useState, useRef, useEffect } from "react";
import { User, X, Loader2 } from "lucide-react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useCustomers } from "@/hooks/useCustomers";
import { useBranches } from "@/hooks/useBranches";
import { uploadFile } from "@/utils/uploadFile";
import { CreateCustomerRequest } from "@/api/customersApi";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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

interface CreateCustomerModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCustomerCreated?: (customer: {
    name: string;
    phoneNumber: string;
    email: string;
    address: string;
  }) => void;
  defaultBranchId?: string;
}

export function CreateCustomerModal({
  open,
  onOpenChange,
  onCustomerCreated,
  defaultBranchId,
}: CreateCustomerModalProps) {
  const [customerType, setCustomerType] = useState<"Business" | "Individual">(
    "Business"
  );
  const [selectedBranchId, setSelectedBranchId] = useState(
    defaultBranchId || ""
  );
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    address: "",
    email: "",
    contactNumber: "",
    type: "Business" as "Business" | "Individual",
    branch: "",
    profile_image: "",
  });
  const [profileImagePreview, setProfileImagePreview] = useState<string | null>(
    null
  );
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const { branches } = useBranches();
  const { createCustomer, createLoading, searchCustomers } = useCustomers();

  // Set default branch when it changes
  useEffect(() => {
    if (defaultBranchId && !selectedBranchId) {
      setSelectedBranchId(defaultBranchId);
      setFormData((prev) => ({ ...prev, branch: defaultBranchId }));
    }
  }, [defaultBranchId, selectedBranchId]);

  // Reset form when modal closes
  useEffect(() => {
    if (!open) {
      setFormData({
        firstName: "",
        lastName: "",
        address: "",
        email: "",
        contactNumber: "",
        type: "Business",
        branch: selectedBranchId,
        profile_image: "",
      });
      setProfileImagePreview(null);
      setCustomerType("Business");
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }, [open, selectedBranchId]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Handle file selection
  const handleFileSelect = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image size must be less than 5MB");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setProfileImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);

    setIsUploadingImage(true);
    try {
      const uploaded = await uploadFile(file);
      setFormData((prev) => ({
        ...prev,
        profile_image: uploaded.fileUrl,
      }));
      toast.success("Profile image uploaded successfully");
    } catch (error) {
      console.error("Error uploading image:", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to upload image. Please try again."
      );
      setProfileImagePreview(null);
    } finally {
      setIsUploadingImage(false);
    }
  };

  // Handle drag and drop
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const file = e.dataTransfer.files[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleBrowseClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleRemoveImage = () => {
    setProfileImagePreview(null);
    setFormData((prev) => ({
      ...prev,
      profile_image: "",
    }));
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleAddCustomer = async () => {
    if (
      !formData.firstName ||
      !formData.lastName ||
      !formData.email ||
      !formData.contactNumber
    ) {
      toast.error("Please fill in all required fields");
      return;
    }

    if (!selectedBranchId) {
      toast.error("Please select a branch");
      return;
    }

    const customerData: CreateCustomerRequest = {
      name: `${formData.firstName} ${formData.lastName}`,
      email: formData.email,
      phoneNumber: formData.contactNumber,
      address: formData.address,
      type: customerType.toLowerCase() as "individual" | "business",
      branch: selectedBranchId,
      profile_image: formData.profile_image || undefined,
    };

    try {
      const success = await createCustomer(customerData);

      if (success) {
        toast.success("Customer added successfully");

        // Refresh customer list
        await searchCustomers("");

        // Callback with customer data
        if (onCustomerCreated) {
          onCustomerCreated({
            name: customerData.name,
            phoneNumber: customerData.phoneNumber,
            email: customerData.email,
            address: customerData.address,
          });
        }

        onOpenChange(false);
      }
    } catch (error) {
      toast.error((error as Error).message || "Failed to add customer");
    }
  };

  const handleDiscard = () => {
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>New Customer</DialogTitle>
          <DialogDescription>
            Add a new customer to your system
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Profile Picture Section */}
          <div className="flex flex-col items-center">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileInputChange}
              className="hidden"
            />
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={handleBrowseClick}
              className={cn(
                "w-24 h-24 border-2 border-dashed rounded-full flex items-center justify-center mb-2 cursor-pointer transition-colors relative overflow-hidden",
                isDragging
                  ? "border-primary bg-primary/10"
                  : "border-border hover:border-primary/50"
              )}
            >
              {profileImagePreview ? (
                <>
                  <Image
                    src={profileImagePreview}
                    alt="Profile preview"
                    fill
                    className="object-cover rounded-full"
                    unoptimized
                  />
                  {isUploadingImage && (
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center rounded-full">
                      <Loader2 className="w-6 h-6 animate-spin text-white" />
                    </div>
                  )}
                  {!isUploadingImage && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemoveImage();
                      }}
                      className="absolute top-0 right-0 bg-destructive text-destructive-foreground rounded-full p-1 hover:bg-destructive/90 transition-colors"
                      aria-label="Remove image"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </>
              ) : (
                <>
                  {isUploadingImage ? (
                    <Loader2 className="w-8 h-8 animate-spin text-primary" />
                  ) : (
                    <User className="h-8 w-8 text-muted-foreground" />
                  )}
                </>
              )}
            </div>
            {!profileImagePreview && (
              <>
                <p className="text-sm text-muted-foreground mb-1">
                  Drag image here
                </p>
                <p className="text-sm text-muted-foreground mb-2">or</p>
                <button
                  type="button"
                  onClick={handleBrowseClick}
                  disabled={isUploadingImage}
                  className="text-blue-600 dark:text-blue-400 text-sm hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Browse image
                </button>
              </>
            )}
          </div>

          {/* Form Fields */}
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="firstName">First Name</Label>
              <Input
                id="firstName"
                type="text"
                name="firstName"
                value={formData.firstName}
                onChange={handleInputChange}
                placeholder="First Name"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="lastName">Last Name</Label>
              <Input
                id="lastName"
                type="text"
                name="lastName"
                value={formData.lastName}
                onChange={handleInputChange}
                placeholder="Last Name"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="address">Address</Label>
              <Input
                id="address"
                type="text"
                name="address"
                value={formData.address}
                onChange={handleInputChange}
                placeholder="Address"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">
                Email Address <span className="text-destructive">*</span>
              </Label>
              <Input
                id="email"
                type="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                placeholder="Email Address"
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
                placeholder="Contact Number"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="branch">
                Branch <span className="text-destructive">*</span>
              </Label>
              <Select
                value={selectedBranchId}
                onValueChange={(value) => {
                  setSelectedBranchId(value);
                  setFormData((prev) => ({ ...prev, branch: value }));
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select branch" />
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
              <Label>Type</Label>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant={customerType === "Business" ? "default" : "outline"}
                  onClick={() => {
                    setCustomerType("Business");
                    setFormData((prev) => ({ ...prev, type: "Business" }));
                  }}
                  className="flex-1"
                >
                  Business
                </Button>
                <Button
                  type="button"
                  variant={
                    customerType === "Individual" ? "default" : "outline"
                  }
                  onClick={() => {
                    setCustomerType("Individual");
                    setFormData((prev) => ({
                      ...prev,
                      type: "Individual",
                    }));
                  }}
                  className="flex-1"
                >
                  Individual
                </Button>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={handleDiscard}
            disabled={createLoading}
          >
            Discard
          </Button>
          <Button
            type="button"
            onClick={handleAddCustomer}
            disabled={
              createLoading ||
              !formData.firstName ||
              !formData.lastName ||
              !formData.email ||
              !formData.contactNumber ||
              !selectedBranchId
            }
          >
            {createLoading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Adding...
              </>
            ) : (
              "Add Customer"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
