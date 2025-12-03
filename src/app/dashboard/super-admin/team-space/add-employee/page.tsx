"use client";

import React, { useState, useEffect, Suspense } from "react";
import { Icon } from "@iconify/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm, Controller, useWatch } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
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
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";
import { Loader2 } from "lucide-react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

const employeeSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  phoneNumber: z.string().min(1, "Phone number is required"),
  emailAddress: z.string().email("Valid email is required"),
  dateOfBirth: z.string().min(1, "Date of birth is required"),
  maritalStatus: z.string().min(1, "Marital status is required"),
  gender: z.string().min(1, "Gender is required"),
  nationality: z.string().min(1, "Nationality is required"),
  address: z.string().min(1, "Address is required"),
  city: z.string().min(1, "City is required"),
  state: z.string().min(1, "State is required"),
  zipCode: z.string().min(1, "ZIP code is required"),
  staffId: z.string().min(1, "Staff ID is required"),
  username: z.string().min(1, "Username is required"),
  workType: z.string().min(1, "Work mode is required"),
  department: z.string().min(1, "Department is required"),
  jobTitle: z.string().min(1, "Job title is required"),
  expectedWorkingDays: z
    .array(z.string().min(1))
    .min(1, "Select at least one working day"),
  resumptionDate: z.string().min(1, "Start date is required"),
  branchLocation: z.string().min(1, "Branch location is required"),
  systemRole: z.string().min(1, "System role is required"),
});

type EmployeeFormData = z.infer<typeof employeeSchema>;

const generateStaffId = (): string => {
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const numbers = "0123456789";
  const chars = letters + numbers;
  let id = "";
  let hasLetter = false;
  let hasNumber = false;

  while (id.length < 6) {
    const char = chars[Math.floor(Math.random() * chars.length)];
    if (letters.includes(char)) hasLetter = true;
    if (numbers.includes(char)) hasNumber = true;
    id += char;
  }

  if (!hasLetter || !hasNumber) {
    return generateStaffId();
  }

  return id;
};

type TabType = "personal" | "job" | "account";

// Tab Content Components - Defined outside to prevent recreation
interface TabContentProps {
  control: ReturnType<typeof useForm<EmployeeFormData>>["control"];
  errors: ReturnType<typeof useForm<EmployeeFormData>>["formState"]["errors"];
  setValue: ReturnType<typeof useForm<EmployeeFormData>>["setValue"];
  maritalStatus: string;
  gender: string;
  nationality: string;
  city: string;
  state: string;
  resumptionDate: string;
  workType: string;
  emailAddress: string;
  department: string;
  expectedWorkingDays: string[];
  branchLocation: string;
  staffId: string;
  systemRole: string;
  branches: Branch[];
  branchesLoading: boolean;
  branchesError: boolean;
  toggleWorkingDay: (day: string) => void;
}

