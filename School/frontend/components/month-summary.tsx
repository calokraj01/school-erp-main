"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import eventService from "@/lib/api/event-service"; // EventMonthCounts type is not needed here anymore
import { toast } from "sonner";

const monthOrder = [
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

// Consistent colors for each month's KPI card
const monthColors = [
  "bg-sky-200 dark:bg-sky-700",
  "bg-emerald-200 dark:bg-emerald-700",
  "bg-rose-200 dark:bg-rose-700",
  "bg-amber-200 dark:bg-amber-700",
  "bg-violet-200 dark:bg-violet-700",
  "bg-teal-200 dark:bg-teal-700",
  "bg-pink-200 dark:bg-pink-700",
  "bg-lime-200 dark:bg-lime-700",
  "bg-fuchsia-200 dark:bg-fuchsia-700",
  "bg-orange-200 dark:bg-orange-700",
  "bg-cyan-200 dark:bg-cyan-700",
  "bg-indigo-200 dark:bg-indigo-700",
];

interface MonthCountData {
  name: string;
  count: number;
  color: string;
}

export function MonthSummary() {
  const [monthlyKpiData, setMonthlyKpiData] = useState<MonthCountData[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchAndProcessEvents = async () => {
      setIsLoading(true);
      try {
        const today = new Date();
        const currentYear = today.getFullYear();
        const firstDayOfYear = `${currentYear}-01-01`;
        const lastDayOfYear = `${currentYear}-12-31`;

        // Fetch all events for the current year
        const allEventsForYear = await eventService.getEvents({
          start_date: firstDayOfYear,
          end_date: lastDayOfYear,
        });
        console.log("Fetched all events for year (KPI):", allEventsForYear);

        // Initialize counts for all months
        const calculatedCounts: { [key: string]: number } = {};
        monthOrder.forEach((monthName) => {
          calculatedCounts[monthName] = 0;
        });

        // Process events to count per month
        allEventsForYear.forEach((event) => {
          // Ensure date is parsed correctly, assuming event.eventdate is "YYYY-MM-DD"
          const eventDate = new Date(event.eventdate + "T00:00:00Z"); // Use T00:00:00Z for UTC
          const eventYear = eventDate.getUTCFullYear(); // Use UTC methods
          const eventMonthIndex = eventDate.getUTCMonth(); // Use UTC methods

          if (eventYear === currentYear) {
            const monthName = monthOrder[eventMonthIndex];
            if (monthName) {
              calculatedCounts[monthName]++;
            }
          }
        });
        console.log("Calculated month counts (KPI):", calculatedCounts);

        // Prepare data for KPI display
        const kpiData = monthOrder.map((monthName, index) => ({
          name: monthName,
          count: calculatedCounts[monthName] || 0,
          color: monthColors[index % monthColors.length],
        }));

        setMonthlyKpiData(kpiData);
      } catch (error) {
        console.error("Failed to process events for KPI summary:", error);
        toast.error("Failed to load event summary.");
        setMonthlyKpiData(
          monthOrder.map((monthName, index) => ({
            name: monthName,
            count: 0,
            color: monthColors[index % monthColors.length],
          }))
        );
      } finally {
        setIsLoading(false);
      }
    };
    fetchAndProcessEvents();
  }, []);

  if (isLoading) {
    return (
      <Card className="bg-gray-900 border-gray-700 text-gray-100">
        <CardHeader>
          <CardTitle className="text-teal-400 text-center">
            Monthly Event Counts
          </CardTitle>
        </CardHeader>
        <CardContent className="flex justify-center items-center h-[100px]">
          <p>Loading summary...</p>
        </CardContent>
      </Card>
    );
  }

  const noEvents = monthlyKpiData.every((month) => month.count === 0);

  return (
    <Card className="bg-gray-900 border-gray-700 text-gray-100 mt-2 md:mt-4 h-full flex flex-col overflow-hidden">
      <CardHeader className="flex-shrink-0 py-2 md:py-3">
        <CardTitle className="text-teal-400 text-center text-xs md:text-sm font-medium mb-0.5 md:mb-1">
          Monthly Event Counts (Current Year)
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1 overflow-y-auto custom-scrollbar p-2 md:p-3">
        {noEvents ? (
          <div className="text-center text-gray-400 py-1 text-[10px]">
            No events scheduled for this year.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-1 md:gap-1.5">
            {monthlyKpiData.map((month) => (
              <div
                key={month.name}
                className={`${month.color} rounded-lg p-0.5 md:p-1 text-center shadow-md transition-transform hover:scale-105`}
              >
                <div className="text-xs md:text-sm font-bold text-gray-800 dark:text-gray-900">
                  {month.count.toString().padStart(2, "0")}
                </div>
                <div className="text-[8px] md:text-[10px] font-medium text-gray-700 dark:text-gray-800">
                  {month.name.substring(0, 3)}
                </div>
                <div className="text-[6px] md:text-[8px] text-gray-600 dark:text-gray-700">
                  EVENTS
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
