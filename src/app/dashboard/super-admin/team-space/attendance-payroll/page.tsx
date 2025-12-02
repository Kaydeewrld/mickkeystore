"use client";

import { useState, useMemo } from "react";
import { Icon } from "@iconify/react";
import { format } from "date-fns";
import { useAllAttendance } from "../../hooks/useEmployeeOperations";
import { useStaffAccountDetails } from "../../hooks/useEmployees";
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
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";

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

export default function AttendancePayrollPage() {
  const [itemsPerPage, setItemsPerPage] = useState(20);
  const [currentPage, setCurrentPage] = useState(1);
  const [accountNumberSearch, setAccountNumberSearch] = useState("");
  const [accountNameSearch, setAccountNameSearch] = useState("");

  // Fetch attendance data
  const {
    attendance,
    loading: attendanceLoading,
    error: attendanceError,
  } = useAllAttendance({
    limit: 50,
  });

  // Fetch staff account details
  const {
    accountDetails,
    loading: accountDetailsLoading,
    error: accountDetailsError,
    pagination,
  } = useStaffAccountDetails({
    page: currentPage,
    limit: itemsPerPage,
    account_number: accountNumberSearch || undefined,
    account_name: accountNameSearch || undefined,
  });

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
                          {record.userId?.firstName?.[0] || "U"}
                          {record.userId?.lastName?.[0] || ""}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="Idfont-medium text-foreground">
                          {record.userId?.name ||
                            `${record.userId?.firstName || ""} ${
                              record.userId?.lastName || ""
                            }`.trim() ||
                            "Unknown User"}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {record.userId?.staffId || "No Branch"}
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

      {/* Staff Account Details Section */}
      <Card className="border-border bg-card">
        <CardHeader className="flex flex-row items-center justify-between pb-4">
          <CardTitle className="text-lg font-semibold text-foreground">
            Staff Account Details
          </CardTitle>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Showing</span>
              <Select
                value={itemsPerPage.toString()}
                onValueChange={(value) => {
                  setItemsPerPage(parseInt(value));
                  setCurrentPage(1);
                }}
              >
                <SelectTrigger className="w-20 border-input bg-card">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="10">10</SelectItem>
                  <SelectItem value="20">20</SelectItem>
                  <SelectItem value="50">50</SelectItem>
                  <SelectItem value="100">100</SelectItem>
                </SelectContent>
              </Select>
              <span className="text-sm text-muted-foreground">per page</span>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* Search Filters */}
          <div className="flex gap-4 mb-4">
            <div className="flex-1">
              <Label htmlFor="accountNumber" className="text-foreground mb-2">
                Search by Account Number
              </Label>
              <Input
                id="accountNumber"
                value={accountNumberSearch}
                onChange={(e) => {
                  setAccountNumberSearch(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Enter account number"
                className="border-input bg-card"
              />
            </div>
            <div className="flex-1">
              <Label htmlFor="accountName" className="text-foreground mb-2">
                Search by Account Name
              </Label>
              <Input
                id="accountName"
                value={accountNameSearch}
                onChange={(e) => {
                  setAccountNameSearch(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Enter account name"
                className="border-input bg-card"
              />
            </div>
          </div>

          {accountDetailsLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-10 w-full" />
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : accountDetailsError ? (
            <div className="text-center py-8 text-destructive">
              <Icon
                icon="mage:exclamation-circle"
                className="w-12 h-12 mx-auto mb-2"
              />
              <p>{accountDetailsError}</p>
            </div>
          ) : accountDetails.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Icon icon="mage:file-2" className="w-12 h-12 mx-auto mb-2" />
              <p>No staff account details found</p>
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
                        Employee Name
                      </TableHead>
                      <TableHead className="text-muted-foreground font-medium">
                        Email
                      </TableHead>
                      <TableHead className="text-muted-foreground font-medium">
                        Role
                      </TableHead>
                      <TableHead className="text-muted-foreground font-medium">
                        Bank Name
                      </TableHead>
                      <TableHead className="text-muted-foreground font-medium">
                        Account Number
                      </TableHead>
                      <TableHead className="text-muted-foreground font-medium">
                        Account Name
                      </TableHead>
                      <TableHead className="text-muted-foreground font-medium">
                        Created At
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {accountDetails.map((account, index) => (
                      <TableRow
                        key={account._id}
                        className="border-border hover:bg-muted/50"
                      >
                        <TableCell className="text-foreground">
                          {(currentPage - 1) * itemsPerPage + index + 1}
                        </TableCell>
                        <TableCell className="text-foreground font-medium">
                          {account.user?.name || "N/A"}
                        </TableCell>
                        <TableCell className="text-foreground">
                          {account.user?.email || "N/A"}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="border-border">
                            {account.user?.role || "N/A"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-foreground">
                          {account.bank_name || "N/A"}
                        </TableCell>
                        <TableCell className="text-foreground font-mono">
                          {account.account_number || "N/A"}
                        </TableCell>
                        <TableCell className="text-foreground">
                          {account.account_name || "N/A"}
                        </TableCell>
                        <TableCell className="text-muted-foreground text-sm">
                          {format(new Date(account.createdAt), "MMM dd, yyyy")}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              {pagination && pagination.totalPages > 1 && (
                <div className="flex items-center justify-between mt-4 pt-4 border-t border-border">
                  <p className="text-sm text-muted-foreground">
                    Showing {(currentPage - 1) * itemsPerPage + 1} to{" "}
                    {Math.min(currentPage * itemsPerPage, pagination.total)} of{" "}
                    {pagination.total} entries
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
                    {[...Array(pagination.totalPages)].map((_, i) => (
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
                          Math.min(prev + 1, pagination.totalPages)
                        )
                      }
                      disabled={currentPage === pagination.totalPages}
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
    </div>
  );
}
