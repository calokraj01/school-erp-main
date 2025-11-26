import apiClient from "./api-client"
import type { AxiosError } from "axios"

export interface LeaveApplicationPayload {
  numberofdays: number
  detaileddescription: string
  fromdate: string // YYYY-MM-DD
  todate: string // YYYY-MM-DD
}

export interface LeaveApplication {
  id: number
  teacherid: string
  numberofdays: number
  detaileddescription: string
  fromdate: string // YYYY-MM-DD
  todate: string // YYYY-MM-DD
  applieddate: string // YYYY-MM-DD
  status: "applied" | "approved" | "declined"
  response: string | null
  created_timestamp: string // ISO datetime string
}

// Corrected paths with /api/v1 prefix
const LEAVE_API_BASE_PATH = "/api/v1/leaves"

const LeaveService = {
  applyForLeave: async (payload: LeaveApplicationPayload): Promise<LeaveApplication> => {
    try {
      const response = await apiClient.post<LeaveApplication>(`${LEAVE_API_BASE_PATH}/apply`, payload)
      return response.data
    } catch (error) {
      const axiosError = error as AxiosError
      console.error("Error applying for leave:", axiosError.response?.data || axiosError.message)
      throw axiosError.response?.data || new Error("Failed to apply for leave")
    }
  },

  getTeacherLeaveApplications: async (): Promise<LeaveApplication[]> => {
    try {
      const response = await apiClient.get<LeaveApplication[]>(`${LEAVE_API_BASE_PATH}/teacher`)
      return response.data
    } catch (error) {
      const axiosError = error as AxiosError
      console.error("Error fetching leave applications:", axiosError.response?.data || axiosError.message)
      throw axiosError.response?.data || new Error("Failed to fetch leave applications")
    }
  },
}

export default LeaveService
