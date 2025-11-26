import apiClient from "./api-client"

export interface ClassDisruption {
  period: string // This is period_display_name like "Period 1"
  classes: Array<{
    name: string
    subject: string
  }>
}

export interface AvailableTeacher {
  period: string // This is period_display_name like "Period 1"
  teachers: Array<{
    name: string
    subject: string | null // Allow subject to be null
  }>
}

export interface ManagementDashboardData {
  profile: {
    name: string
    email: string
    phone: string
    role: string
  }
  notifications: Array<{
    id: number
    text: string
    active: boolean
  }>
  classDisruptions: ClassDisruption[]
  availableTeachers: AvailableTeacher[]
  attendance: {
    student: number
    teacher: number
    staff: number
  }
}

const ManagementDashboardService = {
  async getManagementDashboard(): Promise<ManagementDashboardData> {
    try {
      const response = await apiClient.get<ManagementDashboardData>("/api/v1/dashboard/management")
      console.log("Dashboard API response:", response.data)
      return response.data
    } catch (error) {
      console.error("Error in getManagementDashboard:", error)
      // It's better to let the caller handle UI feedback like toasts
      throw error
    }
  },

  async getClassDisruptions(date: string): Promise<ClassDisruption[]> {
    try {
      const response = await apiClient.get<ClassDisruption[]>("/api/v1/dashboard/class-disruptions", {
        params: { date },
      })
      console.log("Class disruptions API response:", response.data)
      return response.data
    } catch (error) {
      console.error("Error in getClassDisruptions:", error)
      // Return empty array or throw, depending on how you want to handle in UI
      return []
    }
  },

  async getAvailableTeachers(date: string): Promise<AvailableTeacher[]> {
    try {
      const response = await apiClient.get<AvailableTeacher[]>("/api/v1/dashboard/available-teachers", {
        params: { date },
      })
      console.log("Available teachers API response:", response.data)
      return response.data
    } catch (error) {
      console.error("Error in getAvailableTeachers:", error)
      // Return empty array or throw
      return []
    }
  },

  async getAttendanceStats(): Promise<ManagementDashboardData["attendance"]> {
    try {
      const response = await apiClient.get<ManagementDashboardData["attendance"]>("/api/v1/dashboard/attendance-stats")
      console.log("Attendance stats API response:", response.data)
      return response.data
    } catch (error) {
      console.error("Error in getAttendanceStats:", error)
      return { student: 0, teacher: 0, staff: 0 } // Default on error
    }
  },
}

export default ManagementDashboardService
