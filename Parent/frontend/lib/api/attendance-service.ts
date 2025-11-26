import apiClient from "./api-client"

interface AttendanceRecord {
  date: string
  day: string
  morning: string
  noon: string
  status: string
  is_holiday: boolean
}

interface AttendanceSummary {
  student_id: string
  student_name: string
  class: string
  roll_no: number
  current_month: string
  attendance_percentage: number
  statistics: {
    total_days: number
    present_days: number
    half_days: number
    absent_days: number
  }
  recent_attendance: AttendanceRecord[]
  today_status: {
    status: string
  }
}

interface DetailedAttendance {
  student_id: string
  student_name: string
  class: string
  month: number
  year: number
  month_name: string
  statistics: {
    total_days: number
    present_days: number
    half_days: number
    absent_days: number
    attendance_percentage: number
  }
  daily_attendance: AttendanceRecord[]
  today_status: {
    status: string
  }
}

const AttendanceService = {
  async getStudentAttendanceSummary(studentId: string): Promise<AttendanceSummary> {
    try {
      const response = await apiClient.get(`/api/v1/parent/attendance/student/${studentId}`)
      return response.data
    } catch (error) {
      console.error("Error fetching attendance summary:", error)
      throw error
    }
  },

  async getDetailedAttendance(studentId: string, month?: number, year?: number): Promise<DetailedAttendance> {
    try {
      const params: any = {}
      if (month) params.month = month
      if (year) params.year = year

      const response = await apiClient.get(`/api/v1/parent/attendance/student/${studentId}/detailed`, {
        params,
      })
      return response.data
    } catch (error) {
      console.error("Error fetching detailed attendance:", error)
      throw error
    }
  },
}

export default AttendanceService
export type { AttendanceSummary, DetailedAttendance, AttendanceRecord }
