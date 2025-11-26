import apiClient from "./api-client"

export interface Notification {
  notificationid: number
  type: string
  title: string
  description: string
  bannertype: string
  createddate: string
  enddate: string
  to: string
  senddate: string
}

export interface NotificationCreate {
  type: string
  title: string
  description: string
  bannertype: string
  enddate: string
  to: string
  senddate: string
}

export interface NotificationResponse {
  success: boolean
  message: string
  data?: {
    notificationid?: number
  }
  notification_type: "success" | "error" | "warning" | "info"
}

const NotificationService = {
  async getNotifications(activeOnly = true): Promise<Notification[]> {
    try {
      const params = { active_only: activeOnly }
      const response = await apiClient.get<Notification[]>("/api/v1/notifications", { params })
      return response.data
    } catch (error) {
      console.error("Error fetching notifications:", error)
      throw error
    }
  },

  async getUpcomingNotifications(): Promise<Notification[]> {
    try {
      const response = await apiClient.get<Notification[]>("/api/v1/notifications/upcoming")
      return response.data
    } catch (error) {
      console.error("Error fetching upcoming notifications:", error)
      throw error
    }
  },

  async getNotificationHistory(): Promise<Notification[]> {
    try {
      const response = await apiClient.get<Notification[]>("/api/v1/notifications/history")
      return response.data
    } catch (error) {
      console.error("Error fetching notification history:", error)
      throw error
    }
  },

  async getNotification(id: number): Promise<Notification> {
    try {
      const response = await apiClient.get<Notification>(`/api/v1/notifications/${id}`)
      return response.data
    } catch (error) {
      console.error(`Error fetching notification ${id}:`, error)
      throw error
    }
  },

  async createNotification(data: NotificationCreate): Promise<NotificationResponse> {
    try {
      const response = await apiClient.post<NotificationResponse>("/api/v1/notifications", data)
      return response.data
    } catch (error) {
      console.error("Error creating notification:", error)
      throw error
    }
  },

  async updateNotification(id: number, data: Partial<NotificationCreate>): Promise<NotificationResponse> {
    try {
      const response = await apiClient.put<NotificationResponse>(`/api/v1/notifications/${id}`, data)
      return response.data
    } catch (error) {
      console.error(`Error updating notification ${id}:`, error)
      throw error
    }
  },

  async deleteNotification(id: number): Promise<NotificationResponse> {
    try {
      const response = await apiClient.delete<NotificationResponse>(`/api/v1/notifications/${id}`)
      return response.data
    } catch (error) {
      console.error(`Error deleting notification ${id}:`, error)
      throw error
    }
  },
}

export default NotificationService
