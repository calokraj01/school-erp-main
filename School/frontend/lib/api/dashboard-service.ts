import apiClient from "./api-client"

export interface DashboardStats {
  total_students: number
  total_teachers: number
  attendance_percentage: number
  class_students?: number
  class_attendance_percentage?: number
  total_fee?: number
  fee_collected?: number
  fee_pending?: number
  total_staff?: number
  recent_notifications: Array<{
    id: number
    title: string
    type: string
    bannertype: string
    created: string | null
  }>
}

export interface AttendanceTrend {
  date: string
  percentage: number
  total_students: number
  morning_present: number
  noon_present: number
}

export interface ClassPerformance {
  class: string
  student_count: number
  average_percentage: number
}

export interface DirectorDashboardData {
  stats: {
    students: { count: number; growth: number }
    teachers: { count: number; growth: number }
    staff: { count: number; growth: number }
  }
  schedule: Array<{ time: string; title: string; description: string }>
  teacherAttendance: { percentage: number; absentees: string[] }
  staffAttendance: { percentage: number; absentees: string[] }
  finances: { income: number; balance: number; expenditure: number }
  staffLeave: Array<{ name: string; date: string; reason: string; days: number }>
}

const DashboardService = {
  async getStats(): Promise<DashboardStats> {
    const response = await apiClient.get<DashboardStats>("/api/v1/dashboard/stats")
    return response.data
  },

  async getAttendanceTrend(days = 7): Promise<AttendanceTrend[]> {
    const params = { days }
    const response = await apiClient.get<AttendanceTrend[]>("/api/v1/dashboard/attendance-trend", { params })
    return response.data
  },

  async getClassPerformance(): Promise<ClassPerformance[]> {
    const response = await apiClient.get<ClassPerformance[]>("/api/v1/dashboard/class-performance")
    return response.data
  },

  async getDirectorDashboard(): Promise<DirectorDashboardData> {
    console.log("DashboardService.getDirectorDashboard called - returning mock data")
    return Promise.resolve({
      stats: {
        students: { count: 1250, growth: 5 },
        teachers: { count: 60, growth: 2 },
        staff: { count: 30, growth: 1 },
      },
      schedule: [
        { time: "09:00 AM", title: "Staff Meeting", description: "Discuss weekly plan" },
        { time: "11:00 AM", title: "Parent-Teacher Conference", description: "Grade 10" },
        { time: "02:00 PM", title: "Budget Review", description: "Finance department" },
        { time: "03:00 PM", title: "Board Meeting", description: "Quarterly Review" },
        { time: "04:30 PM", title: "School Assembly", description: "Guest Speaker" },
      ],
      teacherAttendance: {
        percentage: 95,
        absentees: ["Alice Smith (Math)", "Bob Johnson (Science)"],
      },
      staffAttendance: {
        percentage: 98,
        absentees: ["Charlie Brown (Admin)"],
      },
      finances: {
        income: 525000,
        balance: 215000,
        expenditure: 310000,
      },
      staffLeave: [
        { name: "David Lee", date: "2025-06-10", reason: "Personal Leave", days: 2 },
        { name: "Eve Williams", date: "2025-06-15", reason: "Sick Leave", days: 1 },
        { name: "Frank Thomas", date: "2025-06-20", reason: "Vacation", days: 5 },
      ],
    })
  },
}

export default DashboardService
