"use client";
import Link from "next/link";
import React, { useState, useEffect, useRef } from "react";
import {
  Search,
  Download,
  Plus,
  Filter,
  User,
  X,
  Loader2,
  AlertCircle,
  Trash2,
  CheckCircle,
} from "lucide-react";
import { useCustomers } from "../../../../hooks/useCustomers";
import { CreateCustomerRequest } from "../../../../api/customersApi";
import { exportData } from "@/utils/exportData";
import { toast } from "sonner";
import { useBranches } from "@/hooks/useBranches";
import { uploadFile } from "@/utils/uploadFile";
import Image from "next/image";
import { cn } from "@/lib/utils";
import {
  Select,
  SelectValue,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const AccountingDashboard = () => {
  const [showNewCustomerModal, setShowNewCustomerModal] = useState(false);
  const [customerType, setCustomerType] = useState("Business");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedBranchId, setselectedBranchId] = useState("");
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    address: "",
    email: "",
    contactNumber: "",
    type: "Business",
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

  // Use the customers hook
  const {
    customers,
    loading,
    error,
    searchLoading,
    createLoading,
    searchCustomers,
    createCustomer,
    deleteCustomer,
    clearError,
  } = useCustomers();

  const [deletingCustomerId, setDeletingCustomerId] = useState<string | null>(
    null
  );
  const [customerToDelete, setCustomerToDelete] = useState<string | null>(null);

  // Handle search with debouncing
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      searchCustomers(searchQuery);
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [searchQuery, searchCustomers]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Handle file selection
  const handleFileSelect = async (file: File) => {
    // Validate file type
    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file");
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image size must be less than 5MB");
      return;
    }

    // Create preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setProfileImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);

    // Upload to UploadThing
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

  // Handle browse button click
  const handleBrowseClick = () => {
    fileInputRef.current?.click();
  };

  // Handle file input change
  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  // Remove profile image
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

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  };

  const handleAddCustomer = async () => {
    // Basic validation
    if (
      !formData.firstName ||
      !formData.lastName ||
      !formData.email ||
      !formData.contactNumber
    ) {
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
        setShowNewCustomerModal(false);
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
        toast.success("Customer added successfully");
      }
    } catch (error) {
      toast.error((error as Error).message || "Failed to add customer");
    }
  };

  const handleDiscard = () => {
    setShowNewCustomerModal(false);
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
    clearError();
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleDeleteClick = (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCustomerToDelete(id);
  };

  const handleConfirmDelete = async () => {
    if (!customerToDelete) return;

    setDeletingCustomerId(customerToDelete);
    try {
      const success = await deleteCustomer(customerToDelete);
      if (success) {
        toast.success("Customer deleted successfully");
        setCustomerToDelete(null);
      } else {
        toast.error("Failed to delete customer");
      }
    } catch (error) {
      toast.error("Failed to delete customer");
      console.error("Error deleting customer:", error);
    } finally {
      setDeletingCustomerId(null);
    }
  };

  const handleCancelDelete = () => {
    setCustomerToDelete(null);
  };

  const handleExport = () => {
    try {
      const dataToExport: Array<Record<string, string | number>> = [];

      // Export Customers
      if (customers && customers.length > 0) {
        customers.forEach((customer) => {
          // Split name into first and last name
          const nameParts = customer.name.split(" ");
          const firstName = nameParts[0] || "";
          const lastName = nameParts.slice(1).join(" ") || "";

          dataToExport.push({
            "First Name": firstName,
            "Last Name": lastName,
            "Full Name": customer.name,
            Address: customer.address || "N/A",
            Email: customer.email || "N/A",
            "Contact Number": customer.phoneNumber || "N/A",
            Type: customer.type
              ? customer.type.charAt(0).toUpperCase() + customer.type.slice(1)
              : "N/A",
            "Customer ID": customer._id || "N/A",
            "Created At": customer.createdAt
              ? new Date(customer.createdAt).toLocaleDateString()
              : "N/A",
          });
        });
      }

      if (dataToExport.length === 0) {
        toast.info("No customer data available to export.");
        return;
      }

      exportData(dataToExport, {
        filename: `customers-report-${new Date().toISOString().split("T")[0]}`,
        format: "csv",
      });

      toast.success("Customers data exported successfully!");
    } catch (error) {
      console.error("Error exporting customers data:", error);
      toast.error("Failed to export customers data.");
    }
  };

  // Loading state
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Loading customers...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Error Message */}
      {error && (
        <div className="bg-destructive/10 border border-destructive rounded-lg p-4 mb-6">
          <div className="flex items-center">
            <AlertCircle className="w-5 h-5 text-destructive mr-2" />
            <div className="flex-1">
              <p className="text-destructive font-medium">Error</p>
              <p className="text-destructive/80 text-sm">{error}</p>
            </div>
            <button
              onClick={clearError}
              className="text-destructive hover:text-destructive/80"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        {/* Search */}
        <div className="relative w-full sm:flex-1 sm:max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
          <input
            type="text"
            placeholder="Search customers..."
            value={searchQuery}
            onChange={handleSearchChange}
            className="w-full pl-10 pr-16 py-2.5 text-foreground bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
          />
          {searchLoading && (
            <Loader2 className="absolute right-10 top-1/2 transform -translate-y-1/2 w-4 h-4 animate-spin text-muted-foreground" />
          )}
          <span className="absolute right-3 top-1/2 transform -translate-y-1/2 bg-muted text-muted-foreground px-2 py-1 rounded text-xs font-medium">
            ⌘ K
          </span>
        </div>

        {/* Right Controls */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
          <Link
            href="/dashboard/accounting/transaction/new-invoice"
            className="bg-primary text-primary-foreground px-4 py-2.5 rounded-lg font-medium text-sm flex items-center justify-center gap-2 hover:bg-primary/90 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200"
          >
            <Plus className="w-4 h-4" />
            New Invoice
          </Link>
        </div>
      </div>

      {/* Customers Section */}
      <div className="bg-card rounded-lg shadow-sm border border-border">
        {/* Table Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-4 border-b border-border">
          <div className="flex items-center gap-4 mb-4 sm:mb-0">
            <h2 className="text-lg font-medium text-foreground">Customers</h2>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => setShowNewCustomerModal(true)}
              className="bg-amber-500 text-white px-4 py-2.5 rounded-lg font-medium text-sm flex items-center justify-center gap-2 hover:bg-amber-600 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200"
            >
              New Customer
            </button>
            <button className="border border-border hover:bg-muted px-4 py-2 text-muted-foreground rounded-lg flex items-center gap-2 transition-colors cursor-pointer">
              <Filter className="h-4 w-4" />
              Filters
            </button>
            <button
              onClick={handleExport}
              disabled={loading || searchLoading}
              className="border border-border hover:bg-muted px-4 py-2 text-muted-foreground rounded-lg flex items-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <Download className="h-4 w-4" />
              Download all
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-muted">
              <tr>
                <th className="w-8 p-4">
                  <input type="checkbox" className="rounded border-border" />
                </th>
                <th className="text-left p-4 text-sm font-medium text-muted-foreground">
                  First name
                </th>
                <th className="text-left p-4 text-sm font-medium text-muted-foreground">
                  Last name
                </th>
                <th className="text-left p-4 text-sm font-medium text-muted-foreground">
                  Address
                </th>
                <th className="text-left p-4 text-sm font-medium text-muted-foreground">
                  Email
                </th>
                <th className="text-left p-4 text-sm font-medium text-muted-foreground">
                  Contact number
                </th>
                <th className="text-left p-4 text-sm font-medium text-muted-foreground">
                  Type
                </th>
                <th className="text-left p-4 text-sm font-medium text-muted-foreground">
                  Paid
                </th>
                <th className="text-left p-4 text-sm font-medium text-muted-foreground">
                  Unpaid
                </th>
                <th className="text-left p-4 text-sm font-medium text-muted-foreground">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {customers.length === 0 ? (
                <tr>
                  <td
                    colSpan={10}
                    className="p-8 text-center text-muted-foreground"
                  >
                    <div className="flex flex-col items-center">
                      <User className="w-12 h-12 text-muted-foreground/30 mb-2" />
                      <p className="text-lg font-medium mb-1">
                        No customers found
                      </p>
                      <p className="text-sm">
                        {searchQuery
                          ? "Try adjusting your search terms"
                          : "Get started by adding your first customer"}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                customers.map((customer) => {
                  // Split name into first and last name
                  const nameParts = customer.name.split(" ");
                  const firstName = nameParts[0] || "";
                  const lastName = nameParts.slice(1).join(" ") || "";

                  const isDeleting = deletingCustomerId === customer._id;

                  return (
                    <tr
                      key={customer._id}
                      className="border-b border-border hover:bg-muted/50"
                    >
                      <td className="p-4">
                        <input
                          type="checkbox"
                          className="rounded border-border"
                        />
                      </td>
                      <td className="p-4">
                        <Link
                          href={`/dashboard/front-desk/customers/${customer._id}`}
                          className="text-blue-600 dark:text-blue-400 text-sm font-medium hover:underline"
                        >
                          {firstName}
                        </Link>
                      </td>
                      <td className="p-4 text-sm text-foreground">
                        {lastName}
                      </td>
                      <td className="p-4 text-sm text-foreground">
                        {customer.address}
                      </td>
                      <td className="p-4 text-sm text-foreground">
                        {customer.email}
                      </td>
                      <td className="p-4 text-sm text-foreground">
                        {customer.phoneNumber}
                      </td>
                      <td className="p-4 text-sm">
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${
                            customer.type === "business"
                              ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-400"
                              : "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-400"
                          }`}
                        >
                          {customer.type.charAt(0).toUpperCase() +
                            customer.type.slice(1)}
                        </span>
                      </td>
                      <td className="p-4 text-sm text-teal-600 dark:text-teal-400 font-medium">
                        NGN{" "}
                        {customer.financialSummary?.paidAmount?.toLocaleString()}
                        {/* This would come from customer analytics API */}
                      </td>
                      <td className="p-4 text-sm font-medium">
                        <span className="text-foreground">
                          NGN{" "}
                          {customer.financialSummary?.unpaidAmount?.toLocaleString()}
                          {/* This would come from customer analytics API */}
                        </span>
                      </td>
                      <td className="p-4">
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={(e) => handleDeleteClick(customer._id, e)}
                          disabled={isDeleting || loading}
                          className="hover:bg-destructive/90"
                        >
                          {isDeleting ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Trash2 className="w-4 h-4" />
                          )}
                        </Button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-4 border-t border-border">
          <button className="text-muted-foreground hover:text-foreground px-3 py-2 rounded mb-2 sm:mb-0 transition-colors">
            Previous
          </button>
          <span className="text-sm text-muted-foreground mb-2 sm:mb-0">
            Page 1 of 10
          </span>
          <button className="text-muted-foreground hover:text-foreground px-3 py-2 rounded transition-colors">
            Next
          </button>
        </div>
      </div>

      {/* New Customer Modal */}
      {showNewCustomerModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-card rounded-lg shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto border border-border">
            {/* Modal Header */}
            <div className="p-4">
              <h3 className="text-lg font-semibold text-foreground">
                New Customer
              </h3>
            </div>

            {/* Modal Body */}
            <div className="p-6">
              {/* Profile Picture Section */}
              <div className="flex flex-col items-center mb-6">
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
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    First Name
                  </label>
                  <input
                    type="text"
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleInputChange}
                    placeholder="First Name"
                    className="w-full px-3 py-2 text-foreground bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Last Name
                  </label>
                  <input
                    type="text"
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleInputChange}
                    placeholder="Last Name"
                    className="w-full px-3 py-2 text-foreground bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Address
                  </label>
                  <input
                    type="text"
                    name="address"
                    value={formData.address}
                    onChange={handleInputChange}
                    placeholder="Address"
                    className="w-full px-3 py-2 text-foreground bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder="Email Address"
                    className="w-full px-3 py-2 text-foreground bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Contact Number
                  </label>
                  <input
                    type="tel"
                    name="contactNumber"
                    value={formData.contactNumber}
                    onChange={handleInputChange}
                    placeholder="Contact Number"
                    className="w-full px-3 py-2 text-foreground bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Branch
                  </label>
                  <Select
                    name="branch"
                    value={formData.branch}
                    onValueChange={(value) => setselectedBranchId(value)}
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

                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Type
                  </label>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setCustomerType("Business");
                        setFormData((prev) => ({ ...prev, type: "Business" }));
                      }}
                      className={`px-4 py-2 rounded-lg border text-sm font-medium transition-colors ${
                        customerType === "Business"
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border text-muted-foreground hover:bg-muted"
                      }`}
                    >
                      Business
                    </button>
                    <button
                      onClick={() => {
                        setCustomerType("Individual");
                        setFormData((prev) => ({
                          ...prev,
                          type: "Individual",
                        }));
                      }}
                      className={`px-4 py-2 rounded-lg border text-sm font-medium transition-colors ${
                        customerType === "Individual"
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border text-muted-foreground hover:bg-muted"
                      }`}
                    >
                      Individual
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-6 border-t border-border flex gap-3">
              <button
                onClick={handleDiscard}
                disabled={createLoading}
                className="flex-1 px-4 py-2 text-muted-foreground border border-border rounded-lg hover:bg-muted transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Discard
              </button>
              <button
                onClick={handleAddCustomer}
                disabled={
                  createLoading ||
                  !formData.firstName ||
                  !formData.lastName ||
                  !formData.email ||
                  !formData.contactNumber
                }
                className="flex-1 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {createLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Adding...
                  </>
                ) : (
                  "Add Customer"
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog
        open={customerToDelete !== null}
        onOpenChange={(open) => {
          if (!open) {
            handleCancelDelete();
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Customer</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this customer? This action cannot
              be undone and will permanently remove all customer data.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={handleCancelDelete}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              disabled={deletingCustomerId !== null}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deletingCustomerId ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  Deleting...
                </>
              ) : (
                "Delete"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default AccountingDashboard;
