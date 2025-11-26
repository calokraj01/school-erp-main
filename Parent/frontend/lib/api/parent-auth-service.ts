import apiClient from "./api-client"

export interface ParentLoginCredentials {
  username: string
  password: string
}

export interface ParentUser {
  id: string
  name: string
  role: string
}

export interface ParentAuthResponse {
  access_token: string
  token_type: string
  user_id: string
  username: string
  parent_name?: string
}

const ParentAuthService = {
  async login(credentials: ParentLoginCredentials): Promise<ParentAuthResponse> {
    try {
      const response = await apiClient.post<ParentAuthResponse>("/api/v1/parent/auth/login", credentials)

      // Store token and user data properly
      localStorage.setItem("parentToken", response.data.access_token)
      localStorage.setItem(
        "parentUser",
        JSON.stringify({
          id: response.data.user_id,
          name: response.data.parent_name || response.data.username,
          role: "parent",
        }),
      )

      return response.data
    } catch (error: any) {
      if (error.code === "ERR_NETWORK") {
        throw new Error("Network error: Cannot connect to server")
      }
      throw error
    }
  },

  async logout(): Promise<void> {
    try {
      await apiClient.post("/api/v1/parent/auth/logout")
    } catch (error) {
      console.error("Logout error:", error)
    } finally {
      localStorage.removeItem("parentToken")
      localStorage.removeItem("parentUser")
    }
  },

  getCurrentUser(): ParentUser | null {
    const userStr = localStorage.getItem("parentUser")
    if (!userStr) return null
    try {
      return JSON.parse(userStr)
    } catch (error) {
      console.error("Error parsing user data:", error)
      return null
    }
  },

  async getProfile(): Promise<any> {
    const response = await apiClient.get("/api/v1/parent/auth/me")
    return response.data
  },

  isAuthenticated(): boolean {
    return !!localStorage.getItem("parentToken")
  },

  getRole(): string | null {
    const user = this.getCurrentUser()
    return user ? user.role : null
  },

  getUserName(): string | null {
    try {
      const user = this.getCurrentUser()
      return user ? user.name : null
    } catch (error) {
      console.error("Error getting user name:", error)
      return null
    }
  },
}

export default ParentAuthService
