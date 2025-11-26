import axios from "axios"

// Create an Axios instance with default config
const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000",
  headers: {
    "Content-Type": "application/json",
  },
})

// Request interceptor for adding auth token
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token")
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error),
)

// Response interceptor for handling errors
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    // Handle 401 Unauthorized errors
    if (error.response && error.response.status === 401) {
      // Clear token and redirect to login
      localStorage.removeItem("token")
      if (typeof window !== "undefined") {
        window.location.href = "/login"
      }
    }
    return Promise.reject(error)
  },
)

// Auth API
export const authAPI = {
  login: async (username: string, password: string) => {
    const response = await apiClient.post("/api/v1/parent/auth/login", { username, password })
    return response.data
  },
  logout: async () => {
    const response = await apiClient.post("/api/v1/parent/auth/logout")
    return response.data
  },
  getCurrentUser: async () => {
    const response = await apiClient.get("/api/v1/parent/auth/me")
    return response.data
  },
  changePassword: async (currentPassword: string, newPassword: string) => {
    const response = await apiClient.post("/api/v1/parent/auth/change-password", {
      current_password: currentPassword,
      new_password: newPassword,
    })
    return response.data
  },
}

// Dashboard API
export const dashboardAPI = {
  getSummary: async () => {
    const response = await apiClient.get("/api/v1/parent/dashboard/summary")
    return response.data
  },
  getChildren: async () => {
    const response = await apiClient.get("/api/v1/parent/dashboard/children")
    return response.data
  },
}

// Attendance API
export const attendanceAPI = {
  getStudentAttendance: async (studentId: number) => {
    const response = await apiClient.get(`/api/v1/parent/attendance/student/${studentId}`)
    return response.data
  },
  getMonthlyAttendance: async (studentId: number, month: number, year: number) => {
    const response = await apiClient.get(`/api/v1/parent/attendance/monthly/${studentId}`, {
      params: { month, year },
    })
    return response.data
  },
}

// Exam Results API
export const examResultsAPI = {
  getStudentResults: async (studentId: number) => {
    const response = await apiClient.get(`/api/v1/parent/exam-results/student/${studentId}`)
    return response.data
  },
  getExamResult: async (studentId: number, examId: number) => {
    const response = await apiClient.get(`/api/v1/parent/exam-results/${examId}/student/${studentId}`)
    return response.data
  },
}

// Fees API
export const feesAPI = {
  getStudentFees: async (studentId: number) => {
    const response = await apiClient.get(`/api/v1/parent/fees/student/${studentId}`)
    return response.data
  },
  getFeeDetails: async (feeId: number) => {
    const response = await apiClient.get(`/api/v1/parent/fees/${feeId}`)
    return response.data
  },
}

// Notifications API
export const notificationsAPI = {
  getAll: async () => {
    const response = await apiClient.get("/api/v1/parent/notifications")
    return response.data
  },
  markAsRead: async (notificationId: number) => {
    const response = await apiClient.post(`/api/v1/parent/notifications/${notificationId}/read`)
    return response.data
  },
}

// Events API
export const eventsAPI = {
  getUpcoming: async () => {
    const response = await apiClient.get("/api/v1/parent/events/upcoming")
    return response.data
  },
  getEventDetails: async (eventId: number) => {
    const response = await apiClient.get(`/api/v1/parent/events/${eventId}`)
    return response.data
  },
}

export default apiClient
