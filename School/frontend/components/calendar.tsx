"use client";

import { useEffect, useState, useCallback } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  format,
  addMonths,
  subMonths,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  isEqual,
  parseISO,
} from "date-fns";
import eventService, { type Event as ApiEvent } from "@/lib/api/event-service"; // Assuming event-service is here

console.log("calendar.tsx: Script loaded and parsed by browser.");

// Define the structure for a day cell in the calendar
interface CalendarDay {
  date: Date;
  isCurrentMonth: boolean;
  isToday: boolean;
  events: ApiEvent[];
}

export function Calendar() {
  console.log("Calendar component: Function body executing (render starts).");

  const [currentDisplayDate, setCurrentDisplayDate] = useState(() => {
    const initialDate = new Date(2025, 5, 1); // June 2025 default
    console.log(
      "Calendar component: Initializing currentDisplayDate state to:",
      initialDate
    );
    return initialDate;
  });
  const [monthEvents, setMonthEvents] = useState<ApiEvent[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [calendarGrid, setCalendarGrid] = useState<CalendarDay[][]>([]);

  const fetchEventsForMonth = useCallback(
    async (year: number, month: number) => {
      console.log(
        `Calendar component: fetchEventsForMonth called for year: ${year}, month: ${
          month + 1
        }`
      );
      setIsLoading(true);
      setError(null);
      const startDate = format(
        startOfMonth(new Date(year, month)),
        "yyyy-MM-dd"
      );
      const endDate = format(endOfMonth(new Date(year, month)), "yyyy-MM-dd");
      console.log(
        `Calendar component: Fetching events from ${startDate} to ${endDate}`
      );
      try {
        const events = await eventService.getEvents({
          start_date: startDate,
          end_date: endDate,
        });
        console.log("Calendar component: Fetched events:", events);
        setMonthEvents(events);
      } catch (err) {
        console.error("Calendar component: Error fetching events:", err);
        setError("Failed to load events.");
        setMonthEvents([]); // Clear events on error
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    console.log(
      "Calendar component: useEffect for fetching events triggered. currentDisplayDate:",
      currentDisplayDate
    );
    if (currentDisplayDate) {
      fetchEventsForMonth(
        currentDisplayDate.getFullYear(),
        currentDisplayDate.getMonth()
      );
    }
  }, [currentDisplayDate, fetchEventsForMonth]);

  const generateCalendarDays = useCallback(
    (dateInMonth: Date, events: ApiEvent[]): CalendarDay[][] => {
      console.log(
        "Calendar component: generateCalendarDays called for date:",
        dateInMonth
      );
      const monthStart = startOfMonth(dateInMonth);
      const monthEnd = endOfMonth(dateInMonth);
      const startDate = startOfWeek(monthStart, { weekStartsOn: 0 }); // Assuming week starts on Sunday (0)
      const endDate = endOfWeek(monthEnd, { weekStartsOn: 0 });

      const days = eachDayOfInterval({ start: startDate, end: endDate });
      const today = new Date();

      const grid: CalendarDay[][] = [];
      let week: CalendarDay[] = [];

      days.forEach((day, index) => {
        const dayEvents = events.filter((event) =>
          isEqual(startOfDay(parseISO(event.eventdate)), startOfDay(day))
        );

        week.push({
          date: day,
          isCurrentMonth: day.getMonth() === dateInMonth.getMonth(),
          isToday: isEqual(startOfDay(day), startOfDay(today)),
          events: dayEvents,
        });

        if ((index + 1) % 7 === 0) {
          grid.push(week);
          week = [];
        }
      });
      console.log("Calendar component: Generated calendar grid:", grid);
      return grid;
    },
    []
  );

  // Add startOfWeek and endOfWeek helper functions if not available from date-fns directly in this version
  // For simplicity, assuming date-fns has them or they are polyfilled.
  // If not, you'd need to implement them:
  const startOfWeek = (date: Date, { weekStartsOn = 0 } = {}) => {
    const day = date.getDay();
    const diff = (day < weekStartsOn ? day + 7 : day) - weekStartsOn;
    return new Date(date.setDate(date.getDate() - diff));
  };

  const endOfWeek = (date: Date, { weekStartsOn = 0 } = {}) => {
    const sow = startOfWeek(date, { weekStartsOn });
    return new Date(sow.setDate(sow.getDate() + 6));
  };
  const startOfDay = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  };

  useEffect(() => {
    console.log(
      "Calendar component: useEffect for generating grid triggered. currentDisplayDate:",
      currentDisplayDate,
      "monthEvents count:",
      monthEvents.length
    );
    if (currentDisplayDate) {
      const newGrid = generateCalendarDays(currentDisplayDate, monthEvents);
      setCalendarGrid(newGrid);
    }
  }, [currentDisplayDate, monthEvents, generateCalendarDays]);

  const handlePrevMonth = useCallback(() => {
    console.log("Calendar component: handlePrevMonth clicked.");
    setCurrentDisplayDate((prevDate) => {
      console.log("Calendar component: handlePrevMonth - prevDate:", prevDate);
      const newDate = subMonths(prevDate, 1);
      console.log("Calendar component: handlePrevMonth - newDate:", newDate);
      return newDate;
    });
  }, []);

  const handleNextMonth = useCallback(() => {
    console.log("Calendar component: handleNextMonth clicked.");
    setCurrentDisplayDate((prevDate) => {
      console.log("Calendar component: handleNextMonth - prevDate:", prevDate);
      const newDate = addMonths(prevDate, 1);
      console.log("Calendar component: handleNextMonth - newDate:", newDate);
      return newDate;
    });
  }, []);

  const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  // Ensure the JSX correctly uses these handlers and displays the dynamic month name
  return (
    <div className="bg-gray-950 rounded-lg p-1 md:p-2 border border-gray-700 h-full flex flex-col overflow-hidden">
      <div className="flex justify-between items-center mb-1 flex-shrink-0">
        <ChevronLeft
          className="cursor-pointer text-gray-400 hover:text-white h-3 w-3 md:h-4 md:w-4"
          onClick={handlePrevMonth}
        />
        <h2 className="text-xs md:text-sm font-semibold text-white">
          {currentDisplayDate
            ? format(currentDisplayDate, "MMMM yyyy")
            : "Loading..."}
        </h2>
        <ChevronRight
          className="cursor-pointer text-gray-400 hover:text-white h-3 w-3 md:h-4 md:w-4"
          onClick={handleNextMonth}
        />
      </div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-7 gap-px bg-gray-700 border border-gray-700 flex-1 overflow-y-auto custom-scrollbar">
        {weekDays.map((day) => (
          <div
            key={day}
            className="text-center py-0.5 md:py-1 bg-gray-800 text-teal-400 text-[10px] md:text-xs font-medium sticky top-0 z-10"
          >
            {day}
          </div>
        ))}
        {calendarGrid.flat().map((dayCell, index) => (
          <div
            key={index}
            className={`p-0.5 md:p-1 min-h-[24px] md:min-h-[32px] lg:min-h-[40px] relative overflow-y-auto custom-scrollbar
                        ${
                          dayCell.isCurrentMonth
                            ? "bg-gray-900"
                            : "bg-gray-800 text-gray-500"
                        }
                        ${
                          dayCell.isToday
                            ? "ring-1 ring-teal-500 ring-inset"
                            : ""
                        }`}
          >
            <span
              className={`text-[10px] md:text-xs ${
                dayCell.isCurrentMonth ? "text-white" : "text-gray-600"
              }`}
            >
              {format(dayCell.date, "d")}
            </span>
            <div className="mt-0.5 space-y-0.5 text-[6px] md:text-[8px] max-h-[12px] md:max-h-[16px] lg:max-h-[20px] overflow-y-auto custom-scrollbar">
              {dayCell.events.map((event) => (
                <div
                  key={event.id}
                  className="bg-sky-700 text-white px-0.5 py-0.5 rounded truncate"
                  title={event.eventtitle}
                >
                  {event.eventtitle}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      {isLoading && (
        <div className="text-center text-white p-0.5 text-[10px] flex-shrink-0">
          Loading events...
        </div>
      )}
      {error && (
        <div className="text-center text-red-500 p-0.5 text-[10px] flex-shrink-0">
          {error}
        </div>
      )}
    </div>
  );
}
