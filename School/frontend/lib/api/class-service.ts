import apiClient from "./api-client"
import type {
  ClassManagementSummary,
  ClassDayTimetable,
  UpdateTeacherTimetableSlotPayload,
  TeacherSubjectInfo,
  FullClassTimetable, // For PDF
} from "@/schemas/class-timetable-types"

import type {
  TeacherBasicInfo,
  ClassCreatePayload,
  AssignClassTeacherPayload,
  ClassResponse,
} from "@/schemas/class-management-types"

const ClassService = {
  async getAllClassesSummary(): Promise<ClassManagementSummary[]> {
    const response = await apiClient.get<ClassManagementSummary[]>("/api/v1/classes/")
    return response.data
  },

  async getClassDayTimetable(className: string, dayOfWeek: string): Promise<ClassDayTimetable> {
    const response = await apiClient.get<ClassDayTimetable>(`/api/v1/classes/${className}/timetable/${dayOfWeek}`)
    return response.data
  },

  // New endpoint for fetching all days' timetable for a class (for PDF)
  async getFullClassTimetable(className: string): Promise<FullClassTimetable> {
    const response = await apiClient.get<FullClassTimetable>(`/api/v1/classes/${className}/full-timetable`)
    return response.data
  },

  async updateTeacherTimetableSlot(payload: UpdateTeacherTimetableSlotPayload): Promise<{ message: string }> {
    const response = await apiClient.put<{ message: string }>(`/api/v1/classes/teacher-timetable-slot`, payload)
    return response.data
  },

  async getTeachersBySubject(subject: string): Promise<TeacherSubjectInfo[]> {
    const response = await apiClient.get<TeacherSubjectInfo[]>(`/api/v1/classes/teachers-by-subject`, {
      params: { subject_name: subject },
    })
    return response.data
  },

  async getAllSubjectsFromTeachers(): Promise<string[]> {
    const response = await apiClient.get<string[]>("/api/v1/classes/all-subjects")
    return response.data
  },

  async createClass(payload: ClassCreatePayload): Promise<ClassResponse> {
    const response = await apiClient.post<ClassResponse>("/api/v1/classes/", payload)
    return response.data
  },

  async assignClassTeacher(className: string, payload: AssignClassTeacherPayload): Promise<ClassResponse> {
    const response = await apiClient.put<ClassResponse>(`/api/v1/classes/${className}/assign-class-teacher`, payload)
    return response.data
  },

  async getAvailableClassTeachers(): Promise<TeacherBasicInfo[]> {
    const response = await apiClient.get<TeacherBasicInfo[]>("/api/v1/classes/teachers/available-as-class-teacher")
    return response.data
  },

  async deleteClass(className: string): Promise<{ message: string }> {
    const response = await apiClient.delete<{ message: string }>(`/api/v1/classes/${className}`)
    return response.data
  },
}

export default ClassService
