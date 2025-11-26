import apiClient from "./api-client"

// Align Student interface with backend StudentSchema
export interface Student {
  studentid: string
  rollno: number
  name: string
  gender: string
  class_: string // Matches alias 'class'
  joiningyear: number
  bus: boolean
  bloodgroup?: string | null
  dob?: string | null // Dates are typically strings in JSON
  parentname?: string | null
  parentid?: string | null // Added parentid
  address?: string | null
  city?: string | null
  state?: string | null
  pincode?: string | null
  quarterlytotalmarks?: number | null
  quarterlypercentage?: number | null
  halfyearlytotalmarks?: number | null
  halfyearlypercentage?: number | null
  annualtotalmarks?: number | null
  annualpercentage?: number | null
}

// Parent interface
export interface Parent {
  parentid: string
  name: string
  phone: string
  email: string
}

// Student with parent details
export interface StudentWithParent extends Student {
  parent?: Parent | null
}

// For creating a student, studentid is not sent, performance fields are not sent
export interface StudentCreatePayload {
  rollno: number | string // Allow string for input, convert to number before sending
  name: string
  gender: string
  class_: string
  joiningyear: number | string // Allow string for input
  bus?: boolean
  bloodgroup?: string | null
  dob?: string | null // Expect YYYY-MM-DD string format for dates
  parentname?: string | null
  parentid?: string | null // Added parentid
  address?: string | null
  city?: string | null
  state?: string | null
  pincode?: string | null
}

// For updating a student, all fields are optional
export type StudentUpdatePayload = Partial<
  StudentCreatePayload & {
    // Ensure rollno and joiningyear can also be strings here for consistency if needed
    quarterlytotalmarks?: number | null
    quarterlypercentage?: number | null
    halfyearlytotalmarks?: number | null
    halfyearlypercentage?: number | null
    annualtotalmarks?: number | null
    annualpercentage?: number | null
  }
>

const StudentService = {
  async getNextStudentId(): Promise<string> {
    const response = await apiClient.get<{ next_student_id: string }>("/api/v1/students/next-id/") // Ensure trailing slash matches backend
    return response.data.next_student_id
  },

  async getStudents(
    search?: string,
    sortBy?: string,
    sortDir?: "asc" | "desc",
    classFilter?: string, // Added classFilter
    skip = 0,
    limit = 100,
  ): Promise<Student[]> {
    const params: any = { skip, limit }
    if (search) params.search = search
    if (sortBy) params.sort_by = sortBy
    if (sortDir) params.sort_dir = sortDir
    if (classFilter && classFilter !== "All Classes") params.class_filter = classFilter // Add class_filter

    const response = await apiClient.get<Student[]>("/api/v1/students/", { params }) // Ensure trailing slash
    return response.data
  },

  async getStudent(id: string): Promise<Student> {
    const response = await apiClient.get<Student>(`/api/v1/students/${id}/`) // Ensure trailing slash
    return response.data
  },

  async getStudentWithParent(id: string): Promise<StudentWithParent> {
    const response = await apiClient.get<StudentWithParent>(`/api/v1/students/${id}/with-parent/`) // New endpoint
    return response.data
  },

  async createStudent(studentData: StudentCreatePayload): Promise<Student> {
    const payload = {
      ...studentData,
      rollno: Number(studentData.rollno),
      joiningyear: Number(studentData.joiningyear),
    }
    const response = await apiClient.post<Student>("/api/v1/students/", payload) // Ensure trailing slash
    return response.data
  },

  async updateStudent(id: string, studentData: StudentUpdatePayload): Promise<Student> {
    const payload = {
      ...studentData,
      ...(studentData.rollno && { rollno: Number(studentData.rollno) }),
      ...(studentData.joiningyear && { joiningyear: Number(studentData.joiningyear) }),
    }
    const response = await apiClient.put<Student>(`/api/v1/students/${id}/`, payload) // Ensure trailing slash
    return response.data
  },

  async deleteStudent(id: string): Promise<void> {
    await apiClient.delete(`/api/v1/students/${id}/`) // Ensure trailing slash
  },

  async downloadStudents(search?: string, classFilter?: string): Promise<Blob> {
    const params: any = {}
    if (search) params.search = search
    if (classFilter && classFilter !== "All Classes") params.class_filter = classFilter

    const response = await apiClient.get<Blob>("/api/v1/students/download/csv/", {
      // Ensure trailing slash
      params,
      responseType: "blob",
    })
    return response.data
  },

  async getUniqueClassesFromStudents(): Promise<string[]> {
    // Renamed for clarity
    const response = await apiClient.get<string[]>("/api/v1/students/classes/") // Ensure trailing slash
    return response.data
  },

  // New method to get classes from ClassManagement
  async getManagedClasses(): Promise<string[]> {
    try {
      const response = await apiClient.get<string[]>("/api/v1/classes/list-names/")
      return response.data
    } catch (error) {
      console.error("Error fetching managed classes:", error)
      return [] // Return empty array or throw
    }
  },

  // Keep existing methods if they were there and are still needed
  async getStudentsByClass(className: string): Promise<Student[]> {
    const response = await apiClient.get<Student[]>(`/api/v1/students/class/${className}/`) // Ensure trailing slash
    return response.data
  },

  // These might be deprecated or need re-evaluation based on current backend
  // async getStudentPerformance(id: string): Promise<StudentPerformance> {
  //   const response = await apiClient.get<StudentPerformance>(`/students/${id}/performance/`)
  //   return response.data
  // },

  // async getClassStudentCount(className: string): Promise<ClassCount> {
  //   const response = await apiClient.get<ClassCount>(`/students/class/${className}/count/`)
  //   return response.data
  // },
}

export default StudentService
