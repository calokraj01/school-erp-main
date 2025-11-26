import apiClient from "./api-client"
import type { AxiosError } from "axios"

export interface Parent {
  parentid: string
  name: string
  phone: string
  email: string
}

export interface ParentCreateInternalPayload {
  name: string
  phone: string
  email: string
  password?: string // Assuming password might be part of creation for a login system
}

const ParentService = {
  async getNextParentId(): Promise<string> {
    try {
      // Corrected Path: Added /api/v1
      const response = await apiClient.get<{ next_parent_id: string }>("/api/v1/parents/next-id/")
      return response.data.next_parent_id
    } catch (error) {
      const axiosError = error as AxiosError
      console.error(
        "Error fetching next parent ID. Status:",
        axiosError.status,
        "Response:",
        axiosError.response?.data,
        "Message:",
        axiosError.message,
      )
      const apiErrorMessage = (axiosError.response?.data as { detail?: string })?.detail
      throw new Error(apiErrorMessage || `Failed to fetch next parent ID: ${axiosError.message}`)
    }
  },

  async createParent(payload: ParentCreateInternalPayload): Promise<Parent> {
    try {
      // Corrected Path: Added /api/v1
      const response = await apiClient.post<Parent>("/api/v1/parents/", payload)
      return response.data
    } catch (error) {
      const axiosError = error as AxiosError
      console.error(
        "Error creating parent. Status:",
        axiosError.status,
        "Response:",
        axiosError.response?.data,
        "Message:",
        axiosError.message,
      )
      const apiErrorMessage = (axiosError.response?.data as { detail?: string })?.detail
      throw new Error(apiErrorMessage || `Failed to create parent: ${axiosError.message}`)
    }
  },

  async searchParents(query: string): Promise<Parent[]> {
    if (!query || query.trim() === "") {
      return []
    }
    try {
      // Corrected Path: Added /api/v1
      const response = await apiClient.get<Parent[]>(`/api/v1/parents/search/`, {
        params: { query },
      })
      return response.data
    } catch (error) {
      const axiosError = error as AxiosError
      // Enhanced error logging to help diagnose if issues persist beyond 404
      console.error("--- Parent Search Error Details ---")
      console.error("Query:", query)
      console.error(
        "Request URL (constructed by apiClient):",
        `${apiClient.defaults.baseURL}/api/v1/parents/search/?query=${encodeURIComponent(query)}`,
      )
      console.error("Status:", axiosError.status)
      console.error("Response Data:", axiosError.response?.data)
      console.error("Message:", axiosError.message)
      if (axiosError.isAxiosError && !axiosError.response) {
        console.error(
          `Network Error: Could not connect to the server at ${axiosError.config?.baseURL || "configured API URL"}. Ensure backend is running.`,
        )
      }
      console.error("--- End Parent Search Error Details ---")

      const apiErrorMessage = (axiosError.response?.data as { detail?: string })?.detail
      throw new Error(
        apiErrorMessage ||
          `Failed to search parents. Status: ${axiosError.response?.status || "unknown"}. Message: ${axiosError.message}`,
      )
    }
  },
}

export default ParentService
