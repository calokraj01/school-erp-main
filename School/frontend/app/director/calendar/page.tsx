import { Calendar } from "@/components/calendar";
import { EventsPanel } from "@/components/events-panel";
import { MonthSummary } from "@/components/month-summary";

export default function DirectorCalendarPage() {
  return (
    <div className="min-h-screen p-4 bg-gray-950">
      <div className="flex flex-col lg:flex-row gap-4 h-full">
        {/* Calendar Section */}
        <div className="w-full lg:w-[65%] flex flex-col">
          <div className="flex-1 min-h-[500px] lg:min-h-[600px]">
            <Calendar />
          </div>
        </div>
        {/* Events Panel */}
        <div className="w-full lg:w-[35%] h-full min-h-[400px] lg:min-h-[600px] flex flex-col gap-4">
          <EventsPanel />
          <MonthSummary />
        </div>
      </div>
    </div>
  );
}
