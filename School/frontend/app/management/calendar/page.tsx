import { Calendar } from "@/components/calendar";
import { EventsPanel } from "@/components/events-panel";
import { MonthSummary } from "@/components/month-summary";

export default function CalendarPage() {
  return (
    <div style={{ minHeight: "100vh", background: "#111827" }}>
      <div style={{ margin: 12 }}>
        <div className="flex flex-col lg:flex-row gap-4 h-full">
          {/* Calendar Section */}
          <div className="w-full lg:w-[65%] flex flex-col space-y-4">
            <div className="flex-1 min-h-[500px] lg:min-h-[600px]">
              <Calendar />
            </div>
            <div className="w-full">
              <MonthSummary />
            </div>
          </div>
          {/* Events Panel */}
          <div className="w-full lg:w-[35%] h-full min-h-[400px] lg:min-h-[600px]">
            <EventsPanel />
          </div>
        </div>
      </div>
    </div>
  );
}
