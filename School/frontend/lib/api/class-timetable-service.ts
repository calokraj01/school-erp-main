import apiClient from "./api-client"
import type {
  ClassManagementInfo,
  ClassPeriodRead,
  ClassTimetableSave,
  TeacherAvailabilityInfo,
} from "@/schemas/class-timetable-types" // Assuming types will be in a separate file

// Define types based on Pydantic schemas (can be generated or manually created)
// For now, using the backend schema names directly for simplicity in this example.
// It's good practice to have separate frontend type definitions.

export interface ClassManagementData extends ClassManagementInfo {}

export interface ClassPeriodData extends ClassPeriodRead {}

export interface ClassTimetableSavePayload extends ClassTimetableSave {}

export interface TeacherAvailabilityData extends TeacherAvailabilityInfo {}

const ClassTimetableService = {
  // This will now be fetched by the modified ClassService.getAllClasses endpoint
  // async getAllClassesWithDetails(): Promise<ClassManagementData[]> {
  //   const response = await apiClient.get<ClassManagementData[]>("/classes/management-details") // Example endpoint
  //   return response.data
  // },

  async getClassTimetableForDay(className: string, dayOfWeek: string): Promise<ClassPeriodData[]> {
    const response = await apiClient.get<ClassPeriodData[]>(`/class-timetables/${className}/timetable`, {
      params: { day_of_week: dayOfWeek },
    })
    return response.data
  },

  async saveClassTimetable(payload: ClassTimetableSavePayload): Promise<ClassPeriodData[]> {
    const response = await apiClient.post<ClassPeriodData[]>("/class-timetables/timetable/save", payload)
    return response.data
  },

  async getAvailableTeachers(
    subject: string,
    dayOfWeek: string,
    startTime: string, // format HH:MM or HH:MM:SS
    endTime: string, // format HH:MM or HH:MM:SS
  ): Promise<TeacherAvailabilityData[]> {
    const response = await apiClient.get<TeacherAvailabilityData[]>("/class-timetables/teachers/available", {
      params: {
        subject,
        day_of_week: dayOfWeek,
        start_time: startTime,
        end_time: endTime,
      },
    })
    return response.data
  },

  async getAllSubjects(): Promise<string[]> {
    const response = await apiClient.get<string[]>("/class-timetables/subjects/all")
    return response.data
  },
}

export default ClassTimetableService
