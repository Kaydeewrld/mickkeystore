"use client";

import React, { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Edit,
  Loader2,
  Trash2,
  X,
} from "lucide-react";
import {
  useEventOperations,
  useEvents,
  useUpcomingEvents,
} from "../../super-admin/hooks/useEvents";
import Link from "next/link";
import { Button } from "@/components/ui/button";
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

const CalendarPage = () => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<"Day" | "Week" | "Month">("Month");

  // Fetch events for current month
  const {
    events,
    loading: eventsLoading,
    refetchEvents,
  } = useEvents({
    month: currentDate.getMonth() + 1,
    year: currentDate.getFullYear(),
  });

  // Fetch upcoming events
  const {
    events: upcomingEvents,
    loading: upcomingLoading,
    error: upcomingError,
  } = useUpcomingEvents();

  // Event colors based on type or random
  const getEventColor = (index: number) => {
    const colors = [
      "bg-blue-100 text-blue-800 border-blue-200",
      "bg-purple-100 text-purple-800 border-purple-200",
      "bg-orange-100 text-orange-800 border-orange-200",
      "bg-green-100 text-green-800 border-green-200",
      "bg-red-100 text-red-800 border-red-200",
      "bg-yellow-100 text-yellow-800 border-yellow-200",
    ];
    return colors[index % colors.length];
  };

  const monthNames = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];

  const daysOfWeek = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days = [];

    // Add previous month's days
    const prevMonth = new Date(year, month - 1, 0);
    const prevMonthDays = prevMonth.getDate();
    for (let i = startingDayOfWeek - 1; i >= 0; i--) {
      days.push({
        day: prevMonthDays - i,
        isCurrentMonth: false,
        isToday: false,
      });
    }

    // Add current month's days
    for (let day = 1; day <= daysInMonth; day++) {
      days.push({
        day,
        isCurrentMonth: true,
        isToday: false,
      });
    }

    // Add next month's days
    const remainingDays = 42 - days.length;
    for (let day = 1; day <= remainingDays; day++) {
      days.push({
        day,
        isCurrentMonth: false,
        isToday: false,
      });
    }

    return days;
  };

  const navigateMonth = (direction: "prev" | "next") => {
    setCurrentDate((prev) => {
      const newDate = new Date(prev);
      if (direction === "prev") {
        newDate.setMonth(prev.getMonth() - 1);
      } else {
        newDate.setMonth(prev.getMonth() + 1);
      }
      return newDate;
    });
  };

  const [selectedEvent, setSelectedEvent] = useState<{
    _id: string;
    name: string;
    time: string;
    date: string;
    location: string;
    additionalInfo?: string;
    attendees: {
      _id: string;
      email: string;
      firstName: string;
      lastName: string;
      name: string;
      staffId: string;
    }[];
  } | null>(null);
  const [showEventModal, setShowEventModal] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [eventToDelete, setEventToDelete] = useState<string | null>(null);
  // Handle event click
  const handleEventClick = (event: {
    _id: string;
    name: string;
    time: string;
    date: string;
    location: string;
    additionalInfo?: string;
    attendees: {
      _id: string;
      email: string;
      firstName: string;
      lastName: string;
      name: string;
      staffId: string;
    }[];
  }) => {
    setSelectedEvent(event);
    setShowEventModal(true);
  };
  // Event operations
  const { deleteEvent, loading: operationLoading } = useEventOperations();

  // Handle delete event confirmation
  const handleDeleteClick = (eventId: string) => {
    setEventToDelete(eventId);
    setShowDeleteDialog(true);
  };

  // Handle delete event
  const handleDeleteEvent = async () => {
    if (!eventToDelete) return;

    try {
      await deleteEvent(eventToDelete);
      refetchEvents();
      setShowEventModal(false);
      setShowDeleteDialog(false);
      setEventToDelete(null);
    } catch (error) {
      console.error("Failed to delete event:", error);
    }
  };

  const days = getDaysInMonth(currentDate);
  const currentMonthName = monthNames[currentDate.getMonth()];
  const currentYear = currentDate.getFullYear();

  return (
    <div className="space-y-6">
      <div className="flex flex-col xl:flex-row gap-6">
        <div className="p-4">
          <h3 className="text-lg font-semibold text-foreground mb-4">
            Upcoming Events
          </h3>
          {upcomingLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-[#FBB906]" />
            </div>
          ) : upcomingError ? (
            <div className="text-red-500 text-sm text-center py-4">
              Error loading upcoming events
            </div>
          ) : upcomingEvents.length === 0 ? (
            <div className="text-muted-foreground text-sm text-center py-4">
              No upcoming events
            </div>
          ) : (
            <div className="space-y-4">
              {upcomingEvents.slice(0, 4).map((event, index) => {
                const attendeeNames = event.attendees.map((attendee) => ({
                  id: attendee._id,
                  name: attendee.name,
                }));
                return (
                  <div key={event._id} className="space-y-2">
                    <h4
                      className="font-medium text-foreground cursor-pointer hover:text-blue-600"
                      onClick={() => handleEventClick(event)}
                    >
                      {event.name}
                    </h4>
                    <div className="text-sm text-muted-foreground space-y-1">
                      <p>{event.time}</p>
                      <p>{event.location}</p>
                      {event.additionalInfo && <p>{event.additionalInfo}</p>}
                    </div>
                    <div className="flex items-center space-x-1">
                      {attendeeNames.slice(0, 3).map((attendee) => (
                        <div
                          key={attendee.id}
                          className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-xs font-medium text-muted-foreground"
                        >
                          {attendee.name.charAt(0)}
                        </div>
                      ))}
                      {attendeeNames.length > 3 && (
                        <div className="w-8 h-8 rounded-full bg-blue-500 text-white text-xs flex items-center justify-center font-medium">
                          +{attendeeNames.length - 3}
                        </div>
                      )}
                    </div>
                    {index < Math.min(upcomingEvents.length, 4) - 1 && (
                      <hr className="border-border" />
                    )}
                  </div>
                );
              })}
            </div>
          )}
          {upcomingEvents.length > 4 && (
            <button className="w-full text-center text-blue-600 hover:text-blue-700 text-sm font-medium mt-4">
              See More
            </button>
          )}
        </div>
        {/* Main Calendar */}
        <div className="flex-1">
          <div className="bg-card rounded-lg shadow-sm border">
            {/* Calendar Header */}
            <div className="p-4 border-b border-border">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex items-center gap-4">
                  <button className=" text-sm text-muted-foreground hover:text-foreground">
                    Today
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => navigateMonth("prev")}
                      className="p-1 hover:bg-muted rounded"
                    >
                      <ChevronLeft className="w-5 h-5 text-muted-foreground" />
                    </button>
                    <h2 className="text-xl font-semibold text-foreground min-w-0">
                      {currentMonthName} {currentYear}
                    </h2>
                    <button
                      onClick={() => navigateMonth("next")}
                      className="p-1 hover:bg-muted rounded"
                    >
                      <ChevronRight className="w-5 h-5 text-muted-foreground" />
                    </button>
                  </div>
                </div>
                <div className="p-1">
                  <Link href="/dashboard/front-desk/calendar/add-task">
                    <Button variant="outline">Add event</Button>
                  </Link>
                </div>
              </div>
            </div>

            {/* Calendar Grid */}
            <div className="p-4">
              {/* Days of week header */}
              <div className="grid grid-cols-7 gap-1 mb-2">
                {daysOfWeek.map((day) => (
                  <div
                    key={day}
                    className="text-center text-sm font-medium text-muted-foreground py-2"
                  >
                    {day}
                  </div>
                ))}
              </div>

              {/* Calendar days */}
              <div className="grid grid-cols-7 gap-1">
                {days.map((dayInfo, index) => {
                  const dayEvents = events.filter((event) => {
                    const eventDate = new Date(event.date);
                    return (
                      eventDate.getDate() === dayInfo.day &&
                      dayInfo.isCurrentMonth
                    );
                  });

                  return (
                    <div
                      key={index}
                      className={`min-h-20 sm:min-h-24 p-1 sm:p-2 border border-border hover:bg-background cursor-pointer ${
                        !dayInfo.isCurrentMonth
                          ? "text-muted-foreground bg-background/50"
                          : ""
                      }`}
                    >
                      <div
                        className={`text-sm font-medium mb-1 ${
                          !dayInfo.isCurrentMonth
                            ? "text-muted-foreground"
                            : "text-foreground"
                        }`}
                      >
                        {dayInfo.day}
                      </div>
                      <div className="space-y-1">
                        {dayEvents.map((event) => (
                          <div
                            onClick={() => handleEventClick(event)}
                            key={event._id}
                            className={`text-xs px-1 py-0.5 rounded border ${getEventColor(
                              index
                            )} truncate`}
                          >
                            {event.name}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* Event Details Modal */}
      {showEventModal && selectedEvent && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-card rounded-lg p-6 max-w-md w-full mx-4">
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-lg font-semibold text-foreground">
                {selectedEvent.name}
              </h3>
              <button
                onClick={() => setShowEventModal(false)}
                className="text-muted-foreground hover:text-muted-foreground"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 mb-6">
              <div>
                <span className="text-sm font-medium text-muted-foreground">Date:</span>
                <p className="text-foreground">
                  {new Date(selectedEvent.date).toLocaleDateString()}
                </p>
              </div>
              <div>
                <span className="text-sm font-medium text-muted-foreground">Time:</span>
                <p className="text-foreground">{selectedEvent.time}</p>
              </div>
              <div>
                <span className="text-sm font-medium text-muted-foreground">
                  Location:
                </span>
                <p className="text-foreground">{selectedEvent.location}</p>
              </div>
              {selectedEvent.additionalInfo && (
                <div>
                  <span className="text-sm font-medium text-muted-foreground">
                    Additional Info:
                  </span>
                  <p className="text-foreground">
                    {selectedEvent.additionalInfo}
                  </p>
                </div>
              )}
              <div>
                <span className="text-sm font-medium text-muted-foreground">
                  Attendees:
                </span>
                <div className="flex flex-wrap gap-1 mt-1">
                  {selectedEvent.attendees.map((attendee) => (
                    <span
                      key={attendee._id}
                      className="text-xs bg-muted text-muted-foreground px-2 py-1 rounded"
                    >
                      {attendee.name}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => {
                  // Navigate to edit page or open edit modal
                  window.location.href = `/dashboard/super-admin/calendar/add-task?edit=${selectedEvent._id}`;
                }}
                className="flex-1 bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 flex items-center justify-center gap-2"
              >
                <Edit className="w-4 h-4" />
                Edit
              </button>
              <button
                onClick={() => handleDeleteClick(selectedEvent._id)}
                disabled={operationLoading}
                className="flex-1 bg-red-500 text-white px-4 py-2 rounded-lg hover:bg-red-600 flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Trash2 className="w-4 h-4" />
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Event</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this event? This action cannot be
              undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setEventToDelete(null)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteEvent}
              disabled={operationLoading}
              className="bg-red-500 hover:bg-red-600 text-white"
            >
              {operationLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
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
};

export default CalendarPage;
