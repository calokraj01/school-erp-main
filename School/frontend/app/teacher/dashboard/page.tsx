"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Image from "next/image"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Tooltip } from "recharts"
import { ChevronDown } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { toast } from "sonner"
import TeacherService, { type ExamResult as ExamResultType } from "@/lib/api/teacher-service" // Import type

// Fallback data in case API fails
const fallbackExamData: ExamResultType[] = [
  // Use imported type
  { name: "Maths(9A)", value: 55 },
  { name: "Maths(10B)", value: 75 },
  { name: "Biology(7A)", value: 42 },
  { name: "Physics(10A)", value: 45 },
  { name: "Physics(10B)", value: 90 },
  { name: "Physics(9A)", value: 30 },
]

export default function TeacherDashboard() {
  const router = useRouter()
  // ... other state variables
  const [teacherData, setTeacherData] = useState<any>(null)
  const [examData, setExamData] = useState<ExamResultType[]>([]) // Use imported type
  const [scheduleData, setScheduleData] = useState<any[]>([])
  const [attendanceStats, setAttendanceStats] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [examTypes, setExamTypes] = useState<string[]>([])
  const [selectedExamType, setSelectedExamType] = useState<string>("half-yearly")
  const [showExamDropdown, setShowExamDropdown] = useState(false)
  const [attendanceMessage, setAttendanceMessage] = useState<string>("No Messages Found !!!")

  useEffect(() => {
    fetchDashboardData()
  }, [])

  useEffect(() => {
    if (selectedExamType && teacherData) {
      // Ensure teacherData is loaded before fetching exam data that might depend on it
      fetchExamData()
    }
  }, [selectedExamType, teacherData]) // Add teacherData dependency

  const fetchDashboardData = async () => {
    setLoading(true) // Set loading true at the start
    try {
      const profile = await TeacherService.getProfile()
      setTeacherData(profile)

      const timetable = await TeacherService.getTimetable()
      setScheduleData(timetable)

      const examTypesResponse = await TeacherService.getExamTypes()
      setExamTypes(examTypesResponse)
      // If examTypesResponse has items and selectedExamType is not in it, update selectedExamType
      if (examTypesResponse.length > 0 && !examTypesResponse.includes(selectedExamType)) {
        setSelectedExamType(examTypesResponse[0]) // Or keep half-yearly if it's usually present
      }

      // Initial fetch for exam data is now part of the useEffect dependent on selectedExamType and teacherData
      // const examResults = await TeacherService.getExamResults(selectedExamType)
      // console.log("Initial Dashboard Exam Results:", examResults);
      // setExamData(examResults && examResults.length > 0 ? examResults : fallbackExamData)

      const attendance = await TeacherService.getAttendanceStats()
      setAttendanceStats(attendance)

      try {
        const teacherAttendanceRecords = await TeacherService.getTeacherAttendanceRecords()
        if (teacherAttendanceRecords && teacherAttendanceRecords.length > 0) {
          const totalDays = teacherAttendanceRecords.length
          const presentDays = teacherAttendanceRecords.filter(
            (item) => item.attendance.toLowerCase() !== "absent",
          ).length
          const attendancePercentage = totalDays > 0 ? (presentDays / totalDays) * 100 : 0
          setAttendanceMessage(`Your overall attendance is ${attendancePercentage.toFixed(2)}%`)
        } else {
          setAttendanceMessage("No attendance records found yet.")
        }
      } catch (error) {
        console.error("Error fetching teacher attendance records:", error)
        setAttendanceMessage("Could not load attendance message.")
      }
    } catch (error) {
      console.error("Error fetching dashboard data:", error)
      toast.error("Failed to load some dashboard data")
      setExamData(fallbackExamData) // Use fallback if main data fetch fails
    } finally {
      setLoading(false)
    }
  }

  const fetchExamData = async () => {
    if (!selectedExamType) {
      console.warn("fetchExamData called without selectedExamType")
      setExamData(fallbackExamData) // Use fallback if no type selected
      return
    }
    console.log(`Fetching exam data for type: ${selectedExamType}`)
    try {
      const examResults = await TeacherService.getExamResults(selectedExamType)
      console.log(`Fetched Exam Results for ${selectedExamType}:`, examResults)
      if (examResults && examResults.length > 0) {
        setExamData(examResults)
      } else {
        console.log(`No exam data for ${selectedExamType}, using fallback.`)
        setExamData(fallbackExamData) // Use fallback if API returns empty or error
      }
    } catch (error) {
      console.error(`Error fetching exam data for ${selectedExamType}:`, error)
      toast.error(`Failed to load exam data for ${selectedExamType.replace("-", " ")}`)
      setExamData(fallbackExamData) // Use fallback on error
    }
  }

  const handleSignOut = () => {
    router.push("/")
  }

  if (loading && !teacherData) {
    // Show loading only if teacherData is not yet available
    return (
      <div className="min-h-screen bg-[#1a1a1a] flex items-center justify-center">
        <div className="text-white">Loading Dashboard...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#1a1a1a] w-full">
      {/* Main Content */}
      <main className="w-full p-4 bg-[#1a1a1a] min-h-[calc(100vh-60px)]">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          {/* Left side (2/3 width) - Teacher profile and schedule */}
          <div className="md:col-span-2 flex flex-col space-y-0">
            {/* Teacher Profile Card */}
            <Card className="border-0 rounded-t-lg overflow-hidden bg-[#1a1a1a] border-[#c33a62] border border-b-0">
              <div className="bg-[#c33a62] p-3 text-white">
                <h2 className="text-lg font-semibold">{teacherData?.name || "Teacher Name"}</h2>
              </div>
              <CardContent className="p-0">
                <div className="flex items-center p-3">
                  <div className="w-20 h-24 bg-gray-200 rounded-md overflow-hidden flex-shrink-0 mr-3">
                    <Image
                      src="/placeholder.svg?height=96&width=80"
                      alt="Teacher profile"
                      width={80}
                      height={96}
                      className="object-cover w-full h-full"
                    />
                  </div>
                  <div className="text-white flex-1">
                    <div className="mb-1">
                      <span className="text-gray-400">Email : </span>
                      <span>{teacherData?.email || "email@example.com"}</span>
                    </div>
                    <div className="mb-1">
                      <span className="text-gray-400">Phone : </span>
                      <span>{teacherData?.phone || "0000000000"}</span>
                    </div>
                    <div className="mb-1">
                      <span className="text-gray-400">Subjects : </span>
                      <span>{teacherData?.subjects?.join(", ") || teacherData?.subject || "Subjects"}</span>
                    </div>
                  </div>
                  <div className="text-center ml-auto">
                    <div className="text-gray-400">Class Teacher</div>
                    <div className="text-[#c33a62] text-6xl font-bold">
                      {teacherData?.classteacherofsection || "N/A"}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Schedule - Directly below teacher profile with no gap and scrollable */}
            <Card className="border-0 rounded-b-lg overflow-hidden bg-[#1a1a1a] border-[#c33a62] border border-t-0">
              <CardContent className="p-0">
                <div className="grid grid-cols-2 gap-px overflow-y-auto max-h-[240px] scrollbar-thin scrollbar-thumb-[#c33a62] scrollbar-track-[#2a2a2a]">
                  {scheduleData.length > 0 ? (
                    scheduleData.map((item, index) => (
                      <div
                        key={index}
                        className="p-2 border border-[#c33a62] bg-[#1a1a1a] hover:bg-[#2a2a2a] transition-colors"
                      >
                        <div className="text-[#c33a62] text-sm">{item.time}</div>
                        <div className="text-white text-sm truncate">{item.class}</div>
                      </div>
                    ))
                  ) : (
                    <div className="col-span-2 p-4 text-center text-gray-400">No schedule data available</div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right side (1/3 width) - Month selector with compact height */}
          <Card className="md:col-span-1 border-0 rounded-lg overflow-hidden bg-[#1a1a1a] border-[#c33a62] border h-auto">
            <div className="bg-[#c33a62] p-3 text-white flex justify-between items-center">
              <h2 className="text-lg font-semibold">{new Date().toLocaleString("default", { month: "long" })}</h2>
              <ChevronDown className="h-5 w-5" />
            </div>
            <CardContent className="p-3">
              <div className="mb-2">
                <div className="text-white mb-1">Absent Days</div>
                <div className="flex flex-wrap gap-2">
                  {attendanceStats?.absentDays?.slice(0, 5).map((day: number, i: number) => (
                    <div
                      key={i}
                      className="w-8 h-8 rounded-full bg-[#c33a62] flex items-center justify-center text-white text-sm"
                    >
                      {day}
                    </div>
                  )) || <div className="text-gray-400">No absent days</div>}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Card className="bg-[#1a1a1a] border border-green-600">
                  <CardContent className="p-2 text-center">
                    <div className="text-green-500 text-sm">Working Days</div>
                    <div className="text-green-500 text-4xl font-bold">{attendanceStats?.workingDays || 0}</div>
                  </CardContent>
                </Card>

                <Card className="bg-[#1a1a1a] border border-red-600">
                  <CardContent className="p-2 text-center">
                    <div className="text-red-500 text-sm">Absent Days</div>
                    <div className="text-red-500 text-4xl font-bold">{attendanceStats?.absentDaysCount || 0}</div>
                  </CardContent>
                </Card>
              </div>

              <div className="grid grid-cols-2 gap-3 mt-3">
                <Card className="bg-[#1a1a1a] border border-orange-600">
                  <CardContent className="p-2 text-center">
                    <div className="text-orange-500 text-sm">Monthly Attendance</div>
                    <div className="text-orange-500 text-4xl font-bold">{attendanceStats?.monthlyAttendance || 0}%</div>
                  </CardContent>
                </Card>

                <Card className="bg-[#1a1a1a] border border-yellow-600">
                  <CardContent className="p-2 text-center">
                    <div className="text-yellow-500 text-sm">Overall Attendance</div>
                    <div className="text-yellow-500 text-4xl font-bold">{attendanceStats?.overallAttendance || 0}%</div>
                  </CardContent>
                </Card>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Rest of the dashboard */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Exams */}
          <Card className="md:col-span-2 border-0 rounded-lg overflow-hidden bg-[#1a1a1a] border-[#c33a62] border">
            <div className="bg-[#c33a62] p-3 text-white flex justify-between items-center relative">
              <h2 className="text-lg font-semibold capitalize">{selectedExamType.replace("-", " ")} Examinations</h2>
              <div className="relative">
                <button
                  onClick={() => setShowExamDropdown(!showExamDropdown)}
                  className="flex items-center gap-1 hover:bg-[#a02d4f] p-1 rounded transition-colors"
                >
                  <ChevronDown className={`h-5 w-5 transition-transform ${showExamDropdown ? "rotate-180" : ""}`} />
                </button>
                {showExamDropdown && examTypes.length > 0 && (
                  <div className="absolute right-0 top-full mt-1 bg-[#2a2a2a] border border-[#c33a62] rounded-md shadow-lg z-10 min-w-[150px]">
                    {examTypes.map((type) => (
                      <button
                        key={type}
                        onClick={() => {
                          setSelectedExamType(type)
                          setShowExamDropdown(false)
                        }}
                        className={`block w-full text-left px-4 py-2 hover:bg-[#3a3a3a] transition-colors capitalize ${
                          selectedExamType === type ? "bg-[#3a3a3a] text-[#c33a62]" : "text-white"
                        }`}
                      >
                        {type.replace("-", " ")}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <CardContent className="p-4" style={{ height: "250px", minHeight: "250px" }}>
              <div className="h-full w-full">
                {examData && examData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={examData} margin={{ top: 5, right: 5, left: 5, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                      <XAxis
                        dataKey="name"
                        stroke="#888"
                        fontSize={12}
                        tickLine={false}
                        axisLine={false}
                        angle={0}
                        textAnchor="middle"
                        height={30}
                      />
                      <YAxis
                        stroke="#888"
                        fontSize={12}
                        tickLine={false}
                        axisLine={false}
                        domain={[0, 100]}
                        ticks={[0, 25, 50, 75, 100]} // Adjusted ticks for better scale
                      />
                      <Tooltip
                        formatter={(value: number) => [`${value}%`, "Score"]} // Added type for value
                        contentStyle={{
                          backgroundColor: "#1a1a1a",
                          border: "1px solid #c33a62",
                          borderRadius: "4px",
                          color: "white",
                        }}
                        cursor={{ fill: "rgba(195, 58, 98, 0.1)" }}
                      />
                      <Bar
                        dataKey="value"
                        fill="#f8a5c2" // A lighter pink, more visible on dark theme
                        radius={[4, 4, 0, 0]}
                        animationDuration={1000}
                        // isAnimationActive={true} // Animation is active by default
                      />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex flex-col items-center justify-center h-full text-gray-400">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="24"
                      height="24"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-12 w-12 mb-2 text-[#c33a62]"
                    >
                      <path d="M3 3v18h18" />
                      <path d="M18 17V9" />
                      <path d="M13 17V5" />
                      <path d="M8 17v-3" />
                    </svg>
                    <p>No exam data available for {selectedExamType.replace("-", " ")}</p>
                    {examTypes.length > 0 && <p className="text-sm mt-2">Try selecting a different exam type</p>}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}
