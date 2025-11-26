import apiClient from "./api-client"
import type {
  Expenditure,
  ExpenditureCreate,
  ExpenditureUpdate,
  MonthlyExpenditureSummary,
} from "@/schemas/expenditure-types"

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"

export interface ExpenditureSummary {
  total_amount: number
  count: number
}

export interface MonthlyExpenditure {
  month: string
  total: number
}

export const expenditureService = {
  async getExpenditures(token: string, skip = 0, limit = 100): Promise<Expenditure[]> {
    const response = await apiClient.get<Expenditure[]>(
      `${API_BASE_URL}/api/v1/expenditures/?skip=${skip}&limit=${limit}`,
      { headers: { Authorization: `Bearer ${token}` } },
    )
    return response.data
  },

  async getExpenditureById(token: string, id: number): Promise<Expenditure> {
    const response = await apiClient.get<Expenditure>(`${API_BASE_URL}/api/v1/expenditures/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    return response.data
  },

  async createExpenditure(token: string, data: ExpenditureCreate): Promise<Expenditure> {
    // Get user info from localStorage
    const getUserInfo = () => {
      try {
        const userStr = localStorage.getItem("user")
        if (userStr) {
          const user = JSON.parse(userStr)

          // Special handling for director role
          if (user.role === "director") {
            return "Director"
          }

          // For other roles, use ID + name
          return `${user.id}${user.name.replace(/\s+/g, "")}`
        }
        return "UnknownUser" // fallback
      } catch (error) {
        console.error("Error getting user info:", error)
        return "UnknownUser" // fallback
      }
    }

    // Create the payload with createdby field
    const expenditureData = {
      reason: data.reason,
      amount: data.amount,
      date: data.date,
      createdby: getUserInfo(), // Use actual user info or "Director" for director role
    }

    console.log("=== FRONTEND SENDING ===")
    console.log("User from localStorage:", localStorage.getItem("user"))
    console.log("CreatedBy field:", expenditureData.createdby)
    console.log("Data:", expenditureData)

    const response = await apiClient.post<Expenditure>(`${API_BASE_URL}/api/v1/expenditures/`, expenditureData, {
      headers: { Authorization: `Bearer ${token}` },
    })

    console.log("Response:", response.data)
    return response.data
  },

  async updateExpenditure(token: string, id: number, data: ExpenditureUpdate): Promise<Expenditure> {
    const response = await apiClient.put<Expenditure>(`${API_BASE_URL}/api/v1/expenditures/${id}`, data, {
      headers: { Authorization: `Bearer ${token}` },
    })
    return response.data
  },

  async deleteExpenditure(token: string, id: number): Promise<void> {
    await apiClient.delete(`${API_BASE_URL}/api/v1/expenditures/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
  },

  async getMonthlyExpenditureSummary(token: string): Promise<MonthlyExpenditureSummary[]> {
    const response = await apiClient.get<MonthlyExpenditureSummary[]>(
      `${API_BASE_URL}/api/v1/expenditures/summary/monthly/`,
      { headers: { Authorization: `Bearer ${token}` } },
    )
    return response.data
  },
}
