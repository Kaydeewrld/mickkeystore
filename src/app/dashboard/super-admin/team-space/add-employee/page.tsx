"use client";

import React, { useState, useEffect } from "react";
import {
  Calendar as CalendarIcon,
  User,
  Briefcase,
  Key,
  Loader2,
  CameraIcon,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { useQuery, useMutation } from "@tanstack/react-query";
import ProtectedRoute from "../../../../../components/ProtectedRoute";
import { branchesApi, Branch } from "../../../../../api/branchesApi";
import {
  employeesApi,
  Employee,
  CreateEmployeeRequest,
  UpdateEmployeeRequest,
} from "../../../../../api/employeesApi";
import { Input } from "@/components/ui/input";
import { AxiosError } from "axios";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface EmployeeFormData {
  // Personal Info
  firstName: string;
  lastName: string;
  phoneNumber: string;
  emailAddress: string;
  dateOfBirth: string;
  maritalStatus: string;
  gender: string;
  nationality: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  // Job Info
  staffId: string;
  username: string;
  workType: string;
  department: string;
  jobTitle: string;
  expectedWorkingDays: string[];
  resumptionDate: string;
  branchLocation: string;
  // Account Access
  systemRole: string;
}

type TabType = "personal" | "job" | "account";

const AddNewEmployee = () => {
  const [activeTab, setActiveTab] = useState<TabType>("personal");
  const router = useRouter();
  const searchParams = useSearchParams();
  const employeeId = searchParams.get("edit");
  const isEditMode = !!employeeId;

  // Initialize react-hook-form
  const form = useForm<EmployeeFormData>({
    defaultValues: {
      firstName: "",
      lastName: "",
      phoneNumber: "",
      emailAddress: "",
      dateOfBirth: "",
      maritalStatus: "",
      gender: "",
      nationality: "",
      address: "",
      city: "",
      state: "",
      zipCode: "",
      staffId: "",
      username: "",
      workType: "",
      department: "",
      jobTitle: "",
      expectedWorkingDays: [],
      resumptionDate: "",
      branchLocation: "",
      systemRole: "",
    },
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
    reset,
  } = form;
  const formValues = watch();

  // Fetch branches using useQuery
  const {
    data: branches = [],
    isLoading: branchesLoading,
    isError: branchesError,
  } = useQuery({
    queryKey: ["branches"],
    queryFn: async (): Promise<Branch[]> => {
      const response = await branchesApi.getBranches();
      return response.data?.branches ?? [];
    },
  });

  // Fetch employee data if in edit mode using useQuery
  const {
    data: employee,
    isLoading: employeeLoading,
    isError: employeeError,
  } = useQuery<Employee | null>({
    queryKey: ["employee", employeeId],
    queryFn: async () => {
      if (!employeeId) return null;
      const response = await employeesApi.getEmployeeById(employeeId);
      return response.data.data || response.data.user || null;
    },
    enabled: isEditMode && !!employeeId,
  });

  // Populate form when employee data is loaded (edit mode)
  useEffect(() => {
    if (employee && isEditMode) {
      reset({
        firstName: employee.firstName || "",
        lastName: employee.lastName || "",
        phoneNumber: employee.phoneNumber || "",
        emailAddress: employee.email || "",
        dateOfBirth: employee.dateOfBirth || "",
        maritalStatus: employee.maritalStatus || "",
        gender: employee.gender || "",
        nationality: employee.nationality || "",
        address: employee.address || "",
        city: employee.city || "",
        state: employee.state || "",
        zipCode: employee.zipCode || "",
        staffId: employee.staffId || "",
        username: employee.name || "",
        workType: employee.workMode || "",
        department: employee.department || "",
        jobTitle: employee.jobTitle || "",
        expectedWorkingDays: employee.expectedWorkingDays || [],
        resumptionDate: employee.resumptionDate || "",
        branchLocation: employee.branchId || "",
        systemRole: employee.role || "",
      });
    }
  }, [employee, isEditMode, reset]);

  // Create employee mutation
  const createEmployeeMutation = useMutation({
    mutationFn: async (data: CreateEmployeeRequest) => {
      return await employeesApi.createEmployee(data);
    },
    onSuccess: () => {
      toast.success("Employee created successfully!");
      router.push("/dashboard/super-admin/team-space");
    },
    onError: (error: AxiosError<{ message?: string }>) => {
      toast.error(
        error?.response?.data?.message || "Failed to create employee"
      );
    },
  });

  // Update employee mutation
  const updateEmployeeMutation = useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string;
      data: UpdateEmployeeRequest;
    }) => {
      return await employeesApi.updateEmployee(id, data);
    },
    onSuccess: () => {
      toast.success("Employee updated successfully!");
      router.push("/dashboard/super-admin/team-space");
    },
    onError: (error: AxiosError<{ message?: string }>) => {
      toast.error(
        error?.response?.data?.message || "Failed to update employee"
      );
    },
  });

  // Form submission handler
  const onSubmit = (data: EmployeeFormData) => {
    // Prepare data for API
    const employeeData = {
      firstName: data.firstName,
      lastName: data.lastName,
      name: `${data.firstName} ${data.lastName}`,
      staffId: data.staffId,
      email: data.emailAddress,
      phoneNumber: data.phoneNumber,
      dateOfBirth: data.dateOfBirth,
      maritalStatus: data.maritalStatus as "single" | "married",
      gender: data.gender as "Male" | "Female" | "Other",
      nationality: data.nationality,
      address: data.address,
      city: data.city,
      state: data.state,
      zipCode: data.zipCode,
      department: data.department,
      role: data.systemRole as
        | "Super Admin"
        | "Admin"
        | "Staff"
        | "Manager"
        | "HR"
        | "Finance",
      jobTitle: data.jobTitle,
      status: "Active" as "Active" | "Inactive" | "Suspended",
      workMode: data.workType as "Office" | "Remote" | "Hybrid",
      resumptionDate: data.resumptionDate,
      expectedWorkingDays: data.expectedWorkingDays,
      branchId: data.branchLocation,
    };

    if (isEditMode && employeeId) {
      updateEmployeeMutation.mutate({ id: employeeId, data: employeeData });
    } else {
      createEmployeeMutation.mutate(employeeData);
    }
  };

  const handleNext = () => {
    if (activeTab === "personal") {
      setActiveTab("job");
    } else if (activeTab === "job") {
      setActiveTab("account");
    }
  };

  const handleCancel = () => {
    router.push("/dashboard/super-admin/team-space");
  };

  const toggleWorkingDay = (day: string) => {
    const currentDays = formValues.expectedWorkingDays || [];
    if (currentDays.includes(day)) {
      setValue(
        "expectedWorkingDays",
        currentDays.filter((d) => d !== day)
      );
    } else {
      setValue("expectedWorkingDays", [...currentDays, day]);
    }
  };

  // Personal Information Tab
  const PersonalInfoTab = () => (
    <div className="space-y-6">
      {/* Profile Picture Upload */}
      <div className="flex justify-start mb-8">
        <div className="w-25 h-25 border bg-[#A2A1A80D] flex items-center justify-center border-[#A2A1A8]/20 rounded-[10px]">
          <CameraIcon className="w-8 h-8 text-black" />
        </div>
      </div>

      {/* Name Fields */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <Input
            placeholder="First Name"
            {...register("firstName", { required: "First name is required" })}
          />
          {errors.firstName && (
            <p className="text-xs text-red-500">{errors.firstName.message}</p>
          )}
        </div>
        <div className="space-y-2">
          <Input
            placeholder="Last Name"
            {...register("lastName", { required: "Last name is required" })}
          />
          {errors.lastName && (
            <p className="text-xs text-red-500">{errors.lastName.message}</p>
          )}
        </div>
      </div>

      {/* Contact Fields */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <Input
            type="tel"
            placeholder="Phone Number"
            {...register("phoneNumber", {
              required: "Phone number is required",
            })}
          />
          {errors.phoneNumber && (
            <p className="text-xs text-red-500">{errors.phoneNumber.message}</p>
          )}
        </div>
        <div className="space-y-2">
          <Input
            type="email"
            placeholder="Email Address"
            {...register("emailAddress", { required: "Email is required" })}
          />
          {errors.emailAddress && (
            <p className="text-xs text-red-500">
              {errors.emailAddress.message}
            </p>
          )}
        </div>
      </div>

      {/* Personal Details */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="relative space-y-2">
          <Input
            type="date"
            placeholder="Date of Birth"
            {...register("dateOfBirth")}
          />
        </div>
        <div className="space-y-2">
          <Select
            value={formValues.maritalStatus}
            onValueChange={(value) => setValue("maritalStatus", value)}
          >
            <SelectTrigger className="w-full lg:!h-14">
              <SelectValue placeholder="Marital Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="single">Single</SelectItem>
              <SelectItem value="married">Married</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <Select
            value={formValues.gender}
            onValueChange={(value) => setValue("gender", value)}
          >
            <SelectTrigger className="w-full lg:!h-14">
              <SelectValue placeholder="Gender" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Male">Male</SelectItem>
              <SelectItem value="Female">Female</SelectItem>
              <SelectItem value="Other">Other</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Select
            value={formValues.nationality}
            onValueChange={(value) => setValue("nationality", value)}
          >
            <SelectTrigger className="w-full lg:!h-14">
              <SelectValue placeholder="Nationality" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Nigeria">Nigeria</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Address */}
      <div className="space-y-2">
        <Input placeholder="Address" {...register("address")} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="space-y-2">
          <Select
            value={formValues.city}
            onValueChange={(value) => setValue("city", value)}
          >
            <SelectTrigger className="w-full lg:!h-14">
              <SelectValue placeholder="City" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Lagos">Lagos</SelectItem>
              <SelectItem value="Abuja">Abuja</SelectItem>
              <SelectItem value="Port Harcourt">Port Harcourt</SelectItem>
              <SelectItem value="Kano">Kano</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Select
            value={formValues.state}
            onValueChange={(value) => setValue("state", value)}
          >
            <SelectTrigger className="w-full lg:!h-14">
              <SelectValue placeholder="State" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Lagos">Lagos</SelectItem>
              <SelectItem value="FCT">FCT</SelectItem>
              <SelectItem value="Rivers">Rivers</SelectItem>
              <SelectItem value="Kano">Kano</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Input placeholder="ZIP Code" {...register("zipCode")} />
        </div>
      </div>
    </div>
  );

  // Job Information Tab
  const JobInfoTab = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <Input
            placeholder="Staff ID"
            {...register("staffId", { required: "Staff ID is required" })}
          />
          {errors.staffId && (
            <p className="text-xs text-red-500">{errors.staffId.message}</p>
          )}
        </div>
        <div className="space-y-2">
          <Input
            placeholder="Username (First name of staff)"
            {...register("username")}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <Select
            value={formValues.workType}
            onValueChange={(value) => setValue("workType", value)}
          >
            <SelectTrigger className="w-full lg:!h-14">
              <SelectValue placeholder="Work Mode" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Office">Office</SelectItem>
              <SelectItem value="Remote">Remote</SelectItem>
              <SelectItem value="Hybrid">Hybrid</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Input
            type="email"
            placeholder="Email Address"
            value={formValues.emailAddress}
            disabled
            className="bg-gray-50"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <Select
            value={formValues.department}
            onValueChange={(value) => setValue("department", value)}
          >
            <SelectTrigger className="w-full lg:!h-14">
              <SelectValue placeholder="Department" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="IT">IT</SelectItem>
              <SelectItem value="Accountant">Accountant</SelectItem>
              <SelectItem value="Front desk officer">
                Front desk officer
              </SelectItem>
              <SelectItem value="Online sales">Online sales</SelectItem>
              <SelectItem value="Engineer">Engineer</SelectItem>
              <SelectItem value="Office assistant">Office assistant</SelectItem>
              <SelectItem value="Sales">Sales</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Input placeholder="Job Title" {...register("jobTitle")} />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700 mb-3">
            Expected Working Days
          </label>
          <div className="grid grid-cols-2 gap-3">
            {[
              "Monday",
              "Tuesday",
              "Wednesday",
              "Thursday",
              "Friday",
              "Saturday",
              "Sunday",
            ].map((day) => (
              <label
                key={day}
                className="flex items-center space-x-2 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={formValues.expectedWorkingDays?.includes(day)}
                  onChange={() => toggleWorkingDay(day)}
                  className="w-4 h-4 text-[#E866B7] border-gray-300 rounded focus:ring-[#E866B7] focus:ring-2"
                />
                <span className="text-sm text-gray-700">{day}</span>
              </label>
            ))}
          </div>
        </div>
        <div className="relative space-y-2">
          <Input
            type="date"
            placeholder="Resumption Date"
            {...register("resumptionDate")}
          />
          <CalendarIcon className="absolute right-3 top-3 h-5 w-5 text-[#FBB906] pointer-events-none" />
        </div>
      </div>

      <div className="space-y-2">
        <label className="block text-sm font-medium text-gray-700">
          Branch Location
        </label>
        <Select
          value={formValues.branchLocation}
          onValueChange={(value) => setValue("branchLocation", value)}
          disabled={branchesLoading}
        >
          <SelectTrigger className="w-full lg:!h-14">
            <SelectValue
              placeholder={
                branchesLoading
                  ? "Loading branches..."
                  : "Select Branch Location"
              }
            />
          </SelectTrigger>
          <SelectContent>
            {branches.map((branch) => (
              <SelectItem key={branch._id} value={branch._id}>
                {branch.name} - {branch.city}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {branchesError && (
          <p className="text-xs text-red-500">Failed to load branches</p>
        )}
      </div>
    </div>
  );

  // Account Access Tab
  const AccountAccessTab = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <Input
            type="email"
            placeholder="Email Address"
            value={formValues.emailAddress}
            disabled
            className="bg-gray-50"
          />
        </div>
        <div className="space-y-2">
          <Input
            placeholder="Staff ID"
            value={formValues.staffId}
            disabled
            className="bg-gray-50"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Select
          value={formValues.systemRole}
          onValueChange={(value) => setValue("systemRole", value)}
        >
          <SelectTrigger className="w-full lg:!h-14">
            <SelectValue placeholder="Select system role" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="Super Admin">Super Admin</SelectItem>
            <SelectItem value="Admin">Admin</SelectItem>
            <SelectItem value="Staff">Staff</SelectItem>
            <SelectItem value="Manager">Manager</SelectItem>
            <SelectItem value="HR">HR</SelectItem>
            <SelectItem value="Finance">Finance</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );

  // Show loading state when fetching employee data in edit mode
  if (isEditMode && employeeLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#E866B7] mx-auto mb-4" />
          <p className="text-gray-600">Loading employee data...</p>
        </div>
      </div>
    );
  }

  // Show error state if employee fetch failed
  if (isEditMode && employeeError) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center text-red-500">
          <p>Error loading employee data</p>
          <Button
            onClick={() => router.push("/dashboard/super-admin/team-space")}
            className="mt-4"
          >
            Back to Employee List
          </Button>
        </div>
      </div>
    );
  }

  const isSubmitting =
    createEmployeeMutation.isPending || updateEmployeeMutation.isPending;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-gray-900 mb-2">
          {isEditMode ? "Edit Employee" : "Add New Employee"}
        </h1>
        <div className="flex items-center text-sm text-gray-500">
          <span>All Employee</span>
          <span className="mx-2">{">"}</span>
          <span>{isEditMode ? "Edit Employee" : "Add New Employee"}</span>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="bg-white rounded-lg shadow-sm">
        <div className="flex border-b border-gray-200">
          <button
            type="button"
            onClick={() => setActiveTab("personal")}
            className={`flex items-center px-6 py-4 text-sm font-medium border-b-2 ${
              activeTab === "personal"
                ? "border-[#FBB906] text-[#FBB906]"
                : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
            }`}
          >
            <User className="w-5 h-5 mr-2" />
            Personal Information
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("job")}
            className={`flex items-center px-6 py-4 text-sm font-medium border-b-2 ${
              activeTab === "job"
                ? "border-[#FBB906] text-[#FBB906]"
                : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
            }`}
          >
            <Briefcase className="w-5 h-5 mr-2" />
            Job Information
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("account")}
            className={`flex items-center px-6 py-4 text-sm font-medium border-b-2 ${
              activeTab === "account"
                ? "border-[#FBB906] text-[#FBB906]"
                : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
            }`}
          >
            <Key className="w-5 h-5 mr-2" />
            Account Access
          </button>
        </div>

        {/* Tab Content */}
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="p-6">
            {activeTab === "personal" && <PersonalInfoTab />}
            {activeTab === "job" && <JobInfoTab />}
            {activeTab === "account" && <AccountAccessTab />}
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end space-x-4 p-6 bg-gray-50 rounded-b-lg">
            <Button
              type="button"
              variant="outline"
              onClick={handleCancel}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            {activeTab !== "account" ? (
              <Button
                type="button"
                onClick={handleNext}
                disabled={isSubmitting}
                className="bg-[#E866B7] hover:bg-pink-600"
              >
                Next
              </Button>
            ) : (
              <Button
                type="submit"
                disabled={isSubmitting}
                className="bg-[#E866B7] hover:bg-pink-600"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    {isEditMode ? "Updating..." : "Creating..."}
                  </>
                ) : isEditMode ? (
                  "Update Employee"
                ) : (
                  "Add Employee"
                )}
              </Button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};

const AddEmployeePage = () => {
  return (
    <ProtectedRoute requiredRoles={["Super Admin", "Admin"]}>
      <AddNewEmployee />
    </ProtectedRoute>
  );
};

export default AddEmployeePage;
