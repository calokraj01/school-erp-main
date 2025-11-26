import apiClient from "./api-client"

interface Student {
  studentid: string
  name: string
  class_: string // Changed from class to class_
  rollno: number // Changed from string to number
  gender: string
  joiningyear: number // Changed from string to number
  bus: boolean
  bloodgroup?: string
  dob?: string
  parentname?: string
  address?: string
  city?: string
  state?: string
  pincode?: string
  feealert?: boolean // Added feealert field
}

const SELECTED_STUDENT_KEY = "selectedStudent"

const StudentService = {
  async getStudentsByParentId(parentId: string): Promise<Student[]> {
    try {
      const response = await apiClient.get(`/api/v1/parent/students/${parentId}`)
      return response.data || []
    } catch (error) {
      console.error("Error fetching students:", error)
      throw error
    }
  },

  async getStudentById(studentId: string): Promise<Student | null> {
    try {
      const response = await apiClient.get(`/api/v1/parent/student/${studentId}`)
      return response.data
    } catch (error) {
      console.error("Error fetching student:", error)
      return null
    }
  },

  setSelectedStudent(student: Student): void {
    localStorage.setItem(SELECTED_STUDENT_KEY, JSON.stringify(student))
  },

  getSelectedStudent(): Student | null {
    const studentStr = localStorage.getItem(SELECTED_STUDENT_KEY)
    if (!studentStr) return null

    try {
      return JSON.parse(studentStr)
    } catch (error) {
      console.error("Error parsing selected student:", error)
      return null
    }
  },

  clearSelectedStudent(): void {
    localStorage.removeItem(SELECTED_STUDENT_KEY)
  },
}

export default StudentService
export type { Student }
