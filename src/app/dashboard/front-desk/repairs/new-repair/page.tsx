"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery, useMutation, UseQueryOptions } from "@tanstack/react-query";
import { frontdeskApi } from "../../../../../api/frontdeskApi";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { Icon } from "@iconify/react";
import { useState, useEffect, useMemo } from "react";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
  PopoverAnchor,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Calendar } from "@/components/ui/calendar";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useBranches } from "@/hooks/useBranches";
import { AxiosError } from "axios";
import { Loader2, Check, ChevronsUpDown, UserPlus } from "lucide-react";
import { CreateCustomerModal } from "@/components/customers/CreateCustomerModal";
import type { Customer } from "@/api/customersApi";

// Zod schema matching the API requirements
const repairFormSchema = z.object({
  device: z.string().min(1, "Device name is required"),
  issueReported: z.string().min(1, "Issue description is required"),
  diagnosis: z.string().min(1, "Diagnosis notes are required"),
  branch: z.string().min(1, "Branch is required"),
  imei: z.string().optional(),
  assignedEngineer: z.string().optional(),
  priorityLevel: z.string().optional(),
  customerName: z.string().optional(),
  customerPhoneNumber: z.string().optional(),
  customerEmail: z
    .string()
    .email("Invalid email address")
    .optional()
    .or(z.literal("")),
  customerAddress: z.string().optional(),
  expectedCompletionDate: z.date().optional(),
  price: z.string().optional(),
});

type RepairFormData = z.infer<typeof repairFormSchema>;

interface Engineer {
  _id: string;
  firstName?: string;
  lastName?: string;
}

interface UsersResponse {
  users?: Engineer[];
}

interface CustomersResponse {
  customers?: Customer[];
}

