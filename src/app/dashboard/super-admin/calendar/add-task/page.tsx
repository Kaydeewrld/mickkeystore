"use client";

import React, { useState, useEffect } from "react";
import { Loader2, X } from "lucide-react";
import {
  useEventOperations,
  useEvent,
} from "../../../super-admin/hooks/useEvents";
import { useEmployees } from "../../../super-admin/hooks/useEmployees";
import ProtectedRoute from "../../../../../components/ProtectedRoute";
import { useSearchParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { Attendee } from "@/app/dashboard/super-admin/types";

const AddNewEventPage = () => {
  const searchParams = useSearchParams();
  const router = useRouter();
  const isEditMode = searchParams.get("edit");

  const [formData, setFormData] = useState({
    name: "",
    time: "",
    date: "",
    location: "",
    additionalInfo: "",
    attendees: [] as {
      _id: string;
      email: string;
      firstName: string;
      lastName: string;
      name: string;
      staffId: string;
    }[],
  });

  const [timeInput, setTimeInput] = useState({
    hours: "12",
    minutes: "00",
    ampm: "AM",
  });

  const [showAttendeeModal, setShowAttendeeModal] = useState(false);
  const [selectedAttendees, setSelectedAttendees] = useState<Attendee[]>([]);

  // Event operations
  const {
    createEvent,
    updateEvent,
    loading: operationLoading,
    error: operationError,
  } = useEventOperations();

  // Fetch employees for attendee selection
  const {
    employees,
    loading: employeesLoading,
    error: employeesError,
  } = useEmployees({ limit: 100 });

  // Fetch event data if in edit mode
  const {
    event,
    loading: eventLoading,
    error: eventError,
  } = useEvent(isEditMode || "");

  // Helper function to format date for HTML date input (YYYY-MM-DD)
  const formatDateForInput = (dateString: string): string => {
    if (!dateString) return "";
    try {
      const date = new Date(dateString);
      if (!isNaN(date.getTime())) {
        // Format as YYYY-MM-DD
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");
        return `${year}-${month}-${day}`;
      }
      // If already in YYYY-MM-DD format, return as is
      if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
        return dateString;
      }
      return "";
    } catch {
      return "";
    }
  };

  // Update form data when event is loaded (edit mode)
  useEffect(() => {
    if (event && isEditMode) {
      // Parse 12-hour format time (e.g., "2:30 PM")
      const parseTime12Hour = (time12: string) => {
        const [time, ampm] = time12.split(" ");
        const [hours, minutes] = time.split(":");
        return {
          hours: hours,
          minutes: minutes,
          ampm: ampm,
        };
      };

      const parsedTime = parseTime12Hour(event.time);
      setTimeInput(parsedTime);

      setFormData({
        name: event.name,
        time: event.time,
        date: formatDateForInput(event.date),
        location: event.location,
        additionalInfo: event.additionalInfo || "",
        attendees: event.attendees,
      });
      setSelectedAttendees(event.attendees);
    }
  }, [event, isEditMode]);

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleTimeChange = (
    field: "hours" | "minutes" | "ampm",
    value: string
  ) => {
    const newTimeInput = {
      ...timeInput,
      [field]: value,
    };
    setTimeInput(newTimeInput);

    // Update formData with the complete time string
    const timeString = `${newTimeInput.hours}:${newTimeInput.minutes} ${newTimeInput.ampm}`;
    setFormData((prev) => ({
      ...prev,
      time: timeString,
    }));
  };

  const handleAttendeeToggle = (employeeId: string) => {
    setSelectedAttendees((prev) => {
      if (prev.some((attendee) => attendee._id === employeeId)) {
        return prev.filter((attendee) => attendee._id !== employeeId);
      } else {
        return [
          ...prev,
          {
            _id: employeeId,
            email: "",
            firstName: "",
            lastName: "",
            name: "",
            staffId: "",
          },
        ];
      }
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (
      !formData.name ||
      !formData.time ||
      !formData.date ||
      !formData.location
    ) {
      toast.warning("Please fill in all required fields");
      return;
    }

    const eventData = {
      ...formData,
      attendees: selectedAttendees,
    };

    try {
      if (isEditMode) {
        await updateEvent(isEditMode, {
          ...eventData,
          attendees: eventData.attendees.map((attendee) => attendee._id),
        });
        toast.success("Event updated successfully!");
      } else {
        await createEvent({
          ...eventData,
          attendees: eventData.attendees.map((attendee) => attendee._id),
        });
        toast.success("Event created successfully!");
      }
      router.push("/dashboard/super-admin/calendar");
    } catch (error) {
      console.error("Failed to save event:", error);
      toast.error(
        (error as { response?: { data?: { error?: string } } }).response?.data
          ?.error || "Failed to save event. Please try again."
      );
    }
  };

  const getEmployeeName = (employeeId: string) => {
    const employee = employees?.find((emp) => emp._id === employeeId);
    return employee ? `${employee.firstName} ${employee.lastName}` : "Unknown";
  };

  return (
    <div className="space-y-6 bg-background">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-semibold text-foreground">
            {isEditMode ? "Edit Event" : "Add New Event"}
          </h1>
        </div>

        {/* Main Form Card */}
        <div className="bg-card rounded-lg shadow-sm border border-border p-6 md:p-8">
          {eventLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-[#FBB906]" />
              <span className="ml-2 text-muted-foreground">
                Loading event...
              </span>
            </div>
          ) : eventError ? (
            <div className="text-destructive text-center py-8">
              Error loading event: {eventError}
            </div>
          ) : employeesLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-[#FBB906]" />
              <span className="ml-2 text-muted-foreground">
                Loading employees...
              </span>
            </div>
          ) : employeesError ? (
            <div className="text-destructive text-center py-8">
              Error loading employees: {employeesError}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Event Name and Time Row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Event Name *
                  </label>
                  <input
                    type="text"
                    placeholder="Enter event name"
                    value={formData.name}
                    onChange={(e) => handleInputChange("name", e.target.value)}
                    className="w-full text-foreground bg-background px-4 py-3 border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all placeholder-muted-foreground"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Time *
                  </label>
                  <div className="flex items-center space-x-2">
                    {/* Hours */}
                    <select
                      value={timeInput.hours}
                      onChange={(e) =>
                        handleTimeChange("hours", e.target.value)
                      }
                      className="flex-1 text-foreground bg-background px-3 py-3 border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                      required
                    >
                      {Array.from({ length: 12 }, (_, i) => {
                        const hour = i + 1;
                        return (
                          <option key={hour} value={hour.toString()}>
                            {hour}
                          </option>
                        );
                      })}
                    </select>

                    <span className="text-muted-foreground font-medium">:</span>

                    {/* Minutes */}
                    <select
                      value={timeInput.minutes}
                      onChange={(e) =>
                        handleTimeChange("minutes", e.target.value)
                      }
                      className="flex-1 text-foreground bg-background px-3 py-3 border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                      required
                    >
                      {Array.from({ length: 60 }, (_, i) => {
                        const minute = i.toString().padStart(2, "0");
                        return (
                          <option key={minute} value={minute}>
                            {minute}
                          </option>
                        );
                      })}
                    </select>

                    {/* AM/PM */}
                    <select
                      value={timeInput.ampm}
                      onChange={(e) => handleTimeChange("ampm", e.target.value)}
                      className="flex-1 text-foreground bg-background px-3 py-3 border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                      required
                    >
                      <option value="AM">AM</option>
                      <option value="PM">PM</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Date and Location Row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Date *
                  </label>
                  <input
                    type="date"
                    value={formData.date}
                    onChange={(e) => handleInputChange("date", e.target.value)}
                    className="w-full text-foreground bg-background px-4 py-3 border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Location *
                  </label>
                  <input
                    type="text"
                    placeholder="Enter location"
                    value={formData.location}
                    onChange={(e) =>
                      handleInputChange("location", e.target.value)
                    }
                    className="w-full text-foreground bg-background px-4 py-3 border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all placeholder-muted-foreground"
                    required
                  />
                </div>
              </div>

              {/* Additional Info */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Additional Information
                </label>
                <textarea
                  placeholder="Enter additional information about the event"
                  value={formData.additionalInfo}
                  onChange={(e) =>
                    handleInputChange("additionalInfo", e.target.value)
                  }
                  rows={3}
                  className="w-full text-foreground bg-background px-4 py-3 border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all placeholder-muted-foreground resize-none"
                />
              </div>

              {/* Attendees Selection */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Attendees
                </label>
                <div className="flex items-center gap-2 mb-2">
                  <button
                    type="button"
                    onClick={() => setShowAttendeeModal(true)}
                    className="bg-muted text-foreground px-4 py-2 rounded-lg hover:bg-muted/80 transition-colors"
                  >
                    Select Attendees ({selectedAttendees.length})
                  </button>
                  {selectedAttendees.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedAttendees([])}
                      className="text-destructive hover:text-destructive/80 text-sm"
                    >
                      Clear All
                    </button>
                  )}
                </div>

                {/* Selected Attendees Display */}
                {selectedAttendees.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {selectedAttendees.map((attendee) => (
                      <span
                        key={attendee._id}
                        className="bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300 px-3 py-1 rounded-full text-sm flex items-center gap-2"
                      >
                        {attendee.name}
                        <button
                          type="button"
                          onClick={() => handleAttendeeToggle(attendee._id)}
                          className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-200"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Submit Button */}
              <div className="mt-8 text-center">
                <button
                  type="submit"
                  disabled={operationLoading}
                  className="bg-[#E866B7] hover:bg-pink-400 text-white px-12 py-3 rounded-lg font-medium transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-pink-500 focus:ring-offset-2 disabled:opacity-50 flex items-center gap-2 mx-auto"
                >
                  {operationLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      {isEditMode ? "Updating..." : "Creating..."}
                    </>
                  ) : isEditMode ? (
                    "Update Event"
                  ) : (
                    "Create Event"
                  )}
                </button>
              </div>

              {operationError && (
                <div className="text-destructive text-center text-sm">
                  {operationError}
                </div>
              )}
            </form>
          )}
        </div>

        {/* Attendee Selection Modal */}
        {showAttendeeModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-card rounded-lg p-6 max-w-2xl w-full mx-4 max-h-96 overflow-hidden flex flex-col border border-border">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold text-foreground">
                  Select Attendees
                </h3>
                <button
                  onClick={() => setShowAttendeeModal(false)}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto">
                {employeesLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 animate-spin text-[#FBB906]" />
                  </div>
                ) : (
                  <div className="space-y-2">
                    {employees?.map((employee) => (
                      <label
                        key={employee._id}
                        className="flex items-center space-x-3 p-2 hover:bg-muted rounded cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={selectedAttendees.some(
                            (attendee) => attendee._id === employee._id
                          )}
                          onChange={() => handleAttendeeToggle(employee._id)}
                          className="rounded border-border text-primary focus:ring-primary"
                        />
                        <span className="text-foreground">
                          {employee.firstName} {employee.lastName}
                        </span>
                        <span className="text-sm text-muted-foreground">
                          ({employee.role})
                        </span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 mt-4 pt-4 border-t border-border">
                <button
                  onClick={() => setShowAttendeeModal(false)}
                  className="px-4 py-2 text-muted-foreground hover:text-foreground"
                >
                  Cancel
                </button>
                <button
                  onClick={() => setShowAttendeeModal(false)}
                  className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const AddNewEventPageWithAuth = () => {
  return (
    // <ProtectedRoute requiredRoles={["Super Admin", "Admin", "IT"]}>
    <AddNewEventPage />
    // </ProtectedRoute>
  );
};

export default AddNewEventPageWithAuth;
