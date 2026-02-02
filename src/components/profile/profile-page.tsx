"use client";

import React, { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  User as UserIcon,
  Mail,
  Phone,
  Building2,
  Calendar,
  MapPin,
  Briefcase,
  Shield,
  Edit,
  Save,
  X,
} from "lucide-react";
import { format } from "date-fns";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import type { User } from "@/hooks/useAuth";

interface ProfilePageProps {
  /** Custom back button handler */
  onBack?: () => void;
  /** Show edit functionality */
  allowEdit?: boolean;
  /** Custom save handler */
  onSave?: (data: Partial<User>) => Promise<void>;
}

export function ProfilePage({
  onBack,
  allowEdit = false,
  onSave,
}: ProfilePageProps) {
  const { user, isLoading } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editedData, setEditedData] = useState<Partial<User>>({});

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <p className="text-muted-foreground">No user data available</p>
      </div>
    );
  }

  const displayName = user.name || user.email?.split("@")[0] || "User";
  const initials = displayName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const handleEdit = () => {
    setEditedData({
      email: user.email,
      phoneNumber: user.phoneNumber,
      address: user.address,
      city: user.city,
      state: user.state,
      zipCode: user.zipCode,
    });
    setIsEditing(true);
  };

  const handleCancel = () => {
    setEditedData({});
    setIsEditing(false);
  };

  const handleSave = async () => {
    if (!onSave) {
      toast.error("Save functionality not implemented");
      return;
    }

    try {
      setIsSaving(true);
      await onSave(editedData);
      setIsEditing(false);
      setEditedData({});
      toast.success("Profile updated successfully");
    } catch (error) {
      console.error("Error saving profile:", error);
      toast.error("Failed to update profile");
    } finally {
      setIsSaving(false);
    }
  };

  const handleFieldChange = (field: keyof User, value: string) => {
    setEditedData((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Profile</h1>
          <p className="text-sm text-muted-foreground mt-1">
            View and manage your profile information
          </p>
        </div>
        <div className="flex items-center gap-2">
          {onBack && (
            <Button variant="outline" onClick={onBack}>
              Back
            </Button>
          )}
          {allowEdit && !isEditing && (
            <Button onClick={handleEdit}>
              <Edit className="h-4 w-4 mr-2" />
              Edit Profile
            </Button>
          )}
          {isEditing && (
            <>
              <Button variant="outline" onClick={handleCancel} disabled={isSaving}>
                <X className="h-4 w-4 mr-2" />
                Cancel
              </Button>
              <Button onClick={handleSave} disabled={isSaving}>
                {isSaving ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    Save Changes
                  </>
                )}
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Profile Overview Card */}
      <Card>
        <CardHeader>
          <CardTitle>Profile Overview</CardTitle>
          <CardDescription>Your basic information and contact details</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Avatar and Name */}
          <div className="flex items-center gap-6">
            <Avatar className="h-24 w-24">
              <AvatarImage src={(user as any).profile_image} alt={displayName} />
              <AvatarFallback className="bg-primary/10 text-primary text-2xl">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div>
              <h2 className="text-2xl font-semibold text-foreground">
                {displayName}
              </h2>
              <p className="text-muted-foreground mt-1">
                {user.role
                  ? user.role
                      .split(" ")
                      .map(
                        (word) =>
                          word.charAt(0).toUpperCase() +
                          word.slice(1).toLowerCase()
                      )
                      .join(" ")
                  : "User"}
              </p>
              {user.staffId && (
                <p className="text-sm text-muted-foreground mt-1">
                  Staff ID: {user.staffId}
                </p>
              )}
            </div>
          </div>

          <Separator />

          {/* Contact Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <Label className="flex items-center gap-2 text-muted-foreground mb-2">
                  <Mail className="h-4 w-4" />
                  Email Address
                </Label>
                {isEditing ? (
                  <Input
                    value={editedData.email || user.email || ""}
                    onChange={(e) => handleFieldChange("email", e.target.value)}
                    type="email"
                  />
                ) : (
                  <p className="text-foreground">{user.email || "N/A"}</p>
                )}
              </div>

              <div>
                <Label className="flex items-center gap-2 text-muted-foreground mb-2">
                  <Phone className="h-4 w-4" />
                  Phone Number
                </Label>
                {isEditing ? (
                  <Input
                    value={editedData.phoneNumber || user.phoneNumber || ""}
                    onChange={(e) =>
                      handleFieldChange("phoneNumber", e.target.value)
                    }
                    type="tel"
                  />
                ) : (
                  <p className="text-foreground">{user.phoneNumber || "N/A"}</p>
                )}
              </div>

              <div>
                <Label className="flex items-center gap-2 text-muted-foreground mb-2">
                  <Building2 className="h-4 w-4" />
                  Branch
                </Label>
                <p className="text-foreground">
                  {user.branchId?.name || "N/A"}
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <Label className="flex items-center gap-2 text-muted-foreground mb-2">
                  <MapPin className="h-4 w-4" />
                  Address
                </Label>
                {isEditing ? (
                  <div className="space-y-2">
                    <Input
                      value={editedData.address || user.address || ""}
                      onChange={(e) =>
                        handleFieldChange("address", e.target.value)
                      }
                      placeholder="Street address"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <Input
                        value={editedData.city || user.city || ""}
                        onChange={(e) => handleFieldChange("city", e.target.value)}
                        placeholder="City"
                      />
                      <Input
                        value={editedData.state || user.state || ""}
                        onChange={(e) => handleFieldChange("state", e.target.value)}
                        placeholder="State"
                      />
                    </div>
                    <Input
                      value={editedData.zipCode || user.zipCode || ""}
                      onChange={(e) =>
                        handleFieldChange("zipCode", e.target.value)
                      }
                      placeholder="Zip Code"
                    />
                  </div>
                ) : (
                  <p className="text-foreground">
                    {user.address
                      ? `${user.address}, ${user.city || ""}, ${user.state || ""} ${user.zipCode || ""}`.trim()
                      : "N/A"}
                  </p>
                )}
              </div>

              <div>
                <Label className="flex items-center gap-2 text-muted-foreground mb-2">
                  <Calendar className="h-4 w-4" />
                  Resumption Date
                </Label>
                <p className="text-foreground">
                  {user.resumptionDate
                    ? format(new Date(user.resumptionDate), "PPP")
                    : "N/A"}
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Additional Information */}
      <Card>
        <CardHeader>
          <CardTitle>Additional Information</CardTitle>
          <CardDescription>Work and personal details</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <Label className="flex items-center gap-2 text-muted-foreground mb-2">
                <Briefcase className="h-4 w-4" />
                Department
              </Label>
              <p className="text-foreground">{user.department || "N/A"}</p>
            </div>

            <div>
              <Label className="flex items-center gap-2 text-muted-foreground mb-2">
                <UserIcon className="h-4 w-4" />
                Job Title
              </Label>
              <p className="text-foreground">{user.jobTitle || "N/A"}</p>
            </div>

            <div>
              <Label className="flex items-center gap-2 text-muted-foreground mb-2">
                <Shield className="h-4 w-4" />
                Status
              </Label>
              <p className="text-foreground">
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    user.status === "Active"
                      ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                      : "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200"
                  }`}
                >
                  {user.status || "N/A"}
                </span>
              </p>
            </div>

            <div>
              <Label className="flex items-center gap-2 text-muted-foreground mb-2">
                <Calendar className="h-4 w-4" />
                Date of Birth
              </Label>
              <p className="text-foreground">
                {user.dateOfBirth
                  ? format(new Date(user.dateOfBirth), "PPP")
                  : "N/A"}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

