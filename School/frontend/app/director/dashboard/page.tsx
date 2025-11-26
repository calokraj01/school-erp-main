"use client"
import { useEffect, useState } from "react"
import { ChevronLeft, ChevronRight, ExternalLink } from "lucide-react"
import { useToast } from "@/components/ui/use-toast"
import { useRouter } from "next/navigation"
import DirectorDashboardService, { type DirectorDashboardData } from "@/lib/api/director-dashboard-service"

export default function DirectorDashboard() {
  const { toast } = useToast()
  const router = useRouter()
  const [dashboardData, setDashboardData] = useState<DirectorDashboardData | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setIsLoading(true)

        // Fetch all data in parallel
        const [stats, teacherAttendance, staffLeave, expenditureData, totalExpenditure, schedule] = await Promise.all([
          DirectorDashboardService.getDashboardStats(),
          DirectorDashboardService.getTeacherAttendance(),
          DirectorDashboardService.getStaffLeave(),
          DirectorDashboardService.getExpenditureData(),
          DirectorDashboardService.getTotalExpenditure(),
          DirectorDashboardService.getSchedule(),
        ])

        setDashboardData({
          stats,
          schedule,
          teacher_attendance: teacherAttendance,
          staff_attendance: { percentage: 98, absentees: ["Charlie Brown (Admin)"] }, // Mock staff data
          finances: { total_expenditure: totalExpenditure },
          staff_leave: staffLeave,
        })
      } catch (error) {
        console.error("Error fetching dashboard data:", error)
        toast({
          title: "Error",
          description: "Failed to load dashboard data. Please try again.",
          variant: "destructive",
        })
      } finally {
        setIsLoading(false)
      }
    }

    fetchDashboardData()
  }, [toast])

  const handleLeaveManagementClick = () => {
    router.push("/director/leave-management")
  }

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-[calc(100vh-100px)]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-600"></div>
      </div>
    )
  }

  if (!dashboardData) {
    return (
      <div className="text-center text-white p-8">
        <h2 className="text-xl mb-4">Dashboard data unavailable</h2>
        <p>Please check your connection or try again later.</p>
      </div>
    )
  }

  return (
    <div className="p-4 md:p-6 grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-6">
      {/* Top Row - Stats Cards */}
      <div className="lg:col-span-9 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="bg-[#d3eaf8] rounded-lg p-4">
          <div className="flex justify-between items-center mb-2">
            <span className="text-gray-700 text-sm md:text-base">Students</span>
            <span className="text-green-500 text-xs md:text-sm">+{dashboardData.stats.student_growth}%</span>
          </div>
          <div className="text-2xl md:text-3xl font-bold">{dashboardData.stats.total_students.toLocaleString()}</div>
        </div>

        <div className="bg-[#ffd7d7] rounded-lg p-4">
          <div className="flex justify-between items-center mb-2">
            <span className="text-gray-700 text-sm md:text-base">Teachers</span>
            <span className="text-green-500 text-xs md:text-sm">+{dashboardData.stats.teacher_growth}%</span>
          </div>
          <div className="text-2xl md:text-3xl font-bold">{dashboardData.stats.total_teachers}</div>
        </div>

        <div className="bg-[#d3f1e8] rounded-lg p-4 sm:col-span-2 lg:col-span-1">
          <div className="flex justify-between items-center mb-2">
            <span className="text-gray-700 text-sm md:text-base">Staff</span>
            <span className="text-green-500 text-xs md:text-sm">+{dashboardData.stats.staff_growth}%</span>
          </div>
          <div className="text-2xl md:text-3xl font-bold">{dashboardData.stats.total_staff}</div>
        </div>
      </div>

      {/* Calendar - Right Side */}
      <div className="lg:col-span-3 lg:row-span-2">
        <div className="bg-[#f2d8f0] rounded-lg p-4 h-full">
          <div className="flex justify-between items-center mb-2">
            <button className="text-gray-500">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="font-medium">November</span>
            <button className="text-gray-500">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-xs mb-2">
            <div>09</div>
            <div>10</div>
            <div>11</div>
            <div>12</div>
            <div>13</div>
            <div>14</div>
            <div>15</div>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-xs mb-4">
            <div>Mon</div>
            <div>Tue</div>
            <div className="bg-purple-500 text-white rounded-full py-1">Wed</div>
            <div>Thu</div>
            <div>Fri</div>
            <div>Sat</div>
            <div>Sun</div>
          </div>

          <div className="mt-2 max-h-[200px] lg:max-h-[300px] overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
            <div className="text-sm font-medium mb-2">Schedule</div>
            {dashboardData.schedule.map((item, index) => (
              <div key={index} className="bg-white rounded-lg p-2 mb-2">
                <div className="text-xs text-gray-500">{item.time}</div>
                <div className="text-sm font-medium">{item.title}</div>
                <div className="text-xs">{item.description}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Middle Row - Attendance Cards */}
      <div className="lg:col-span-9 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-[#ffd7d7] rounded-lg p-4 h-full">
          <div className="flex justify-between items-center mb-2">
            <span className="text-gray-700 text-sm md:text-base">Teacher Attendance</span>
            <span className="bg-red-500 text-white text-xs px-2 py-1 rounded-full">
              {dashboardData.teacher_attendance.absentees.length}
            </span>
          </div>
          <div className="flex flex-col sm:flex-row">
            <div className="w-full sm:w-1/3 flex justify-center mb-4 sm:mb-0">
              <div className="relative w-20 h-20 sm:w-24 sm:h-24">
                <div className="absolute inset-0 rounded-full border-8 border-[#e8a5a5]"></div>
                <div
                  className="absolute inset-0 rounded-full border-8 border-[#e84a5f]"
                  style={{ clipPath: "polygon(0 0, 100% 0, 100% 100%, 0% 100%)" }}
                ></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-xl sm:text-2xl font-bold">{dashboardData.teacher_attendance.percentage}%</span>
                </div>
              </div>
            </div>
            <div className="w-full sm:w-2/3 max-h-[150px] lg:max-h-[200px] overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
              {dashboardData.teacher_attendance.absentees.map((name, index) => (
                <div key={index} className="bg-white rounded-lg p-2 mb-1">
                  <div className="text-xs">{name}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-[#d3f1e8] rounded-lg p-4 h-full">
          <div className="flex justify-between items-center mb-2">
            <span className="text-gray-700 text-sm md:text-base">Staff Attendance</span>
            <span className="bg-teal-500 text-white text-xs px-2 py-1 rounded-full">
              {dashboardData.staff_attendance.absentees.length}
            </span>
          </div>
          <div className="flex flex-col sm:flex-row">
            <div className="w-full sm:w-1/3 flex justify-center mb-4 sm:mb-0">
              <div className="relative w-20 h-20 sm:w-24 sm:h-24">
                <div className="absolute inset-0 rounded-full border-8 border-[#a5e8d3]"></div>
                <div
                  className="absolute inset-0 rounded-full border-8 border-[#4ae8c2]"
                  style={{ clipPath: "polygon(0 0, 100% 0, 100% 100%, 0% 100%)" }}
                ></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-xl sm:text-2xl font-bold">{dashboardData.staff_attendance.percentage}%</span>
                </div>
              </div>
            </div>
            <div className="w-full sm:w-2/3 max-h-[150px] lg:max-h-[200px] overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
              {dashboardData.staff_attendance.absentees.map((name, index) => (
                <div key={index} className="bg-white rounded-lg p-2 mb-1">
                  <div className="text-xs">{name}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row */}
      <div className="lg:col-span-12 grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Expenditure Card */}
        <div className="lg:col-span-3">
          <div className="bg-[#e9d8f2] rounded-lg p-4">
            <div className="text-gray-700 mb-2 text-sm md:text-base">Total Expenditure</div>
            <div className="text-xl md:text-2xl font-bold">
              ₹ {dashboardData.finances.total_expenditure.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Expenditure Chart */}
        <div className="lg:col-span-6">
          <div className="bg-white rounded-lg p-4 h-full">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4">
              <span className="text-gray-700 mb-2 sm:mb-0 text-sm md:text-base">Expenditure</span>
            </div>
            <div className="h-32 md:h-48 relative">
              <ExpenditureChart />
            </div>
            <div className="grid grid-cols-6 md:flex md:justify-between text-xs text-gray-500 mt-2">
              <span>Jun</span>
              <span>Jul</span>
              <span>Aug</span>
              <span>Sep</span>
              <span>Oct</span>
              <span>Nov</span>
              <span className="hidden md:block">Dec</span>
              <span className="hidden md:block">Jan</span>
              <span className="hidden md:block">Feb</span>
              <span className="hidden md:block">Mar</span>
              <span className="hidden md:block">Apr</span>
              <span className="hidden md:block">May</span>
            </div>
          </div>
        </div>

        {/* Staff Leave Approval */}
        <div className="lg:col-span-3">
          <div className="bg-[#ffd7d7] rounded-lg p-4 h-full">
            <div className="flex justify-between items-center mb-4">
              <span className="text-gray-700 text-sm md:text-base">Staff Leave Approval</span>
              <button
                onClick={handleLeaveManagementClick}
                className="text-gray-600 hover:text-gray-800 transition-colors"
                title="Open Leave Management"
              >
                <ExternalLink className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[200px] lg:max-h-[300px] overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
              {dashboardData.staff_leave.map((leave, i) => (
                <div key={i} className="mb-3">
                  <div className="flex justify-between text-xs md:text-sm">
                    <div>Name: {leave.teacher_name}</div>
                    <div className="text-xs">{leave.date}</div>
                  </div>
                  <div className="text-xs mb-1">
                    {leave.reason} - {leave.days} Days Leave
                  </div>
                  <div className="flex items-center">
                    <div className="w-8 h-4 bg-gray-300 rounded-full relative">
                      <div className="absolute right-0 top-0 w-4 h-4 bg-red-500 rounded-full"></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function ExpenditureChart() {
  return (
    <svg width="100%" height="100%" viewBox="0 0 500 200" preserveAspectRatio="none">
      {/* Grid lines */}
      <line x1="0" y1="50" x2="500" y2="50" stroke="#e5e7eb" strokeWidth="1" strokeDasharray="5,5" />
      <line x1="0" y1="100" x2="500" y2="100" stroke="#e5e7eb" strokeWidth="1" strokeDasharray="5,5" />
      <line x1="0" y1="150" x2="500" y2="150" stroke="#e5e7eb" strokeWidth="1" strokeDasharray="5,5" />

      <text x="10" y="50" fill="#9ca3af" fontSize="10">
        ₹10L
      </text>
      <text x="10" y="100" fill="#9ca3af" fontSize="10">
        ₹7.5L
      </text>
      <text x="10" y="150" fill="#9ca3af" fontSize="10">
        ₹5L
      </text>
      <text x="10" y="190" fill="#9ca3af" fontSize="10">
        ₹2.5L
      </text>

      {/* Expenditure line */}
      <path
        d="M50,150 C75,140 100,130 125,110 C150,90 175,70 200,60 C225,50 250,40 275,30 C300,20 325,40 350,60 C375,80 400,100 425,120 C450,140 475,130 500,120"
        fill="none"
        stroke="#9f7aea"
        strokeWidth="2"
      />

      {/* Expenditure annotation */}
      <circle cx="275" cy="30" r="4" fill="#9f7aea" />
      <rect x="320" y="15" width="80" height="30" rx="4" fill="#f3f4f6" />
      <text x="325" y="30" fill="#9f7aea" fontSize="10">
        14 Sep&apos;23
      </text>
      <text x="325" y="40" fill="#9f7aea" fontSize="10">
        ₹3,67,986
      </text>
    </svg>
  )
}
