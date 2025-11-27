"use client";

import { useState, useMemo } from "react";
import { Icon } from "@iconify/react";
import { format } from "date-fns";
import { useAllAttendance } from "../../hooks/useEmployeeOperations";
import {
  usePayrollsQuery,
  useCreatePayrollMutation,
  useUpdatePayrollMutation,
  useDeletePayrollMutation,
  CreatePayrollRequest,
  UpdatePayrollRequest,
  PayrollRecord,
} from "@/api/payrollApi";
import { useEmployees } from "../../hooks/useEmployees";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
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
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import { AxiosError } from "axios";

// Format currency helper
const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 0,
  }).format(amount);
};

// Format time helper
const formatTime = (timeString: string) => {
  if (!timeString) return "--:--";
  try {
    const date = new Date(timeString);
    return format(date, "hh:mm a");
  } catch {
    return timeString;
  }
};

// Get status color
const getStatusColor = (status: string) => {
  switch (status) {
    case "Early":
    case "On Time":
      return "bg-green-100/20 text-green-500 dark:bg-green-900/30 dark:text-green-400";
    case "Late":
      return "bg-red-100/20 text-red-500 dark:bg-red-900/30 dark:text-red-400";
    case "Absent":
      return "bg-muted text-muted-foreground";
    default:
      return "bg-muted text-muted-foreground";
  }
};

// Get payroll status color
const getPayrollStatusColor = (status: string) => {
  switch (status) {
    case "Sent":
      return "bg-green-100/20 text-green-500 dark:bg-green-900/30 dark:text-green-400";
    case "Pending":
      return "bg-yellow-100/20 text-yellow-500 dark:bg-yellow-900/30 dark:text-yellow-400";
    case "Failed":
      return "bg-red-100/20 text-red-500 dark:bg-red-900/30 dark:text-red-400";
    default:
      return "bg-muted text-muted-foreground";
  }
};

// Payroll Form Modal
interface PayrollFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  payroll?: PayrollRecord | null;
  employees: Array<{
    _id: string;
    firstName: string;
    lastName: string;
    email: string;
  }>;
}