export default function RepairRequestForm() {
  const router = useRouter();
  const [customerComboboxOpen, setCustomerComboboxOpen] = useState(false);
  const [customerSearchQuery, setCustomerSearchQuery] = useState("");
  const [debouncedCustomerQuery, setDebouncedCustomerQuery] = useState("");
  const [createCustomerModalOpen, setCreateCustomerModalOpen] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(
    null
  );

  const form = useForm<RepairFormData>({
    resolver: zodResolver(repairFormSchema),
    defaultValues: {
      device: "",
      issueReported: "",
      diagnosis: "",
      branch: "",
      imei: "",
      assignedEngineer: "",
      priorityLevel: "",
      customerName: "",
      customerPhoneNumber: "",
      customerEmail: "",
      customerAddress: "",
      expectedCompletionDate: undefined,
      price: "",
    },
  });

  // Fetch branches
  const { branches, loading: branchesLoading } = useBranches({
    status: "Active",
    limit: 100,
  });

  // Debounce customer search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedCustomerQuery(customerSearchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [customerSearchQuery]);

  // Fetch customers with debounced search
  const { data: customersData, isLoading: customersLoading } = useQuery({
    queryKey: ["repair-customers", debouncedCustomerQuery] as const,
    queryFn: async (): Promise<CustomersResponse> => {
      if (!debouncedCustomerQuery || debouncedCustomerQuery.trim().length < 2) {
        return { customers: [] };
      }
      const response = await frontdeskApi.getCustomers({
        search: debouncedCustomerQuery,
        limit: 10,
      });
      return response.data as CustomersResponse;
    },
    enabled: !!debouncedCustomerQuery && debouncedCustomerQuery.length >= 2,
  } as UseQueryOptions<CustomersResponse, Error>);

  const customers = useMemo(
    () => customersData?.customers || [],
    [customersData?.customers]
  );

  // Fetch engineers
  const { data: engineersData, isLoading: engineersLoading } = useQuery({
    queryKey: ["engineers"],
    queryFn: async (): Promise<Engineer[]> => {
      const res = await frontdeskApi.getUsers({
        role: "Engineer",
        limit: 100,
      });
      const data = res.data as UsersResponse;
      return data.users || [];
    },
  });

  const engineers = engineersData || [];

  // Handle customer selection
  const handleCustomerSelect = (customer: Customer) => {
    setSelectedCustomerId(customer._id);
    form.setValue("customerName", customer.name || "");
    form.setValue("customerPhoneNumber", customer.phoneNumber || "");
    form.setValue("customerEmail", customer.email || "");
    form.setValue("customerAddress", customer.address || "");
    setCustomerComboboxOpen(false);
    setCustomerSearchQuery("");
  };

  // Handle new customer creation
  const handleCustomerCreated = (customer: {
    name: string;
    phoneNumber: string;
    email: string;
    address: string;
  }) => {
    form.setValue("customerName", customer.name);
    form.setValue("customerPhoneNumber", customer.phoneNumber);
    form.setValue("customerEmail", customer.email);
    form.setValue("customerAddress", customer.address);
    setCreateCustomerModalOpen(false);
    toast.success("Customer created and added to form");
  };

  // Create repair mutation
  const createRepairMutation = useMutation({
    mutationFn: async (data: RepairFormData) => {
      const payload = {
        device: data.device,
        issueReported: data.issueReported,
        diagnosis: data.diagnosis,
        branch: data.branch,
        ...(data.imei && { imei: data.imei }),
        ...(data.assignedEngineer && {
          assignedEngineer: data.assignedEngineer,
        }),
        ...(data.priorityLevel && { priorityLevel: data.priorityLevel }),
        ...(data.customerName && { customerName: data.customerName }),
        ...(data.customerPhoneNumber && {
          customerPhoneNumber: data.customerPhoneNumber,
        }),
        ...(data.customerEmail && { customerEmail: data.customerEmail }),
        ...(data.customerAddress && { customerAddress: data.customerAddress }),
        ...(data.expectedCompletionDate && {
          expectedCompletionDate: format(
            data.expectedCompletionDate,
            "yyyy-MM-dd"
          ),
        }),
        ...(data.price && { price: data.price }),
      };
      return await frontdeskApi.createRepair(payload);
    },
    onSuccess: () => {
      toast.success("Repair ticket created successfully!");
      router.push("/dashboard/front-desk/repairs");
    },
    onError: (error: AxiosError) => {
      const errorMessage =
        error.response?.data &&
        typeof error.response.data === "object" &&
        "message" in error.response.data
          ? (error.response.data as { message: string }).message
          : error.response?.data &&
            typeof error.response.data === "object" &&
            "error" in error.response.data
          ? (error.response.data as { error: string }).error
          : "Failed to create repair ticket. Please try again.";
      toast.error(errorMessage);
    },
  });

  const onSubmit = (data: RepairFormData) => {
    createRepairMutation.mutate(data);
  };

  const isLoading = createRepairMutation.isPending;

  return (
    <div className="flex-1 p-6 bg-background min-h-screen">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-foreground">
            New Repair Request
          </h1>
          <p className="text-muted-foreground">
            Log a new customer repair ticket with all necessary details
          </p>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            {/* Customer Information Section */}
            <Card>
              <CardHeader>
                <CardTitle className="text-xl">Customer Information</CardTitle>
                <CardDescription>
                  Enter customer details for the repair ticket
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <FormField
                    control={form.control}
                    name="customerName"
                    render={({ field }) => (
                      <FormItem className="flex flex-col">
                        <div className="flex items-center justify-between">
                          <FormLabel>Full Name</FormLabel>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setCreateCustomerModalOpen(true)}
                            className="text-xs h-7"
                          >
                            <UserPlus className="h-3 w-3 mr-1" />
                            New Customer
                          </Button>
                        </div>
                        <Popover
                          open={customerComboboxOpen}
                          onOpenChange={setCustomerComboboxOpen}
                          modal={false}
                        >
                          <PopoverAnchor asChild>
                            <div className="relative">
                              <FormControl>
                                <Input
                                  placeholder="Search customer by name..."
                                  value={
                                    customerSearchQuery || field.value || ""
                                  }
                                  onChange={(e) => {
                                    setCustomerSearchQuery(e.target.value);
                                    field.onChange(e.target.value);
                                    if (!customerComboboxOpen) {
                                      setCustomerComboboxOpen(true);
                                    }
                                  }}
                                  onFocus={() => setCustomerComboboxOpen(true)}
                                  className="bg-card pr-10"
                                />
                              </FormControl>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                                onClick={() =>
                                  setCustomerComboboxOpen(!customerComboboxOpen)
                                }
                              >
                                <ChevronsUpDown className="h-4 w-4 text-muted-foreground" />
                              </Button>
                            </div>
                          </PopoverAnchor>
                          <PopoverContent
                            className="w-[400px] p-0"
                            align="start"
                            onOpenAutoFocus={(e) => e.preventDefault()}
                          >
                            <Command shouldFilter={false}>
                              <CommandInput
                                placeholder="Search customers..."
                                value={customerSearchQuery}
                                onValueChange={setCustomerSearchQuery}
                              />
                              <CommandList>
                                {customersLoading &&
                                debouncedCustomerQuery.length >= 2 ? (
                                  <div className="flex items-center justify-center py-6">
                                    <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                                    <span className="ml-2 text-sm text-muted-foreground">
                                      Loading...
                                    </span>
                                  </div>
                                ) : customers.length === 0 ? (
                                  <CommandEmpty>
                                    {customerSearchQuery.length < 2 ? (
                                      "Type at least 2 characters to search"
                                    ) : (
                                      <div className="flex flex-col items-center gap-2 py-4">
                                        <p>No customers found</p>
                                        <Button
                                          type="button"
                                          variant="outline"
                                          size="sm"
                                          onClick={() => {
                                            setCustomerComboboxOpen(false);
                                            setCreateCustomerModalOpen(true);
                                          }}
                                        >
                                          <UserPlus className="h-3 w-3 mr-1" />
                                          Create New Customer
                                        </Button>
                                      </div>
                                    )}
                                  </CommandEmpty>
                                ) : (
                                  <CommandGroup>
                                    {customers.map((customer) => (
                                      <CommandItem
                                        key={customer._id}
                                        value={customer._id}
                                        onSelect={() =>
                                          handleCustomerSelect(customer)
                                        }
                                      >
                                        <Check
                                          className={cn(
                                            "mr-2 h-4 w-4",
                                            selectedCustomerId === customer._id
                                              ? "opacity-100"
                                              : "opacity-0"
                                          )}
                                        />
                                        <div className="flex flex-col flex-1 min-w-0">
                                          <p className="text-sm font-medium text-foreground">
                                            {customer.name}
                                          </p>
                                          {customer.phoneNumber && (
                                            <p className="text-xs text-muted-foreground truncate">
                                              {customer.phoneNumber}
                                            </p>
                                          )}
                                        </div>
                                      </CommandItem>
                                    ))}
                                  </CommandGroup>
                                )}
                              </CommandList>
                            </Command>
                          </PopoverContent>
                        </Popover>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="customerPhoneNumber"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Phone Number</FormLabel>
                        <FormControl>
                          <Input
                            type="tel"
                            placeholder="Enter phone number"
                            {...field}
                            className="bg-card"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <FormField
                    control={form.control}
                    name="customerEmail"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email</FormLabel>
                        <FormControl>
                          <Input
                            type="email"
                            placeholder="Enter email address"
                            {...field}
                            className="bg-card"
                          />
                        </FormControl>
                        <FormMessage />
                        <FormDescription>
                          Optional: Customer email for notifications
                        </FormDescription>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="customerAddress"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Address</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Enter customer address"
                            {...field}
                            className="bg-card"
                          />
                        </FormControl>
                        <FormMessage />
                        <FormDescription>
                          Optional: Customer address for delivery
                        </FormDescription>
                      </FormItem>
                    )}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Device Information Section */}
            <Card>
              <CardHeader>
                <CardTitle className="text-xl">Device Information</CardTitle>
                <CardDescription>
                  Details about the device being repaired
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <FormField
                    control={form.control}
                    name="device"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-destructive">
                          Device Name *
                        </FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Enter device name"
                            {...field}
                            className="bg-card"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="imei"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Serial Number / IMEI</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Enter serial number or IMEI"
                            {...field}
                            className="bg-card"
                          />
                        </FormControl>
                        <FormMessage />
                        <FormDescription>
                          Optional: Device serial number or IMEI
                        </FormDescription>
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="issueReported"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-destructive">
                        Issue Reported *
                      </FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Describe the issue with the device"
                          rows={4}
                          {...field}
                          className="bg-card resize-none"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            {/* Assignment & Priority Section */}
            <Card>
              <CardHeader>
                <CardTitle className="text-xl">Assignment & Priority</CardTitle>
                <CardDescription>
                  Assign engineer and set priority level
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <FormField
                    control={form.control}
                    name="assignedEngineer"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Assign Engineer</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value}
                          disabled={engineersLoading}
                        >
                          <FormControl>
                            <SelectTrigger className="bg-card">
                              <SelectValue placeholder="Select an engineer">
                                {field.value &&
                                  engineers.find(
                                    (e) => e._id === field.value
                                  ) &&
                                  `${
                                    engineers.find((e) => e._id === field.value)
                                      ?.firstName || ""
                                  } ${
                                    engineers.find((e) => e._id === field.value)
                                      ?.lastName || ""
                                  }`.trim()}
                              </SelectValue>
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {engineers.map((engineer) => (
                              <SelectItem
                                key={engineer._id}
                                value={engineer._id}
                              >
                                {`${engineer.firstName || "Unknown"} ${
                                  engineer.lastName || ""
                                }`.trim()}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                        <FormDescription>
                          Optional: Assign to a specific engineer
                        </FormDescription>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="priorityLevel"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Priority Level</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value}
                        >
                          <FormControl>
                            <SelectTrigger className="bg-card">
                              <SelectValue placeholder="Select priority level" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="Low">Low</SelectItem>
                            <SelectItem value="Medium">Medium</SelectItem>
                            <SelectItem value="High">High</SelectItem>
                            <SelectItem value="Urgent">Urgent</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                        <FormDescription>
                          Optional: Set repair priority
                        </FormDescription>
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="branch"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-destructive">
                        Branch *
                      </FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                        disabled={branchesLoading}
                      >
                        <FormControl>
                          <SelectTrigger className="bg-card">
                            <SelectValue placeholder="Select a branch" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {branches.map((branch) => (
                            <SelectItem key={branch._id} value={branch._id}>
                              {branch.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            {/* Diagnosis & Completion Section */}
            <Card>
              <CardHeader>
                <CardTitle className="text-xl">
                  Diagnosis & Completion
                </CardTitle>
                <CardDescription>
                  Add diagnosis notes and expected completion details
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <FormField
                  control={form.control}
                  name="diagnosis"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-destructive">
                        Diagnosis Notes *
                      </FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Add any notes about the item while receiving it"
                          rows={4}
                          {...field}
                          className="bg-card resize-none"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <FormField
                    control={form.control}
                    name="expectedCompletionDate"
                    render={({ field }) => (
                      <FormItem className="flex flex-col">
                        <FormLabel>Expected Completion Date</FormLabel>
                        <Popover>
                          <PopoverTrigger asChild>
                            <FormControl>
                              <Button
                                variant={"outline"}
                                className={cn(
                                  "w-full pl-3 text-left font-normal bg-card",
                                  !field.value && "text-muted-foreground"
                                )}
                              >
                                {field.value ? (
                                  format(field.value, "PPP")
                                ) : (
                                  <span>Pick a date</span>
                                )}
                                <Icon
                                  icon="mage:calendar"
                                  className="ml-auto h-4 w-4 opacity-50"
                                />
                              </Button>
                            </FormControl>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                              mode="single"
                              selected={field.value}
                              onSelect={field.onChange}
                              disabled={(date) =>
                                date < new Date(new Date().setHours(0, 0, 0, 0))
                              }
                              initialFocus
                            />
                          </PopoverContent>
                        </Popover>
                        <FormMessage />
                        <FormDescription>
                          Optional: Expected completion date
                        </FormDescription>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="price"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Price</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            placeholder="Enter repair price"
                            {...field}
                            className="bg-card"
                          />
                        </FormControl>
                        <FormMessage />
                        <FormDescription>
                          Optional: Estimated or quoted price
                        </FormDescription>
                      </FormItem>
                    )}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Form Actions */}
            <div className="flex flex-col sm:flex-row gap-4 justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.back()}
                disabled={isLoading}
                className="bg-card"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isLoading}
                className="bg-primary hover:bg-primary/90 text-primary-foreground"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <Icon icon="mage:check" className="mr-2 h-4 w-4" />
                    Submit Request
                  </>
                )}
              </Button>
            </div>
          </form>
        </Form>

        {/* Create Customer Modal */}
        <CreateCustomerModal
          open={createCustomerModalOpen}
          onOpenChange={setCreateCustomerModalOpen}
          onCustomerCreated={handleCustomerCreated}
          defaultBranchId={form.watch("branch")}
        />
      </div>
    </div>
  );
}
