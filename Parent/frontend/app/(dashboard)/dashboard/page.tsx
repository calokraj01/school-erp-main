"use client";

import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import Image from "next/image";
import { ChevronDown, Edit, CheckCircle, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import { Bar } from "react-chartjs-2";
import dynamic from "next/dynamic";
import { studentProfile, dashboardData } from "@/lib/mock-data";
import Link from "next/link";
import ParentAuthService from "@/lib/api/parent-auth-service";
import StudentService from "@/lib/api/student-service";
import { ExamResultsService, ExamResult } from "@/lib/api/exam-results-service";

// Register ChartJS components
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

// Dynamically import the Bar component to avoid SSR issues
const DynamicBar = dynamic(() => Promise.resolve(Bar), { ssr: false });

export default function Dashboard() {
  const [isMounted, setIsMounted] = useState(false);
  const [showAllNotifications, setShowAllNotifications] = useState(false);
  const [isProfileExpanded, setIsProfileExpanded] = useState(false);
  // Always expanded, no state needed
  const isExamExpanded = true;
  const [selectedSubject, setSelectedSubject] = useState<string | null>(null);
  const [selectedExam, setSelectedExam] = useState("Half-Yearly");
  const [showExamDropdown, setShowExamDropdown] = useState(false);
  const [parentProfile, setParentProfile] = useState<{
    name: string;
    phone: string;
  }>({ name: "", phone: "" });
  const [student, setStudent] = useState<{
    class_: string;
    bus: boolean;
    name: string;
    studentid: string;
  }>({
    class_: "",
    bus: false,
    name: "",
    studentid: "",
  });
  const [examResults, setExamResults] = useState<ExamResult[]>([]);
  const [examSubjects, setExamSubjects] = useState<string[]>([]);
  const [examTypes, setExamTypes] = useState<string[]>([
    "Half-Yearly",
    "Quarterly",
    "Annual",
    "Unit Test 1",
    "Unit Test 2",
    "Unit Test 3",
  ]);

  useEffect(() => {
    setIsMounted(true);
    // Fetch parent profile
    ParentAuthService.getProfile().then((profile) => {
      setParentProfile({ name: profile.name, phone: profile.phone });
    });
    // Get selected student from localStorage
    const selected = StudentService.getSelectedStudent();
    if (selected) {
      setStudent({
        class_: selected.class_,
        bus: selected.bus,
        name: selected.name,
        studentid: selected.studentid,
      });
    }
  }, []);

  // Fetch exam results when student or selectedExam changes
  useEffect(() => {
    if (!student || !student.studentid || !selectedExam) return;
    ExamResultsService.getExamResults(student.studentid, selectedExam).then(
      (data) => {
        setExamResults(data.results);
        setExamSubjects(data.results.map((r) => r.subject));
      }
    );
  }, [student.studentid, selectedExam]);

  if (!isMounted) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-4rem)]">
        Loading...
      </div>
    );
  }

  // Chart data from real results
  const chartData = {
    labels: examSubjects,
    datasets: [
      {
        label: "Score",
        data: examResults.map((item) => item.marks),
        backgroundColor: "#BBE1FA",
        borderColor: "#BBE1FA",
        borderWidth: 1,
        borderRadius: 0,
        barThickness: 30,
      },
    ],
  };

  // Chart options
  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        backgroundColor: "white",
        titleColor: "black",
        bodyColor: "black",
        titleFont: {
          size: 12,
          weight: "bold",
        },
        bodyFont: {
          size: 12,
        },
        padding: 8,
        cornerRadius: 4,
        displayColors: false,
        callbacks: {
          title: () => "",
          label: (context) => `${context.parsed.y}%`,
        },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        max: 100,
        grid: {
          color: "rgba(255, 255, 255, 0.1)",
        },
        ticks: {
          color: "rgba(255, 255, 255, 0.7)",
          font: {
            size: 10,
          },
          callback: (value) => `${value}`,
        },
        border: {
          display: false,
        },
      },
      x: {
        grid: {
          display: false,
        },
        ticks: {
          color: "rgba(255, 255, 255, 0.7)",
          font: {
            size: 10,
          },
        },
        border: {
          display: false,
        },
      },
    },
  };

  // Display notifications based on showAllNotifications state
  const displayedNotifications = showAllNotifications
    ? dashboardData.notifications
    : dashboardData.notifications.slice(0, 6);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 mt-6 max-w-7xl mx-auto responsive-dashboard-grid">
        {/* Left Column - Profile and Attendance */}
        <div className="md:col-span-5 space-y-4 md:col-start-2">
          {/* Student Profile Card */}
          <div className="rounded-xl overflow-hidden border border-[#0199FF] h-fit">
            <div className="bg-[#0199FF] p-2 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <h2 className="text-white font-medium text-lg">
                  {student.name}
                </h2>
              </div>
            </div>
            <div
              className={`flex flex-col sm:flex-row bg-[#1a2530] transition-all duration-300 ${
                isProfileExpanded ? "max-h-[500px]" : "max-h-[120px]"
              }`}
            >
              <div className="w-full sm:w-[120px] h-[120px] flex items-center justify-center">
                <div className="w-[90px] h-[90px] rounded-full bg-[#0199FF] flex items-center justify-center">
                  <span className="text-white text-3xl font-bold">
                    {student.name
                      ? student.name
                          .split(" ")
                          .map((n) => n[0])
                          .join("")
                          .toUpperCase()
                      : "S"}
                  </span>
                </div>
              </div>
              <div className="flex-1 py-1 px-3 ml-0 sm:ml-2 mt-2">
                <div className="flex items-center gap-2">
                  <span className="text-gray-300 text-sm">Class :</span>
                  <span className="text-3xl font-bold text-[#0199FF]">
                    {student.class_}
                  </span>
                </div>
                <div className="flex items-center">
                  <span className="text-gray-300 text-sm">Parent :</span>
                  <span className="ml-2 text-sm">{parentProfile.name}</span>
                </div>
                <div className="flex items-center">
                  <span className="text-gray-300 text-sm">Parent Phone :</span>
                  <span className="ml-2 text-sm">{parentProfile.phone}</span>
                </div>
                <div className="flex items-center">
                  <span className="text-gray-300 text-sm">Bus Service :</span>
                  <span className="ml-2 text-sm">
                    {student.bus ? "Yes" : "No"}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Attendance Card */}
          <Card className="border border-[#0199FF] rounded-xl overflow-hidden">
            <div className="bg-[#0199FF] p-3 flex justify-center items-center rounded-t-xl">
              <h2 className="text-white font-medium">Attendance</h2>
            </div>
            <CardContent className="p-0 bg-black rounded-b-xl">
              <div className="flex flex-col md:flex-row md:items-stretch custom-attendance-responsive">
                <div className="flex-1">
                  {[
                    {
                      day: "SAT",
                      date: "22 DEC 2024",
                      status: "Present",
                      morning: true,
                      noon: false,
                      isHoliday: false,
                    },
                    {
                      day: "SUN",
                      date: "23 DEC 2024",
                      status: "Holiday",
                      isHoliday: true,
                    },
                    {
                      day: "MON",
                      date: "24 DEC 2024",
                      status: "Present",
                      morning: true,
                      noon: true,
                      isHoliday: false,
                      highlight: true,
                    },
                    {
                      day: "TUE",
                      date: "25 DEC 2024",
                      status: "Christmas",
                      isHoliday: true,
                    },
                  ].map((item, index) => (
                    <div
                      key={index}
                      className={cn(
                        "p-2 flex items-center",
                        item.highlight && "bg-[#0199FF]/20"
                      )}
                    >
                      <div className="flex-1">
                        <span
                          className={cn(
                            "font-medium",
                            item.highlight && "text-[#BBE1FA]"
                          )}
                        >
                          {item.day} - {item.date}
                        </span>
                      </div>

                      {item.isHoliday ? (
                        <div className="text-[#BBE1FA]">{item.status}</div>
                      ) : (
                        <div className="flex gap-3 mr-2">
                          <div className="w-4 h-4 rounded-full bg-green-500"></div>
                          <div
                            className={`w-4 h-4 rounded-full ${
                              item.noon ? "bg-green-500" : "bg-red-500"
                            }`}
                          ></div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                <div className="p-4 flex items-center justify-center">
                  <div className="relative w-24 h-24">
                    <svg className="w-full h-full" viewBox="0 0 100 100">
                      <circle
                        cx="50"
                        cy="50"
                        r="40"
                        fill="none"
                        stroke="rgba(0, 255, 0, 0.2)"
                        strokeWidth="8"
                      />
                      <circle
                        cx="50"
                        cy="50"
                        r="40"
                        fill="none"
                        stroke="#00ff00"
                        strokeWidth="8"
                        strokeDasharray="251.2"
                        strokeDashoffset="5"
                        transform="rotate(-90 50 50)"
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center text-xl font-bold text-green-500">
                      98%
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Notifications */}
        <div className="md:col-span-5">
          <Card className="border border-[#0199FF] rounded-xl overflow-hidden h-full">
            <div className="bg-[#0199FF] p-3 flex justify-between items-center">
              <h2 className="text-white font-medium">Notifications</h2>
              <button
                onClick={() => setShowAllNotifications(!showAllNotifications)}
                className="text-white text-xs bg-blue-700 px-2 py-1 rounded hover:bg-blue-800 transition-colors"
              >
                {showAllNotifications ? "Show Less" : "View All"}
              </button>
            </div>
            <div className="flex flex-col h-[calc(100%-48px)]">
              {displayedNotifications.map((item, index) => (
                <div
                  key={index}
                  className={`flex items-center p-3 flex-1 ${
                    index % 2 === 0
                      ? "bg-[#BBE1FA] text-black"
                      : "bg-black text-white"
                  }`}
                >
                  <div
                    className={`w-3 h-3 rounded-full mr-3 ${
                      item.isNew ? "bg-[#0199FF]" : "border border-gray-500"
                    }`}
                  ></div>
                  <span className="text-sm">{item.text}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Empty column to balance layout */}
        <div className="md:col-span-2"></div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 max-w-7xl mx-auto responsive-dashboard-grid">
        {/* Examinations Section - Updated with Chart.js */}
        <div className="md:col-span-10 md:col-start-2 space-y-4 w-full">
          <Card className="border border-[#0199FF] rounded-xl overflow-hidden">
            <div className="bg-[#0199FF] p-3 flex justify-center items-center rounded-t-xl">
              <div className="flex items-center gap-2 relative">
                <h2 className="text-white font-medium">
                  {selectedExam} Examinations
                </h2>
                <ChevronDown
                  className="h-5 w-5 text-white cursor-pointer"
                  onClick={(e) => {
                    e.preventDefault();
                    setShowExamDropdown(!showExamDropdown);
                  }}
                />

                {/* Exam Selection Dropdown */}
                {showExamDropdown && (
                  <div className="absolute top-full left-0 mt-1 bg-white text-black rounded-md shadow-lg z-10 w-40">
                    {examTypes.map((exam) => (
                      <div
                        key={exam}
                        className="px-4 py-2 hover:bg-gray-100 cursor-pointer"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setSelectedExam(exam);
                          setShowExamDropdown(false);
                        }}
                      >
                        {exam} Examinations
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <CardContent className="p-0 bg-black rounded-b-xl">
              <div className="p-4">
                <div className="h-[220px]">
                  {isMounted && (
                    <DynamicBar data={chartData} options={chartOptions} />
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* No right column, examination section now occupies full width */}

        {/* Empty column to balance layout */}
        <div className="md:col-span-2"></div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 max-w-7xl mx-auto responsive-dashboard-grid">
        <div className="md:col-span-10 md:col-start-2 grid grid-cols-1 md:grid-cols-2 gap-4">
          <Link
            href="/fee"
            className="rounded-xl overflow-hidden border border-[#0199FF] flex hover:shadow-lg transition-shadow"
          >
            <div className="bg-[#0199FF] p-3 flex justify-center items-center w-1/4">
              <h2 className="text-[#BBE1FA] font-medium">Fee Payments</h2>
            </div>
            <div className="bg-[#1a2530] p-4 flex items-center flex-1">
              <div className="flex items-center">
                <CheckCircle className="h-5 w-5 text-green-500 mr-2" />
                <span>{dashboardData.feeStatus}</span>
              </div>
            </div>
          </Link>

          <div className="rounded-xl overflow-hidden border border-[#0199FF] flex">
            <div className="bg-[#0199FF] p-3 flex justify-center items-center w-1/4">
              <h2 className="text-[#BBE1FA] font-medium">Message</h2>
            </div>
            <div className="bg-[#1a2530] p-4 flex items-center flex-1">
              <div className="flex items-center">
                <AlertCircle className="h-5 w-5 text-yellow-500 mr-2" />
                <span>{dashboardData.messageStatus}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Add global style for attendance card responsiveness
// This must be outside the component function
const style = (
  <style jsx global>{`
    @media (min-width: 700px) and (max-width: 950px) {
      .custom-attendance-responsive {
        flex-direction: column !important;
      }
      .custom-attendance-responsive > div:last-child {
        justify-content: flex-start !important;
        padding-top: 0 !important;
        padding-bottom: 1rem !important;
      }
    }
  `}</style>
);

// Inject the style into the app
if (typeof window !== "undefined") {
  if (!document.getElementById("attendance-responsive-style")) {
    const styleTag = document.createElement("style");
    styleTag.id = "attendance-responsive-style";
    styleTag.innerHTML = `@media (min-width: 1000px) and (max-width: 1050px) { .custom-attendance-responsive { flex-direction: column !important; } .custom-attendance-responsive > div:last-child { justify-content: flex-start !important; padding-top: 0 !important; padding-bottom: 1rem !important; } } @media (max-width: 1000px) { .responsive-dashboard-grid { display: flex !important; flex-direction: column !important; } }`;
    document.head.appendChild(styleTag);
  }
}
