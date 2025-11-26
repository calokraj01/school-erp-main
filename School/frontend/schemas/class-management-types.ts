// New file: schemas/class-management-types.ts
// Matches backend/schemas/class_management.py

export interface TeacherBasicInfo {
  teacherid: string
  name: string
}

export interface ClassCreatePayload {
  class_name: string
  student_count?: number | null
  class_teacher_id?: string | null
}

export interface AssignClassTeacherPayload {
  teacher_id: string
}

export interface ClassResponse {
  class_name: string
  student_count?: number | null
  class_teacher_id?: string | null
  class_teacher_name?: string | null
  message?: string
}

// Update existing ClassManagementSummary in class-timetable-types.ts
// (or ensure it's consistent if you move it)
