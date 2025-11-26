import apiClient from "./api-client"

export interface TeacherAttendanceData {
  id?: number
  teacherid: string
  name: string
  subject: string
  datetime: string // This is the date string YYYY-MM-DD from the API
  attendance: "present" | "absent" | "late" | string
  created_timestamp?: string
}

export interface TeacherAttendanceUpdatePayload {
  teacherid: string
  attendance: "present" | "absent" | "late" // Ensure this matches backend schema if it's strict
}

// This service is used by /management/staff-attendance
const teacherAttendanceService = {
  async getTeacherAttendance(date: string): Promise<TeacherAttendanceData[]> {
    // Corrected path to include /api/v1
    const response = await apiClient.get<TeacherAttendanceData[]>(`/api/v1/teachers/attendance/${date}`)
    return response.data
  },

  async updateTeacherAttendance(date: string, payload: TeacherAttendanceUpdatePayload[]): Promise<void> {
    // Corrected path to include /api/v1
    // The backend expects a body like: { "attendances": payload }
    // based on TeacherAttendanceBulkUpdateSchema in backend/schemas/teacher.py
    // and its usage in backend/api/v1/endpoints/teachers.py
    // -> record_teachers_attendance_for_date(payload: TeacherAttendanceBulkUpdateSchema, ...)
    // TeacherAttendanceBulkUpdateSchema is: class TeacherAttendanceBulkUpdateSchema(BaseModel): attendances: List[TeacherAttendanceUpdate]
    // TeacherAttendanceUpdate is: teacherid: str, attendance: str
    // So the payload structure { attendances: payload } is correct.
    await apiClient.post(`/api/v1/teachers/attendance/${date}`, { attendances: payload })
  },
}

export default teacherAttendanceService
