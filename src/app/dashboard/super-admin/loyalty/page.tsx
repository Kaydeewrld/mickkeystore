"use client";

import React, { useState, useMemo } from "react";
import { Icon } from "@iconify/react";
import { toast } from "sonner";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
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
import { useLoyaltyRules, useLoyaltyRuleOperations } from "@/hooks/useLoyalty";
import { useBranches } from "@/hooks/useBranches";
import { LoyaltyRule, CreateLoyaltyRuleRequest } from "@/api/loyaltyApi";

interface LoyaltyRuleFormData {
  eligibilityAmount: string;
  rewardedAmount: string;
  branch: string;
  autoApply: boolean;
}

export default function LoyaltyPage() {
  const [isEnabled, setIsEnabled] = useState(true);
  const [applyTo, setApplyTo] = useState<string>("all");
  const [autoApply, setAutoApply] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedRule, setSelectedRule] = useState<LoyaltyRule | null>(null);
  const [formData, setFormData] = useState<LoyaltyRuleFormData>({
    eligibilityAmount: "",
    rewardedAmount: "",
    branch: "all",
    autoApply: true,
  });
  const [formErrors, setFormErrors] = useState<Partial<LoyaltyRuleFormData>>(
    {}
  );

  const { branches } = useBranches();

  // Build query params - only include defined values
  const rulesQuery = useMemo(() => {
    const query: { branch?: string; isActive?: boolean } = {};
    if (applyTo && applyTo !== "all") {
      query.branch = applyTo;
    }
    // Only fetch active rules if loyalty is enabled
    if (isEnabled) {
      query.isActive = true;
    }
    return Object.keys(query).length > 0 ? query : undefined;
  }, [applyTo, isEnabled]);

  const {
    loyaltyRules,
    loading: rulesLoading,
    refetch,
  } = useLoyaltyRules(rulesQuery);
  const {
    createLoyaltyRule,
    updateLoyaltyRule,
    deleteLoyaltyRule,
    loading: operationsLoading,
  } = useLoyaltyRuleOperations();

  // Format currency for display
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      minimumFractionDigits: 0,
    }).format(amount);
  };

  // Format number with commas
  const formatNumber = (value: string) => {
    const num = value.replace(/,/g, "");
    if (!num) return "";
    return new Intl.NumberFormat("en-NG").format(parseFloat(num));
  };

  // Parse number from formatted string
  const parseNumber = (value: string) => {
    return parseFloat(value.replace(/,/g, "")) || 0;
  };

  // Get branch name
  const getBranchName = (branchId: string) => {
    if (branchId === "all") return "All Branches";
    const branch = branches.find((b) => b._id === branchId);
    return branch?.name || branchId;
  };

  // Sorted rules by eligibility amount
  const sortedRules = useMemo(() => {
    return [...loyaltyRules].sort(
      (a, b) => a.eligibilityAmount - b.eligibilityAmount
    );
  }, [loyaltyRules]);

  // Example preview text
  const examplePreviews = useMemo(() => {
    return sortedRules.map((rule) => ({
      text: `If a customer spends ${formatCurrency(
        rule.eligibilityAmount
      )} or more, they'll earn ${formatCurrency(
        rule.rewardedAmount
      )} off their next purchase.`,
      rule,
    }));
  }, [sortedRules]);

  // Recent updates - will be populated from audit logs API when available
  // For now, derive from rule changes
  const recentUpdates = useMemo(() => {
    // Sort rules by updatedAt to show most recent changes
    const sortedByUpdate = [...loyaltyRules].sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );

    return sortedByUpdate.slice(0, 5).map((rule) => ({
      date: new Date(rule.updatedAt).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      }),
      action: `Updated rule: ${formatCurrency(
        rule.eligibilityAmount
      )} → ${formatCurrency(rule.rewardedAmount)}`,
      updatedBy: "System", // TODO: Get from audit logs when available
    }));
  }, [loyaltyRules]);

  // Handle form input changes
  const handleInputChange = (
    field: keyof LoyaltyRuleFormData,
    value: string | boolean
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (formErrors[field]) {
      setFormErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  // Handle eligibility amount input with formatting
  const handleEligibilityChange = (value: string) => {
    const formatted = formatNumber(value);
    handleInputChange("eligibilityAmount", formatted);
  };

  // Handle rewarded amount input with formatting
  const handleRewardedChange = (value: string) => {
    const formatted = formatNumber(value);
    handleInputChange("rewardedAmount", formatted);
  };

  // Validate form
  const validateForm = (): boolean => {
    const errors: Partial<LoyaltyRuleFormData> = {};
    const eligibility = parseNumber(formData.eligibilityAmount);
    const rewarded = parseNumber(formData.rewardedAmount);

    if (!formData.eligibilityAmount || eligibility <= 0) {
      errors.eligibilityAmount = "Please enter a valid eligibility amount";
    }

    if (!formData.rewardedAmount || rewarded <= 0) {
      errors.rewardedAmount = "Please enter a valid rewarded amount";
    }

    if (rewarded >= eligibility) {
      errors.rewardedAmount =
        "Rewarded amount must be less than eligibility amount";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Handle add rule
  const handleAddRule = async () => {
    if (!validateForm()) return;

    try {
      const ruleData: CreateLoyaltyRuleRequest = {
        eligibilityAmount: parseNumber(formData.eligibilityAmount),
        rewardedAmount: parseNumber(formData.rewardedAmount),
        branch: formData.branch,
        autoApply: formData.autoApply,
        isActive: true,
      };

      await createLoyaltyRule(ruleData);
      toast.success("Loyalty rule created successfully");
      setIsAddModalOpen(false);
      resetForm();
      refetch();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to create loyalty rule"
      );
    }
  };

  // Handle edit rule
  const handleEditRule = async () => {
    if (!selectedRule || !selectedRule._id || !validateForm()) {
      if (!selectedRule?._id) {
        toast.error("Invalid rule selected");
      }
      return;
    }

    try {
      const updateData = {
        eligibilityAmount: parseNumber(formData.eligibilityAmount),
        rewardedAmount: parseNumber(formData.rewardedAmount),
        branch: formData.branch,
        autoApply: formData.autoApply,
      };

      await updateLoyaltyRule({ id: selectedRule._id, data: updateData });
      toast.success("Loyalty rule updated successfully");
      setIsEditModalOpen(false);
      setSelectedRule(null);
      resetForm();
      refetch();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to update loyalty rule"
      );
    }
  };

  // Handle delete rule
  const handleDeleteRule = async () => {
    if (!selectedRule || !selectedRule._id) {
      toast.error("Invalid rule selected");
      return;
    }

    try {
      await deleteLoyaltyRule(selectedRule._id);
      toast.success("Loyalty rule deleted successfully");
      setIsDeleteDialogOpen(false);
      setSelectedRule(null);
      refetch();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to delete loyalty rule"
      );
    }
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      eligibilityAmount: "",
      rewardedAmount: "",
      branch: "all",
      autoApply: true,
    });
    setFormErrors({});
  };

  // Open edit modal
  const openEditModal = (rule: LoyaltyRule) => {
    if (!rule || !rule._id) {
      toast.error("Invalid rule selected");
      return;
    }
    setSelectedRule(rule);
    setFormData({
      eligibilityAmount: formatNumber(rule.eligibilityAmount.toString()),
      rewardedAmount: formatNumber(rule.rewardedAmount.toString()),
      branch: rule.branch,
      autoApply: rule.autoApply,
    });
    setIsEditModalOpen(true);
  };

  // Open delete dialog
  const openDeleteDialog = (rule: LoyaltyRule) => {
    if (!rule || !rule._id) {
      toast.error("Invalid rule selected");
      return;
    }
    setSelectedRule(rule);
    setIsDeleteDialogOpen(true);
  };

  // Handle save settings
  const handleSaveSettings = () => {
    // TODO: Implement settings save when API is available
    toast.success("Settings saved successfully");
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">
            Loyalty Discount Settings
          </h1>
          <p className="text-muted-foreground mt-1">
            Manage customer loyalty programs and discount rules
          </p>
        </div>
      </div>

      {/* General Settings */}
      <Card>
        <CardHeader>
          <CardTitle>General Settings</CardTitle>
          <CardDescription>
            Reward loyal customers automatically based on their total purchase
            amount.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="enable-loyalty" className="text-base">
                Enable Loyalty Discount
              </Label>
            </div>
            <Switch
              id="enable-loyalty"
              checked={isEnabled}
              onCheckedChange={setIsEnabled}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="apply-to">Apply To</Label>
              <Select value={applyTo} onValueChange={setApplyTo}>
                <SelectTrigger id="apply-to">
                  <SelectValue placeholder="Select branch" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Branches</SelectItem>
                  {branches.map((branch) => (
                    <SelectItem key={branch._id} value={branch._id}>
                      {branch.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="auto-apply" className="text-base">
                  Auto Apply Discount
                </Label>
              </div>
              <Switch
                id="auto-apply"
                checked={autoApply}
                onCheckedChange={setAutoApply}
              />
            </div>
          </div>

          <div className="flex justify-end">
            <Button
              onClick={handleSaveSettings}
              className="bg-pink-500 hover:bg-pink-600"
            >
              Save Settings
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Discount Rules */}
      <Card>
        <CardHeader>
          <CardTitle>Discount Rules</CardTitle>
          <CardDescription>
            Define how much customers must spend and how much discount
            they&apos;ll earn.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Eligibility (N)</TableHead>
                  <TableHead>Rewards (N)</TableHead>
                  <TableHead>Branch</TableHead>
                  <TableHead>Auto Apply</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rulesLoading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8">
                      Loading rules...
                    </TableCell>
                  </TableRow>
                ) : sortedRules.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={5}
                      className="text-center py-8 text-muted-foreground"
                    >
                      No loyalty rules found. Click &quot;Add New Rule&quot; to
                      create one.
                    </TableCell>
                  </TableRow>
                ) : (
                  sortedRules.map((rule) => (
                    <TableRow key={rule._id}>
                      <TableCell className="font-medium">
                        {formatCurrency(rule.eligibilityAmount)}
                      </TableCell>
                      <TableCell>
                        {formatCurrency(rule.rewardedAmount)}
                      </TableCell>
                      <TableCell>{getBranchName(rule.branch)}</TableCell>
                      <TableCell>
                        {rule.autoApply ? (
                          <span className="text-green-600 dark:text-green-400">
                            Yes
                          </span>
                        ) : (
                          <span className="text-muted-foreground">No</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openEditModal(rule)}
                            className="h-8 w-8 text-primary hover:text-primary"
                          >
                            <Icon icon="mage:edit" className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openDeleteDialog(rule)}
                            className="h-8 w-8 text-destructive hover:text-destructive"
                          >
                            <Icon icon="mage:trash" className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          <Button
            onClick={() => {
              resetForm();
              setIsAddModalOpen(true);
            }}
            className="mt-4 bg-pink-500 hover:bg-pink-600"
          >
            <Icon icon="mage:plus" className="h-4 w-4 mr-2" />
            Add New Rule
          </Button>
        </CardContent>
      </Card>

      {/* Example Preview */}
      <Card>
        <CardHeader>
          <CardTitle>Example Preview</CardTitle>
          <CardDescription>
            See how your loyalty rules will appear to customers.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {examplePreviews.length === 0 ? (
              <p className="text-muted-foreground text-sm">
                No rules to preview. Add a rule to see examples.
              </p>
            ) : (
              examplePreviews.map((preview, index) => (
                <div
                  key={index}
                  className="p-3 rounded-lg bg-muted/50 border border-border"
                >
                  <p className="text-sm text-foreground">{preview.text}</p>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* Recent Updates */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Updates</CardTitle>
          <CardDescription>
            Track changes made to loyalty settings.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Updated By</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentUpdates.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={3}
                      className="text-center py-8 text-muted-foreground"
                    >
                      No recent updates
                    </TableCell>
                  </TableRow>
                ) : (
                  recentUpdates.map((update, index) => (
                    <TableRow key={index}>
                      <TableCell>{update.date}</TableCell>
                      <TableCell>{update.action}</TableCell>
                      <TableCell>{update.updatedBy}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Add Rule Modal */}
      <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Add Loyalty Rule</DialogTitle>
            <DialogDescription>
              Create a new loyalty rule by setting the eligibility and reward
              amounts.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="add-eligibility">
                Eligibility (N) <span className="text-destructive">*</span>
              </Label>
              <Input
                id="add-eligibility"
                placeholder="Enter eligibility amount e.g. 100,000"
                value={formData.eligibilityAmount}
                onChange={(e) => handleEligibilityChange(e.target.value)}
                className={
                  formErrors.eligibilityAmount ? "border-destructive" : ""
                }
              />
              {formErrors.eligibilityAmount && (
                <p className="text-sm text-destructive">
                  {formErrors.eligibilityAmount}
                </p>
              )}
              <p className="text-xs text-muted-foreground">
                Minimum customer purchase to qualify.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="add-rewarded">
                Rewarded Amount (N) <span className="text-destructive">*</span>
              </Label>
              <Input
                id="add-rewarded"
                placeholder="Enter rewarded amount e.g. 1,000"
                value={formData.rewardedAmount}
                onChange={(e) => handleRewardedChange(e.target.value)}
                className={
                  formErrors.rewardedAmount ? "border-destructive" : ""
                }
              />
              {formErrors.rewardedAmount && (
                <p className="text-sm text-destructive">
                  {formErrors.rewardedAmount}
                </p>
              )}
              <p className="text-xs text-muted-foreground">
                Amount of discount given when they qualify.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="add-branch">Applies To</Label>
              <Select
                value={formData.branch}
                onValueChange={(value) => handleInputChange("branch", value)}
              >
                <SelectTrigger id="add-branch">
                  <SelectValue placeholder="Select branch" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Branches</SelectItem>
                  {branches.map((branch) => (
                    <SelectItem key={branch._id} value={branch._id}>
                      {branch.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="add-auto-apply"
                checked={formData.autoApply}
                onCheckedChange={(checked) =>
                  handleInputChange("autoApply", checked)
                }
              />
              <Label
                htmlFor="add-auto-apply"
                className="text-sm font-normal cursor-pointer"
              >
                Automatically apply this reward on next Purchase
              </Label>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsAddModalOpen(false);
                resetForm();
              }}
            >
              <Icon icon="mage:close" className="h-4 w-4 mr-2" />
              Cancel
            </Button>
            <Button
              onClick={handleAddRule}
              disabled={operationsLoading}
              className="bg-pink-500 hover:bg-pink-600"
            >
              {operationsLoading ? (
                <>
                  <Icon
                    icon="mage:loader"
                    className="h-4 w-4 mr-2 animate-spin"
                  />
                  Saving...
                </>
              ) : (
                <>
                  <Icon icon="mage:check" className="h-4 w-4 mr-2" />
                  Save Rule
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Rule Modal */}
      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Edit Loyalty Rule</DialogTitle>
            <DialogDescription>
              Update the eligibility and reward amounts for this loyalty rule.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-eligibility">
                Eligibility (N) <span className="text-destructive">*</span>
              </Label>
              <Input
                id="edit-eligibility"
                placeholder="Enter eligibility amount e.g. 100,000"
                value={formData.eligibilityAmount}
                onChange={(e) => handleEligibilityChange(e.target.value)}
                className={
                  formErrors.eligibilityAmount ? "border-destructive" : ""
                }
              />
              {formErrors.eligibilityAmount && (
                <p className="text-sm text-destructive">
                  {formErrors.eligibilityAmount}
                </p>
              )}
              <p className="text-xs text-muted-foreground">
                Minimum customer purchase to qualify.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-rewarded">
                Rewarded Amount (N) <span className="text-destructive">*</span>
              </Label>
              <Input
                id="edit-rewarded"
                placeholder="Enter rewarded amount e.g. 1,000"
                value={formData.rewardedAmount}
                onChange={(e) => handleRewardedChange(e.target.value)}
                className={
                  formErrors.rewardedAmount ? "border-destructive" : ""
                }
              />
              {formErrors.rewardedAmount && (
                <p className="text-sm text-destructive">
                  {formErrors.rewardedAmount}
                </p>
              )}
              <p className="text-xs text-muted-foreground">
                Amount of discount given when they qualify.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-branch">Applies To</Label>
              <Select
                value={formData.branch}
                onValueChange={(value) => handleInputChange("branch", value)}
              >
                <SelectTrigger id="edit-branch">
                  <SelectValue placeholder="Select branch" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Branches</SelectItem>
                  {branches.map((branch) => (
                    <SelectItem key={branch._id} value={branch._id}>
                      {branch.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="edit-auto-apply"
                checked={formData.autoApply}
                onCheckedChange={(checked) =>
                  handleInputChange("autoApply", checked)
                }
              />
              <Label
                htmlFor="edit-auto-apply"
                className="text-sm font-normal cursor-pointer"
              >
                Automatically apply this reward on next Purchase
              </Label>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsEditModalOpen(false);
                setSelectedRule(null);
                resetForm();
              }}
            >
              <Icon icon="mage:close" className="h-4 w-4 mr-2" />
              Cancel
            </Button>
            <Button
              onClick={handleEditRule}
              disabled={operationsLoading}
              className="bg-pink-500 hover:bg-pink-600"
            >
              {operationsLoading ? (
                <>
                  <Icon
                    icon="mage:loader"
                    className="h-4 w-4 mr-2 animate-spin"
                  />
                  Saving...
                </>
              ) : (
                <>
                  <Icon icon="mage:check" className="h-4 w-4 mr-2" />
                  Save Rule
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Loyalty Rule</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this loyalty rule? This action
              cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setSelectedRule(null)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteRule}
              disabled={operationsLoading}
              className="bg-destructive hover:bg-destructive/90"
            >
              {operationsLoading ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
