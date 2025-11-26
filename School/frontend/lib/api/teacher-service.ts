import apiClient from "./api-client"

export interface TeacherProfile {
  teacherid: string
  name: string
  gender: string
  subject: string
  subjects?: string[]
  classteacherofsection: string | null
  joiningyear: number
  email: string
  phone: string
  bloodgroup: string | null
  address: string | null
  city: string | null
  state: string | null
  pincode: string | null
}

export interface TeacherCreatePayload {
  name: string
  gender: string
  subject: string
  classteacherofsection?: string | null
  joiningyear: number
  email: string
  phone: string
  bloodgroup?: string | null
  address?: string | null
  city?: string | null
  state?: string | null
  pincode?: string | null
  password?: string
}

export type TeacherUpdatePayload = Partial<Omit<TeacherCreatePayload, "password">>

export interface TimetableEntry {
  time: string
  class: string
  isLeisure?: boolean
}

export interface ExamResult {
  name: string
  value: number
}

export interface Assignment {
  subject: string
  class: string
}

export interface AttendanceStats {
  workingDays: number
  absentDays: number[]
  absentDaysCount: number
  monthlyAttendance: number
  overallAttendance: number
}

export interface ClassInfo {
  classname: string
  role: string
}

export interface StudentMark {
  studentid: string
  name: string
  rollno: number
  marks: number | null
  subject: string
  examtype: string
}

export interface TeacherAttendance {
  id?: number
  datetime: string // Should be ISO date string e.g. "YYYY-MM-DD"
  teacherid: string
  name: string
  subject: string
  attendance: string // e.g., "Present", "Absent", "Late"
  created_timestamp?: string
}

export interface DailyTeacherAttendanceRecord extends TeacherAttendance {}

const TeacherService = {
  async getTeachersList(
    searchQuery = "",
    skip = 0,
    limit = 10000,
    sortField?: string,
    sortDirection?: "asc" | "desc",
  ): Promise<TeacherProfile[]> {
    const params: any = { search: searchQuery, skip, limit }
    if (sortField && sortDirection) {
      params.sort_by = sortField
      params.sort_direction = sortDirection
    }
    const response = await apiClient.get<TeacherProfile[]>("/api/v1/teachers/", { params })
    return response.data
  },

  async getNextTeacherId(): Promise<string> {
    const response = await apiClient.get<{ next_teacher_id: string }>("/api/v1/teachers/next-id/")
    return response.data.next_teacher_id
  },

  async createTeacher(teacherData: TeacherCreatePayload): Promise<TeacherProfile> {
    const response = await apiClient.post<TeacherProfile>("/api/v1/teachers/", teacherData)
    return response.data
  },

  async updateTeacher(teacherId: string, teacherData: TeacherUpdatePayload): Promise<TeacherProfile> {
    const response = await apiClient.put<TeacherProfile>(`/api/v1/teachers/${teacherId}`, teacherData)
    return response.data
  },

  async deleteTeacher(teacherId: string): Promise<void> {
    await apiClient.delete(`/api/v1/teachers/${teacherId}`)
  },

  async downloadTeachersCSV(searchQuery = ""): Promise<Blob> {
    const params = { search: searchQuery }
    const response = await apiClient.get<Blob>("/api/v1/teachers/download/csv/", {
      params,
      responseType: "blob",
    })
    return response.data
  },

  async resetTeacherPassword(teacherId: string, newPassword: string): Promise<{ message: string }> {
    const response = await apiClient.put<{ message: string }>(`/api/v1/teachers/${teacherId}/reset-password`, {
      new_password: newPassword,
    })
    return response.data
  },

  async getProfile(): Promise<TeacherProfile> {
    const response = await apiClient.get<TeacherProfile>("/api/v1/teachers/profile")
    return response.data
  },

  async getTimetable(): Promise<TimetableEntry[]> {
    const response = await apiClient.get<TimetableEntry[]>("/api/v1/teachers/timetable")
    return response.data
  },

  async getExamResults(examType?: string): Promise<ExamResult[]> {
    const params = examType ? { examType } : {}
    const response = await apiClient.get<ExamResult[]>("/api/v1/teachers/exam-results", { params })
    return response.data
  },

  async getExamTypes(): Promise<string[]> {
    try {
      const response = await apiClient.get<string[]>("/api/v1/teachers/exam-types")
      return response.data
    } catch (error) {
      console.error("Error fetching exam types:", error)
      return ["unittest", "quarterly", "half-yearly", "annual"] // Fallback
    }
  },

  async getTeacherClasses(): Promise<ClassInfo[]> {
    try {
      const response = await apiClient.get<ClassInfo[]>("/api/v1/teachers/classes")
      return response.data
    } catch (error) {
      console.error("Error fetching teacher classes:", error)
      return [] // Fallback
    }
  },

  async getTeacherSubjects(): Promise<string[]> {
    try {
      const profile = await this.getProfile() // Depends on getProfile working
      return profile.subjects || (profile.subject ? [profile.subject] : [])
    } catch (error) {
      console.error("Error fetching teacher subjects:", error)
      return [] // Fallback
    }
  },

  async getAllSubjects(): Promise<string[]> {
    try {
      const response = await apiClient.get<string[]>("/api/v1/teachers/subjects/all")
      return response.data
    } catch (error) {
      console.error("Error fetching all subjects:", error)
      return ["Maths", "Physics", "Chemistry", "Biology", "English", "History"] // Fallback
    }
  },

  async getStudentMarks(className: string, examType: string, subject: string): Promise<StudentMark[]> {
    try {
      const params = { className, examType, subject }
      const response = await apiClient.get<StudentMark[]>("/api/v1/teachers/student-marks", { params })
      return response.data
    } catch (error) {
      console.error("Error fetching student marks:", error)
      return [] // Fallback
    }
  },

  async updateStudentMark(
    studentId: string,
    examType: string,
    subject: string,
    marks: number,
  ): Promise<{ success: boolean; message: string }> {
    const data = { studentId, examType, subject, marks }
    const response = await apiClient.post<{ success: boolean; message: string }>("/api/v1/teachers/update-mark", data)
    return response.data
  },

  async getAssignments(): Promise<Assignment[]> {
    const response = await apiClient.get<Assignment[]>("/api/v1/teachers/assignments")
    return response.data
  },

  async getAttendanceStats(): Promise<AttendanceStats> {
    const response = await apiClient.get<AttendanceStats>("/api/v1/teachers/attendance-stats")
    return response.data
  },

  async getTeacherAttendanceRecords(): Promise<TeacherAttendance[]> {
    try {
      const response = await apiClient.get<TeacherAttendance[]>("/api/v1/teachers/attendance-records")
      return response.data
    } catch (error) {
      console.error("Error fetching teacher attendance records:", error)
      return [] // Fallback
    }
  },

  async getDailyTeacherAttendance(date: string): Promise<DailyTeacherAttendanceRecord[]> {
    // Corrected path
    const response = await apiClient.get<DailyTeacherAttendanceRecord[]>(`/api/v1/teachers/attendance/${date}`)
    return response.data
  },

  async updateDailyTeacherAttendance(
    date: string,
    attendanceData: Array<{ teacherid: string; attendance: string }>,
  ): Promise<{ message: string }> {
    // Corrected path
    const response = await apiClient.post<{ message: string }>(`/api/v1/teachers/attendance/${date}`, {
      attendances: attendanceData,
    })
    return response.data
  },
}

export default TeacherService
