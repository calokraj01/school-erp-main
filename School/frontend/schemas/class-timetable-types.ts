// Ensure this file is updated or consistent with the new fields

export interface ClassPeriodSlot {
  period_number: number
  subject_activity?: string | null
  assigned_class_for_period?: string | null
  teacher_id?: string | null
  teacher_name?: string | null
}

export interface ClassDayTimetable {
  class_name: string
  day_of_week: string
  periods: ClassPeriodSlot[]
}

export interface UpdateTeacherTimetableSlotPayload {
  teacher_id: string
  day_of_week: string
  period_number: number
  new_subject_activity?: string | null
  new_assigned_class?: string | null
}

export interface TeacherSubjectInfo {
  teacherid: string
  name: string
  subject: string
}

// UPDATED ClassManagementSummary
export interface ClassManagementSummary {
  class_name: string
  student_count_recorded?: number | null
  class_teacher_name?: string | null
  class_teacher_id?: string | null // Added
}
