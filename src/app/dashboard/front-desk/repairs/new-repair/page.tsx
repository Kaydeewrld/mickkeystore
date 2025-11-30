"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery, useMutation } from "@tanstack/react-query";
import { frontdeskApi } from "../../../../../api/frontdeskApi";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { Icon } from "@iconify/react";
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
} from "@/components/ui/popover";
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
import { Loader2 } from "lucide-react";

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

export default function RepairRequestForm() {
  const router = useRouter();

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
                      <FormItem>
                        <FormLabel>Full Name</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Enter customer full name"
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
      </div>
    </div>
  );
}
