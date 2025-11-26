import apiClient from "./api-client"

export interface DirectorProfile {
  directorid: string
  username: string
  name: string | null
  email: string | null
  phoneno: string | null
}

export interface DirectorProfileUpdate {
  name?: string
  email?: string
  phoneno?: string
}

export interface DirectorPasswordChange {
  current_password: string
  new_password: string
}

const DirectorProfileService = {
  async getProfile(): Promise<DirectorProfile> {
    try {
      const response = await apiClient.get<DirectorProfile>("/api/v1/director/profile")
      console.log("Profile data received:", response.data)
      return response.data
    } catch (error) {
      console.error("Error fetching profile:", error)
      throw error
    }
  },

  async updateProfile(profileData: DirectorProfileUpdate): Promise<DirectorProfile> {
    try {
      const response = await apiClient.put<DirectorProfile>("/api/v1/director/profile", profileData)
      console.log("Profile updated:", response.data)
      return response.data
    } catch (error) {
      console.error("Error updating profile:", error)
      throw error
    }
  },

  async changePassword(passwordData: DirectorPasswordChange): Promise<{ message: string }> {
    const response = await apiClient.post<{ message: string }>("/api/v1/director/change-password", passwordData)
    return response.data
  },
}

export default DirectorProfileService
