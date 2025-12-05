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
import { cn } from "@/lib/utils";
import { useBranches } from "@/hooks/useBranches";
// Zod schema with all fields required
const repairFormSchema = z.object({
  fullName: z.string().min(1, "Full name is required"),
  phoneNumber: z.string().min(1, "Phone number is required"),
  email: z.string().email("Invalid email address").min(1, "Email is required"),
  fault: z.string().min(1, "Fault description is required"),
  deviceName: z.string().min(1, "Device name is required"),
  serialNumber: z.string().min(1, "Serial number is required"),
  tagEngineer: z.string().min(1, "Engineer selection is required"),
  priorityLevel: z.string().min(1, "Priority level is required"),
  diagnosisNotes: z.string().min(1, "Diagnosis notes are required"),
  estimatedDate: z
    .union([z.date(), z.undefined()])
    .refine(
      (date) =>
        date !== undefined && date instanceof Date && !isNaN(date.getTime()),
      {
        message: "Estimated completion date is required",
      }
    ),
  price: z.string().min(1, "Price is required"),
  branch: z.string().min(1, "Branch is required"),
});

type RepairFormData = z.infer<typeof repairFormSchema>;

export default function RepairRequestForm() {
  const router = useRouter();

  const form = useForm<RepairFormData>({
    resolver: zodResolver(repairFormSchema),
    defaultValues: {
      fullName: "",
      phoneNumber: "",
      email: "",
      fault: "",
      branch: "",
      deviceName: "",
      serialNumber: "",
      tagEngineer: "",
      priorityLevel: "",
      diagnosisNotes: "",
      estimatedDate: undefined,
      price: "",
    },
  });

  // Fetch branches
  const { branches, loading: branchesLoading } = useBranches({
    status: "Active",
    limit: 100,
  });

  const { handleSubmit } = form;

  // Fetch engineers using useQuery
  const { data: engineers = [], isLoading: engineersLoading } = useQuery({
    queryKey: ["engineers"],
    queryFn: async () => {
      const res = await frontdeskApi.getUsers({
        role: "Engineer",
        limit: 100,
      });
      const data: unknown = res?.data;
      if (
        data &&
        typeof data === "object" &&
        "users" in data &&
        Array.isArray((data as { users: unknown }).users)
      ) {
        return (
          data as {
            users: Array<{
              _id: string;
              firstName?: string;
              lastName?: string;
            }>;
          }
        ).users;
      }
      return [];
    },
  });

  // Create repair mutation
  const createRepairMutation = useMutation({
    mutationFn: async (data: RepairFormData) => {
      const payload = {
        device: data.deviceName,
        issueReported: data.fault,
        diagnosis: data.diagnosisNotes,
        imei: data.serialNumber,
        assignedEngineer: data.tagEngineer || undefined,
        priorityLevel: data.priorityLevel || undefined,
        customerName: data.fullName,
        customerPhoneNumber: data.phoneNumber,
        customerEmail: data.email,
        customerAddress: "",
        branch: data.branch,
        expectedCompletionDate: data.estimatedDate
          ? format(data.estimatedDate, "yyyy-MM-dd")
          : undefined,
        price: data.price || "",
      };

      await frontdeskApi.createRepair(payload);
    },
    onSuccess: () => {
      toast.success("Repair ticket created successfully");
      router.push("/dashboard/super-admin/repair-tracking");
    },
    onError: (error: unknown) => {
      console.error("Failed to create repair", error);
      const errorMessage =
        (error as { response?: { data?: { message?: string } } })?.response
          ?.data?.message || "Failed to create repair ticket";
      toast.error(errorMessage);
    },
  });

  const onSubmit = (data: RepairFormData) => {
    createRepairMutation.mutate(data);
  };

  const handleCancel = () => {
    router.back();
  };

  return (
    <div className="flex-1 p-6 bg-background min-h-screen">
      <div className="max-w-7xl mx-auto">
        {/* Breadcrumb */}
        <nav className="flex items-center space-x-2 text-sm text-muted-foreground mb-6">
          <span>New Repair</span>
        </nav>

        <div className="flex space-x-8 mb-8 border-b border-border pb-4">
          <h3 className="text-lg font-medium text-foreground">
            New Repair Request
          </h3>
          <h3 className="text-lg font-medium text-green-500 dark:text-green-400">
            Log a new customer repair ticket
          </h3>
        </div>

        <Form {...form}>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
            {/* Customer Information */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Left Column - Full Name and Phone */}
              <div className="space-y-6">
                <FormField
                  control={form.control}
                  name="fullName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-foreground">
                        Full name
                        <span className="text-destructive ml-1">*</span>
                      </FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          placeholder="Enter full name"
                          className="text-foreground"
                        />
                      </FormControl>
                      <FormMessage className="text-destructive" />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="phoneNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-foreground">
                        Phone number
                        <span className="text-destructive ml-1">*</span>
                      </FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          type="tel"
                          placeholder="Phone number"
                          className="text-foreground"
                        />
                      </FormControl>
                      <FormMessage className="text-destructive" />
                    </FormItem>
                  )}
                />
              </div>

              {/* Right Column - Fault and Email */}
              <div className="space-y-6">
                <FormField
                  control={form.control}
                  name="fault"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-foreground">
                        Fault
                        <span className="text-destructive ml-1">*</span>
                      </FormLabel>
                      <FormControl>
                        <Textarea
                          {...field}
                          placeholder="State the issue of the device here"
                          rows={4}
                          className="text-foreground resize-none"
                        />
                      </FormControl>
                      <FormMessage className="text-destructive" />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-foreground">
                        Email
                        <span className="text-destructive ml-1">*</span>
                      </FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          type="email"
                          placeholder="Email"
                          className="text-foreground"
                        />
                      </FormControl>
                      <FormMessage className="text-destructive" />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {/* Item Details and IMEI */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Item Details */}
              <div>
                <h2 className="text-lg font-semibold text-foreground mb-4">
                  Item Details
                </h2>
                <FormField
                  control={form.control}
                  name="deviceName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-foreground">
                        Device Name
                        <span className="text-destructive ml-1">*</span>
                      </FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          placeholder="Device Name"
                          className="text-foreground"
                        />
                      </FormControl>
                      <FormMessage className="text-destructive" />
                    </FormItem>
                  )}
                />
              </div>

              {/* IMEI */}
              <div>
                <h2 className="text-lg font-semibold text-foreground mb-4">
                  Imei
                </h2>
                <FormField
                  control={form.control}
                  name="serialNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-foreground">
                        Serial Number / IMEI
                        <span className="text-destructive ml-1">*</span>
                      </FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          placeholder="Serial Number / IMEI"
                          className="text-foreground"
                        />
                      </FormControl>
                      <FormMessage className="text-destructive" />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {/* Assignment and Priority */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Assignment */}
              <div>
                <h2 className="text-lg font-semibold text-foreground mb-4">
                  Assignment
                </h2>
                <FormField
                  control={form.control}
                  name="tagEngineer"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-foreground">
                        Tag Engineer
                        <span className="text-destructive ml-1">*</span>
                      </FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                        disabled={engineersLoading}
                      >
                        <FormControl>
                          <SelectTrigger className="text-foreground">
                            <SelectValue placeholder="Select Engineer" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {engineers.map((eng) => (
                            <SelectItem key={eng._id} value={eng._id}>
                              {`${eng.firstName ?? "Unknown"} ${
                                eng.lastName ?? ""
                              }`.trim()}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage className="text-destructive" />
                    </FormItem>
                  )}
                />
              </div>

              {/* Priority */}
              <div>
                <h2 className="text-lg font-semibold text-foreground mb-4">
                  Priority
                </h2>
                <FormField
                  control={form.control}
                  name="priorityLevel"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-foreground">
                        Priority Level
                        <span className="text-destructive ml-1">*</span>
                      </FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger className="text-foreground">
                            <SelectValue placeholder="Priority Level" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="Low">Low</SelectItem>
                          <SelectItem value="Medium">Medium</SelectItem>
                          <SelectItem value="High">High</SelectItem>
                          <SelectItem value="Urgent">Urgent</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage className="text-destructive" />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {/* Diagnosis/Notes, Date, and Price */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Diagnosis/Notes */}
              <div>
                <h2 className="text-lg font-semibold text-foreground mb-4">
                  Diagnosis/Notes
                </h2>
                <FormField
                  control={form.control}
                  name="diagnosisNotes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-foreground">
                        Diagnosis/Notes
                        <span className="text-destructive ml-1">*</span>
                      </FormLabel>
                      <FormControl>
                        <Textarea
                          {...field}
                          placeholder="Add any note of the item while receiving it"
                          rows={4}
                          className="text-foreground resize-none"
                        />
                      </FormControl>
                      <FormMessage className="text-destructive" />
                    </FormItem>
                  )}
                />
              </div>

              {/* Date and Price */}
              <div className="space-y-6">
                <div>
                  <h2 className="text-lg font-semibold text-foreground mb-4">
                    Date
                  </h2>
                  <FormField
                    control={form.control}
                    name="estimatedDate"
                    render={({ field }) => (
                      <FormItem className="flex flex-col">
                        <FormLabel className="text-sm font-medium text-foreground">
                          Estimated completion date
                          <span className="text-destructive ml-1">*</span>
                        </FormLabel>
                        <Popover>
                          <PopoverTrigger asChild>
                            <FormControl>
                              <Button
                                variant={"outline"}
                                className={cn(
                                  "w-full pl-3 text-left font-normal text-foreground",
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
                        <FormMessage className="text-destructive" />
                      </FormItem>
                    )}
                  />
                </div>

                <div>
                  <h2 className="text-lg font-semibold text-foreground mb-4">
                    Price
                  </h2>
                  <FormField
                    control={form.control}
                    name="branch"
                    render={({ field }) => (
                      <FormItem>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value}
                          disabled={branchesLoading}
                        >
                          <FormControl>
                            <SelectTrigger className="w-full">
                              <SelectValue placeholder="Select branch" />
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
                        <FormMessage className="text-destructive" />
                      </FormItem>
                    )}
                  />
                </div>

                <div>
                  <h2 className="text-lg font-semibold text-foreground mb-4">
                    Price
                  </h2>
                  <FormField
                    control={form.control}
                    name="price"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium text-foreground">
                          Price
                          <span className="text-destructive ml-1">*</span>
                        </FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            type="number"
                            step="0.01"
                            placeholder="Enter price"
                            className="text-foreground"
                          />
                        </FormControl>
                        <FormMessage className="text-destructive" />
                      </FormItem>
                    )}
                  />
                </div>
              </div>
            </div>

            {/* Form Actions */}
            <div className="flex flex-col sm:flex-row gap-4 justify-start">
              <Button
                type="submit"
                disabled={createRepairMutation.isPending}
                className="px-7 py-2.5 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 transition-colors"
              >
                {createRepairMutation.isPending ? (
                  <>
                    <Icon
                      icon="mage:loader"
                      className="mr-2 h-4 w-4 animate-spin"
                    />
                    Creating...
                  </>
                ) : (
                  "Submit Request"
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={handleCancel}
                className="px-7 py-2.5 bg-card border border-input text-foreground font-medium rounded-lg hover:bg-muted focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 transition-colors"
              >
                Cancel
              </Button>
            </div>
          </form>
        </Form>
      </div>
    </div>
  );
}
