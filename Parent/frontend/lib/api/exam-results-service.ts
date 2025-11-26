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
    // Use parentToken instead of token
    const token = localStorage.getItem("parentToken")
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error),
)

export interface ExamResult {
  id: number
  studentid: string
  name: string
  class: string
  examtype: string
  examdate: string
  subject: string
  marks: number
}

export interface StudentExamSummary {
  studentid: string
  name: string
  class: string
  quarterlytotalmarks: number
  quarterlypercentage: number
  halfyearlytotalmarks: number
  halfyearlypercentage: number
  annualtotalmarks: number
  annualpercentage: number
}

export interface ExamResultsResponse {
  results: ExamResult[]
  summary: StudentExamSummary
  maxMarksPerSubject: number
}

// New interfaces for the actual API response
export interface BackendExamResult {
  exam_type: string
  subjects: Record<string, { marks: number; exam_date: string }>
  total_marks: number
  percentage: number
  grade: string
  subject_count: number
}

export interface BackendResponse {
  student_id: string
  student_name: string
  class: string
  roll_no: number
  exam_results: BackendExamResult[]
  subject_comparison: any[]
  progress_by_exam: { exam: string; percentage: number }[]
  overall_stats: Record<string, { total: number; percentage: number }>
  available_exam_types: string[]
  total_subjects: number
}

export const ExamResultsService = {
  async getExamResults(studentId: string, examType: string): Promise<ExamResultsResponse> {
    try {
      console.log("Making request with token:", localStorage.getItem("parentToken") ? "Token exists" : "No token")
      const response = await apiClient.get(`/api/v1/parent/exam-results/${studentId}?examtype=${examType}`)

      const backendData: BackendResponse = response.data

      // Transform the backend response to match the frontend interface
      const selectedExamResult = backendData.exam_results.find(
        (exam) => exam.exam_type.toLowerCase() === examType.toLowerCase(),
      )

      if (!selectedExamResult) {
        console.error("No exam result found for type:", examType)
        return {
          results: [],
          summary: {
            studentid: backendData.student_id,
            name: backendData.student_name,
            class: backendData.class,
            quarterlytotalmarks: backendData.overall_stats.quarterly?.total || 0,
            quarterlypercentage: backendData.overall_stats.quarterly?.percentage || 0,
            halfyearlytotalmarks: backendData.overall_stats["half-yearly"]?.total || 0,
            halfyearlypercentage: backendData.overall_stats["half-yearly"]?.percentage || 0,
            annualtotalmarks: backendData.overall_stats.annual?.total || 0,
            annualpercentage: backendData.overall_stats.annual?.percentage || 0,
          },
          maxMarksPerSubject: 100,
        }
      }

      // Transform subjects to results array
      const results: ExamResult[] = Object.entries(selectedExamResult.subjects).map(([subject, data], index) => ({
        id: index + 1,
        studentid: backendData.student_id,
        name: backendData.student_name,
        class: backendData.class,
        examtype: selectedExamResult.exam_type,
        examdate: data.exam_date,
        subject: subject,
        marks: data.marks,
      }))

      const summary: StudentExamSummary = {
        studentid: backendData.student_id,
        name: backendData.student_name,
        class: backendData.class,
        quarterlytotalmarks: backendData.overall_stats.quarterly?.total || 0,
        quarterlypercentage: backendData.overall_stats.quarterly?.percentage || 0,
        halfyearlytotalmarks: backendData.overall_stats["half-yearly"]?.total || 0,
        halfyearlypercentage: backendData.overall_stats["half-yearly"]?.percentage || 0,
        annualtotalmarks: backendData.overall_stats.annual?.total || 0,
        annualpercentage: backendData.overall_stats.annual?.percentage || 0,
      }

      return {
        results,
        summary,
        maxMarksPerSubject: 100, // Assuming 100 as max marks per subject
      }
    } catch (error) {
      console.error("Error fetching exam results:", error)
      // Return a default structure to prevent errors
      return {
        results: [],
        summary: {
          studentid: studentId,
          name: "",
          class: "",
          quarterlytotalmarks: 0,
          quarterlypercentage: 0,
          halfyearlytotalmarks: 0,
          halfyearlypercentage: 0,
          annualtotalmarks: 0,
          annualpercentage: 0,
        },
        maxMarksPerSubject: 100,
      }
    }
  },

  async getExamTypes(): Promise<string[]> {
    try {
      console.log("Making request with token:", localStorage.getItem("parentToken") ? "Token exists" : "No token")
      const response = await apiClient.get("/api/v1/parent/exam-results/exam-types")

      if (!response.data || !response.data.exam_types) {
        console.error("Invalid exam types response:", response.data)
        return ["quarterly", "half-yearly", "annual"]
      }

      return response.data.exam_types
    } catch (error) {
      console.error("Error fetching exam types:", error)
      // Return default exam types if API call fails
      return ["quarterly", "half-yearly", "annual"]
    }
  },
}
