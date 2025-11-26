import apiClient from "./api-client" // Corrected import

export interface FeeAlert {
  id: number
  studentid: string
  term: string
  totalfee: number
  paid: number
  pending: number
  updatedDate: string
}

export interface StudentFeeDetails {
  student_id: string
  student_name: string
  class_name: string
  fees: FeeAlert[]
  total_fee_amount: number
  total_paid_amount: number
  total_pending_amount: number
  overall_status: string
}

export interface FeeStatistics {
  total_students: number
  total_fee_amount: number
  total_collected: number
  total_pending: number
  collection_percentage: number
  pending_students: number
  paid_students: number
  partially_paid_students: number
}

export interface PaymentRequest {
  student_id: string
  term: string
  amount: number
}

export interface PaymentResponse {
  success: boolean
  message: string
  updated_fee?: FeeAlert
}

export interface FeeFilterParams {
  class_name?: string
  term?: string
  status?: string
  search?: string
  page?: number
  limit?: number
}

// NEW INTERFACES FOR FEE ALERT FUNCTIONALITY
export interface FeeAlertResponse {
  success: boolean
  message: string
  updated_count?: number
  student_name?: string
}

class FeeService {
  // REMOVED /api/v1 from here, assuming apiClient already has it.
  private baseUrl = "/api/v1/fees"

  async getFeeAlerts(filters: FeeFilterParams = {}): Promise<StudentFeeDetails[]> {
    const params = new URLSearchParams()

    if (filters.class_name) params.append("class_name", filters.class_name)
    if (filters.term) params.append("term", filters.term)
    if (filters.status) params.append("status", filters.status)
    if (filters.search) params.append("search", filters.search)
    if (filters.page) params.append("page", filters.page.toString())
    if (filters.limit) params.append("limit", filters.limit.toString())

    // apiClient will prepend its own baseURL (e.g., /api/v1)
    const response = await apiClient.get<StudentFeeDetails[]>(`${this.baseUrl}/alerts?${params.toString()}`)
    return response.data
  }

  async getFeeStatistics(class_name?: string, term?: string): Promise<FeeStatistics> {
    const params = new URLSearchParams()
    if (class_name) params.append("class_name", class_name)
    if (term) params.append("term", term)

    const response = await apiClient.get<FeeStatistics>(`${this.baseUrl}/statistics?${params.toString()}`)
    return response.data
  }

  async recordPayment(payment: PaymentRequest): Promise<PaymentResponse> {
    const response = await apiClient.post<PaymentResponse>(`${this.baseUrl}/record-payment`, payment)
    return response.data
  }

  async getAvailableClasses(): Promise<string[]> {
    const response = await apiClient.get<string[]>(`${this.baseUrl}/classes`)
    return response.data
  }

  async getAvailableTerms(): Promise<string[]> {
    const response = await apiClient.get<string[]>(`${this.baseUrl}/terms`)
    return response.data
  }

  async getStudentFeeDetails(studentId: string): Promise<StudentFeeDetails> {
    const response = await apiClient.get<StudentFeeDetails>(`${this.baseUrl}/student/${studentId}`)
    return response.data
  }

  // NEW METHODS FOR FEE ALERT FUNCTIONALITY
  async sendAlertToPartiallyPaidStudents(): Promise<FeeAlertResponse> {
    const response = await apiClient.post<FeeAlertResponse>(`${this.baseUrl}/send-alert-to-partially-paid`)
    return response.data
  }

  async sendAlertToSpecificStudent(studentId: string): Promise<FeeAlertResponse> {
    const response = await apiClient.post<FeeAlertResponse>(`${this.baseUrl}/send-alert-to-student/${studentId}`)
    return response.data
  }

  // NEW METHOD: Reset all alerts
  async resetAllAlerts(): Promise<FeeAlertResponse> {
    const response = await apiClient.post<FeeAlertResponse>(`${this.baseUrl}/reset-all-alerts`)
    return response.data
  }
}

export default new FeeService()
