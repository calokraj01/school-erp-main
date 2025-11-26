import apiClient from "./api-client"

export interface Manager {
  managementid: string
  name: string
  email: string
  phoneno: string
  username: string
  login_time?: string
  logout_time?: string
}

export interface CreateManagerData {
  username: string // Removed managementid - it will be auto-generated
  name: string
  email: string
  phoneno: string
  password: string
}

export interface UpdateManagerData {
  name: string
  email: string
  phoneno: string
}

export const managementService = {
  async getAllManagers(): Promise<Manager[]> {
    try {
      console.log("Calling getAllManagers API")
      const response = await apiClient.get("/api/v1/management/all")
      console.log("Raw API response:", response.data)

      // Check if response.data is directly an array (which it is!)
      if (Array.isArray(response.data)) {
        console.log(`Found ${response.data.length} managers in response`)
        return response.data
      }
      // Fallback: check if it's wrapped in a managers property
      else if (response.data && Array.isArray(response.data.managers)) {
        console.log(`Found ${response.data.managers.length} managers in response`)
        return response.data.managers
      } else {
        console.error("Invalid response format:", response.data)
        return []
      }
    } catch (error) {
      console.error("Error in getAllManagers:", error)
      throw error
    }
  },

  async getNextManagerId(): Promise<{ next_id: string; username: string }> {
    try {
      const response = await apiClient.get("/api/v1/management/next-id")
      return response.data
    } catch (error) {
      console.error("Error getting next manager ID:", error)
      throw error
    }
  },

  async createManager(managerData: CreateManagerData): Promise<void> {
    try {
      await apiClient.post("/api/v1/management/create", managerData)
    } catch (error) {
      console.error("Error creating manager:", error)
      throw error
    }
  },

  async updateManager(managerId: string, managerData: UpdateManagerData): Promise<void> {
    try {
      await apiClient.put(`/api/v1/management/${managerId}`, managerData)
    } catch (error) {
      console.error("Error updating manager:", error)
      throw error
    }
  },

  async deleteManager(managerId: string): Promise<void> {
    try {
      await apiClient.delete(`/api/v1/management/${managerId}`)
    } catch (error) {
      console.error("Error deleting manager:", error)
      throw error
    }
  },

  async resetManagerPassword(managerId: string, newPassword: string): Promise<void> {
    try {
      await apiClient.post(`/api/v1/management/${managerId}/reset-password`, {
        new_password: newPassword,
      })
    } catch (error) {
      console.error("Error resetting manager password:", error)
      throw error
    }
  },
}
