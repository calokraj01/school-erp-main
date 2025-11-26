import axios from "axios"
import { toast } from "sonner"

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"

const apiClient = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
})

// Request interceptor for adding the auth token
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
    if (error.response) {
      // The request was made and the server responded with a status code
      // that falls out of the range of 2xx
      if (error.response.status === 401) {
        // Unauthorized - clear token and redirect to login
        localStorage.removeItem("token")
        localStorage.removeItem("user")

        // Only show toast if we're not already on the login page
        if (window.location.pathname !== "/") {
          toast.error("Your session has expired. Please log in again.")
          window.location.href = "/"
        }
      } else if (error.response.status === 403) {
        toast.error("You don't have permission to perform this action")
      } else if (error.response.status === 500) {
        toast.error("Server error. Please try again later.")
      }
    } else if (error.request) {
      // The request was made but no response was received
      toast.error("Network error. Please check your connection.")
    } else {
      // Something happened in setting up the request that triggered an Error
      toast.error("An error occurred. Please try again.")
    }
    return Promise.reject(error)
  },
)

export default apiClient
