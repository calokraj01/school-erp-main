import apiClient from "./api-client"

export interface LoginCredentials {
  username: string
  password: string
  role: "teacher" | "management" | "director"
}

export interface User {
  id: string
  name: string
  role: string
}

export interface AuthResponse {
  access_token: string
  token_type: string
  role: string
  user_id: string
  name: string
}

export interface ForgotPasswordRequest {
  username: string
  role: string
}

export interface ResetPasswordRequest {
  reset_token: string
  new_password: string
}

export interface ChangePasswordRequest {
  current_password: string
  new_password: string
}

const AuthService = {
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    try {
      const response = await apiClient.post<AuthResponse>("/api/v1/auth/login", credentials)

      // Store token and user data properly
      localStorage.setItem("token", response.data.access_token)
      localStorage.setItem(
        "user",
        JSON.stringify({
          id: response.data.user_id,
          name: response.data.name,
          role: response.data.role,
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
      await apiClient.post("/api/v1/auth/logout")
    } catch (error) {
      console.error("Logout error:", error)
    } finally {
      localStorage.removeItem("token")
      localStorage.removeItem("user")
    }
  },

  getCurrentUser(): User | null {
    const userStr = localStorage.getItem("user")
    if (!userStr) return null
    try {
      return JSON.parse(userStr)
    } catch (error) {
      console.error("Error parsing user data:", error)
      return null
    }
  },

  async getProfile(): Promise<any> {
    const response = await apiClient.get("/api/v1/auth/me")
    return response.data
  },

  async forgotPassword(request: ForgotPasswordRequest): Promise<any> {
    const response = await apiClient.post("/api/v1/auth/forgot-password", request)
    return response.data
  },

  async resetPassword(request: ResetPasswordRequest): Promise<any> {
    const response = await apiClient.post("/api/v1/auth/reset-password", request)
    return response.data
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<any> {
    const response = await apiClient.post("/api/v1/auth/change-password", {
      current_password: currentPassword,
      new_password: newPassword,
    })
    return response.data
  },

  isAuthenticated(): boolean {
    return !!localStorage.getItem("token")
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

export default AuthService