const PersonalInfoTab = ({
  control,
  errors,
  setValue,
  maritalStatus,
  gender,
  nationality,
  city,
  state,
}: TabContentProps) => (
  <div className="space-y-6">
    {/* Profile Picture Upload */}
    <div className="flex justify-start mb-8">
      <div className="w-25 h-25 border bg-muted flex items-center justify-center border-border rounded-[10px]">
        <Icon icon="mage:camera" className="w-8 h-8 text-foreground" />
      </div>
    </div>

    {/* Name Fields */}
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div className="space-y-2">
        <label
          htmlFor="firstName"
          className="block text-sm font-medium text-foreground"
        >
          First Name
        </label>
        <Controller
          name="firstName"
          control={control}
          rules={{ required: "First name is required" }}
          render={({ field }) => (
            <Input id="firstName" placeholder="First Name" {...field} />
          )}
        />
        {errors.firstName && (
          <p className="text-xs text-destructive">{errors.firstName.message}</p>
        )}
      </div>
      <div className="space-y-2">
        <label
          htmlFor="lastName"
          className="block text-sm font-medium text-foreground"
        >
          Last Name
        </label>
        <Controller
          name="lastName"
          control={control}
          rules={{ required: "Last name is required" }}
          render={({ field }) => (
            <Input id="lastName" placeholder="Last Name" {...field} />
          )}
        />
        {errors.lastName && (
          <p className="text-xs text-destructive">{errors.lastName.message}</p>
        )}
      </div>
    </div>

    {/* Contact Fields */}
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div className="space-y-2">
        <label
          htmlFor="phoneNumber"
          className="block text-sm font-medium text-foreground"
        >
          Phone Number
        </label>
        <Controller
          name="phoneNumber"
          control={control}
          rules={{ required: "Phone number is required" }}
          render={({ field }) => (
            <Input
              id="phoneNumber"
              type="tel"
              placeholder="Phone Number"
              {...field}
            />
          )}
        />
        {errors.phoneNumber && (
          <p className="text-xs text-destructive">
            {errors.phoneNumber.message}
          </p>
        )}
      </div>
      <div className="space-y-2">
        <label
          htmlFor="emailAddress"
          className="block text-sm font-medium text-foreground"
        >
          Email Address
        </label>
        <Controller
          name="emailAddress"
          control={control}
          rules={{ required: "Email is required" }}
          render={({ field }) => (
            <Input
              id="emailAddress"
              type="email"
              placeholder="Email Address"
              {...field}
            />
          )}
        />
        {errors.emailAddress && (
          <p className="text-xs text-destructive">
            {errors.emailAddress.message}
          </p>
        )}
      </div>
    </div>

    {/* Personal Details */}
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div className="relative space-y-2">
        <label
          htmlFor="dateOfBirth"
          className="block text-sm font-medium text-foreground"
        >
          Date of Birth
        </label>
        <Controller
          name="dateOfBirth"
          control={control}
          rules={{ required: "Date of birth is required" }}
          render={({ field }) => (
            <Input
              id="dateOfBirth"
              type="date"
              placeholder="Date of Birth"
              {...field}
            />
          )}
        />
        {errors.dateOfBirth && (
          <p className="text-xs text-destructive">
            {errors.dateOfBirth.message}
          </p>
        )}
      </div>
      <div className="space-y-2">
        <label className="block text-sm font-medium text-foreground">
          Marital Status
        </label>
        <Select
          value={maritalStatus}
          onValueChange={(value) =>
            setValue("maritalStatus", value, { shouldValidate: true })
          }
        >
          <SelectTrigger className="w-full lg:!h-14">
            <SelectValue placeholder="Marital Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="single">Single</SelectItem>
            <SelectItem value="married">Married</SelectItem>
          </SelectContent>
        </Select>
        {errors.maritalStatus && (
          <p className="text-xs text-destructive">
            {errors.maritalStatus.message}
          </p>
        )}
      </div>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div className="space-y-2">
        <label className="block text-sm font-medium text-foreground">
          Gender
        </label>
        <Select
          value={gender}
          onValueChange={(value) =>
            setValue("gender", value, { shouldValidate: true })
          }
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
        {errors.gender && (
          <p className="text-xs text-destructive">{errors.gender.message}</p>
        )}
      </div>
      <div className="space-y-2">
        <label className="block text-sm font-medium text-foreground">
          Nationality
        </label>
        <Select
          value={nationality}
          onValueChange={(value) =>
            setValue("nationality", value, { shouldValidate: true })
          }
        >
          <SelectTrigger className="w-full lg:!h-14">
            <SelectValue placeholder="Nationality" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="Nigeria">Nigeria</SelectItem>
          </SelectContent>
        </Select>
        {errors.nationality && (
          <p className="text-xs text-destructive">
            {errors.nationality.message}
          </p>
        )}
      </div>
    </div>

    {/* Address */}
    <div className="space-y-2">
      <label
        htmlFor="address"
        className="block text-sm font-medium text-foreground"
      >
        Address
      </label>
      <Controller
        name="address"
        control={control}
        rules={{ required: "Address is required" }}
        render={({ field }) => <Input placeholder="Address" {...field} />}
      />
      {errors.address && (
        <p className="text-xs text-destructive">{errors.address.message}</p>
      )}
    </div>

    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div className="space-y-2">
        <label className="block text-sm font-medium text-foreground">
          City
        </label>
        <Select
          value={city}
          onValueChange={(value) =>
            setValue("city", value, { shouldValidate: true })
          }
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
        {errors.city && (
          <p className="text-xs text-destructive">{errors.city.message}</p>
        )}
      </div>
      <div className="space-y-2">
        <label className="block text-sm font-medium text-foreground">
          State
        </label>
        <Select
          value={state}
          onValueChange={(value) =>
            setValue("state", value, { shouldValidate: true })
          }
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
        {errors.state && (
          <p className="text-xs text-destructive">{errors.state.message}</p>
        )}
      </div>
      <div className="space-y-2">
        <label
          htmlFor="zipCode"
          className="block text-sm font-medium text-foreground"
        >
          ZIP Code
        </label>
        <Controller
          name="zipCode"
          control={control}
          rules={{ required: "ZIP code is required" }}
          render={({ field }) => <Input placeholder="ZIP Code" {...field} />}
        />
        {errors.zipCode && (
          <p className="text-xs text-destructive">{errors.zipCode.message}</p>
        )}
      </div>
    </div>
  </div>
);

