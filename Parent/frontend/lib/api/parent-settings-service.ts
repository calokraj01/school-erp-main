import { apiClient } from "./api-client"

export interface ParentProfile {
  parentid: string
  name: string
  email?: string
  phone?: string
}

export interface Student {
  studentid: string
  name: string
  class_?: string
  rollno?: number
}

export class ParentSettingsService {
  static async getProfile(): Promise<ParentProfile> {
    try {
      const token = localStorage.getItem("parentToken")
      if (!token) {
        throw new Error("No authentication token found")
      }

      const response = await apiClient.get("/api/v1/parent/settings/profile", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      return response.data
    } catch (error) {
      console.error("Error fetching parent profile:", error)
      throw error
    }
  }

  static async getStudents(): Promise<Student[]> {
    try {
      const token = localStorage.getItem("parentToken")
      if (!token) {
        throw new Error("No authentication token found")
      }

      const response = await apiClient.get("/api/v1/parent/settings/students", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      return response.data
    } catch (error) {
      console.error("Error fetching parent students:", error)
      throw error
    }
  }

  static async changePassword(currentPassword: string, newPassword: string): Promise<{ message: string }> {
    try {
      const token = localStorage.getItem("parentToken")
      if (!token) {
        throw new Error("No authentication token found")
      }

      const response = await apiClient.post(
        "/api/v1/parent/settings/change-password",
        { current_password: currentPassword, new_password: newPassword },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      )

      return response.data
    } catch (error) {
      console.error("Error changing password:", error)
      throw error
    }
  }
}
