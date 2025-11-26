"use client";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import ManagementDashboardService, {
  type ManagementDashboardData,
} from "@/lib/api/management-dashboard-service";

export default function ManagementDashboard() {
  const [dashboardData, setDashboardData] =
    useState<ManagementDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDateSpecificLoading, setIsDateSpecificLoading] = useState(false);
  const [lastFetchedDate, setLastFetchedDate] = useState<string | null>(null);

  // Use current date
  const selectedDate = new Date();

  // Fetch initial dashboard data only once on mount
  useEffect(() => {
    async function fetchInitialData() {
      console.log("Fetching initial dashboard data...");
      setIsLoading(true);
      try {
        const data = await ManagementDashboardService.getManagementDashboard();
        console.log("Initial dashboard data received:", data);
        setDashboardData(data);
      } catch (error) {
        console.error("Error fetching initial dashboard data:", error);
        toast.error("Failed to load dashboard data. Please try again.");
        setDashboardData(null);
      } finally {
        setIsLoading(false);
      }
    }

    fetchInitialData();
  }, []); // Empty dependency array - only run once on mount

  // Fetch date-specific data when selectedDate changes
  useEffect(() => {
    // Skip if initial data is still loading
    if (isLoading || !dashboardData) {
      return;
    }

    // Format the date to YYYY-MM-DD for API and comparison
    const formattedDate = selectedDate.toISOString().split("T")[0];

    // Skip if we've already fetched this date
    if (formattedDate === lastFetchedDate) {
      return;
    }

    async function fetchDateSpecificData() {
      console.log("Fetching date-specific data for:", formattedDate);
      setIsDateSpecificLoading(true);
      try {
        const [classDisruptions, availableTeachersData] = await Promise.all([
          ManagementDashboardService.getClassDisruptions(formattedDate),
          ManagementDashboardService.getAvailableTeachers(formattedDate),
        ]);

        console.log(
          "Date-specific data received - Class disruptions:",
          classDisruptions
        );
        console.log(
          "Date-specific data received - Available teachers:",
          availableTeachersData
        );

        // Update only the relevant parts of dashboardData
        setDashboardData((prevData) => {
          if (!prevData) return null;
          return {
            ...prevData,
            classDisruptions: classDisruptions || [],
            availableTeachers: availableTeachersData || [],
          };
        });

        // Remember this date to avoid duplicate fetches
        setLastFetchedDate(formattedDate);
      } catch (error) {
        console.error("Error fetching date-specific data:", error);
        toast.error("Failed to load data for the selected date.");
        // Set empty arrays on error
        setDashboardData((prevData) => {
          if (!prevData) return null;
          return {
            ...prevData,
            classDisruptions: [],
            availableTeachers: [],
          };
        });
      } finally {
        setIsDateSpecificLoading(false);
      }
    }

    fetchDateSpecificData();
  }, [selectedDate, isLoading, lastFetchedDate]); // Only depend on selectedDate and loading state

  const formatDate = (date: Date) => {
    return date.toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-[calc(100vh-100px)]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#0d9488]"></div>
      </div>
    );
  }

  if (!dashboardData) {
    return (
      <div className="text-center text-white p-8">
        <h2 className="text-xl mb-4">Dashboard data unavailable</h2>
        <p>Please check your connection or try again later.</p>
      </div>
    );
  }

  const classDisruptions = dashboardData.classDisruptions || [];
  const availableTeachers = dashboardData.availableTeachers || [];

  return (
    <div style={{ minHeight: "100vh", background: "#111827" }}>
      <div style={{ margin: 12 }}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-6 auto-rows-max">
          {/* Left Column - Profile and Attendance */}
          <div className="lg:col-span-5 space-y-4">
            {/* Profile Card */}
            <div className="flex flex-col sm:flex-row gap-4 bg-black p-4 md:p-6 rounded-lg border-2 border-[#0d9488] text-white min-h-[180px] sm:min-h-[160px]">
              <div className="w-full sm:w-[120px] h-[120px] rounded bg-gray-700 flex items-center justify-center flex-shrink-0">
                <div className="w-20 h-20 rounded-full bg-[#0d9488] flex items-center justify-center text-white text-2xl font-bold">
                  {dashboardData.profile.name.substring(0, 1).toUpperCase()}
                  {dashboardData.profile.name.split(" ").length > 1 &&
                  dashboardData.profile.name.split(" ")[1]
                    ? dashboardData.profile.name
                        .split(" ")[1]
                        .substring(0, 1)
                        .toUpperCase()
                    : ""}
                </div>
              </div>
              <div className="flex-1 flex flex-col justify-center">
                <div className="bg-[#0d9488] text-white p-2 px-3 text-base rounded-sm mb-3 inline-block w-fit">
                  {dashboardData.profile.name}
                </div>
                <div className="text-sm space-y-2">
                  <p>
                    <span className="font-semibold">Email: </span>
                    <span className="break-all">
                      {dashboardData.profile.email}
                    </span>
                  </p>
                  <p>
                    <span className="font-semibold">Phone: </span>
                    {dashboardData.profile.phone}
                  </p>
                  <p>
                    <span className="font-semibold">Role: </span>
                    {dashboardData.profile.role}
                  </p>
                </div>
              </div>
            </div>

            {/* Attendance Boxes */}
            <div className="bg-black text-white border-2 border-[#0d9488] rounded-lg overflow-hidden min-h-[280px]">
              <h3 className="text-center font-semibold bg-[#0d9488] text-white py-3 text-lg">
                Attendance Overview
              </h3>
              <div className="p-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-[#1a2e22] p-4 rounded-lg text-center min-h-[100px] flex flex-col justify-center">
                    <div className="text-sm text-gray-300 mb-2">
                      Present Days
                    </div>
                    <div className="text-3xl font-bold text-[#4ade80]">22</div>
                  </div>
                  <div className="bg-[#2d1a1a] p-4 rounded-lg text-center min-h-[100px] flex flex-col justify-center">
                    <div className="text-sm text-gray-300 mb-2">
                      Absent Days
                    </div>
                    <div className="text-3xl font-bold text-[#f87171]">05</div>
                  </div>
                  <div className="bg-[#3a2a1a] p-4 rounded-lg text-center min-h-[100px] flex flex-col justify-center">
                    <div className="text-sm text-gray-300 mb-2">
                      Monthly Attendance
                    </div>
                    <div className="text-3xl font-bold text-[#f59e0b]">85%</div>
                  </div>
                  <div className="bg-[#2d2a1a] p-4 rounded-lg text-center min-h-[100px] flex flex-col justify-center">
                    <div className="text-sm text-gray-300 mb-2">
                      Overall Attendance
                    </div>
                    <div className="text-3xl font-bold text-[#d4d41a]">76%</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Notifications */}
            <div className="border-2 border-[#0d9488] rounded-lg min-h-[200px]">
              <h3 className="text-center font-semibold bg-[#0d9488] text-white py-1.5 text-lg rounded-t-lg">
                Notifications
              </h3>
              <div className="bg-black p-3 min-h-[120px] rounded-b-lg">
                <div className="space-y-2 max-h-[100px] overflow-y-auto custom-scrollbar">
                  {dashboardData.notifications.length > 0 ? (
                    dashboardData.notifications.map((notification, index) => (
                      <NotificationItem
                        key={index}
                        text={notification.text}
                        active={notification.active}
                      />
                    ))
                  ) : (
                    <div className="text-center text-gray-400 py-3 text-sm">
                      No notifications
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Right Column */}
          <div className="lg:col-span-7 space-y-4">
            {/* Class Disruptions and Available Teachers */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-[#0f172a] rounded-xl overflow-hidden border border-[#0d9488] min-h-[400px]">
                <div className="bg-[#0d9488] text-white text-center py-3 font-medium text-lg">
                  Class Disruptions
                </div>
                <div className="p-4 relative min-h-[350px]">
                  {isDateSpecificLoading && (
                    <div className="absolute inset-0 bg-black/30 flex items-center justify-center z-10 rounded-lg">
                      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-white"></div>
                    </div>
                  )}
                  <div className="grid grid-cols-2 text-sm text-[#38bdf8] mb-4">
                    <div className="text-left pl-3 bg-white text-black rounded-md py-2 px-3 mx-1 font-medium">
                      Period
                    </div>
                    <div className="text-right pr-3 bg-white text-black rounded-md py-2 px-3 mx-1 font-medium">
                      Class
                    </div>
                  </div>
                  <div className="max-h-[280px] overflow-y-auto custom-scrollbar">
                    {!isDateSpecificLoading &&
                      classDisruptions.length === 0 && (
                        <div className="text-center text-gray-400 py-12 text-lg">
                          No class disruptions for this date
                        </div>
                      )}
                    {classDisruptions.map((disruption, index) => (
                      <ClassDisruptionRow
                        key={`${disruption.period}-${index}`}
                        period={disruption.period}
                        classes={disruption.classes}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="bg-[#0f172a] rounded-xl overflow-hidden border border-[#0d9488] min-h-[400px]">
                <div className="bg-[#0d9488] text-white text-center py-3 font-medium text-lg">
                  Available Teachers
                </div>
                <div className="p-4 relative min-h-[350px]">
                  {isDateSpecificLoading && (
                    <div className="absolute inset-0 bg-black/30 flex items-center justify-center z-10 rounded-lg">
                      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-white"></div>
                    </div>
                  )}
                  <div className="grid grid-cols-3 text-sm text-[#38bdf8] mb-4">
                    <div className="text-left pl-2 bg-white text-black rounded-md py-2 px-2 mx-1 font-medium">
                      Period
                    </div>
                    <div className="text-center bg-white text-black rounded-md py-2 px-2 mx-1 font-medium">
                      Teacher
                    </div>
                    <div className="text-right pr-2 bg-white text-black rounded-md py-2 px-2 mx-1 font-medium">
                      Subject
                    </div>
                  </div>
                  <div className="max-h-[280px] overflow-y-auto custom-scrollbar">
                    {!isDateSpecificLoading &&
                      availableTeachers.length === 0 && (
                        <div className="text-center text-gray-400 py-12 text-lg">
                          No available teachers for this date
                        </div>
                      )}
                    {availableTeachers.map((available, index) => (
                      <AvailableTeacherRow
                        key={`${available.period}-${index}`}
                        period={available.period}
                        teachers={available.teachers}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Total Attendance */}
            <div className="border-2 border-[#0d9488] rounded-lg overflow-hidden bg-black min-h-[200px]">
              <div className="bg-[#0d9488] text-white text-center py-2 text-lg font-medium">
                Total Attendance
              </div>
              <div className="flex flex-wrap justify-around py-4 px-4 min-h-[120px] items-center gap-4">
                <AttendanceChart
                  label="Student"
                  percentage={dashboardData.attendance.student}
                  color="#0d9488"
                />
                <AttendanceChart
                  label="Teacher"
                  percentage={dashboardData.attendance.teacher}
                  color="#e11d48"
                />
                <AttendanceChart
                  label="Staff"
                  percentage={dashboardData.attendance.staff}
                  color="#0d9488"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Component definitions remain the same...
interface NotificationItemProps {
  text: string;
  active: boolean;
}

function NotificationItem({ text, active }: NotificationItemProps) {
  const bgColor = active ? "bg-white" : "bg-gray-800";
  const textColor = active ? "text-black" : "text-white";

  return (
    <div
      className={`flex items-start gap-1 text-sm p-1.5 rounded-lg ${bgColor} ${textColor} min-h-[24px]`}
    >
      <div
        className={`w-3.5 h-3.5 rounded-full mt-0.5 flex-shrink-0 ${
          active ? "bg-[#0d9488]" : "border-2 border-gray-400"
        }`}
      >
        {active && <div className="w-1 h-1 bg-white rounded-full m-0.5"></div>}
      </div>
      <div className="flex-1 leading-relaxed">{text}</div>
    </div>
  );
}

interface ClassDisruptionRowProps {
  period: string;
  classes: Array<{ name: string; subject: string }>;
}

function ClassDisruptionRow({ period, classes }: ClassDisruptionRowProps) {
  return (
    <div className="mb-3 text-white text-sm">
      <div className="flex gap-2">
        <div className="w-1/3 bg-[#0f172a] border border-[#1e293b] rounded-md flex items-center justify-center p-3 min-h-[60px]">
          <div className="text-[#38bdf8] font-medium">{period}</div>
        </div>
        <div className="w-2/3 bg-[#0f172a] border border-[#1e293b] rounded-md p-3 min-h-[60px]">
          <div className="space-y-2">
            {classes.map((cls, index) => (
              <div
                key={`${cls.name}-${index}`}
                className="flex justify-between items-center py-1"
              >
                <div className="font-medium">{cls.name}</div>
                <div className="text-gray-300">{cls.subject}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

interface AvailableTeacherRowProps {
  period: string;
  teachers: Array<{ name: string; subject: string | null }>;
}

function AvailableTeacherRow({ period, teachers }: AvailableTeacherRowProps) {
  return (
    <div className="mb-3 text-white text-sm">
      <div className="flex gap-2">
        <div className="w-1/4 bg-[#0f172a] border border-[#1e293b] rounded-md flex items-center justify-center p-3 min-h-[60px]">
          <div className="text-[#38bdf8] font-medium">{period}</div>
        </div>
        <div className="w-3/4 bg-[#0f172a] border border-[#1e293b] rounded-md p-3 min-h-[60px]">
          <div className="space-y-2">
            {teachers.map((teacher, index) => (
              <div
                key={`${teacher.name}-${index}`}
                className="grid grid-cols-2 items-center py-1"
              >
                <div className="text-left font-medium">{teacher.name}</div>
                <div className="text-right text-gray-300">
                  {teacher.subject || "N/A"}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

interface AttendanceChartProps {
  label: string;
  percentage: number;
  color: string;
}

function AttendanceChart({ label, percentage, color }: AttendanceChartProps) {
  return (
    <div className="flex flex-col items-center">
      <div className="relative w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24">
        <svg className="w-full h-full" viewBox="0 0 42 42">
          <circle
            cx="21"
            cy="21"
            r="15.915"
            fill="transparent"
            stroke="#1e293b"
            strokeWidth="3"
          />
          <circle
            cx="21"
            cy="21"
            r="15.915"
            fill="transparent"
            stroke={color}
            strokeWidth="3"
            strokeDasharray={`${percentage} ${100 - percentage}`}
            strokeDashoffset="25"
            transform="rotate(-90 21 21)"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center text-base sm:text-lg md:text-xl font-bold text-white">
          {percentage}%
        </div>
      </div>
      <div className="mt-1 text-sm sm:text-base text-white font-medium">
        {label}
      </div>
    </div>
  );
}

// Custom scrollbar styles
const customScrollbarStyles = `
  .custom-scrollbar::-webkit-scrollbar {
    width: 8px;
    height: 8px;
  }

  .custom-scrollbar::-webkit-scrollbar-track {
    background: #1a1a1a;
    border-radius: 4px;
  }

  .custom-scrollbar::-webkit-scrollbar-thumb {
    background: #0d9488;
    border-radius: 4px;
  }

  .custom-scrollbar::-webkit-scrollbar-thumb:hover {
    background: #0f766e;
  }

  .custom-scrollbar {
    scrollbar-width: thin;
    scrollbar-color: #0d9488 #1a1a1a;
  }
`;

// Add styles to document head
if (typeof document !== "undefined") {
  const styleElement = document.createElement("style");
  styleElement.textContent = customScrollbarStyles;
  document.head.appendChild(styleElement);
}