const JobInfoTab = ({
  control,
  errors,
  setValue,
  resumptionDate,
  workType,
  emailAddress,
  department,
  expectedWorkingDays,
  branchLocation,
  branches,
  branchesLoading,
  branchesError,
  toggleWorkingDay,
}: TabContentProps) => {
  const resumptionDateValue = resumptionDate
    ? new Date(resumptionDate)
    : undefined;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <label
            htmlFor="staffId"
            className="block text-sm font-medium text-foreground"
          >
            Staff ID
          </label>
          <Controller
            name="staffId"
            control={control}
            rules={{ required: "Staff ID is required" }}
            render={({ field }) => (
              <Input id="staffId" placeholder="Staff ID" {...field} readOnly />
            )}
          />
          {errors.staffId && (
            <p className="text-xs text-destructive">{errors.staffId.message}</p>
          )}
        </div>
        <div className="space-y-2">
          <label
            htmlFor="username"
            className="block text-sm font-medium text-foreground"
          >
            Username (First name of staff)
          </label>
          <Controller
            name="username"
            control={control}
            rules={{ required: "Username is required" }}
            render={({ field }) => (
              <Input
                id="username"
                placeholder="Username (First name of staff)"
                {...field}
                readOnly
              />
            )}
          />
          {errors.username && (
            <p className="text-xs text-destructive">
              {errors.username.message}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <label className="block text-sm font-medium text-foreground">
            Work Mode
          </label>
          <Select
            value={workType}
            onValueChange={(value) =>
              setValue("workType", value, { shouldValidate: true })
            }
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
          {errors.workType && (
            <p className="text-xs text-destructive">
              {errors.workType.message}
            </p>
          )}
        </div>
        <div className="space-y-2">
          <label
            htmlFor="companyEmail"
            className="block text-sm font-medium text-foreground"
          >
            Company Email
          </label>
          <Input
            id="companyEmail"
            type="email"
            placeholder="Email Address"
            value={emailAddress}
            disabled
            className="bg-muted"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <label className="block text-sm font-medium text-foreground">
            Department
          </label>
          <Select
            value={department}
            onValueChange={(value) =>
              setValue("department", value, { shouldValidate: true })
            }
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
          {errors.department && (
            <p className="text-xs text-destructive">
              {errors.department.message}
            </p>
          )}
        </div>
        <div className="space-y-2">
          <label
            htmlFor="jobTitle"
            className="block text-sm font-medium text-foreground"
          >
            Job Title
          </label>
          <Controller
            name="jobTitle"
            control={control}
            rules={{ required: "Job title is required" }}
            render={({ field }) => (
              <Input id="jobTitle" placeholder="Job Title" {...field} />
            )}
          />
          {errors.jobTitle && (
            <p className="text-xs text-destructive">
              {errors.jobTitle.message}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <span className="block text-sm font-medium text-foreground">
            Expected Working Days
          </span>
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
                  checked={expectedWorkingDays?.includes(day)}
                  onChange={() => toggleWorkingDay(day)}
                  className="w-4 h-4 text-primary border-input rounded focus:ring-primary focus:ring-2"
                />
                <span className="text-sm text-foreground">{day}</span>
              </label>
            ))}
          </div>
          {errors.expectedWorkingDays && (
            <p className="text-xs text-destructive">
              {String(errors.expectedWorkingDays.message)}
            </p>
          )}
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-medium text-foreground">
            Start Date
          </label>
          <Controller
            name="resumptionDate"
            control={control}
            rules={{ required: "Start date is required" }}
            render={({ field }) => <input type="hidden" {...field} />}
          />
          <Popover>
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="outline"
                className="w-full justify-between lg:!h-14"
              >
                {resumptionDateValue
                  ? format(resumptionDateValue, "PPP")
                  : "Select start date"}
                <Icon
                  icon="mage:calendar"
                  className="h-4 w-4 text-yellow-500"
                />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={resumptionDateValue}
                onSelect={(date) => {
                  if (date) {
                    setValue("resumptionDate", format(date, "yyyy-MM-dd"), {
                      shouldValidate: true,
                    });
                  }
                }}
                initialFocus
              />
            </PopoverContent>
          </Popover>
          {errors.resumptionDate && (
            <p className="text-xs text-destructive">
              {errors.resumptionDate.message}
            </p>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <label className="block text-sm font-medium text-foreground">
          Branch Location
        </label>
        <Select
          value={branchLocation}
          onValueChange={(value) =>
            setValue("branchLocation", value, { shouldValidate: true })
          }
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
          <p className="text-xs text-destructive">Failed to load branches</p>
        )}
        {errors.branchLocation && (
          <p className="text-xs text-destructive">
            {errors.branchLocation.message}
          </p>
        )}
      </div>
    </div>
  );
};

