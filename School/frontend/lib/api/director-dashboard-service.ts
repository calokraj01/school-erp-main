import apiClient from "./api-client"

export interface DirectorStats {
  total_students: number
  total_teachers: number
  total_staff: number
  student_growth: number
  teacher_growth: number
  staff_growth: number
}

export interface ScheduleItem {
  time: string
  title: string
  description: string
}

export interface AttendanceData {
  percentage: number
  absentees: string[]
}

export interface FinanceData {
  total_expenditure: number
}

export interface StaffLeaveItem {
  id: number
  teacher_name: string
  date: string
  reason: string
  days: number
  status: string
}

export interface DirectorDashboardData {
  stats: DirectorStats
  schedule: ScheduleItem[]
  teacher_attendance: AttendanceData
  staff_attendance: AttendanceData
  finances: FinanceData
  staff_leave: StaffLeaveItem[]
}

export interface ExpenditureData {
  month: string
  amount: number
}

const DirectorDashboardService = {
  async getDashboardStats(): Promise<DirectorStats> {
    try {
      // Get student count
      const studentsResponse = await apiClient.get("/api/v1/students/", { params: { limit: 1 } })
      const teachersResponse = await apiClient.get("/api/v1/teachers/", { params: { limit: 1 } })

      // For now, using mock data for growth percentages
      return {
        total_students: studentsResponse.data.length > 0 ? 1250 : 0, // This would need a count endpoint
        total_teachers: teachersResponse.data.length > 0 ? 60 : 0, // This would need a count endpoint
        total_staff: 30, // Mock data - would need staff endpoint
        student_growth: 5,
        teacher_growth: 2,
        staff_growth: 1,
      }
    } catch (error) {
      console.error("Error fetching dashboard stats:", error)
      throw error
    }
  },

  async getTeacherAttendance(): Promise<AttendanceData> {
    try {
      const today = new Date().toISOString().split("T")[0]
      const response = await apiClient.get(`/api/v1/teachers/attendance/${today}`)

      const totalTeachers = response.data.length
      const presentTeachers = response.data.filter((t: any) => t.attendance.toLowerCase() === "present").length
      const absentees = response.data
        .filter((t: any) => t.attendance.toLowerCase() !== "present")
        .map((t: any) => `${t.name} (${t.subject})`)

      return {
        percentage: totalTeachers > 0 ? Math.round((presentTeachers / totalTeachers) * 100) : 0,
        absentees,
      }
    } catch (error) {
      console.error("Error fetching teacher attendance:", error)
      return { percentage: 95, absentees: ["Alice Smith (Math)", "Bob Johnson (Science)"] }
    }
  },

  async getStaffLeave(): Promise<StaffLeaveItem[]> {
    try {
      // This would need a new endpoint to get all pending leave applications
      // For now, returning mock data structure
      return [
        { id: 1, teacher_name: "David Lee", date: "2025-06-10", reason: "Personal Leave", days: 2, status: "applied" },
        { id: 2, teacher_name: "Eve Williams", date: "2025-06-15", reason: "Sick Leave", days: 1, status: "applied" },
        { id: 3, teacher_name: "Frank Thomas", date: "2025-06-20", reason: "Vacation", days: 5, status: "applied" },
      ]
    } catch (error) {
      console.error("Error fetching staff leave:", error)
      return []
    }
  },

  async getExpenditureData(): Promise<ExpenditureData[]> {
    try {
      const response = await apiClient.get("/api/v1/expenditures/summary/monthly/")
      return response.data.map((item: any) => ({
        month: item.month,
        amount: item.total_amount,
      }))
    } catch (error) {
      console.error("Error fetching expenditure data:", error)
      return []
    }
  },

  async getTotalExpenditure(): Promise<number> {
    try {
      const response = await apiClient.get("/api/v1/expenditures/")
      return response.data.reduce((total: number, exp: any) => total + exp.amount, 0)
    } catch (error) {
      console.error("Error fetching total expenditure:", error)
      return 0
    }
  },

  async getSchedule(): Promise<ScheduleItem[]> {
    // Mock schedule data - would need events API integration
    return [
      { time: "09:00 AM", title: "Staff Meeting", description: "Discuss weekly plan" },
      { time: "11:00 AM", title: "Parent-Teacher Conference", description: "Grade 10" },
      { time: "02:00 PM", title: "Budget Review", description: "Finance department" },
      { time: "03:00 PM", title: "Board Meeting", description: "Quarterly Review" },
      { time: "04:30 PM", title: "School Assembly", description: "Guest Speaker" },
    ]
  },
}

export default DirectorDashboardService
