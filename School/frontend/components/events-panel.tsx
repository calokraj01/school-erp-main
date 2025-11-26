"use client";

import type React from "react";
import { useState, useEffect, useCallback, type ChangeEvent } from "react";
import { Trash, PenSquare } from "lucide-react"; // Removed CalendarIcon
import { format, parseISO, isValid } from "date-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
// Removed Popover, PopoverTrigger, PopoverContent, Calendar imports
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
import { toast } from "sonner";
import eventService, {
  type Event as ApiEvent,
  type EventCreatePayload,
  type EventUpdatePayload,
} from "@/lib/api/event-service";

interface FormDataState {
  id?: number;
  eventdate: string; // "yyyy-MM-dd"
  time: string; // "HH:mm"
  eventtitle: string;
  description: string;
}

export function EventsPanel() {
  const initialFormData: FormDataState = {
    eventdate: format(new Date(), "yyyy-MM-dd"),
    time: format(new Date(), "HH:mm"),
    eventtitle: "",
    description: "",
  };
  const [formData, setFormData] = useState<FormDataState>(initialFormData);
  const [events, setEvents] = useState<ApiEvent[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingEventId, setEditingEventId] = useState<number | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [eventToDelete, setEventToDelete] = useState<ApiEvent | null>(null);

  const fetchEvents = useCallback(async () => {
    setIsLoading(true);
    try {
      const fetchedEvents = await eventService.getEvents({
        upcoming_limit: 20,
      });
      const sortedEvents = fetchedEvents.sort((a, b) => {
        const dateA = parseISO(a.eventdate);
        const dateB = parseISO(b.eventdate);
        const dateComparison = dateA.getTime() - dateB.getTime();
        if (dateComparison !== 0) return dateComparison;
        if (a.time && b.time) {
          return a.time.localeCompare(b.time);
        }
        return 0;
      });
      setEvents(sortedEvents);
    } catch (error) {
      console.error("Failed to fetch events:", error);
      toast.error("Failed to load events.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const handleInputChange = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // handleDateChange is no longer needed as standard input type="date" will use handleInputChange

  const resetForm = () => {
    setFormData(initialFormData);
    setEditingEventId(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.eventdate || !formData.time || !formData.eventtitle) {
      toast.error("Please fill in Date, Time, and Event Title.");
      return;
    }

    console.log(
      "Submitting event with date:",
      formData.eventdate,
      "and full formData:",
      formData
    );

    setIsSubmitting(true);

    const payload: EventCreatePayload | EventUpdatePayload = {
      eventdate: formData.eventdate, // This should be "yyyy-MM-dd" from the input type="date"
      time: formData.time || null,
      eventtitle: formData.eventtitle,
      description: formData.description || null,
    };

    try {
      if (editingEventId) {
        await eventService.updateEvent(
          editingEventId,
          payload as EventUpdatePayload
        );
        toast.success("Event updated successfully!");
      } else {
        await eventService.createEvent(payload as EventCreatePayload);
        toast.success("Event added successfully!");
      }
      resetForm();
      fetchEvents();
    } catch (error) {
      console.error("Failed to save event:", error);
      const action = editingEventId ? "update" : "add";
      if (error instanceof Error) {
        toast.error(`Failed to ${action} event: ${error.message}`);
      } else {
        toast.error(`Failed to ${action} event.`);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = (event: ApiEvent) => {
    setEditingEventId(event.id);
    const eventDate = parseISO(event.eventdate);
    setFormData({
      id: event.id,
      eventdate: isValid(eventDate)
        ? format(eventDate, "yyyy-MM-dd")
        : initialFormData.eventdate,
      time: event.time ? event.time.substring(0, 5) : initialFormData.time,
      eventtitle: event.eventtitle,
      description: event.description || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = (event: ApiEvent) => {
    setEventToDelete(event);
    setShowDeleteConfirm(true);
  };

  const confirmDelete = async () => {
    if (eventToDelete) {
      try {
        await eventService.deleteEvent(eventToDelete.id);
        toast.success("Event deleted successfully!");
        fetchEvents();
      } catch (error) {
        console.error("Failed to delete event:", error);
        toast.error("Failed to delete event.");
      } finally {
        setShowDeleteConfirm(false);
        setEventToDelete(null);
      }
    }
  };

  const groupedEvents = events.reduce((acc, event) => {
    const eventDate = parseISO(event.eventdate);
    const dateKey = isValid(eventDate)
      ? format(eventDate, "dd MMMM yyyy")
      : "Invalid Date";
    if (!acc[dateKey]) {
      acc[dateKey] = [];
    }
    acc[dateKey].push(event);
    return acc;
  }, {} as Record<string, ApiEvent[]>);

  return (
    <div className="bg-gray-950 rounded-lg p-2 md:p-3 border border-gray-700 h-full flex flex-col overflow-hidden">
      <div className="flex justify-between items-center mb-2 md:mb-3 flex-shrink-0">
        <h2 className="text-sm md:text-lg font-semibold text-white">Events</h2>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-sky-50 dark:bg-sky-900/30 rounded-lg p-2 md:p-3 mb-3 md:mb-4 border border-sky-200 dark:border-sky-700 flex-shrink-0"
      >
        <h3 className="text-sm md:text-base font-medium mb-2 text-gray-800 dark:text-gray-100">
          {editingEventId ? "Edit Event" : "Add New Event"}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 md:gap-3 mb-2">
          <div>
            <label
              htmlFor="eventDate"
              className="block text-[10px] md:text-xs font-medium text-gray-700 dark:text-gray-300 mb-0.5"
            >
              Date <span className="text-red-500">*</span>
            </label>
            <Input
              type="date"
              id="eventDate"
              name="eventdate" // Ensure name matches formData key
              value={formData.eventdate} // Should be "yyyy-MM-dd"
              onChange={handleInputChange}
              required
              className="bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-gray-100 w-full text-[10px] md:text-xs h-7 md:h-8"
            />
          </div>
          <div>
            <label
              htmlFor="eventTime"
              className="block text-[10px] md:text-xs font-medium text-gray-700 dark:text-gray-300 mb-0.5"
            >
              Time <span className="text-red-500">*</span>
            </label>
            <Input
              id="eventTime"
              name="time"
              type="time"
              value={formData.time || ""}
              onChange={handleInputChange}
              required
              className="bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-gray-100 text-[10px] md:text-xs h-7 md:h-8"
            />
          </div>
        </div>
        <div className="mb-2">
          <label
            htmlFor="eventTitle"
            className="block text-[10px] md:text-xs font-medium text-gray-700 dark:text-gray-300 mb-0.5"
          >
            Event Title <span className="text-red-500">*</span>
          </label>
          <Input
            id="eventTitle"
            name="eventtitle"
            type="text"
            value={formData.eventtitle}
            onChange={handleInputChange}
            required
            maxLength={200}
            className="bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-gray-100 text-[10px] md:text-xs h-7 md:h-8"
          />
        </div>
        <div className="mb-2 md:mb-3">
          <label
            htmlFor="eventDescription"
            className="block text-[10px] md:text-xs font-medium text-gray-700 dark:text-gray-300 mb-0.5"
          >
            Description
          </label>
          <Textarea
            id="eventDescription"
            name="description"
            value={formData.description || ""}
            onChange={handleInputChange}
            rows={1}
            className="bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-gray-100 text-[10px] md:text-xs min-h-[28px] md:min-h-[32px]"
          />
        </div>
        <div className="flex justify-end gap-1 md:gap-2">
          {editingEventId && (
            <Button
              type="button"
              variant="outline"
              onClick={resetForm}
              disabled={isSubmitting}
              className="text-[10px] md:text-xs px-1.5 py-1 md:px-2 md:py-1.5 h-6 md:h-7"
            >
              Cancel Edit
            </Button>
          )}
          <Button
            type="submit"
            className="bg-teal-600 hover:bg-teal-700 text-[10px] md:text-xs px-1.5 py-1 md:px-2 md:py-1.5 h-6 md:h-7"
            disabled={isSubmitting}
          >
            {isSubmitting
              ? editingEventId
                ? "Updating..."
                : "Adding..."
              : editingEventId
              ? "Update Event"
              : "Add Event"}
          </Button>
        </div>
      </form>

      <div className="flex-1 overflow-y-auto custom-scrollbar">
        <h3 className="text-sm md:text-lg font-medium mb-2 md:mb-3 text-teal-400 dark:text-teal-300 sticky top-0 bg-gray-950 py-1 md:py-2 z-10">
          Upcoming Events
        </h3>
        {isLoading && (
          <p className="text-gray-400 dark:text-gray-500 text-[10px] md:text-xs">
            Loading events...
          </p>
        )}
        {!isLoading && events.length === 0 && (
          <p className="text-gray-400 dark:text-gray-500 text-[10px] md:text-xs">
            No upcoming events.
          </p>
        )}

        {Object.entries(groupedEvents).map(([date, dayEvents]) => (
          <div key={date} className="mb-3 md:mb-4">
            <div className="text-[10px] md:text-xs text-gray-400 dark:text-gray-500 mb-1 md:mb-2 font-semibold">
              {date}
            </div>
            {dayEvents.map((event) => (
              <div
                key={event.id}
                className="bg-sky-100 dark:bg-sky-800/50 rounded-lg p-1.5 md:p-2 mb-1.5 md:mb-2 flex justify-between items-start border border-sky-200 dark:border-sky-700"
              >
                <div className="flex gap-1.5 md:gap-2 items-start">
                  <div className="text-gray-800 dark:text-gray-300 font-medium min-w-[50px] md:min-w-[60px] text-[10px] md:text-xs pt-px">
                    {event.time
                      ? format(parseISO(`1970-01-01T${event.time}`), "h:mm a")
                      : "All Day"}
                  </div>
                  <div>
                    <div className="font-medium text-gray-800 dark:text-gray-100 text-[10px] md:text-xs">
                      {event.eventtitle}
                    </div>
                    {event.description && (
                      <p className="text-[8px] md:text-[10px] text-gray-700 dark:text-gray-400 mt-0.5">
                        {event.description}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex gap-1 items-center flex-shrink-0">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => handleEdit(event)}
                    className="h-5 w-5 md:h-6 md:w-6 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100"
                  >
                    <PenSquare size={12} className="md:w-3 md:h-3" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDelete(event)}
                    className="h-5 w-5 md:h-6 md:w-6 text-red-500 hover:text-red-700 dark:hover:text-red-400"
                  >
                    <Trash size={12} className="md:w-3 md:h-3" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>

      <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the
              event "{eventToDelete?.eventtitle}".
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setEventToDelete(null)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