const AccountAccessTab = ({
  errors,
  setValue,
  emailAddress,
  staffId,
  systemRole,
}: TabContentProps) => (
  <div className="space-y-6">
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div className="space-y-2">
        <label
          htmlFor="accountEmail"
          className="block text-sm font-medium text-foreground"
        >
          Email Address
        </label>
        <Input
          id="accountEmail"
          type="email"
          placeholder="Email Address"
          value={emailAddress}
          disabled
          className="bg-muted"
        />
      </div>
      <div className="space-y-2">
        <label
          htmlFor="accountStaffId"
          className="block text-sm font-medium text-foreground"
        >
          Staff ID
        </label>
        <Input
          id="accountStaffId"
          placeholder="Staff ID"
          value={staffId}
          disabled
          className="bg-muted"
        />
      </div>
    </div>

    <div className="space-y-2">
      <label className="block text-sm font-medium text-foreground">
        System Role
      </label>
      <Select
        value={systemRole}
        onValueChange={(value) =>
          setValue("systemRole", value, { shouldValidate: true })
        }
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
      {errors.systemRole && (
        <p className="text-xs text-destructive">{errors.systemRole.message}</p>
      )}
    </div>
  </div>
);

const AddNewEmployee = () => {
  const [activeTab, setActiveTab] = useState<TabType>("personal");
  const router = useRouter();
  const searchParams = useSearchParams();
  const employeeId = searchParams.get("edit");
  const isEditMode = !!employeeId;

  // Initialize react-hook-form
  const form = useForm<EmployeeFormData>({
    resolver: zodResolver(employeeSchema),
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
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
    reset,
    control,
  } = form;

  // Use useWatch for specific fields to avoid unnecessary re-renders
  const maritalStatus = useWatch({ control, name: "maritalStatus" });
  const gender = useWatch({ control, name: "gender" });
  const nationality = useWatch({ control, name: "nationality" });
  const city = useWatch({ control, name: "city" });
  const state = useWatch({ control, name: "state" });
  const resumptionDate = useWatch({ control, name: "resumptionDate" });
  const workType = useWatch({ control, name: "workType" });
  const emailAddress = useWatch({ control, name: "emailAddress" });
  const department = useWatch({ control, name: "department" });
  const expectedWorkingDays = useWatch({
    control,
    name: "expectedWorkingDays",
  });
  const branchLocation = useWatch({ control, name: "branchLocation" });
  const staffId = useWatch({ control, name: "staffId" });
  const systemRole = useWatch({ control, name: "systemRole" });

  const firstNameWatch = watch("firstName");

  useEffect(() => {
    if (!isEditMode) {
      const newStaffId = generateStaffId();
      setValue("staffId", newStaffId, { shouldValidate: true });
    }
  }, [isEditMode, setValue]);

  useEffect(() => {
    setValue("username", firstNameWatch || "", { shouldValidate: true });
  }, [firstNameWatch, setValue]);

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
    onError: (error: AxiosError<{ error?: string }>) => {
      toast.error(error?.response?.data?.error || "Failed to create employee");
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
    onError: (error: AxiosError<{ error?: string }>) => {
      toast.error(error?.response?.data?.error || "Failed to update employee");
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
    const currentDays = expectedWorkingDays || [];
    if (currentDays.includes(day)) {
      setValue(
        "expectedWorkingDays",
        currentDays.filter((d) => d !== day),
        { shouldValidate: true }
      );
    } else {
      setValue("expectedWorkingDays", [...currentDays, day], {
        shouldValidate: true,
      });
    }
  };

  // Prepare tab props
  const tabProps: TabContentProps = {
    control,
    errors,
    setValue,
    maritalStatus,
    gender,
    nationality,
    city,
    state,
    resumptionDate,
    workType,
    emailAddress,
    department,
    expectedWorkingDays: expectedWorkingDays || [],
    branchLocation,
    staffId,
    systemRole,
    branches,
    branchesLoading,
    branchesError,
    toggleWorkingDay,
  };

  // Show loading state when fetching employee data in edit mode
  if (isEditMode && employeeLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Icon
            icon="mage:loader"
            className="w-8 h-8 animate-spin text-primary mx-auto mb-4"
          />
          <p className="text-muted-foreground">Loading employee data...</p>
        </div>
      </div>
    );
  }

  // Show error state if employee fetch failed
  if (isEditMode && employeeError) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center text-destructive">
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
        <h1 className="text-2xl font-semibold text-foreground mb-2">
          {isEditMode ? "Edit Employee" : "Add New Employee"}
        </h1>
        <div className="flex items-center text-sm text-muted-foreground">
          <span>All Employee</span>
          <span className="mx-2">{">"}</span>
          <span>{isEditMode ? "Edit Employee" : "Add New Employee"}</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-card rounded-lg shadow-sm border border-border">
        <form
          onSubmit={(e) => {
            e.preventDefault();
          }}
        >
          <Tabs
            value={activeTab}
            onValueChange={(value) => setActiveTab(value as TabType)}
            className="w-full"
          >
            <div className="border-b border-border px-6 pt-6">
              <TabsList className="grid w-full grid-cols-3 bg-transparent p-0 h-auto">
                <TabsTrigger
                  value="personal"
                  className="flex items-center gap-2 data-[state=active]:border-b-2 data-[state=active]:border-yellow-500 data-[state=active]:text-yellow-500 rounded-none border-b-2 border-transparent"
                >
                  <Icon icon="mage:user" className="w-5 h-5" />
                  Personal Information
                </TabsTrigger>
                <TabsTrigger
                  value="job"
                  className="flex items-center gap-2 data-[state=active]:border-b-2 data-[state=active]:border-yellow-500 data-[state=active]:text-yellow-500 rounded-none border-b-2 border-transparent"
                >
                  <Icon icon="mage:briefcase" className="w-5 h-5" />
                  Job Information
                </TabsTrigger>
                <TabsTrigger
                  value="account"
                  className="flex items-center gap-2 data-[state=active]:border-b-2 data-[state=active]:border-yellow-500 data-[state=active]:text-yellow-500 rounded-none border-b-2 border-transparent"
                >
                  <Icon icon="mage:key" className="w-5 h-5" />
                  Account Access
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="personal" className="p-6 mt-0">
              <PersonalInfoTab {...tabProps} />
            </TabsContent>

            <TabsContent value="job" className="p-6 mt-0">
              <JobInfoTab {...tabProps} />
            </TabsContent>

            <TabsContent value="account" className="p-6 mt-0">
              <AccountAccessTab {...tabProps} />
            </TabsContent>

            {/* Action Buttons */}
            <div className="flex justify-end space-x-4 p-6 bg-muted rounded-b-lg border-t border-border">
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
                  className="bg-primary hover:bg-primary/90"
                >
                  Next
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={handleSubmit(onSubmit)}
                  disabled={isSubmitting}
                  className="bg-primary hover:bg-primary/90"
                >
                  {isSubmitting ? (
                    <>
                      <Icon
                        icon="mage:loader"
                        className="w-4 h-4 animate-spin mr-2"
                      />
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
          </Tabs>
        </form>
      </div>
    </div>
  );
};

const AddEmployeePage = () => {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Loading employee data...</p>
        </div>
      }
    >
      <ProtectedRoute requiredRoles={["Super Admin", "Admin"]}>
        <AddNewEmployee />
      </ProtectedRoute>
    </Suspense>
  );
};

export default AddEmployeePage;
