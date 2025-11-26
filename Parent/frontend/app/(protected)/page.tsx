"use client"

import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import Image from "next/image"
import { ChevronDown, Edit, CheckCircle, AlertCircle } from "lucide-react"
import { cn } from "@/lib/utils"
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from "chart.js"
import { Bar } from "react-chartjs-2"
import dynamic from "next/dynamic"
import { studentProfile, dashboardData } from "@/lib/mock-data"
import Link from "next/link"

// Register ChartJS components
ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend)

// Dynamically import the Bar component to avoid SSR issues
const DynamicBar = dynamic(() => Promise.resolve(Bar), { ssr: false })

export default function Dashboard() {
  const [isMounted, setIsMounted] = useState(false)
  const [showAllNotifications, setShowAllNotifications] = useState(false)
  const [isProfileExpanded, setIsProfileExpanded] = useState(false)
  // Always expanded, no state needed
  const isExamExpanded = true
  const [selectedSubject, setSelectedSubject] = useState<string | null>(null)
  const [selectedExam, setSelectedExam] = useState("Half-Yearly")
  const [showExamDropdown, setShowExamDropdown] = useState(false)

  useEffect(() => {
    setIsMounted(true)
  }, [])

  if (!isMounted) {
    return <div className="flex items-center justify-center h-[calc(100vh-4rem)]">Loading...</div>
  }

  // Chart data
  const initialChartData = {
    labels: dashboardData.examScores.map((item) => item.subject),
    datasets: [
      {
        label: "Score",
        data: dashboardData.examScores.map((item) => item.score),
        backgroundColor: "#BBE1FA",
        borderColor: "#BBE1FA",
        borderWidth: 1,
        borderRadius: 0,
        barThickness: 30,
      },
    ],
  }

  // Mock data for different examination periods
  const examData = {
    "Unit Test 1": {
      labels: dashboardData.examScores.map((item) => item.subject),
      datasets: [
        {
          label: "Score",
          data: [45, 60, 35, 70, 55, 80, 40, 25],
          backgroundColor: "#BBE1FA",
          borderColor: "#BBE1FA",
          borderWidth: 1,
          borderRadius: 0,
          barThickness: 30,
        },
      ],
    },
    Quarterly: {
      labels: dashboardData.examScores.map((item) => item.subject),
      datasets: [
        {
          label: "Score",
          data: [50, 65, 40, 75, 60, 85, 45, 30],
          backgroundColor: "#BBE1FA",
          borderColor: "#BBE1FA",
          borderWidth: 1,
          borderRadius: 0,
          barThickness: 30,
        },
      ],
    },
    "Unit Test 2": {
      labels: dashboardData.examScores.map((item) => item.subject),
      datasets: [
        {
          label: "Score",
          data: [55, 70, 45, 80, 65, 90, 50, 35],
          backgroundColor: "#BBE1FA",
          borderColor: "#BBE1FA",
          borderWidth: 1,
          borderRadius: 0,
          barThickness: 30,
        },
      ],
    },
    "Half-Yearly": {
      labels: dashboardData.examScores.map((item) => item.subject),
      datasets: [
        {
          label: "Score",
          data: dashboardData.examScores.map((item) => item.score),
          backgroundColor: "#BBE1FA",
          borderColor: "#BBE1FA",
          borderWidth: 1,
          borderRadius: 0,
          barThickness: 30,
        },
      ],
    },
    "Unit Test 3": {
      labels: dashboardData.examScores.map((item) => item.subject),
      datasets: [
        {
          label: "Score",
          data: [60, 75, 50, 85, 70, 95, 55, 40],
          backgroundColor: "#BBE1FA",
          borderColor: "#BBE1FA",
          borderWidth: 1,
          borderRadius: 0,
          barThickness: 30,
        },
      ],
    },
    Annual: {
      labels: dashboardData.examScores.map((item) => item.subject),
      datasets: [
        {
          label: "Score",
          data: [65, 80, 55, 90, 75, 98, 60, 45],
          backgroundColor: "#BBE1FA",
          borderColor: "#BBE1FA",
          borderWidth: 1,
          borderRadius: 0,
          barThickness: 30,
        },
      ],
    },
  }

  // Use the selected exam data
  const chartData = examData[selectedExam]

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
  }

  // Display notifications based on showAllNotifications state
  const displayedNotifications = showAllNotifications
    ? dashboardData.notifications
    : dashboardData.notifications.slice(0, 6)

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 mt-6 max-w-7xl mx-auto">
        {/* Left Column - Profile and Attendance */}
        <div className="md:col-span-5 space-y-4 md:col-start-2">
          {/* Student Profile Card */}
          <div className="rounded-xl overflow-hidden border border-[#0199FF] h-fit">
            <div className="bg-[#0199FF] p-2 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <h2 className="text-white font-medium text-lg">{studentProfile.name}</h2>
                <ChevronDown
                  className={`h-5 w-5 text-white cursor-pointer transition-transform ${isProfileExpanded ? "rotate-180" : ""}`}
                  onClick={() => setIsProfileExpanded(!isProfileExpanded)}
                />
              </div>
              <Edit className="h-5 w-5 text-white cursor-pointer" />
            </div>
            <div
              className={`flex flex-col sm:flex-row bg-[#1a2530] transition-all duration-300 ${isProfileExpanded ? "max-h-[500px]" : "max-h-[120px]"}`}
            >
              <div className="w-full sm:w-[120px] h-[120px] relative bg-gray-700">
                <Image
                  src={studentProfile.profileImage || "/placeholder.svg"}
                  alt="Student"
                  width={120}
                  height={120}
                  className="object-cover w-full h-full"
                />
              </div>
              <div className="flex-1 py-1 px-3 ml-0 sm:ml-2 mt-2">
                <div className="flex items-center gap-2">
                  <span className="text-gray-300 text-sm">Class :</span>
                  <span className="text-3xl font-bold text-[#0199FF]">{studentProfile.class}</span>
                </div>
                <div className="flex items-center">
                  <span className="text-gray-300 text-sm">Parent :</span>
                  <span className="ml-2 text-sm">{studentProfile.parent}</span>
                </div>
                <div className="flex items-center">
                  <span className="text-gray-300 text-sm">Parent Phone :</span>
                  <span className="ml-2 text-sm">{studentProfile.parentPhone}</span>
                </div>
                <div className="flex items-center">
                  <span className="text-gray-300 text-sm">Bus Service :</span>
                  <span className="ml-2 text-sm">{studentProfile.busService}</span>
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
              <div className="flex">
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
                    { day: "SUN", date: "23 DEC 2024", status: "Holiday", isHoliday: true },
                    {
                      day: "MON",
                      date: "24 DEC 2024",
                      status: "Present",
                      morning: true,
                      noon: true,
                      isHoliday: false,
                      highlight: true,
                    },
                    { day: "TUE", date: "25 DEC 2024", status: "Christmas", isHoliday: true },
                  ].map((item, index) => (
                    <div key={index} className={cn("p-2 flex items-center", item.highlight && "bg-[#0199FF]/20")}>
                      <div className="flex-1">
                        <span className={cn("font-medium", item.highlight && "text-[#BBE1FA]")}>
                          {item.day} - {item.date}
                        </span>
                      </div>

                      {item.isHoliday ? (
                        <div className="text-[#BBE1FA]">{item.status}</div>
                      ) : (
                        <div className="flex gap-3 mr-2">
                          <div className="w-4 h-4 rounded-full bg-green-500"></div>
                          <div className={`w-4 h-4 rounded-full ${item.noon ? "bg-green-500" : "bg-red-500"}`}></div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                <div className="p-4 flex items-center justify-center">
                  <div className="relative w-24 h-24">
                    <svg className="w-full h-full" viewBox="0 0 100 100">
                      <circle cx="50" cy="50" r="40" fill="none" stroke="rgba(0, 255, 0, 0.2)" strokeWidth="8" />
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
                    index % 2 === 0 ? "bg-[#BBE1FA] text-black" : "bg-black text-white"
                  }`}
                >
                  <div
                    className={`w-3 h-3 rounded-full mr-3 ${item.isNew ? "bg-[#0199FF]" : "border border-gray-500"}`}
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

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 max-w-7xl mx-auto">
        {/* Examinations Section - Updated with Chart.js */}
        <div className="md:col-span-7 space-y-4 md:col-start-2">
          <Card className="border border-[#0199FF] rounded-xl overflow-hidden">
            <div className="bg-[#0199FF] p-3 flex justify-center items-center rounded-t-xl">
              <div className="flex items-center gap-2 relative">
                <h2 className="text-white font-medium">{selectedExam} Examinations</h2>
                <ChevronDown
                  className="h-5 w-5 text-white cursor-pointer"
                  onClick={(e) => {
                    e.preventDefault()
                    setShowExamDropdown(!showExamDropdown)
                  }}
                />

                {/* Exam Selection Dropdown */}
                {showExamDropdown && (
                  <div className="absolute top-full left-0 mt-1 bg-white text-black rounded-md shadow-lg z-10 w-40">
                    {Object.keys(examData).map((exam) => (
                      <div
                        key={exam}
                        className="px-4 py-2 hover:bg-gray-100 cursor-pointer"
                        onClick={(e) => {
                          e.preventDefault()
                          e.stopPropagation()
                          setSelectedExam(exam)
                          setShowExamDropdown(false)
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
                <div className="h-[220px]">{isMounted && <DynamicBar data={chartData} options={chartOptions} />}</div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Assignments */}
        <div className="md:col-span-3 space-y-4">
          {/* Assignments */}
          <Card className="border border-[#0199FF] rounded-xl overflow-hidden w-full flex flex-col h-[300px]">
            <div className="bg-[#0199FF] p-3 flex justify-center items-center rounded-t-xl">
              <h2 className="text-white font-medium">Assignments</h2>
            </div>
            <CardContent className="p-0 bg-black rounded-b-xl flex-1 flex flex-col">
              <div className="grid grid-cols-2 h-full">
                {/* Left Column */}
                <div className="flex flex-col justify-between h-full">
                  {dashboardData.assignments.slice(0, 2).map((item, index) => (
                    <div
                      key={index}
                      className={`flex items-center py-2 px-4 gap-3 flex-1 cursor-pointer hover:bg-gray-800 transition-colors ${selectedSubject === item.subject ? "bg-gray-800" : ""}`}
                      onClick={() => setSelectedSubject(item.subject)}
                    >
                      <span className={item.completed ? "text-yellow-400" : "text-gray-500"}>
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          fill={item.completed ? "currentColor" : "none"}
                          viewBox="0 0 24 24"
                          strokeWidth={1.5}
                          stroke="currentColor"
                          className="w-5 h-5"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z"
                          />
                        </svg>
                      </span>
                      <span className="text-white">{item.subject}</span>
                    </div>
                  ))}
                </div>

                {/* Right Column */}
                <div className="flex flex-col justify-between h-full">
                  {dashboardData.assignments.slice(2, 4).map((item, index) => (
                    <div
                      key={index}
                      className={`flex items-center py-2 px-4 gap-3 flex-1 cursor-pointer hover:bg-gray-800 transition-colors ${selectedSubject === item.subject ? "bg-gray-800" : ""}`}
                      onClick={() => setSelectedSubject(item.subject)}
                    >
                      <span className={item.completed ? "text-yellow-400" : "text-gray-500"}>
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          fill={item.completed ? "currentColor" : "none"}
                          viewBox="0 0 24 24"
                          strokeWidth={1.5}
                          stroke="currentColor"
                          className="w-5 h-5"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z"
                          />
                        </svg>
                      </span>
                      <span className="text-white">{item.subject}</span>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Empty column to balance layout */}
        <div className="md:col-span-2"></div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 max-w-7xl mx-auto">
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
  )
}
