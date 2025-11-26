import apiClient from "./api-client"

export interface AttendanceRecord {
  studentid: string
  rollno: number
  name: string
  morningatt: string
  noonatt: string
  datetime?: string
  class?: string
}

export interface AttendanceUpdate {
  studentID: string
  morningatt: string
  noonatt: string
}

export interface BulkAttendanceRequest {
  class_: string
  date: string
  attendance_records: Array<{
    studentid: string
    rollno: number
    name: string
    morningatt: string
    noonatt: string
  }>
}

const AttendanceService = {
  async getAttendance(className: string, date: string): Promise<AttendanceRecord[]> {
    try {
      const response = await apiClient.get<AttendanceRecord[]>(`/api/v1/attendance/${className}/${date}`)
      return response.data
    } catch (error) {
      console.error("Error fetching attendance:", error)
      return []
    }
  },

  async getAttendanceByClass(className: string, date: string): Promise<AttendanceRecord[]> {
    try {
      const response = await apiClient.get<AttendanceRecord[]>(`/api/v1/attendance/${className}/${date}`)
      return response.data
    } catch (error) {
      console.error("Error fetching attendance by class:", error)
      return []
    }
  },

  async markAttendance(className: string, date: string, records: AttendanceUpdate[]): Promise<void> {
    await apiClient.post(`/api/v1/attendance/${className}/${date}`, records)
  },

  async createBulkAttendance(data: BulkAttendanceRequest): Promise<void> {
    await apiClient.post("/api/v1/attendance/bulk", data)
  },
}

export default AttendanceService