function PayrollFormModal({
  isOpen,
  onClose,
  payroll,
  employees,
}: PayrollFormModalProps) {
  const isEditing = !!payroll;
  const createMutation = useCreatePayrollMutation();
  const updateMutation = useUpdatePayrollMutation();

  const [formData, setFormData] = useState({
    userId: payroll?.userId || "",
    employeeName: payroll?.employeeName || "",
    salaryAccount: payroll?.salaryAccount || "",
    bank: payroll?.bank || "",
    baseSalary: payroll?.baseSalary?.toString() || "",
    deductions: payroll?.deductions?.toString() || "0",
    bonus: payroll?.bonus?.toString() || "0",
    status: (payroll?.status as "Sent" | "Pending" | "Failed") || "Pending",
  });

  // Calculate net salary
  const netSalary = useMemo(() => {
    const base = parseFloat(formData.baseSalary) || 0;
    const bonus = parseFloat(formData.bonus) || 0;
    const deductions = parseFloat(formData.deductions) || 0;
    return base + bonus - deductions;
  }, [formData.baseSalary, formData.bonus, formData.deductions]);

  const handleEmployeeChange = (employeeId: string) => {
    const employee = employees.find((e) => e._id === employeeId);
    if (employee) {
      setFormData((prev) => ({
        ...prev,
        userId: employeeId,
        employeeName: `${employee.firstName} ${employee.lastName}`,
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      if (isEditing && payroll) {
        const updateData: UpdatePayrollRequest = {
          employeeName: formData.employeeName,
          salaryAccount: formData.salaryAccount,
          bank: formData.bank,
          baseSalary: parseFloat(formData.baseSalary),
          deductions: parseFloat(formData.deductions),
          bonus: parseFloat(formData.bonus),
          status: formData.status as "Sent" | "Pending" | "Failed",
        };
        await updateMutation.mutateAsync({
          payrollId: payroll._id,
          payrollData: updateData,
        });
        toast.success("Payroll updated successfully");
      } else {
        const createData: CreatePayrollRequest = {
          userId: formData.userId,
          employeeName: formData.employeeName,
          salaryAccount: formData.salaryAccount,
          bank: formData.bank,
          baseSalary: parseFloat(formData.baseSalary),
          deductions: parseFloat(formData.deductions),
          bonus: parseFloat(formData.bonus),
          status: formData.status as "Sent" | "Pending" | "Failed",
        };
        await createMutation.mutateAsync(createData);
        toast.success("Payroll created successfully");
      }
      onClose();
    } catch (error) {
      if (error instanceof AxiosError && error.response?.data?.message) {
        toast.error(error.response.data.message);
      } else {
        toast.error(
          isEditing ? "Failed to update payroll" : "Failed to create payroll"
        );
      }
    }
  };

  const isLoading = createMutation.isPending || updateMutation.isPending;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px] bg-card border-border">
        <DialogHeader>
          <DialogTitle className="text-foreground">
            {isEditing ? "Edit Employee Payroll" : "Add Payroll"}
          </DialogTitle>
          <DialogDescription className="text-muted-foreground">
            {isEditing
              ? "Update the payroll details below."
              : "Fill in the payroll details below."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Employee Select */}
          <div className="space-y-2">
            <Label htmlFor="employee" className="text-foreground">
              {isEditing ? "Employee" : "Select Employee"}{" "}
              <span className="text-destructive">*</span>
            </Label>
            {isEditing ? (
              <Input
                id="employee"
                value={formData.employeeName}
                disabled
                className="bg-muted border-input"
              />
            ) : (
              <Select
                value={formData.userId}
                onValueChange={handleEmployeeChange}
              >
                <SelectTrigger className="border-input bg-card">
                  <SelectValue placeholder="Choose Employee" />
                </SelectTrigger>
                <SelectContent>
                  {employees.map((employee) => (
                    <SelectItem key={employee._id} value={employee._id}>
                      {employee.firstName} {employee.lastName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {/* Bank Name */}
          <div className="space-y-2">
            <Label htmlFor="bank" className="text-foreground">
              Bank Name <span className="text-destructive">*</span>
            </Label>
            <Select
              value={formData.bank}
              onValueChange={(value) =>
                setFormData((prev) => ({ ...prev, bank: value }))
              }
            >
              <SelectTrigger className="border-input bg-card">
                <SelectValue placeholder="Select Bank" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Opay">Opay</SelectItem>
                <SelectItem value="GTBank">GTBank</SelectItem>
                <SelectItem value="First Bank">First Bank</SelectItem>
                <SelectItem value="Access Bank">Access Bank</SelectItem>
                <SelectItem value="UBA">UBA</SelectItem>
                <SelectItem value="Zenith Bank">Zenith Bank</SelectItem>
                <SelectItem value="Kuda">Kuda</SelectItem>
                <SelectItem value="Palmpay">Palmpay</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Account Number */}
          <div className="space-y-2">
            <Label htmlFor="salaryAccount" className="text-foreground">
              Account Number <span className="text-destructive">*</span>
            </Label>
            <Input
              id="salaryAccount"
              value={formData.salaryAccount}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  salaryAccount: e.target.value,
                }))
              }
              placeholder="Enter Account number"
              className="border-input bg-card"
            />
          </div>

          {/* Account Name - Read only, derived from employee */}
          <div className="space-y-2">
            <Label htmlFor="accountName" className="text-foreground">
              Account Name
            </Label>
            <Input
              id="accountName"
              value={formData.employeeName}
              disabled
              className="bg-muted border-input"
            />
          </div>

          {/* Salary */}
          <div className="space-y-2">
            <Label htmlFor="baseSalary" className="text-foreground">
              Salary <span className="text-destructive">*</span>
            </Label>
            <Input
              id="baseSalary"
              type="number"
              value={formData.baseSalary}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, baseSalary: e.target.value }))
              }
              placeholder="Enter Salary"
              className="border-input bg-card"
            />
          </div>

          {/* Bonus and Deductions */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="bonus" className="text-primary">
                Bonus*
              </Label>
              <Input
                id="bonus"
                type="number"
                value={formData.bonus}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, bonus: e.target.value }))
                }
                placeholder="Enter bonus"
                className="border-input bg-card"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="deductions" className="text-destructive">
                Deductions*
              </Label>
              <Input
                id="deductions"
                type="number"
                value={formData.deductions}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    deductions: e.target.value,
                  }))
                }
                placeholder="Enter Deductions"
                className="border-input bg-card"
              />
            </div>
          </div>

          {/* Net Salary and Status */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="netSalary" className="text-foreground">
                Net Salary*
              </Label>
              <Input
                id="netSalary"
                value={formatCurrency(netSalary)}
                disabled
                className="bg-muted border-input font-semibold"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="status" className="text-foreground">
                Status*
              </Label>
              <Select
                value={formData.status}
                onValueChange={(value) =>
                  setFormData((prev) => ({
                    ...prev,
                    status: value as "Sent" | "Pending" | "Failed",
                  }))
                }
              >
                <SelectTrigger className="border-input bg-card">
                  <SelectValue placeholder="Select Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Pending">Pending</SelectItem>
                  <SelectItem value="Sent">Sent</SelectItem>
                  <SelectItem value="Failed">Failed</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isLoading}
            >
              <Icon icon="mage:multiply" className="w-4 h-4 mr-2" />
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-primary hover:bg-primary/90"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Icon
                    icon="mage:refresh"
                    className="w-4 h-4 mr-2 animate-spin"
                  />
                  {isEditing ? "Updating..." : "Adding..."}
                </>
              ) : (
                <>
                  <Icon icon="mage:check" className="w-4 h-4 mr-2" />
                  {isEditing ? "Update" : "Add"}
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function AttendancePayrollPage() {
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [isPayrollModalOpen, setIsPayrollModalOpen] = useState(false);
  const [editingPayroll, setEditingPayroll] = useState<PayrollRecord | null>(
    null
  );
  const [deletingPayrollId, setDeletingPayrollId] = useState<string | null>(
    null
  );

  // Fetch attendance data
  const {
    attendance,
    loading: attendanceLoading,
    error: attendanceError,
  } = useAllAttendance({
    limit: 50,
  });

  // Fetch payroll data
  const {
    data: payrollData,
    isLoading: payrollLoading,
    error: payrollError,
  } = usePayrollsQuery({
    page: currentPage,
    limit: itemsPerPage,
  });

  // Fetch employees for the payroll form
  const { employees } = useEmployees();

  // Delete mutation
  const deleteMutation = useDeletePayrollMutation();

  // Handle payroll delete
  const handleDeletePayroll = async () => {
    if (!deletingPayrollId) return;

    try {
      await deleteMutation.mutateAsync(deletingPayrollId);
      toast.success("Payroll deleted successfully");
      setDeletingPayrollId(null);
    } catch (error) {
      if (error instanceof AxiosError && error.response?.data?.message) {
        toast.error(error.response.data.message);
      } else {
        toast.error("Failed to delete payroll");
      }
    }
  };

  // Open edit modal
  const handleEditPayroll = (payroll: PayrollRecord) => {
    setEditingPayroll(payroll);
    setIsPayrollModalOpen(true);
  };

  // Close modal and reset editing state
  const handleCloseModal = () => {
    setIsPayrollModalOpen(false);
    setEditingPayroll(null);
  };

  const payrolls = payrollData?.payrolls || [];
  const pagination = payrollData?.pagination;

  return (
    <div className="p-6 space-y-6 bg-background min-h-screen">
      {/* Recent Staff Attendance Section */}
      <Card className="border-border bg-card">
        <CardHeader className="pb-4">
          <CardTitle className="text-lg font-semibold text-foreground">
            Recent Staff Attendance
          </CardTitle>
        </CardHeader>
        <CardContent>
          {attendanceLoading ? (
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between p-4 border border-border rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <Skeleton className="w-10 h-10 rounded-full" />
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-32" />
                      <Skeleton className="h-3 w-24" />
                    </div>
                  </div>
                  <Skeleton className="h-6 w-16" />
                  <Skeleton className="h-4 w-20" />
                </div>
              ))}
            </div>
          ) : attendanceError ? (
            <div className="text-center py-8 text-destructive">
              <Icon
                icon="mage:exclamation-circle"
                className="w-12 h-12 mx-auto mb-2"
              />
              <p>{attendanceError.error}</p>
            </div>
          ) : attendance.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Icon icon="mage:users" className="w-12 h-12 mx-auto mb-2" />
              <p>No attendance records found</p>
            </div>
          ) : (
            <ScrollArea className="h-[400px]">
              <div className="space-y-3">
                {attendance.map((record) => (
                  <div
                    key={record._id}
                    className="flex items-center justify-between p-4 border border-border rounded-lg hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <Avatar className="w-10 h-10">
                        <AvatarImage src="" />
                        <AvatarFallback className="bg-primary/10 text-primary">
                          {record.user?.firstName?.[0] || "U"}
                          {record.user?.lastName?.[0] || ""}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium text-foreground">
                          {record.user?.name ||
                            `${record.user?.firstName || ""} ${
                              record.user?.lastName || ""
                            }`.trim() ||
                            "Unknown User"}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {record.user?.staffId || "No Branch"}
                        </p>
                      </div>
                    </div>
                    <Badge className={getStatusColor(record.status)}>
                      {record.status === "On Time" ? "Early" : record.status}
                    </Badge>
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Icon icon="mage:clock" className="w-4 h-4" />
                      <span className="text-sm">
                        {formatTime(record.clockInTime)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>

      {/* Payroll Section */}
      <Card className="border-border bg-card">
        <CardHeader className="flex flex-row items-center justify-between pb-4">
          <CardTitle className="text-lg font-semibold text-foreground">
            Payroll
          </CardTitle>
          <div className="flex items-center gap-4">
            <Button
              onClick={() => setIsPayrollModalOpen(true)}
              className="bg-primary hover:bg-primary/90 text-primary-foreground"
            >
              <Icon icon="mage:plus" className="w-4 h-4 mr-2" />
              Add Payroll
            </Button>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Showing</span>
              <Select
                value={itemsPerPage.toString()}
                onValueChange={(value) => setItemsPerPage(parseInt(value))}
              >
                <SelectTrigger className="w-20 border-input bg-card">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="5">5</SelectItem>
                  <SelectItem value="10">10</SelectItem>
                  <SelectItem value="20">20</SelectItem>
                  <SelectItem value="50">50</SelectItem>
                </SelectContent>
              </Select>
              <span className="text-sm text-muted-foreground">per page</span>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {payrollLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-10 w-full" />
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : payrollError ? (
            <div className="text-center py-8 text-destructive">
              <Icon
                icon="mage:exclamation-circle"
                className="w-12 h-12 mx-auto mb-2"
              />
              <p>Failed to load payroll data</p>
            </div>
          ) : payrolls.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Icon icon="mage:file-2" className="w-12 h-12 mx-auto mb-2" />
              <p>No payroll records found</p>
              <Button
                onClick={() => setIsPayrollModalOpen(true)}
                variant="outline"
                className="mt-4"
              >
                <Icon icon="mage:plus" className="w-4 h-4 mr-2" />
                Add First Payroll
              </Button>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-border hover:bg-transparent">
                      <TableHead className="text-muted-foreground font-medium">
                        S/N
                      </TableHead>
                      <TableHead className="text-muted-foreground font-medium">
                        Employee
                      </TableHead>
                      <TableHead className="text-muted-foreground font-medium">
                        Salary Account
                      </TableHead>
                      <TableHead className="text-muted-foreground font-medium">
                        Bank
                      </TableHead>
                      <TableHead className="text-muted-foreground font-medium">
                        Base Salary
                      </TableHead>
                      <TableHead className="text-muted-foreground font-medium">
                        Deductions
                      </TableHead>
                      <TableHead className="text-muted-foreground font-medium">
                        Bonus
                      </TableHead>
                      <TableHead className="text-muted-foreground font-medium">
                        Net Salary
                      </TableHead>
                      <TableHead className="text-muted-foreground font-medium">
                        Status
                      </TableHead>
                      <TableHead className="text-muted-foreground font-medium">
                        Actions
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {payrolls.map((payroll, index) => (
                      <TableRow
                        key={payroll._id}
                        className="border-border hover:bg-muted/50"
                      >
                        <TableCell className="text-foreground">
                          {(currentPage - 1) * itemsPerPage + index + 1}
                        </TableCell>
                        <TableCell className="text-foreground font-medium">
                          {payroll.employeeName}
                        </TableCell>
                        <TableCell className="text-foreground">
                          {payroll.salaryAccount}
                        </TableCell>
                        <TableCell className="text-foreground">
                          {payroll.bank}
                        </TableCell>
                        <TableCell className="text-foreground">
                          {formatCurrency(payroll.baseSalary)}
                        </TableCell>
                        <TableCell className="text-destructive">
                          {formatCurrency(payroll.deductions)}
                        </TableCell>
                        <TableCell className="text-primary">
                          {formatCurrency(payroll.bonus)}
                        </TableCell>
                        <TableCell className="text-foreground font-semibold">
                          {formatCurrency(payroll.netSalary)}
                        </TableCell>
                        <TableCell>
                          <Badge
                            className={getPayrollStatusColor(payroll.status)}
                          >
                            {payroll.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleEditPayroll(payroll)}
                              className="hover:bg-primary/10 text-primary"
                            >
                              <Icon icon="mage:edit" className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setDeletingPayrollId(payroll._id)}
                              className="hover:bg-destructive/10 text-destructive"
                            >
                              <Icon icon="mage:trash" className="w-4 h-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              {pagination && pagination.total_pages > 1 && (
                <div className="flex items-center justify-between mt-4 pt-4 border-t border-border">
                  <p className="text-sm text-muted-foreground">
                    Showing {(currentPage - 1) * itemsPerPage + 1} to{" "}
                    {Math.min(
                      currentPage * itemsPerPage,
                      pagination.total_items
                    )}{" "}
                    of {pagination.total_items} entries
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setCurrentPage((prev) => Math.max(prev - 1, 1))
                      }
                      disabled={currentPage === 1}
                      className="border-border"
                    >
                      <Icon icon="mage:chevron-left" className="w-4 h-4" />
                    </Button>
                    {[...Array(pagination.total_pages)].map((_, i) => (
                      <Button
                        key={i}
                        variant={currentPage === i + 1 ? "default" : "outline"}
                        size="sm"
                        onClick={() => setCurrentPage(i + 1)}
                        className={
                          currentPage === i + 1
                            ? "bg-primary text-primary-foreground"
                            : "border-border"
                        }
                      >
                        {i + 1}
                      </Button>
                    ))}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setCurrentPage((prev) =>
                          Math.min(prev + 1, pagination.total_pages)
                        )
                      }
                      disabled={currentPage === pagination.total_pages}
                      className="border-border"
                    >
                      <Icon icon="mage:chevron-right" className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Payroll Form Modal */}
      <PayrollFormModal
        isOpen={isPayrollModalOpen}
        onClose={handleCloseModal}
        payroll={editingPayroll}
        employees={employees}
      />

      {/* Delete Confirmation Dialog */}
      <AlertDialog
        open={!!deletingPayrollId}
        onOpenChange={() => setDeletingPayrollId(null)}
      >
        <AlertDialogContent className="bg-card border-border">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-foreground">
              Delete Payroll
            </AlertDialogTitle>
            <AlertDialogDescription className="text-muted-foreground">
              Are you sure you want to delete this payroll record? This action
              cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-border">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeletePayroll}
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? (
                <>
                  <Icon
                    icon="mage:refresh"
                    className="w-4 h-4 mr-2 animate-spin"
                  />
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
}
