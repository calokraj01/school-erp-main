import apiClient from "./api-client"

export interface DirectorLeaveApplication {
  id: number
  teacherid: string
  teacher_name: string
  teacher_email: string
  teacher_subject: string
  teacher_phone: string
  teacher_joiningyear: number
  numberofdays: number
  detaileddescription: string
  fromdate: string // YYYY-MM-DD
  todate: string // YYYY-MM-DD
  applieddate: string // YYYY-MM-DD
  status: "applied" | "approved" | "declined"
  response: string | null
  created_timestamp: string // ISO datetime string
}

export interface TeacherDetailsWithStats {
  teacherid: string
  name: string
  email: string
  subject: string
  phone: string
  joiningyear: number
  gender: string
  classteacherofsection: string | null
  address: string
  city: string
  state: string
  pincode: string
  bloodgroup: string
  attendance_percentage: number
  total_leaves_taken: number
  present_days: number
  absent_days: number
}

export interface LeaveStatusUpdate {
  status: "approved" | "declined"
  response?: string
}

const DirectorLeaveService = {
  getAllLeaveApplications: async (): Promise<DirectorLeaveApplication[]> => {
    try {
      const response = await apiClient.get<DirectorLeaveApplication[]>("/api/v1/leaves/all")
      return response.data
    } catch (error: any) {
      console.error("Error fetching all leave applications:", error.response?.data || error.message)
      throw error.response?.data || new Error("Failed to fetch leave applications")
    }
  },

  getTeacherDetailsWithStats: async (teacherId: string): Promise<TeacherDetailsWithStats> => {
    try {
      const response = await apiClient.get<TeacherDetailsWithStats>(`/api/v1/leaves/teacher/${teacherId}/details`)
      return response.data
    } catch (error: any) {
      console.error("Error fetching teacher details:", error.response?.data || error.message)
      throw error.response?.data || new Error("Failed to fetch teacher details")
    }
  },

  updateLeaveApplicationStatus: async (
    applicationId: number,
    statusUpdate: LeaveStatusUpdate,
  ): Promise<{ message: string; application_id: number; status: string }> => {
    try {
      const response = await apiClient.put<{ message: string; application_id: number; status: string }>(
        `/api/v1/leaves/${applicationId}/status`,
        statusUpdate,
      )
      return response.data
    } catch (error: any) {
      console.error("Error updating leave application status:", error.response?.data || error.message)
      throw error.response?.data || new Error("Failed to update leave application status")
    }
  },
}

export default DirectorLeaveService
