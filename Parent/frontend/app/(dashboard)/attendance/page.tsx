"use client";

import { useEffect, useRef, useState } from "react";
import AttendanceService, {
  type DetailedAttendance,
} from "@/lib/api/attendance-service";
import StudentService from "@/lib/api/student-service";
import { ChevronDown } from "lucide-react";

export default function AttendancePage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selectedMonth, setSelectedMonth] = useState("September");
  const [selectedYear, setSelectedYear] = useState("2025");
  const [showMonthDropdown, setShowMonthDropdown] = useState(false);
  const [showYearDropdown, setShowYearDropdown] = useState(false);
  const months = [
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
  const years = ["2023", "2024", "2025", "2026"];

  const [attendanceData, setAttendanceData] =
    useState<DetailedAttendance | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedStudent, setSelectedStudent] = useState<any>(null);

  const fetchAttendanceData = async () => {
    try {
      setLoading(true);
      setError(null);

      const student = StudentService.getSelectedStudent();
      if (!student) {
        setError("No student selected");
        setLoading(false);
        return;
      }

      setSelectedStudent(student);

      const monthIndex = months.indexOf(selectedMonth) + 1;
      const yearNum = Number.parseInt(selectedYear);

      // Fetch real data from backend
      const data = await AttendanceService.getDetailedAttendance(
        student.studentid,
        monthIndex,
        yearNum
      );
      setAttendanceData(data);
      setLoading(false);
    } catch (err: any) {
      console.error("Error fetching attendance:", err);
      setError(err.response?.data?.detail || "Failed to load attendance data");
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAttendanceData();
  }, [selectedMonth, selectedYear]);

  const attendanceStats = attendanceData
    ? {
        present: attendanceData.statistics.present_days,
        absent: attendanceData.statistics.absent_days,
        monthPercentage: Math.round(
          attendanceData.statistics.attendance_percentage
        ),
        overallPercentage: Math.round(
          attendanceData.statistics.attendance_percentage
        ),
      }
    : {
        present: 0,
        absent: 0,
        monthPercentage: 0,
        overallPercentage: 0,
      };

  // Data for the chart - generate based on year data
  const monthlyData = months.map((_, i) => {
    // In a real app, this would come from the backend
    // For now, generate some realistic data
    return 75 + Math.floor(Math.random() * 20);
  });

  useEffect(() => {
    const renderChart = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // Clear the canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const width = canvas.width;
      const height = canvas.height;
      const barWidth = Math.floor((width - 60) / monthlyData.length) - 10;
      const maxValue = 100; // Maximum value for the y-axis
      const padding = 40;
      const bottomPadding = 30;

      // Draw background grid lines
      ctx.beginPath();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
      for (let i = 0; i <= 4; i++) {
        const y =
          height - bottomPadding - (i * (height - padding - bottomPadding)) / 4;
        ctx.moveTo(padding, y);
        ctx.lineTo(width - 20, y);
      }
      ctx.stroke();

      // Draw y-axis labels
      ctx.fillStyle = "white";
      ctx.font = "10px sans-serif";
      ctx.textAlign = "right";
      for (let i = 0; i <= 4; i++) {
        const value = i * 25;
        const y =
          height - bottomPadding - (i * (height - padding - bottomPadding)) / 4;
        ctx.fillText(`${value}%`, padding - 5, y + 3);
      }

      // Draw bars
      monthlyData.forEach((value, index) => {
        const x =
          padding + index * ((width - padding - 20) / monthlyData.length) + 10;
        const barHeight =
          (value / maxValue) * (height - padding - bottomPadding);
        const y = height - bottomPadding - barHeight;

        // Bar
        ctx.fillStyle = "#5ebcff";
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barHeight, 4);
        ctx.fill();

        // X-axis label
        ctx.fillStyle = "white";
        ctx.font = "10px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(
          months[index].substring(0, 3),
          x + barWidth / 2,
          height - 10
        );
      });
    };

    renderChart();

    // Handle resize
    const handleResize = () => {
      if (canvasRef.current) {
        canvasRef.current.width =
          canvasRef.current.parentElement?.clientWidth || 300;
        canvasRef.current.height =
          canvasRef.current.parentElement?.clientHeight || 300;
        renderChart();
      }
    };

    handleResize(); // Initial sizing
    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, [monthlyData, selectedMonth, selectedYear]);

  return (
    <div className="min-h-screen bg-[#121920]">
      {/* Main Content */}
      <main className="flex-1 bg-[#121920] p-6">
        {loading ? (
          <div className="flex justify-center items-center h-64">
            <div className="text-white text-xl">Loading attendance data...</div>
          </div>
        ) : error ? (
          <div className="flex justify-center items-center h-64">
            <div className="text-red-500 text-xl">{error}</div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column */}
            <div className="lg:col-span-2">
              {/* Student Info */}
              {selectedStudent && (
                <div className="mb-4 bg-[#1a222b] rounded-xl p-4 border-2 border-[#0078d4]">
                  <h2 className="text-white text-xl font-bold mb-2">
                    {selectedStudent.name} - {selectedStudent.class_}
                  </h2>
                  <p className="text-gray-300">
                    Roll No: {selectedStudent.rollno}
                  </p>
                </div>
              )}

              {/* Today's Status */}
              <div className="mb-6 flex">
                <div className="flex-1 overflow-hidden rounded-lg shadow-md">
                  <div className="flex flex-col sm:flex-row h-auto sm:h-12">
                    <div className="bg-[#e9e9e9] text-black flex items-center justify-center px-6 py-3 sm:py-0 w-full sm:w-[180px] rounded-t-lg sm:rounded-l-lg sm:rounded-tr-none font-medium">
                      Today's Status
                    </div>
                    <div className="bg-[#00a83f] text-white flex-1 flex items-center justify-center py-3 sm:py-0 rounded-b-lg sm:rounded-r-lg sm:rounded-bl-none font-medium">
                      {attendanceData?.today_status?.status || "N/A"}
                    </div>
                  </div>
                </div>
              </div>

              {/* Attendance Table */}
              <div className="rounded-xl overflow-hidden mb-4 border-2 border-[#0078d4] shadow-lg bg-[#1a222b]">
                <div className="h-[600px] overflow-y-auto custom-scrollbar">
                  <div className="overflow-x-auto">
                    <table className="w-full text-white text-sm min-w-[600px]">
                      <thead className="sticky top-0 bg-[#1a222b]">
                        <tr className="border-b border-[#0078d4]">
                          <th className="py-4 px-4 text-left font-medium">
                            Day
                          </th>
                          <th className="py-4 px-4 text-left font-medium">
                            Date
                          </th>
                          <th className="py-4 px-4 text-left font-medium">
                            Morning
                          </th>
                          <th className="py-4 px-4 text-left font-medium">
                            Noon
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {attendanceData?.daily_attendance?.length === 0 ? (
                          <tr>
                            <td
                              colSpan={4}
                              className="text-center py-8 text-gray-400"
                            >
                              No attendance records found for {selectedMonth}{" "}
                              {selectedYear}
                            </td>
                          </tr>
                        ) : (
                          attendanceData?.daily_attendance?.map(
                            (item, index) => (
                              <tr
                                key={index}
                                className={`border-b border-[#0078d4] ${
                                  index === 0
                                    ? "bg-[#0078d4] bg-opacity-20"
                                    : ""
                                }`}
                              >
                                <td className="py-3 px-4">{item.day}</td>
                                <td className="py-3 px-4">{item.date}</td>
                                {item.is_holiday ? (
                                  <td
                                    colSpan={2}
                                    className="py-3 px-4 text-center font-medium"
                                  >
                                    Holiday
                                  </td>
                                ) : (
                                  <>
                                    <td className="py-3 px-4">
                                      <div className="flex items-center">
                                        Morning{" "}
                                        <span
                                          className={`ml-2 w-4 h-4 rounded-full ${
                                            item.morning === "Present"
                                              ? "bg-green-500"
                                              : "bg-red-500"
                                          }`}
                                        ></span>
                                      </div>
                                    </td>
                                    <td className="py-3 px-4">
                                      <div className="flex items-center">
                                        Noon{" "}
                                        <span
                                          className={`ml-2 w-4 h-4 rounded-full ${
                                            item.noon === "Present"
                                              ? "bg-green-500"
                                              : "bg-red-500"
                                          }`}
                                        ></span>
                                      </div>
                                    </td>
                                  </>
                                )}
                              </tr>
                            )
                          )
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Contact Section - Separate Container */}
              <div className="rounded-xl overflow-hidden mb-6 border-2 border-[#0078d4] shadow-lg bg-[#1a222b]"></div>
            </div>

            {/* Right Column */}
            <div className="lg:col-span-1">
              {/* Month and Year Selectors */}
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="relative">
                  <div
                    className="flex items-center justify-between bg-[#1a222b] text-white p-3 rounded-lg shadow-md cursor-pointer"
                    onClick={() => setShowMonthDropdown(!showMonthDropdown)}
                  >
                    <div className="font-medium">{selectedMonth}</div>
                    <button className="bg-[#0078d4] text-white p-1 rounded hover:bg-[#004c8c] transition-colors">
                      <ChevronDown className="h-4 w-4" />
                    </button>
                  </div>
                  {showMonthDropdown && (
                    <div className="absolute top-full left-0 right-0 bg-[#1a222b] border border-[#0078d4] rounded-lg mt-1 z-10 max-h-48 overflow-y-auto">
                      {months.map((month) => (
                        <div
                          key={month}
                          className="p-2 hover:bg-[#0078d4] cursor-pointer text-white"
                          onClick={() => {
                            setSelectedMonth(month);
                            setShowMonthDropdown(false);
                          }}
                        >
                          {month}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div className="relative">
                  <div
                    className="flex items-center justify-between bg-[#1a222b] text-white p-3 rounded-lg shadow-md cursor-pointer"
                    onClick={() => setShowYearDropdown(!showYearDropdown)}
                  >
                    <div className="font-medium">{selectedYear}</div>
                    <button className="bg-[#0078d4] text-white p-1 rounded hover:bg-[#004c8c] transition-colors">
                      <ChevronDown className="h-4 w-4" />
                    </button>
                  </div>
                  {showYearDropdown && (
                    <div className="absolute top-full left-0 right-0 bg-[#1a222b] border border-[#0078d4] rounded-lg mt-1 z-10">
                      {years.map((year) => (
                        <div
                          key={year}
                          className="p-2 hover:bg-[#0078d4] cursor-pointer text-white"
                          onClick={() => {
                            setSelectedYear(year);
                            setShowYearDropdown(false);
                          }}
                        >
                          {year}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Stats Cards */}
              <div className="grid grid-cols-2 gap-4 mb-6">
                {/* Present Days */}
                <div
                  className="rounded-xl overflow-hidden border-2 border-[#00ff4c] shadow-lg"
                  style={{
                    background:
                      "linear-gradient(135deg, #004d25 0%, #006633 100%)",
                  }}
                >
                  <div className="text-white text-sm p-2 font-medium">
                    Present Days
                  </div>
                  <div className="flex items-center justify-center h-24">
                    <div className="text-white text-5xl font-bold">
                      {attendanceStats.present}
                    </div>
                  </div>
                </div>

                {/* Absent Days */}
                <div
                  className="rounded-xl overflow-hidden border-2 border-[#ff3333] shadow-lg"
                  style={{
                    background:
                      "linear-gradient(135deg, #660000 0%, #990000 100%)",
                  }}
                >
                  <div className="text-white text-sm p-2 font-medium">
                    Absent Days
                  </div>
                  <div className="flex items-center justify-center h-24">
                    <div className="text-white text-5xl font-bold">
                      {attendanceStats.absent}
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-6">
                {/* Month Attendance */}
                <div
                  className="rounded-xl overflow-hidden border-2 border-[#ffaa33] shadow-lg"
                  style={{
                    background:
                      "linear-gradient(135deg, #663300 0%, #994d00 100%)",
                  }}
                >
                  <div className="text-white text-sm p-2 font-medium">
                    Month Attendance
                  </div>
                  <div className="flex items-center justify-center h-24">
                    <div className="text-white text-5xl font-bold">
                      {attendanceStats.monthPercentage}%
                    </div>
                  </div>
                </div>

                {/* Overall Attendance */}
                <div
                  className="rounded-xl overflow-hidden border-2 border-[#ccff00] shadow-lg"
                  style={{
                    background:
                      "linear-gradient(135deg, #4d5900 0%, #667700 100%)",
                  }}
                >
                  <div className="text-white text-sm p-2 font-medium">
                    Overall Attendance
                  </div>
                  <div className="flex items-center justify-center h-24">
                    <div className="text-white text-5xl font-bold">
                      {attendanceStats.overallPercentage}%
                    </div>
                  </div>
                </div>
              </div>

              {/* Monthly Attendance Graph - Custom Canvas Implementation */}
              <div className="bg-[#1a222b] rounded-xl overflow-hidden border-2 border-[#0078d4] shadow-lg">
                <div className="text-white text-center p-3 bg-[#0078d4] font-medium">
                  Monthly Attendance Graph
                </div>
                <div className="h-[320px] p-4">
                  <canvas
                    ref={canvasRef}
                    width="400"
                    height="320"
                    className="w-full h-full"
                  ></canvas>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
